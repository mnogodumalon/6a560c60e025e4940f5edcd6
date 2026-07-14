import type { Anmeldungen, Veranstaltungen } from './app';

export type EnrichedVeranstaltungen = Veranstaltungen & {
  event_kategorienName: string;
};

export type EnrichedAnmeldungen = Anmeldungen & {
  anmeldung_eventName: string;
  anmeldung_skaterName: string;
  anmeldung_kategorieName: string;
};
