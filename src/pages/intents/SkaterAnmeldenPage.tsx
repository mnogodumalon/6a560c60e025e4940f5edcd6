import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { IntentWizardShell } from '@/components/IntentWizardShell';
import { EntitySelectStep } from '@/components/EntitySelectStep';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import type { Veranstaltungen, Kategorien, Skater, Anmeldungen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { VeranstaltungenDialog } from '@/components/dialogs/VeranstaltungenDialog';
import { KategorienDialog } from '@/components/dialogs/KategorienDialog';
import { SkaterDialog } from '@/components/dialogs/SkaterDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { Button } from '@/components/ui/button';
import { IconCheck, IconX, IconPlus, IconArrowLeft, IconArrowRight, IconUsers, IconSearch } from '@tabler/icons-react';
import { Input } from '@/components/ui/input';

// T-Shirt sizes for the registration form
const TSHIRT_SIZES = [
  { key: 'xs', label: 'XS' },
  { key: 's', label: 'S' },
  { key: 'm', label: 'M' },
  { key: 'l', label: 'L' },
  { key: 'xl', label: 'XL' },
  { key: 'xxl', label: 'XXL' },
];

interface SelectedSkaterEntry {
  skater: Skater;
  tshirt: string;
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

export default function SkaterAnmeldenPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Step state — initialized from URL or from 0 (1-indexed in URL, 0-indexed internally)
  const urlStep = parseInt(searchParams.get('step') ?? '1', 10);
  const [step, setStep] = useState<number>(Math.max(0, Math.min(3, urlStep - 1)));

  // Data state
  const [veranstaltungen, setVeranstaltungen] = useState<Veranstaltungen[]>([]);
  const [kategorien, setKategorien] = useState<Kategorien[]>([]);
  const [skaterList, setSkaterList] = useState<Skater[]>([]);
  const [anmeldungen, setAnmeldungen] = useState<Anmeldungen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Wizard selections
  const [selectedEventId, setSelectedEventId] = useState<string | null>(() => searchParams.get('eventId'));
  const [selectedKategorieId, setSelectedKategorieId] = useState<string | null>(null);
  const [selectedSkaters, setSelectedSkaters] = useState<SelectedSkaterEntry[]>([]);

  // Dialog states
  const [veranstaltungDialogOpen, setVeranstaltungDialogOpen] = useState(false);
  const [kategorieDialogOpen, setKategorieDialogOpen] = useState(false);
  const [skaterDialogOpen, setSkaterDialogOpen] = useState(false);

  // Skater search state
  const [skaterSearch, setSkaterSearch] = useState('');

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [failedSkaters, setFailedSkaters] = useState<string[]>([]);
  const [successCount, setSuccessCount] = useState(0);

  // Sync step to URL
  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    params.set('step', String(step + 1));
    if (selectedEventId) {
      params.set('eventId', selectedEventId);
    } else {
      params.delete('eventId');
    }
    setSearchParams(params, { replace: true });
  }, [step, selectedEventId, searchParams, setSearchParams]);

  // Load all data on mount
  const fetchAll = async () => {
    setError(null);
    try {
      const [vData, kData, sData, aData] = await Promise.all([
        LivingAppsService.getVeranstaltungen(),
        LivingAppsService.getKategorien(),
        LivingAppsService.getSkater(),
        LivingAppsService.getAnmeldungen(),
      ]);
      setVeranstaltungen(vData);
      setKategorien(kData);
      setSkaterList(sData);
      setAnmeldungen(aData);

      // If eventId is in URL and step is > 0, pre-select event
      const urlEventId = searchParams.get('eventId');
      if (urlEventId) {
        setSelectedEventId(urlEventId);
      }
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Compute per-event registration counts
  const registrationCountByEvent = useMemo(() => {
    const counts = new Map<string, number>();
    anmeldungen.forEach(a => {
      const eventId = extractRecordId(a.fields.anmeldung_event);
      if (eventId) {
        counts.set(eventId, (counts.get(eventId) ?? 0) + 1);
      }
    });
    return counts;
  }, [anmeldungen]);

  // Already-registered skater IDs for the selected event+category combo
  const alreadyRegisteredSkaterIds = useMemo(() => {
    if (!selectedEventId || !selectedKategorieId) return new Set<string>();
    const ids = new Set<string>();
    anmeldungen.forEach(a => {
      const eventId = extractRecordId(a.fields.anmeldung_event);
      const kategId = extractRecordId(a.fields.anmeldung_kategorie);
      const skaterId = extractRecordId(a.fields.anmeldung_skater);
      if (eventId === selectedEventId && kategId === selectedKategorieId && skaterId) {
        ids.add(skaterId);
      }
    });
    return ids;
  }, [anmeldungen, selectedEventId, selectedKategorieId]);

  // Selected event object
  const selectedEvent = useMemo(
    () => veranstaltungen.find(v => v.record_id === selectedEventId) ?? null,
    [veranstaltungen, selectedEventId]
  );

  // Selected kategorie object
  const selectedKategorie = useMemo(
    () => kategorien.find(k => k.record_id === selectedKategorieId) ?? null,
    [kategorien, selectedKategorieId]
  );

  // Filtered skater list
  const filteredSkater = useMemo(() => {
    if (!skaterSearch.trim()) return skaterList;
    const q = skaterSearch.toLowerCase();
    return skaterList.filter(s => {
      const name = `${s.fields.skater_vorname ?? ''} ${s.fields.skater_nachname ?? ''}`.toLowerCase();
      const email = (s.fields.skater_email ?? '').toLowerCase();
      return name.includes(q) || email.includes(q);
    });
  }, [skaterList, skaterSearch]);

  // IDs of selected skaters for quick lookup
  const selectedSkaterIds = useMemo(
    () => new Set(selectedSkaters.map(e => e.skater.record_id)),
    [selectedSkaters]
  );

  const handleSelectEvent = (id: string) => {
    setSelectedEventId(id);
  };

  const handleGoToStep2 = () => {
    if (selectedEventId) setStep(1);
  };

  const handleSelectKategorie = (id: string) => {
    setSelectedKategorieId(id);
  };

  const handleToggleSkater = (skater: Skater) => {
    if (selectedSkaterIds.has(skater.record_id)) {
      setSelectedSkaters(prev => prev.filter(e => e.skater.record_id !== skater.record_id));
    } else {
      setSelectedSkaters(prev => [...prev, { skater, tshirt: 'm' }]);
    }
  };

  const handleUpdateTshirt = (skaterId: string, size: string) => {
    setSelectedSkaters(prev =>
      prev.map(e => e.skater.record_id === skaterId ? { ...e, tshirt: size } : e)
    );
  };

  const handleRemoveSkater = (skaterId: string) => {
    setSelectedSkaters(prev => prev.filter(e => e.skater.record_id !== skaterId));
  };

  const handleSubmit = async () => {
    if (!selectedEventId || !selectedKategorieId || selectedSkaters.length === 0) return;
    setSubmitting(true);
    setSubmitError(null);
    setFailedSkaters([]);

    const eventUrl = createRecordUrl(APP_IDS.VERANSTALTUNGEN, selectedEventId);
    const kategorieUrl = createRecordUrl(APP_IDS.KATEGORIEN, selectedKategorieId);

    let successCnt = 0;
    const failed: string[] = [];

    for (const entry of selectedSkaters) {
      const skaterUrl = createRecordUrl(APP_IDS.SKATER, entry.skater.record_id);
      const fullName = `${entry.skater.fields.skater_vorname ?? ''} ${entry.skater.fields.skater_nachname ?? ''}`.trim();
      try {
        await LivingAppsService.createAnmeldungenEntry({
          anmeldung_event: eventUrl,
          anmeldung_skater: skaterUrl,
          anmeldung_kategorie: kategorieUrl,
          tshirt_groesse: entry.tshirt,
          agb_akzeptiert: true,
        });
        successCnt++;
      } catch {
        failed.push(fullName);
      }
    }

    setSuccessCount(successCnt);
    setFailedSkaters(failed);
    setSubmitting(false);

    if (failed.length < selectedSkaters.length) {
      // At least some succeeded — refresh data and go to confirmation
      await fetchAll();
      setStep(3);
    } else {
      setSubmitError('Alle Anmeldungen sind fehlgeschlagen. Bitte versuche es erneut.');
    }
  };

  const handleReset = () => {
    setStep(0);
    setSelectedEventId(null);
    setSelectedKategorieId(null);
    setSelectedSkaters([]);
    setSkaterSearch('');
    setSubmitError(null);
    setFailedSkaters([]);
    setSuccessCount(0);
  };

  const spotsRemaining = selectedEvent
    ? Math.max(0, (selectedEvent.fields.max_teilnehmer ?? 0) - (registrationCountByEvent.get(selectedEvent.record_id) ?? 0))
    : null;

  const spotsAfterSelection = spotsRemaining !== null
    ? Math.max(0, spotsRemaining - selectedSkaters.length)
    : null;

  return (
    <IntentWizardShell
      title="Massen-Anmeldung"
      subtitle="Mehrere Skater auf einmal für ein Event anmelden"
      steps={[
        { label: 'Event' },
        { label: 'Kategorie' },
        { label: 'Skater' },
        { label: 'Fertig' },
      ]}
      currentStep={step + 1}
      onStepChange={(s) => setStep(s - 1)}
      loading={loading}
      error={error}
      onRetry={() => { void fetchAll(); }}
    >
      {/* Step 1: Event auswählen */}
      {step === 0 && (
        <div className="space-y-4">
          <EntitySelectStep
            items={veranstaltungen.map(v => ({
              id: v.record_id,
              title: v.fields.event_name ?? '(kein Name)',
              subtitle: [
                v.fields.stadt,
                v.fields.event_datum ? formatDate(v.fields.event_datum) : undefined,
              ].filter(Boolean).join(' · '),
              stats: [
                { label: 'Anmeldungen', value: registrationCountByEvent.get(v.record_id) ?? 0 },
                { label: 'Max', value: v.fields.max_teilnehmer ?? '–' },
              ],
            }))}
            onSelect={(id) => {
              handleSelectEvent(id);
            }}
            searchPlaceholder="Event suchen..."
            emptyText="Keine Events gefunden."
            emptyIcon={<IconUsers size={32} />}
            createLabel="Neues Event anlegen"
            onCreateNew={() => setVeranstaltungDialogOpen(true)}
            createDialog={
              <VeranstaltungenDialog
                open={veranstaltungDialogOpen}
                onClose={() => setVeranstaltungDialogOpen(false)}
                onSubmit={async (fields) => {
                  await LivingAppsService.createVeranstaltungenEntry(fields);
                  await fetchAll();
                }}
                kategorienList={kategorien}
                enablePhotoScan={AI_PHOTO_SCAN['Veranstaltungen']}
                enablePhotoLocation={AI_PHOTO_LOCATION['Veranstaltungen']}
              />
            }
          />

          {/* Selected event highlight */}
          {selectedEventId && selectedEvent && (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0">
                <IconCheck size={16} className="text-primary-foreground" stroke={2.5} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{selectedEvent.fields.event_name}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {[selectedEvent.fields.stadt, selectedEvent.fields.event_datum ? formatDate(selectedEvent.fields.event_datum) : undefined].filter(Boolean).join(' · ')}
                </p>
              </div>
              <Button onClick={handleGoToStep2} className="shrink-0 gap-1.5">
                Weiter
                <IconArrowRight size={16} />
              </Button>
            </div>
          )}

          {!selectedEventId && (
            <p className="text-sm text-muted-foreground text-center py-2">
              Wähle ein Event aus der Liste aus, um fortzufahren.
            </p>
          )}
        </div>
      )}

      {/* Step 2: Kategorie wählen */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {kategorien.map(k => {
              const isSelected = selectedKategorieId === k.record_id;
              return (
                <button
                  key={k.record_id}
                  onClick={() => handleSelectKategorie(k.record_id)}
                  className={`text-left p-4 rounded-xl border transition-all overflow-hidden ${
                    isSelected
                      ? 'ring-2 ring-primary border-primary bg-primary/5'
                      : 'bg-card border-border hover:border-primary/40 hover:bg-accent'
                  }`}
                >
                  <p className="font-semibold text-sm truncate mb-1">{k.fields.kategorie_name ?? '(kein Name)'}</p>
                  <div className="space-y-0.5">
                    {k.fields.disziplin && (
                      <p className="text-xs text-muted-foreground">
                        Disziplin: <span className="text-foreground">{k.fields.disziplin.label}</span>
                      </p>
                    )}
                    {k.fields.niveau && (
                      <p className="text-xs text-muted-foreground">
                        Niveau: <span className="text-foreground">{k.fields.niveau.label}</span>
                      </p>
                    )}
                    {k.fields.altersgruppe && (
                      <p className="text-xs text-muted-foreground">
                        Altersgruppe: <span className="text-foreground">{k.fields.altersgruppe.label}</span>
                      </p>
                    )}
                  </div>
                  {isSelected && (
                    <div className="mt-2 flex items-center gap-1 text-primary">
                      <IconCheck size={14} stroke={2.5} />
                      <span className="text-xs font-medium">Ausgewählt</span>
                    </div>
                  )}
                </button>
              );
            })}

            {/* Neue Kategorie erstellen */}
            <button
              onClick={() => setKategorieDialogOpen(true)}
              className="text-left p-4 rounded-xl border border-dashed border-muted-foreground/40 bg-muted/20 hover:bg-muted/40 transition-colors flex flex-col items-center justify-center gap-2 min-h-[100px]"
            >
              <IconPlus size={20} className="text-muted-foreground" />
              <span className="text-sm text-muted-foreground font-medium">Neue Kategorie</span>
            </button>
          </div>

          <KategorienDialog
            open={kategorieDialogOpen}
            onClose={() => setKategorieDialogOpen(false)}
            onSubmit={async (fields) => {
              await LivingAppsService.createKategorienEntry(fields);
              await fetchAll();
            }}
            enablePhotoScan={AI_PHOTO_SCAN['Kategorien']}
            enablePhotoLocation={AI_PHOTO_LOCATION['Kategorien']}
          />

          <div className="flex items-center justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(0)} className="gap-1.5">
              <IconArrowLeft size={16} />
              Zurück
            </Button>
            <Button
              onClick={() => { if (selectedKategorieId) setStep(2); }}
              disabled={!selectedKategorieId}
              className="gap-1.5"
            >
              Weiter
              <IconArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Skater auswählen & anmelden */}
      {step === 2 && (
        <div className="space-y-4">
          {/* Capacity bar */}
          {selectedEvent && spotsRemaining !== null && (
            <div className="rounded-xl border bg-card p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Verfügbare Plätze</span>
                <span className="text-sm text-muted-foreground">
                  {selectedSkaters.length} ausgewählt · {spotsAfterSelection} verbleibend nach Auswahl
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className={`h-2 rounded-full transition-all ${
                    spotsAfterSelection === 0 ? 'bg-destructive' : 'bg-primary'
                  }`}
                  style={{
                    width: `${Math.min(100, ((selectedSkaters.length + (registrationCountByEvent.get(selectedEvent.record_id) ?? 0)) / (selectedEvent.fields.max_teilnehmer || 1)) * 100)}%`,
                  }}
                />
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-xs text-muted-foreground">
                  Bereits angemeldet: {registrationCountByEvent.get(selectedEvent.record_id) ?? 0}
                </span>
                <span className="text-xs text-muted-foreground">
                  Max: {selectedEvent.fields.max_teilnehmer ?? '–'}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left: Skater list */}
            <div className="space-y-3">
              <h3 className="font-semibold text-sm">Alle Skater</h3>

              {/* Search */}
              <div className="relative">
                <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Nach Name oder E-Mail suchen..."
                  value={skaterSearch}
                  onChange={e => setSkaterSearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              {/* Create new skater */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSkaterDialogOpen(true)}
                className="w-full gap-1.5"
              >
                <IconPlus size={15} />
                Neuen Skater anlegen
              </Button>

              <SkaterDialog
                open={skaterDialogOpen}
                onClose={() => setSkaterDialogOpen(false)}
                onSubmit={async (fields) => {
                  const resp = await LivingAppsService.createSkaterEntry(fields);
                  await fetchAll();
                  // Auto-select the newly created skater
                  const entries = Object.entries(resp as Record<string, Skater>);
                  if (entries.length > 0) {
                    const [, newSkaterRecord] = entries[0];
                    if (newSkaterRecord && !selectedSkaterIds.has(newSkaterRecord.record_id)) {
                      setSelectedSkaters(prev => [...prev, { skater: newSkaterRecord, tshirt: 'm' }]);
                    }
                  }
                }}
                enablePhotoScan={AI_PHOTO_SCAN['Skater']}
                enablePhotoLocation={AI_PHOTO_LOCATION['Skater']}
              />

              {/* Skater cards */}
              <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                {filteredSkater.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">Keine Skater gefunden.</p>
                ) : (
                  filteredSkater.map(s => {
                    const isSelected = selectedSkaterIds.has(s.record_id);
                    const isAlreadyRegistered = alreadyRegisteredSkaterIds.has(s.record_id);
                    const fullName = `${s.fields.skater_vorname ?? ''} ${s.fields.skater_nachname ?? ''}`.trim();
                    return (
                      <button
                        key={s.record_id}
                        onClick={() => !isAlreadyRegistered && handleToggleSkater(s)}
                        disabled={isAlreadyRegistered}
                        className={`w-full text-left flex items-center gap-3 p-3 rounded-xl border transition-all overflow-hidden ${
                          isAlreadyRegistered
                            ? 'bg-muted/50 border-muted opacity-60 cursor-not-allowed'
                            : isSelected
                            ? 'ring-2 ring-primary border-primary bg-primary/5'
                            : 'bg-card hover:bg-accent hover:border-primary/40'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                          isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                        }`}>
                          {isAlreadyRegistered ? (
                            <IconCheck size={14} stroke={2.5} />
                          ) : isSelected ? (
                            <IconCheck size={14} stroke={2.5} />
                          ) : (
                            (s.fields.skater_vorname?.[0] ?? '?').toUpperCase()
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{fullName || '(kein Name)'}</p>
                          <div className="flex items-center gap-2 flex-wrap">
                            {s.fields.niveau_skater && (
                              <span className="text-xs text-muted-foreground">{s.fields.niveau_skater.label}</span>
                            )}
                            {s.fields.skater_email && (
                              <span className="text-xs text-muted-foreground truncate">{s.fields.skater_email}</span>
                            )}
                          </div>
                          {isAlreadyRegistered && (
                            <span className="text-xs text-amber-600 font-medium">Bereits angemeldet</span>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right: Anmeldeliste */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm">Anmeldeliste</h3>
                <span className="text-xs bg-primary/10 text-primary font-semibold px-2 py-0.5 rounded-full">
                  <IconUsers size={12} className="inline mr-1" />
                  {selectedSkaters.length} Skater ausgewählt
                </span>
              </div>

              {selectedSkaters.length === 0 ? (
                <div className="rounded-xl border border-dashed bg-muted/20 p-8 text-center">
                  <IconUsers size={28} className="mx-auto mb-2 text-muted-foreground opacity-40" />
                  <p className="text-sm text-muted-foreground">
                    Klicke auf Skater links, um sie zur Anmeldeliste hinzuzufügen.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                  {selectedSkaters.map(entry => {
                    const fullName = `${entry.skater.fields.skater_vorname ?? ''} ${entry.skater.fields.skater_nachname ?? ''}`.trim();
                    return (
                      <div
                        key={entry.skater.record_id}
                        className="flex items-center gap-2 p-3 rounded-xl border bg-card overflow-hidden"
                      >
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-xs font-bold text-primary">
                          {(entry.skater.fields.skater_vorname?.[0] ?? '?').toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{fullName || '(kein Name)'}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-muted-foreground shrink-0">T-Shirt:</span>
                            <select
                              value={entry.tshirt}
                              onChange={e => handleUpdateTshirt(entry.skater.record_id, e.target.value)}
                              className="text-xs border rounded px-1.5 py-0.5 bg-background flex-1 min-w-0"
                            >
                              {TSHIRT_SIZES.map(sz => (
                                <option key={sz.key} value={sz.key}>{sz.label}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <button
                          onClick={() => handleRemoveSkater(entry.skater.record_id)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0"
                          aria-label="Entfernen"
                        >
                          <IconX size={15} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {submitError && (
            <div className="rounded-xl bg-destructive/10 border border-destructive/30 p-3 text-sm text-destructive">
              {submitError}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <Button variant="outline" onClick={() => setStep(1)} disabled={submitting} className="gap-1.5">
              <IconArrowLeft size={16} />
              Zurück
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={selectedSkaters.length === 0 || submitting}
              className="gap-1.5"
            >
              {submitting ? (
                <>Anmeldungen werden erstellt...</>
              ) : (
                <>
                  Anmeldungen erstellen
                  <IconArrowRight size={16} />
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Step 4: Bestätigung */}
      {step === 3 && (
        <div className="space-y-6">
          <div className="rounded-2xl border bg-card overflow-hidden">
            {/* Success header */}
            <div className="bg-primary/10 p-6 flex flex-col items-center text-center gap-3">
              <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center">
                <IconCheck size={28} className="text-primary-foreground" stroke={2.5} />
              </div>
              <div>
                <h2 className="text-xl font-bold">Anmeldungen erfolgreich!</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {successCount} Anmeldung{successCount !== 1 ? 'en' : ''} wurde{successCount !== 1 ? 'n' : ''} erstellt.
                </p>
              </div>
            </div>

            {/* Summary */}
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground mb-1">Event</p>
                  <p className="font-semibold text-sm truncate">
                    {selectedEvent?.fields.event_name ?? '–'}
                  </p>
                  {selectedEvent?.fields.event_datum && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatDate(selectedEvent.fields.event_datum)}
                    </p>
                  )}
                </div>
                <div className="rounded-xl bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground mb-1">Kategorie</p>
                  <p className="font-semibold text-sm truncate">
                    {selectedKategorie?.fields.kategorie_name ?? '–'}
                  </p>
                  {selectedKategorie?.fields.disziplin && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {selectedKategorie.fields.disziplin.label}
                      {selectedKategorie.fields.niveau ? ` · ${selectedKategorie.fields.niveau.label}` : ''}
                    </p>
                  )}
                </div>
              </div>

              {/* Registered skaters */}
              <div>
                <p className="text-sm font-medium mb-2">Angemeldete Skater ({successCount})</p>
                <div className="space-y-1.5">
                  {selectedSkaters.map(entry => {
                    const fullName = `${entry.skater.fields.skater_vorname ?? ''} ${entry.skater.fields.skater_nachname ?? ''}`.trim();
                    const failed = failedSkaters.includes(fullName);
                    return (
                      <div
                        key={entry.skater.record_id}
                        className={`flex items-center gap-2 text-sm p-2 rounded-lg ${
                          failed ? 'bg-destructive/10 text-destructive' : 'bg-muted/30'
                        }`}
                      >
                        {failed ? (
                          <IconX size={14} className="shrink-0" />
                        ) : (
                          <IconCheck size={14} className="text-primary shrink-0" stroke={2.5} />
                        )}
                        <span className="truncate">{fullName || '(kein Name)'}</span>
                        <span className="text-xs text-muted-foreground ml-auto shrink-0">
                          T-Shirt: {TSHIRT_SIZES.find(s => s.key === entry.tshirt)?.label ?? entry.tshirt.toUpperCase()}
                        </span>
                        {failed && <span className="text-xs shrink-0">Fehlgeschlagen</span>}
                      </div>
                    );
                  })}
                </div>
              </div>

              {failedSkaters.length > 0 && (
                <div className="rounded-xl bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">
                  {failedSkaters.length} Anmeldung{failedSkaters.length !== 1 ? 'en sind' : ' ist'} fehlgeschlagen.
                  Bitte versuche es für diese Skater erneut.
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Button onClick={handleReset} variant="outline" className="gap-1.5 flex-1 sm:flex-none">
              <IconPlus size={16} />
              Weitere Anmeldungen
            </Button>
            <a href="#/anmeldungen" className="flex-1 sm:flex-none">
              <Button variant="outline" className="w-full gap-1.5">
                <IconUsers size={16} />
                Anmeldungen ansehen
              </Button>
            </a>
            <a href="#/" className="flex-1 sm:flex-none">
              <Button className="w-full gap-1.5">
                Zum Dashboard
              </Button>
            </a>
          </div>
        </div>
      )}
    </IntentWizardShell>
  );
}
