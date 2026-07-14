import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichVeranstaltungen, enrichAnmeldungen } from '@/lib/enrich';
import type { EnrichedVeranstaltungen, EnrichedAnmeldungen } from '@/types/enriched';
import type { Veranstaltungen, Anmeldungen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { IconAlertCircle, IconTool, IconRefresh, IconCheck, IconPlus, IconPencil, IconTrash, IconUsers, IconCalendar, IconMapPin, IconChevronRight, IconUserPlus, IconTrophy, IconBuildingSkyscraper } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { VeranstaltungenDialog } from '@/components/dialogs/VeranstaltungenDialog';
import { AnmeldungenDialog } from '@/components/dialogs/AnmeldungenDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';

const APPGROUP_ID = '6a560c60e025e4940f5edcd6';
const REPAIR_ENDPOINT = '/claude/build/repair';

export default function DashboardOverview() {
  const {
    kategorien, veranstaltungen, skater, anmeldungen,
    kategorienMap, veranstaltungenMap, skaterMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedVeranstaltungen = enrichVeranstaltungen(veranstaltungen, { kategorienMap });
  const enrichedAnmeldungen = enrichAnmeldungen(anmeldungen, { veranstaltungenMap, skaterMap, kategorienMap });

  // State — ALL hooks before any early returns
  const [selectedEvent, setSelectedEvent] = useState<EnrichedVeranstaltungen | null>(null);
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [editEvent, setEditEvent] = useState<EnrichedVeranstaltungen | null>(null);
  const [deleteEvent, setDeleteEvent] = useState<EnrichedVeranstaltungen | null>(null);
  const [anmeldungDialogOpen, setAnmeldungDialogOpen] = useState(false);
  const [editAnmeldung, setEditAnmeldung] = useState<EnrichedAnmeldungen | null>(null);
  const [deleteAnmeldung, setDeleteAnmeldung] = useState<EnrichedAnmeldungen | null>(null);
  const [filter, setFilter] = useState<'alle' | 'zukuenftig' | 'vergangen'>('zukuenftig');

  const today = useMemo(() => new Date(), []);

  const sortedEvents = useMemo(() => {
    return [...enrichedVeranstaltungen].sort((a, b) => {
      const da = a.fields.event_datum ?? '';
      const db = b.fields.event_datum ?? '';
      return da.localeCompare(db);
    });
  }, [enrichedVeranstaltungen]);

  const filteredEvents = useMemo(() => {
    return sortedEvents.filter(ev => {
      const d = ev.fields.event_datum;
      if (!d) return filter === 'alle';
      const evDate = new Date(d);
      if (filter === 'zukuenftig') return evDate >= today;
      if (filter === 'vergangen') return evDate < today;
      return true;
    });
  }, [sortedEvents, filter, today]);

  const anmeldungenFuerEvent = useMemo(() => {
    if (!selectedEvent) return [];
    return enrichedAnmeldungen.filter(a => {
      const id = extractRecordId(a.fields.anmeldung_event);
      return id === selectedEvent.record_id;
    });
  }, [enrichedAnmeldungen, selectedEvent]);

  const upcomingCount = useMemo(() =>
    enrichedVeranstaltungen.filter(ev => ev.fields.event_datum && new Date(ev.fields.event_datum) >= today).length,
    [enrichedVeranstaltungen, today]
  );

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const handleDeleteEvent = async () => {
    if (!deleteEvent) return;
    await LivingAppsService.deleteVeranstaltungenEntry(deleteEvent.record_id);
    if (selectedEvent?.record_id === deleteEvent.record_id) setSelectedEvent(null);
    setDeleteEvent(null);
    fetchAll();
  };

  const handleDeleteAnmeldung = async () => {
    if (!deleteAnmeldung) return;
    await LivingAppsService.deleteAnmeldungenEntry(deleteAnmeldung.record_id);
    setDeleteAnmeldung(null);
    fetchAll();
  };

  const getCapacityColor = (current: number, max: number | undefined) => {
    if (!max) return 'text-muted-foreground';
    const pct = current / max;
    if (pct >= 1) return 'text-red-500';
    if (pct >= 0.8) return 'text-amber-500';
    return 'text-green-600';
  };

  return (
    <div className="space-y-6">
      {/* Intent Workflows */}
      <div>
        <a
          href="#/intents/skater-anmelden"
          className="flex items-center gap-4 bg-card border border-border border-l-4 border-l-primary rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow no-underline"
        >
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <IconUserPlus size={20} className="text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-foreground text-sm">Skater für Event anmelden</p>
            <p className="text-xs text-muted-foreground mt-0.5 truncate">Mehrere Skater gleichzeitig für ein Event und eine Kategorie registrieren</p>
          </div>
          <IconChevronRight size={18} className="text-muted-foreground shrink-0" />
        </a>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Events gesamt"
          value={String(veranstaltungen.length)}
          description="Alle Veranstaltungen"
          icon={<IconCalendar size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Kommende Events"
          value={String(upcomingCount)}
          description="Ab heute"
          icon={<IconTrophy size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Skater"
          value={String(skater.length)}
          description="Registriert"
          icon={<IconUsers size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Anmeldungen"
          value={String(anmeldungen.length)}
          description="Gesamtanmeldungen"
          icon={<IconUserPlus size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Main workspace: Event list + Detail panel */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Event List */}
        <div className="lg:col-span-2 bg-card border border-border rounded-2xl overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border flex-wrap gap-2">
            <h2 className="font-semibold text-base text-foreground">Veranstaltungen</h2>
            <Button size="sm" onClick={() => { setEditEvent(null); setEventDialogOpen(true); }}>
              <IconPlus size={14} className="shrink-0 mr-1" />
              <span className="hidden sm:inline">Neu</span>
            </Button>
          </div>

          {/* Filter tabs */}
          <div className="flex gap-1 px-3 pt-3 pb-1">
            {(['zukuenftig', 'alle', 'vergangen'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  filter === f
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-accent'
                }`}
              >
                {f === 'zukuenftig' ? 'Kommende' : f === 'vergangen' ? 'Vergangene' : 'Alle'}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-border">
            {filteredEvents.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 gap-2">
                <IconCalendar size={36} stroke={1.5} className="text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Keine Events gefunden</p>
                <Button variant="outline" size="sm" onClick={() => { setEditEvent(null); setEventDialogOpen(true); }}>
                  <IconPlus size={14} className="mr-1" />Event anlegen
                </Button>
              </div>
            )}
            {filteredEvents.map(ev => {
              const anmCount = enrichedAnmeldungen.filter(a => extractRecordId(a.fields.anmeldung_event) === ev.record_id).length;
              const isSelected = selectedEvent?.record_id === ev.record_id;
              const isPast = ev.fields.event_datum && new Date(ev.fields.event_datum) < today;
              return (
                <button
                  key={ev.record_id}
                  onClick={() => setSelectedEvent(isSelected ? null : ev)}
                  className={`w-full text-left px-4 py-3 transition-colors ${
                    isSelected ? 'bg-primary/8' : 'hover:bg-muted/50'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className={`mt-0.5 w-2 h-2 rounded-full shrink-0 mt-2 ${isPast ? 'bg-muted-foreground' : 'bg-primary'}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <span className="font-medium text-sm truncate text-foreground">{ev.fields.event_name ?? 'Unbenannt'}</span>
                        <IconChevronRight size={14} className={`shrink-0 text-muted-foreground transition-transform ${isSelected ? 'rotate-90' : ''}`} />
                      </div>
                      <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                        {ev.fields.event_datum && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <IconCalendar size={11} className="shrink-0" />
                            {formatDate(ev.fields.event_datum)}
                          </span>
                        )}
                        {ev.fields.stadt && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                            <IconMapPin size={11} className="shrink-0" />
                            <span className="truncate">{ev.fields.stadt}</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className={`text-xs font-medium ${getCapacityColor(anmCount, ev.fields.max_teilnehmer)}`}>
                          {anmCount}{ev.fields.max_teilnehmer ? ` / ${ev.fields.max_teilnehmer}` : ''} Anm.
                        </span>
                        {ev.event_kategorienName && (
                          <Badge variant="secondary" className="text-xs py-0 h-4">{ev.event_kategorienName}</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Detail Panel */}
        <div className="lg:col-span-3 bg-card border border-border rounded-2xl overflow-hidden flex flex-col">
          {!selectedEvent ? (
            <div className="flex flex-col items-center justify-center h-full py-16 gap-3">
              <IconBuildingSkyscraper size={48} stroke={1.5} className="text-muted-foreground" />
              <p className="text-sm text-muted-foreground text-center max-w-xs">
                Wähle ein Event aus der Liste, um Details und Anmeldungen zu sehen.
              </p>
            </div>
          ) : (
            <>
              {/* Event header */}
              <div className="px-5 py-4 border-b border-border">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <h3 className="font-bold text-lg text-foreground truncate">{selectedEvent.fields.event_name ?? 'Unbenannt'}</h3>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                      {selectedEvent.fields.event_datum && (
                        <span className="text-sm text-muted-foreground flex items-center gap-1">
                          <IconCalendar size={13} className="shrink-0" />
                          {formatDate(selectedEvent.fields.event_datum)}
                          {selectedEvent.fields.event_ende && ` – ${formatDate(selectedEvent.fields.event_ende)}`}
                        </span>
                      )}
                      {(selectedEvent.fields.strasse || selectedEvent.fields.stadt) && (
                        <span className="text-sm text-muted-foreground flex items-center gap-1 truncate">
                          <IconMapPin size={13} className="shrink-0" />
                          <span className="truncate">
                            {[selectedEvent.fields.strasse, selectedEvent.fields.hausnummer, selectedEvent.fields.plz, selectedEvent.fields.stadt].filter(Boolean).join(' ')}
                          </span>
                        </span>
                      )}
                    </div>
                    {selectedEvent.event_kategorienName && (
                      <Badge variant="outline" className="mt-2 text-xs">{selectedEvent.event_kategorienName}</Badge>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => { setEditEvent(selectedEvent); setEventDialogOpen(true); }}
                    >
                      <IconPencil size={14} className="shrink-0" />
                      <span className="hidden sm:inline ml-1">Bearbeiten</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeleteEvent(selectedEvent)}
                    >
                      <IconTrash size={14} className="shrink-0" />
                    </Button>
                  </div>
                </div>

                {selectedEvent.fields.event_beschreibung && (
                  <p className="mt-3 text-sm text-muted-foreground line-clamp-2">{selectedEvent.fields.event_beschreibung}</p>
                )}

                {/* Capacity bar */}
                {selectedEvent.fields.max_teilnehmer && selectedEvent.fields.max_teilnehmer > 0 && (
                  <div className="mt-3">
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>Kapazität</span>
                      <span className={getCapacityColor(anmeldungenFuerEvent.length, selectedEvent.fields.max_teilnehmer)}>
                        {anmeldungenFuerEvent.length} / {selectedEvent.fields.max_teilnehmer}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          anmeldungenFuerEvent.length >= selectedEvent.fields.max_teilnehmer
                            ? 'bg-red-500'
                            : anmeldungenFuerEvent.length / selectedEvent.fields.max_teilnehmer >= 0.8
                            ? 'bg-amber-500'
                            : 'bg-primary'
                        }`}
                        style={{ width: `${Math.min(100, (anmeldungenFuerEvent.length / selectedEvent.fields.max_teilnehmer) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Anmeldungen list */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-border">
                <h4 className="font-semibold text-sm text-foreground flex items-center gap-2">
                  <IconUsers size={15} className="shrink-0" />
                  Anmeldungen ({anmeldungenFuerEvent.length})
                </h4>
                <Button
                  size="sm"
                  onClick={() => { setEditAnmeldung(null); setAnmeldungDialogOpen(true); }}
                >
                  <IconUserPlus size={14} className="shrink-0 mr-1" />
                  <span className="hidden sm:inline">Anmelden</span>
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-border">
                {anmeldungenFuerEvent.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-10 gap-2">
                    <IconUsers size={32} stroke={1.5} className="text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Noch keine Anmeldungen</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => { setEditAnmeldung(null); setAnmeldungDialogOpen(true); }}
                    >
                      <IconUserPlus size={14} className="mr-1" />Ersten Skater anmelden
                    </Button>
                  </div>
                )}
                {anmeldungenFuerEvent.map(anm => {
                  const skaterRecord = skaterMap.get(extractRecordId(anm.fields.anmeldung_skater) ?? '');
                  const skaterName = skaterRecord
                    ? `${skaterRecord.fields.skater_vorname ?? ''} ${skaterRecord.fields.skater_nachname ?? ''}`.trim()
                    : anm.anmeldung_skaterName || 'Unbekannt';
                  const niveau = skaterRecord?.fields.niveau_skater?.label;

                  return (
                    <div key={anm.record_id} className="flex items-center gap-3 px-5 py-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <span className="text-xs font-bold text-primary">
                          {skaterName.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() || '?'}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-medium text-foreground truncate">{skaterName}</span>
                          {niveau && (
                            <Badge variant="secondary" className="text-xs py-0 h-4 shrink-0">{niveau}</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          {anm.anmeldung_kategorieName && (
                            <span className="text-xs text-muted-foreground truncate">{anm.anmeldung_kategorieName}</span>
                          )}
                          {anm.fields.tshirt_groesse?.label && (
                            <span className="text-xs text-muted-foreground">T-Shirt: {anm.fields.tshirt_groesse.label}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={() => { setEditAnmeldung(anm); setAnmeldungDialogOpen(true); }}
                        >
                          <IconPencil size={14} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                          onClick={() => setDeleteAnmeldung(anm)}
                        >
                          <IconTrash size={14} />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Dialogs */}
      <VeranstaltungenDialog
        open={eventDialogOpen}
        onClose={() => { setEventDialogOpen(false); setEditEvent(null); }}
        onSubmit={async (fields: Veranstaltungen['fields']) => {
          if (editEvent) {
            await LivingAppsService.updateVeranstaltungenEntry(editEvent.record_id, fields);
          } else {
            await LivingAppsService.createVeranstaltungenEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editEvent?.fields}
        kategorienList={kategorien}
        enablePhotoScan={AI_PHOTO_SCAN['Veranstaltungen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Veranstaltungen']}
      />

      <AnmeldungenDialog
        open={anmeldungDialogOpen}
        onClose={() => { setAnmeldungDialogOpen(false); setEditAnmeldung(null); }}
        onSubmit={async (fields: Anmeldungen['fields']) => {
          if (editAnmeldung) {
            await LivingAppsService.updateAnmeldungenEntry(editAnmeldung.record_id, fields);
          } else {
            const eventUrl = selectedEvent
              ? createRecordUrl(APP_IDS.VERANSTALTUNGEN, selectedEvent.record_id)
              : undefined;
            await LivingAppsService.createAnmeldungenEntry({
              ...fields,
              anmeldung_event: eventUrl,
            });
          }
          fetchAll();
        }}
        defaultValues={editAnmeldung
          ? editAnmeldung.fields
          : selectedEvent
          ? { anmeldung_event: createRecordUrl(APP_IDS.VERANSTALTUNGEN, selectedEvent.record_id) }
          : undefined
        }
        veranstaltungenList={veranstaltungen}
        skaterList={skater}
        kategorienList={kategorien}
        enablePhotoScan={AI_PHOTO_SCAN['Anmeldungen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Anmeldungen']}
      />

      <ConfirmDialog
        open={!!deleteEvent}
        title="Event löschen"
        description={`"${deleteEvent?.fields.event_name ?? 'Dieses Event'}" wirklich löschen? Alle zugehörigen Anmeldungen bleiben erhalten.`}
        onConfirm={handleDeleteEvent}
        onClose={() => setDeleteEvent(null)}
      />

      <ConfirmDialog
        open={!!deleteAnmeldung}
        title="Anmeldung löschen"
        description={`Anmeldung von "${deleteAnmeldung?.anmeldung_skaterName || 'diesem Skater'}" wirklich löschen?`}
        onConfirm={handleDeleteAnmeldung}
        onClose={() => setDeleteAnmeldung(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <Skeleton className="lg:col-span-2 h-96 rounded-2xl" />
        <Skeleton className="lg:col-span-3 h-96 rounded-2xl" />
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte laden Sie die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktieren Sie den Support.</p>}
    </div>
  );
}
