/**
 * Layoutprüfung im echten Browser (Google Chrome muss installiert sein).
 *   npm run test:layout                     baut die App und prüft sie lokal
 *   node tests/layout.mjs <Adresse>         prüft eine laufende Fassung, z. B. die veröffentlichte
 *   BILDER=<Ordner> npm run test:layout     legt zusätzlich Bildschirmfotos ab
 */
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const FORMATE = [[320, 568], [360, 640], [375, 667], [375, 812], [390, 844], [393, 852], [412, 915], [430, 932]]
const ARTEN = [['hell', 1], ['dunkel', 1], ['groß', 1.5]]
const BILDER = process.env.BILDER

let gut = 0
const fehler = []
const ok = (name, bedingung, mehr = '') => (bedingung ? gut++ : fehler.push(`${name} ${mehr}`))

const tag = (zurueck) => {
  const d = new Date()
  d.setDate(d.getDate() - zurueck)
  return d.toLocaleDateString('sv')
}
const dosis = (mg, zurueck) => ({ wirkstoff: 'tirzepatid', mg, datum: tag(zurueck) })
const alle = (schwere) => ({ sodbrennen: { haeufigkeit: 2, schwere, beeintraechtigung: 1 }, bauchschmerzen: { haeufigkeit: 2, schwere, beeintraechtigung: 1 } })
const eintrag = (id, zurueck, stufe, regel, mehr = {}) => ({
  id, datum: tag(zurueck), beschwerden: alle(stufe === 2 ? 3 : 1), warnzeichen: { W1: regel === 'W1', W2: false }, dosis: dosis(5, 40), tageSeitErhoehung: 40 - zurueck, stufe, regel, ...mehr,
})
const daten = (eintraege, mehr = {}, einst = {}) => ({
  schema: 1,
  einstellungen: { vorname: 'Alex', praxisName: '', praxisTelefon: '', terminportal: '', videosprechstunde: '', erinnerungTag: new Date().getDay(), erinnerungZeit: '18:00', ...einst },
  dosen: [dosis(2.5, 90), dosis(5, 40)],
  eintraege,
  ...mehr,
})
const PRAXIS = { praxisName: 'Praxis Dr. Muster', praxisTelefon: '06131 123456' }
const DREI = [eintrag('1', 20, 1, null), eintrag('2', 12, 2, 'B1', { nachgetragenAm: tag(2) }), eintrag('3', 8, 3, 'W1')]

const SEITEN = [
  ['Einrichtung', null, ''],
  ['Start leer', daten([]), 'start'],
  ['Start fällig', daten(DREI.slice(0, 2)), 'start'],
  ['Start gesenkt', daten(DREI.slice(0, 2), { dosen: [dosis(5, 60), dosis(7.5, 40), dosis(5, 10)] }), 'start'],
  ['Start langer Name', daten(DREI.slice(0, 2), {}, { vorname: 'Maximiliane-Alexandra Theodora' }), 'start'],
  ['Start Warnkarte', daten(DREI, {}, PRAXIS), 'start'],
  ['Eintrag', daten(DREI), 'eintrag'],
  ['Stufe 1', daten(DREI), 'ergebnis/1'],
  ['Stufe 2', daten(DREI), 'ergebnis/2'],
  ['Stufe 3', daten(DREI), 'ergebnis/3'],
  ['Stufe 3 mit Praxis', daten(DREI, {}, PRAXIS), 'ergebnis/3'],
  ['Dosis', daten(DREI), 'dosis'],
  ['Verlauf', daten([...DREI.map((e) => ({ ...e, fall: 'F2' }))], { beispiel: true }), 'verlauf'],
  ['Bericht', daten(DREI, {}, PRAXIS), 'bericht'],
  ['Einstellungen', daten(DREI, {}, PRAXIS), 'einstellungen'],
]

