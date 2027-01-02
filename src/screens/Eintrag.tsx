import { Check, Info } from 'lucide-react'
import { useEffect, useState } from 'react'
import { gehe } from '../App'
import { Ablauf, Antworten, useSchritte } from '../components/Ablauf'
import { Aufklappen, BESCHWERDE_ICONS, Titel } from '../components/Bausteine'
import { Rueckfrage } from '../components/Rueckfrage'
import { meldeEintrag } from '../logic/begleiter'
import { formatDatum, formatKurz, heute } from '../logic/datum'
import { ladeEntwurf, loescheEntwurf, merkeEntwurf } from '../logic/entwurf'
import { dosisAm, fruehesterTag, mitEintrag, mitSonstiges, neuerEintrag, tagErlaubt } from '../logic/eintrag'
import { beschwerdeName, regelQuelle, regelwerk } from '../logic/regelwerk'
import type { AppDaten, BeschwerdeId, Beschwerden, Bewertung, Warnzeichen, WarnzeichenId } from '../logic/typen'

const FRAGEN: { feld: keyof Bewertung; frage: (name: string) => string }[] = [
  { feld: 'haeufigkeit', frage: (name) => `Wie oft hattest du ${name}?` },
  { feld: 'schwere', frage: () => 'Wie stark war es im schlimmsten Moment?' },
  { feld: 'beeintraechtigung', frage: () => 'Wie sehr hat dich das im Alltag beeinträchtigt?' },
]
const SONSTIGES = regelwerk.texte.sonstiges
const JA_NEIN = [
  { wert: true, text: 'Ja' },
  { wert: false, text: 'Nein' },
]

type Schritt = { art: 'auswahl' } | { art: 'sonstiges' } | { art: 'skala'; id: BeschwerdeId; frage: (typeof FRAGEN)[number] } | { art: 'warnzeichen'; id: WarnzeichenId; frage: string }

