import type { EnrichedAnmeldungen, EnrichedVeranstaltungen } from '@/types/enriched';
import type { Anmeldungen, Kategorien, Skater, Veranstaltungen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface VeranstaltungenMaps {
  kategorienMap: Map<string, Kategorien>;
}

export function enrichVeranstaltungen(
  veranstaltungen: Veranstaltungen[],
  maps: VeranstaltungenMaps
): EnrichedVeranstaltungen[] {
  return veranstaltungen.map(r => ({
    ...r,
    event_kategorienName: resolveDisplay(r.fields.event_kategorien, maps.kategorienMap, 'kategorie_name'),
  }));
}

interface AnmeldungenMaps {
  veranstaltungenMap: Map<string, Veranstaltungen>;
  skaterMap: Map<string, Skater>;
  kategorienMap: Map<string, Kategorien>;
}

export function enrichAnmeldungen(
  anmeldungen: Anmeldungen[],
  maps: AnmeldungenMaps
): EnrichedAnmeldungen[] {
  return anmeldungen.map(r => ({
    ...r,
    anmeldung_eventName: resolveDisplay(r.fields.anmeldung_event, maps.veranstaltungenMap, 'event_name'),
    anmeldung_skaterName: resolveDisplay(r.fields.anmeldung_skater, maps.skaterMap, 'skater_vorname'),
    anmeldung_kategorieName: resolveDisplay(r.fields.anmeldung_kategorie, maps.kategorienMap, 'kategorie_name'),
  }));
}