/** Misst im Browser: Breite, abgeschnittene Texte, Überlappungen und die sichtbare Unterkante */
const messen = () => {
  const sichtbar = (e) => e.getClientRects().length > 0 && !e.closest('.nur-vorlesen, .startbild, svg')
  const name = (e) => `<${e.tagName.toLowerCase()} ${e.className}> ${e.textContent.trim().slice(0, 30)}`
  const raus = []
  const klein = []
  for (const e of document.querySelectorAll('body *')) {
    if (!sichtbar(e)) continue
    const r = e.getBoundingClientRect()
    if (r.right > innerWidth + 1 || r.left < -1) raus.push(name(e))
    // Text, der breiter ist als sein Kasten. Ausgenommen: Verbindungslinie der Dosisstufen, größere Tippflächen
    if (e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1 && !e.matches('input, .icon-knopf, .quelle-link, .strecke li')) raus.push(`zu breit ${name(e)}`)
    if (e.matches('button:not(.quelle-link), a.knopf, nav a') && r.height < 47.5) klein.push(name(e))
  }
  const text = (e) => {
    const g = document.createRange()
    g.selectNodeContents(e)
    return [...g.getClientRects()]
  }
  const figur = document.querySelector('.begleiter svg')?.getBoundingClientRect()
  const ueber = figur && [...document.querySelectorAll('.kopf h1, .kopf p')].flatMap(text).some((t) => t.right > figur.left && t.left < figur.right && t.bottom > figur.top && t.top < figur.bottom)
  // Nachbarn in der Hauptspalte dürfen sich nicht überdecken
  const kinder = [...document.querySelectorAll('main > *, .kontakte > *, .strecken-karte > *')].filter(sichtbar)
  const stapel = kinder.filter((k, i) => kinder[i - 1]?.parentElement === k.parentElement && k.getBoundingClientRect().top < kinder[i - 1].getBoundingClientRect().bottom - 1)
  const nav = document.querySelector('nav')?.getBoundingClientRect().top ?? innerHeight
  const unten = (suche) => [...document.querySelectorAll('a, button')].filter((e) => suche.some((s) => e.textContent.includes(s)) && sichtbar(e)).map((e) => Math.round(e.getBoundingClientRect().bottom))
  return {
    breite: document.documentElement.scrollWidth, raus, klein, ueber, stapel: stapel.map(name), nav,
    karteUnterFigur: !figur || figur.bottom <= (document.querySelector('.strecken-karte')?.getBoundingClientRect().top ?? Infinity) + 1,
    notruf: unten(['112 anrufen', '116117 anrufen', 'Praxisnummer hinterlegen', 'Praxis Dr. Muster anrufen']),
    start: unten(['Mir geht’s gut', 'Beschwerden eintragen']),
  }
}

async function pruefeFormat(browser, url, [b, h]) {
  await Promise.all(
    ARTEN.map(async ([art, faktor]) => {
      const kontext = await browser.newContext({ viewport: { width: b, height: h }, colorScheme: art === 'dunkel' ? 'dark' : 'light', reducedMotion: 'reduce', serviceWorkers: 'block', hasTouch: true, isMobile: true })
      const p = await kontext.newPage()
      await p.goto(url)
      for (const [name, inhalt, ziel] of SEITEN) {
        const wo = `${b}x${h} ${art} ${name}:`
        await p.evaluate(([d, z]) => {
          localStorage.clear()
          if (d) localStorage['stay-on-track'] = JSON.stringify(d)
          history.replaceState(null, '', `#/${z}`)
        }, [inhalt, ziel])
        await p.reload()
        await p.locator('main h1').first().waitFor()
        if (faktor > 1) await p.evaluate((f) => (document.documentElement.style.fontSize = `${17 * f}px`), faktor)
        await p.evaluate(() => {
          for (const d of document.querySelectorAll('details')) if (!location.hash.includes('ergebnis/3')) d.open = true
          scrollTo(0, 0)
        })
        const m = await p.evaluate(messen)
        ok(`${wo} waagrechtes Scrollen`, m.breite <= b, m.breite)
        ok(`${wo} abgeschnitten`, m.raus.length === 0, m.raus.slice(0, 3).join(' | '))
        ok(`${wo} Tippflächen ab 48 px`, m.klein.length === 0, m.klein.join(' | '))
        ok(`${wo} Überlappung`, !m.ueber && m.stapel.length === 0 && m.karteUnterFigur, m.stapel.join(' | '))
        if (name.startsWith('Stufe 3') && faktor === 1) ok(`${wo} alle Kontaktwege ohne Scrollen`, m.notruf.length === 3 && Math.max(...m.notruf) <= m.nav, `${m.notruf} / ${m.nav}`)
        if (/^Start (leer|fällig|gesenkt)/.test(name) && faktor === 1) ok(`${wo} beide Knöpfe ohne Scrollen`, m.start.length === 2 && Math.max(...m.start) <= m.nav, `${m.start} / ${m.nav}`)
        if (BILDER) {
          await p.waitForTimeout(faktor === 1 ? 0 : 50)
          await p.evaluate(() => document.querySelector('.startbild')?.remove())
          await p.screenshot({ path: `${BILDER}/${b}-${art}-${name.replaceAll(' ', '_')}.png` })
        }
      }
      await kontext.close()
    }),
  )
}