export function EintragScreen({ daten, sichern }: { daten: AppDaten; sichern: (d: AppDaten) => boolean }) {
  const [entwurf] = useState(ladeEntwurf)
  const [gewaehlt, setGewaehlt] = useState<BeschwerdeId[]>(entwurf?.gewaehlt ?? [])
  const [werte, setWerte] = useState<Partial<Record<BeschwerdeId, Partial<Bewertung>>>>(entwurf?.werte ?? {})
  const [warn, setWarn] = useState<Partial<Warnzeichen>>(entwurf?.warn ?? {})
  const [notiz, setNotiz] = useState(entwurf?.notiz ?? '')
  const stichtag = heute()
  const [tag, setTag] = useState(entwurf?.tag && tagErlaubt(daten.dosen, entwurf.tag, stichtag) ? entwurf.tag : stichtag)
  const [tagFehler, setTagFehler] = useState(false)
  const fruehester = fruehesterTag(daten.dosen, stichtag)
  const tagGut = tagErlaubt(daten.dosen, tag, stichtag)
  const zeitraum = tag === stichtag || !tagGut ? 'in den letzten sieben Tagen' : `in den sieben Tagen bis zum ${formatKurz(tag)}`
  const Zeitraum = zeitraum.replace('in', 'In')
  const [verwerfen, setVerwerfen] = useState(false)

  // Feste Reihenfolge wie im Regelwerk, egal in welcher Reihenfolge angetippt wurde
  const ids = regelwerk.beschwerden.map((b) => b.id).filter((id) => gewaehlt.includes(id))
  const schritte: Schritt[] = [
    { art: 'auswahl' },
    ...ids.flatMap((id) => FRAGEN.map((frage) => ({ art: 'skala' as const, id, frage }))),
    { art: 'sonstiges' },
    ...regelwerk.warnzeichen.map((w) => ({ art: 'warnzeichen' as const, ...w })),
  ]
  // Beim Fortsetzen nie an einer offenen Frage vorbei
  const offen = schritte.findIndex((s) => (s.art === 'skala' && werte[s.id]?.[s.frage.feld] === undefined) || (s.art === 'warnzeichen' && warn[s.id] === undefined))
  const start = entwurf ? Math.min(entwurf.nummer, offen < 0 ? schritte.length - 1 : offen) : 0
  const { nummer, rueckwaerts, weiter, zurueck, antworte } = useSchritte(start)
  const [startNummer] = useState(start)
  useEffect(() => merkeEntwurf({ nummer, gewaehlt, werte, warn, notiz, tag }), [nummer, gewaehlt, werte, warn, notiz, tag])
  const schritt = schritte[nummer]
  const letzter = nummer === schritte.length - 1

  const verlassen = () => (gewaehlt.length > 0 ? setVerwerfen(true) : gehe('start'))

  const verwirf = () => {
    loescheEntwurf()
    gehe('start')
  }

  const speichern = () => {
    const beschwerden = Object.fromEntries(ids.map((id) => [id, werte[id]])) as Beschwerden
    const eintrag = mitSonstiges(neuerEintrag(daten, beschwerden, warn as Warnzeichen, new Date(), tag), notiz)
    if (sichern(mitEintrag(daten, eintrag))) {
      loescheEntwurf()
      meldeEintrag()
      gehe(`ergebnis/${eintrag.id}`, true)
    }
  }

  const Icon = schritt.art === 'skala' ? BESCHWERDE_ICONS[schritt.id] : null
  return (
    <>
      <Ablauf nummer={nummer} gesamt={schritte.length} rueckwaerts={rueckwaerts} zurueck={nummer === 0 ? verlassen : zurueck} schliessen={verlassen}>
        {entwurf && nummer === startNummer && (
          <p className="erfolg" role="status">
            Dein angefangener Eintrag ist wieder da.
          </p>
        )}
        {schritt.art === 'auswahl' && (
          <>
            <Titel>Welche Beschwerden hattest du {zeitraum}?</Titel>
            <label className="tagwahl">
              <span>Für welchen Tag?</span>
              <input
                type="date"
                value={tag}
                min={fruehester}
                max={stichtag}
                aria-invalid={tagFehler && !tagGut}
                aria-describedby={tagFehler && !tagGut ? 'tag-fehler' : undefined}
                onChange={(e) => {
                  setTag(e.target.value)
                  setTagFehler(true)
                }}
              />
            </label>
            {tagFehler && !tagGut && (
              <p className="fehler" id="tag-fehler" role="alert">
                Bitte wähle einen Tag vom {formatDatum(fruehester)} bis heute.
              </p>
            )}
            <p className="neben">Du kannst mehrere Beschwerden antippen.</p>
            <div className="beschwerden">
              {regelwerk.beschwerden.map((b) => {
                const BIcon = BESCHWERDE_ICONS[b.id]
                const an = gewaehlt.includes(b.id)
                return (
                  <button
                    key={b.id}
                    type="button"
                    className="beschwerde"
                    aria-pressed={an}
                    onClick={() => setGewaehlt(an ? gewaehlt.filter((x) => x !== b.id) : [...gewaehlt, b.id])}
                  >
                    <span className="icon-kreis">
                      <BIcon aria-hidden="true" />
                    </span>
                    {b.name}
                    {an && (
                      <span className="haken">
                        <Check aria-hidden="true" />
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
            <div className="fuss">
              <button type="button" className="haupt" disabled={ids.length === 0 || !tagGut} onClick={weiter}>
                Weiter
              </button>
            </div>
          </>
        )}

        {schritt.art === 'skala' && Icon && (
          <>
            <p className="thema">
              <Icon aria-hidden="true" />
              {beschwerdeName(schritt.id)}
            </p>
            <Titel>{schritt.frage.frage(beschwerdeName(schritt.id))}</Titel>
            <p className="neben">{Zeitraum}</p>
            <Antworten
              optionen={regelwerk.skalen[schritt.frage.feld].map((text, wert) => ({ text, wert }))}
              wert={werte[schritt.id]?.[schritt.frage.feld]}
              waehle={(wert) => antworte(() => setWerte({ ...werte, [schritt.id]: { ...werte[schritt.id], [schritt.frage.feld]: wert } }))}
            />
          </>
        )}

        {schritt.art === 'sonstiges' && (
          <>
            <Titel>{SONSTIGES.titel}</Titel>
            <p className="neben" id="sonstiges-laenge">
              Freiwillig, höchstens {SONSTIGES.maxZeichen} Zeichen
            </p>
            <div className="feld">
              <textarea
                rows={4}
                maxLength={SONSTIGES.maxZeichen}
                aria-label={SONSTIGES.titel}
                aria-describedby="sonstiges-laenge sonstiges-hinweis"
                value={notiz}
                onChange={(e) => setNotiz(e.target.value)}
              />
            </div>
            <p className="hinweis" id="sonstiges-hinweis">
              <Info aria-hidden="true" />
              {SONSTIGES.hinweis}
            </p>
            <div className="fuss">
              <button type="button" className="haupt" onClick={weiter}>
                Weiter
              </button>
            </div>
          </>
        )}

        {schritt.art === 'warnzeichen' && (
          <>
            <Titel>{schritt.frage}</Titel>
            {/* Beim Nachtragen geht es um den gewählten Zeitraum, nicht um heute */}
            {tag !== stichtag && <p className="neben">{Zeitraum}</p>}
            <div className="ja-nein">
              <Antworten optionen={JA_NEIN} wert={warn[schritt.id]} waehle={(wert) => setWarn({ ...warn, [schritt.id]: wert })} />
            </div>
            <div className="klein">
              <Aufklappen titel="Quelle">
                <p className="neben">{regelQuelle(schritt.id, dosisAm(daten.dosen, tag).wirkstoff)}</p>
              </Aufklappen>
            </div>
            {/* Hier bewusst mit Bestätigung, weil die Antwort über Stufe 3 entscheidet */}
            <div className="fuss">
              <button type="button" className="haupt" disabled={warn[schritt.id] === undefined} onClick={letzter ? speichern : weiter}>
                {letzter ? 'Ergebnis anzeigen' : 'Weiter'}
              </button>
            </div>
          </>
        )}
      </Ablauf>
      {verwerfen && (
        <Rueckfrage frage="Eintrag verwerfen?" ja="Verwerfen" nein="Weiter ausfüllen" gefahr bestaetigt={verwirf} schliessen={() => setVerwerfen(false)}>
          <p>Deine Angaben werden dann nicht gespeichert.</p>
        </Rueckfrage>
      )}
    </>
  )
}
