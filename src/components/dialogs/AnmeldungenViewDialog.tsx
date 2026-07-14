import type { Anmeldungen, Veranstaltungen, Skater, Kategorien } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { IconPencil } from '@tabler/icons-react';

interface AnmeldungenViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: Anmeldungen | null;
  onEdit: (record: Anmeldungen) => void;
  veranstaltungenList: Veranstaltungen[];
  skaterList: Skater[];
  kategorienList: Kategorien[];
}

export function AnmeldungenViewDialog({ open, onClose, record, onEdit, veranstaltungenList, skaterList, kategorienList }: AnmeldungenViewDialogProps) {
  function getVeranstaltungenDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return veranstaltungenList.find(r => r.record_id === id)?.fields.event_name ?? '—';
  }

  function getSkaterDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return skaterList.find(r => r.record_id === id)?.fields.skater_vorname ?? '—';
  }

  function getKategorienDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return kategorienList.find(r => r.record_id === id)?.fields.kategorie_name ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Anmeldungen anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Veranstaltung</Label>
            <p className="text-sm">{getVeranstaltungenDisplayName(record.fields.anmeldung_event)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Skater</Label>
            <p className="text-sm">{getSkaterDisplayName(record.fields.anmeldung_skater)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Wettkampfkategorie</Label>
            <p className="text-sm">{getKategorienDisplayName(record.fields.anmeldung_kategorie)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">T-Shirt-Größe</Label>
            <Badge variant="secondary">{record.fields.tshirt_groesse?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Notfallkontakt Name</Label>
            <p className="text-sm">{record.fields.notfallkontakt_name ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Notfallkontakt Telefon</Label>
            <p className="text-sm">{record.fields.notfallkontakt_telefon ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Anmerkungen</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.anmerkungen ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Ich akzeptiere die Teilnahmebedingungen</Label>
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
              record.fields.agb_akzeptiert ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
            }`}>
              {record.fields.agb_akzeptiert ? 'Ja' : 'Nein'}
            </span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}