/** Klickt die neuen Abläufe einmal durch */
async function pruefeAblaeufe(browser, url) {
  const kontext = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block', locale: 'de-DE' })
  const p = await kontext.newPage()
  p.setDefaultTimeout(8000)
  const fremd = []
  const konsole = []
  p.on('request', (r) => !r.url().startsWith(new URL(url).origin) && !/^(data|blob):/.test(r.url()) && fremd.push(r.url()))
  p.on('pageerror', (e) => konsole.push(String(e)))
  const knopf = (name) => p.getByRole('button', { name, exact: true })
  const lade = async (d, ziel = 'start') => {
    await p.evaluate(([d, z]) => {
      localStorage.clear()
      localStorage['stay-on-track'] = JSON.stringify(d)
      history.replaceState(null, '', `#/${z}`)
    }, [d, ziel])
    await p.reload()
    await p.locator('main h1').first().waitFor()
  }
  const gespeichert = () => p.evaluate(() => JSON.parse(localStorage['stay-on-track']))
  const sieht = (text) => p.getByText(text).first().waitFor().then(() => true, () => false)
  await p.goto(url)

  // Beispielverlauf
  await lade(daten([]))
  await knopf('Beispielverlauf ansehen').click()
  ok('Beispiel: Rückfrage', await sieht('Beispiel Tirzepatid laden?'))
  await knopf('Laden').click()
  ok('Beispiel: geladen', await sieht('Beispieldaten, frei erfunden'))
  ok('Beispiel: Hinweis weg', (await knopf('Beispielverlauf ansehen').count()) === 0)
  ok('Beispiel: kein Feld mehr offen', (await p.locator('dialog[open]').count()) === 0)
  await p.goto(`${url}#/verlauf`)
  ok('Beispiel: Fall F4', await sieht('Fall F4'))

  // Nachtragen mit Warnzeichen
  await lade(daten([eintrag('1', 12, 1, null), eintrag('2', 1, 1, null)]), 'eintrag')
  const feld = p.getByLabel('Für welchen Tag?')
  ok('Tag: Standard heute', (await feld.inputValue()) === tag(0))
  ok('Tag: Grenzen', (await feld.getAttribute('min')) === tag(14) && (await feld.getAttribute('max')) === tag(0))
  await p.getByRole('button', { name: 'Übelkeit' }).click()
  for (const falsch of [tag(15), tag(-1), '']) {
    await feld.fill(falsch)
    ok(`Tag: ${falsch || 'leer'} gesperrt`, (await sieht('Bitte wähle einen Tag vom')) && (await knopf('Weiter').isDisabled()))
  }
  await feld.fill(tag(5))
  const kurz = `${tag(5).slice(8)}.${tag(5).slice(5, 7)}.`
  ok('Text: Zeitraum', await sieht(`in den sieben Tagen bis zum ${kurz}?`))
  if (BILDER) await p.screenshot({ path: `${BILDER}/ablauf-nachtragen.png` })
  await knopf('Weiter').click()
  await p.reload()
  ok('Entwurf: Tag bleibt erhalten', await sieht(`In den sieben Tagen bis zum ${kurz}`))
  for (const antwort of ['selten', 'leicht', 'ein wenig']) {
    await p.getByRole('button', { name: antwort, exact: true }).click()
    await p.waitForTimeout(500)
  }
  await knopf('Weiter').click()
  ok('Warnfrage: Zeitraum', await sieht(`In den sieben Tagen bis zum ${kurz}`))
  await knopf('Ja').click()
  await knopf('Weiter').click()
  await p.getByText('Hast du starke Bauchschmerzen').waitFor()
  await knopf('Nein').click()
  await knopf('Ergebnis anzeigen').click()
  ok('Nachtrag: Stufe 3', await sieht('Stufe 3 von 3'))
  ok('Nachtrag: Notruf', await p.getByRole('link', { name: '112 anrufen' }).isVisible())
  const d = await gespeichert()
  ok('Nachtrag: Reihenfolge und Stufen', d.eintraege.map((e) => `${e.datum} ${e.stufe}`).join() === [`${tag(12)} 1`, `${tag(5)} 3`, `${tag(1)} 1`].join())
  await p.goto(`${url}#/start`)
  ok('Nachtrag: Warnkarte auf Start', await sieht('Ich habe das abklären lassen'))
  await p.goto(`${url}#/verlauf`)
  ok('Nachtrag: Verlauf', await sieht('nachgetragen am'))
  await p.goto(`${url}#/bericht`)
  ok('Nachtrag: Bericht', await sieht('nachgetragen am'))

  // Dosis rückwirkend
  await lade(daten([eintrag('1', 12, 1, null), eintrag('2', 1, 2, 'B1')]), 'dosis')
  await p.getByText('7,5 mg', { exact: true }).click()
  await p.getByLabel('Datum der Änderung').fill(tag(41))
  await knopf('Speichern').click()
  ok('Dosis: nicht vor der vorherigen', await sieht('Bitte gib ein Datum ab dem'))
  await p.getByLabel('Datum der Änderung').fill(tag(-1))
  await knopf('Speichern').click()
  ok('Dosis: nicht in der Zukunft', await sieht('nicht in der Zukunft'))
  await p.getByLabel('Datum der Änderung').fill(tag(6))
  await knopf('Speichern').click()
  await sieht('Neue Dosis gespeichert')
  const n = (await gespeichert()).eintraege
  ok('Dosis: Tage neu, Stufe bleibt', n.map((e) => `${e.tageSeitErhoehung}/${e.stufe}/${e.dosis.mg}`).join() === '28/1/5,5/2/7.5', JSON.stringify(n.map((e) => [e.tageSeitErhoehung, e.stufe])))

  // Systemleisten
  const farben = () => p.evaluate(() => [...document.querySelectorAll('meta[name=theme-color]')].map((m) => m.content).join())
  ok('Leisten: automatisch', (await farben()) === '#F5F8FA,#0E1620', await farben())
  await lade(daten([], {}, { darstellung: 'dunkel' }))
  ok('Leisten: fest dunkel', (await farben()) === '#0E1620,#0E1620', await farben())
  const manifest = await p.evaluate(async () => (await fetch(document.querySelector('link[rel=manifest]').href)).json())
  ok('Leisten: Manifest nicht türkis', manifest.theme_color === '#F5F8FA' && manifest.background_color === '#F5F8FA')
  ok('Keine fremden Aufrufe', fremd.length === 0, fremd.join())
  ok('Keine Fehler in der Konsole', konsole.length === 0, konsole.join())
  await kontext.close()
}

const server = process.argv[2] ? null : await preview({ preview: { port: 4199, strictPort: true }, logLevel: 'error' })
const url = process.argv[2] ?? 'http://localhost:4199/'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  // Je drei Formate gleichzeitig, das schont den Rechner
  const offen = [...FORMATE]
  const arbeite = async () => {
    for (let f; (f = offen.shift()); ) await pruefeFormat(browser, url, f)
  }
  await Promise.all([pruefeAblaeufe(browser, url).catch((e) => ok('Abläufe', false, String(e).slice(0, 400))), arbeite(), arbeite(), arbeite()])
} finally {
  await browser.close()
  await server?.close()
}
for (const f of fehler) console.log('FEHLER', f)
console.log(`Layout: ${gut} bestanden, ${fehler.length} Fehler`)
process.exit(fehler.length ? 1 : 0)
