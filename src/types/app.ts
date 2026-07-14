// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Kategorien {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kategorie_name?: string;
    disziplin?: LookupValue;
    niveau?: LookupValue;
    altersgruppe?: LookupValue;
    beschreibung?: string;
  };
}

export interface Veranstaltungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    event_name?: string;
    event_datum?: string; // Format: YYYY-MM-DD oder ISO String
    event_ende?: string; // Format: YYYY-MM-DD oder ISO String
    strasse?: string;
    hausnummer?: string;
    plz?: string;
    stadt?: string;
    geo_ort?: GeoLocation; // { lat, long, info }
    org_vorname?: string;
    org_nachname?: string;
    org_email?: string;
    org_telefon?: string;
    max_teilnehmer?: number;
    event_beschreibung?: string;
    event_bild?: string;
    event_website?: string;
    event_kategorien?: string; // applookup -> URL zu 'Kategorien' Record
  };
}

export interface Skater {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    skater_vorname?: string;
    skater_nachname?: string;
    geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    skater_email?: string;
    skater_telefon?: string;
    niveau_skater?: LookupValue;
    stance?: LookupValue;
    lieblingsspot?: LookupValue;
    social_media?: string;
    skater_foto?: string;
  };
}

export interface Anmeldungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    anmeldung_event?: string; // applookup -> URL zu 'Veranstaltungen' Record
    anmeldung_skater?: string; // applookup -> URL zu 'Skater' Record
    anmeldung_kategorie?: string; // applookup -> URL zu 'Kategorien' Record
    tshirt_groesse?: LookupValue;
    notfallkontakt_name?: string;
    notfallkontakt_telefon?: string;
    anmerkungen?: string;
    agb_akzeptiert?: boolean;
  };
}

export const APP_IDS = {
  KATEGORIEN: '6a560c3aaa1cf905f69938aa',
  VERANSTALTUNGEN: '6a560c4542bed8711a3638b1',
  SKATER: '6a560c460faa24816a60e8c2',
  ANMELDUNGEN: '6a560c474ec37ccb740cc860',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'kategorien': {
    disziplin: [{ key: "street", label: "Street" }, { key: "park", label: "Park" }, { key: "vert", label: "Vert" }, { key: "bowl", label: "Bowl" }, { key: "freestyle", label: "Freestyle" }],
    niveau: [{ key: "beginner", label: "Beginner" }, { key: "amateur", label: "Amateur" }, { key: "pro", label: "Pro" }],
    altersgruppe: [{ key: "u14", label: "Unter 14 Jahre" }, { key: "u18", label: "14–17 Jahre" }, { key: "u30", label: "18–29 Jahre" }, { key: "masters", label: "30+ Jahre" }, { key: "open", label: "Offen" }],
  },
  'skater': {
    niveau_skater: [{ key: "beginner", label: "Beginner" }, { key: "amateur", label: "Amateur" }, { key: "pro", label: "Pro" }],
    stance: [{ key: "regular", label: "Regular" }, { key: "goofy", label: "Goofy" }],
    lieblingsspot: [{ key: "street", label: "Street" }, { key: "park", label: "Park" }, { key: "vert", label: "Vert" }, { key: "bowl", label: "Bowl" }, { key: "freestyle", label: "Freestyle" }],
  },
  'anmeldungen': {
    tshirt_groesse: [{ key: "xs", label: "XS" }, { key: "s", label: "S" }, { key: "m", label: "M" }, { key: "l", label: "L" }, { key: "xl", label: "XL" }, { key: "xxl", label: "XXL" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'kategorien': {
    'kategorie_name': 'string/text',
    'disziplin': 'lookup/select',
    'niveau': 'lookup/radio',
    'altersgruppe': 'lookup/select',
    'beschreibung': 'string/textarea',
  },
  'veranstaltungen': {
    'event_name': 'string/text',
    'event_datum': 'date/datetimeminute',
    'event_ende': 'date/datetimeminute',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'plz': 'string/text',
    'stadt': 'string/text',
    'geo_ort': 'geo',
    'org_vorname': 'string/text',
    'org_nachname': 'string/text',
    'org_email': 'string/email',
    'org_telefon': 'string/tel',
    'max_teilnehmer': 'number',
    'event_beschreibung': 'string/textarea',
    'event_bild': 'file',
    'event_website': 'string/url',
    'event_kategorien': 'applookup/select',
  },
  'skater': {
    'skater_vorname': 'string/text',
    'skater_nachname': 'string/text',
    'geburtsdatum': 'date/date',
    'skater_email': 'string/email',
    'skater_telefon': 'string/tel',
    'niveau_skater': 'lookup/radio',
    'stance': 'lookup/radio',
    'lieblingsspot': 'lookup/select',
    'social_media': 'string/text',
    'skater_foto': 'file',
  },
  'anmeldungen': {
    'anmeldung_event': 'applookup/select',
    'anmeldung_skater': 'applookup/select',
    'anmeldung_kategorie': 'applookup/select',
    'tshirt_groesse': 'lookup/radio',
    'notfallkontakt_name': 'string/text',
    'notfallkontakt_telefon': 'string/tel',
    'anmerkungen': 'string/textarea',
    'agb_akzeptiert': 'bool',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateKategorien = StripLookup<Kategorien['fields']>;
export type CreateVeranstaltungen = StripLookup<Veranstaltungen['fields']>;
export type CreateSkater = StripLookup<Skater['fields']>;
export type CreateAnmeldungen = StripLookup<Anmeldungen['fields']>;