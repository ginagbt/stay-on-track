export type WirkstoffId = 'tirzepatid' | 'semaglutid'
export type BeschwerdeId = 'uebelkeit' | 'erbrechen' | 'durchfall' | 'verstopfung' | 'sodbrennen' | 'bauchschmerzen'
export type WarnzeichenId = 'W1' | 'W2'
export type Stufe = 1 | 2 | 3

/** Datum ohne Uhrzeit, Format JJJJ-MM-TT */
export type Datum = string

/** Alle Werte 0 bis 4, Reihenfolge wie in regelwerk.json */
export interface Bewertung {
  haeufigkeit: number
  schwere: number
  beeintraechtigung: number
}

export type Beschwerden = Partial<Record<BeschwerdeId, Bewertung>>
export type Warnzeichen = Record<WarnzeichenId, boolean>

export interface Dosis {
  wirkstoff: WirkstoffId
  mg: number
  datum: Datum
}

export interface Eintrag {
  id: string
  datum: Datum
  beschwerden: Beschwerden
  warnzeichen: Warnzeichen
  /** Stand zum Zeitpunkt des Eintrags, damit alte Ergebnisse gleich bleiben */
  dosis: Dosis
  tageSeitErhoehung: number
  stufe: Stufe
  regel: string | null
  /** Nur nach Stufe 3: Tag, an dem die Person die ärztliche Abklärung bestätigt hat. Die Stufe bleibt gleich. */
  abgeklaertAm?: Datum
  /** Freie Notiz für Verlauf und Bericht. Fließt nie in die Einordnung ein. */
  sonstiges?: string
  /** Nur bei nachgetragenen Einträgen: Tag der Eingabe. Fehlt sonst und bei älteren Daten. */
  nachgetragenAm?: Datum
  /** Nur in den Beispieldaten: Bezeichnung des Fallbeispiels, z. B. "F2" */
  fall?: string
}

/** Beispielanbieter, eigener Link oder gar kein Knopf */
export type Buchungswahl = 'anbieter' | 'eigen' | 'aus'

export type Darstellung = 'auto' | 'hell' | 'dunkel'

export interface Einstellungen {
  /** Freiwillig */
  vorname?: string
  /** Freiwillig, fehlt bei älteren Daten */
  praxisName?: string
  praxisTelefon: string
  terminportal: string
  videosprechstunde: string
  /** Fehlt bei älteren Daten, siehe buchungswahl() */
  terminportalWahl?: Buchungswahl
  videosprechstundeWahl?: Buchungswahl
  /** 0 = Sonntag ... 6 = Samstag */
  erinnerungTag: number
  erinnerungZeit: string
  /** Fehlt bei älteren Daten, dann gilt die Einstellung des Handys */
  darstellung?: Darstellung
  /** Begleitfigur auf dem Startbildschirm. Fehlt bei älteren Daten, dann an */
  begleiter?: boolean
}

export interface AppDaten {
  schema: 1
  /** Erfundene Daten zum Vorführen */
  beispiel?: true
  einstellungen: Einstellungen
  /** Älteste zuerst, die letzte ist die aktuelle Dosis */
  dosen: Dosis[]
  /** Älteste zuerst */
  eintraege: Eintrag[]
}
