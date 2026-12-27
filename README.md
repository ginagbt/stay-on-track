# Stay on Track

App-Prototyp für eine Masterarbeit (Design Science Research). Die App hilft Erwachsenen in der frühen Phase einer GLP-1-Therapie, Magen-Darm-Beschwerden einzutragen. Sie ordnet die Beschwerden in drei Stufen ein und gibt eine Handlungsorientierung.

**Forschungsprototyp: Bitte nur mit erfundenen Daten nutzen.** Die App ersetzt keine ärztliche Beratung, stellt keine Diagnose und empfiehlt keine Dosis.

## Starten

Voraussetzung: Node.js (LTS). Im Projektordner:

```bash
npm install     # einmalig: Bausteine herunterladen
npm run dev     # App starten, dann die angezeigte Adresse im Browser öffnen
```

Beenden mit `Strg + C`. Installation und Offline-Nutzung funktionieren nur in der fertigen Fassung:

```bash
npm run build
npm run preview
```

## Testen

```bash
npm test
```

Prüft die Fallbeispiele F1 bis F4, die Regeln B1 bis B4, die Berechnung der Tage, die Ausgabe je Stufe, den Vergleich mit dem letzten Eintrag, den Tipp für dich, die bisherigen Dosisstufen, die Warnkarte mit Bestätigung, den PDF-Bericht, die Begleitfigur, das Laden älterer Daten und die Beispieldaten.

## Vorführen

Unter **Einstellungen → Vorführung** gibt es zwei erfundene Verläufe: „Beispiel Tirzepatid“ über 17 Wochen mit F1 und F4, „Beispiel Semaglutid“ über 20 Wochen mit F2, F3a und F3b. Die Dosis steigt darin nicht in festem Takt, sondern erst, wenn die Beschwerden abgeklungen sind. Nach stärkeren Beschwerden dauert es länger. Der Wirkstoff wechselt nicht. Eine Praxisnummer ist nicht hinterlegt. Die Stufen berechnet dabei das Regelwerk. Die eigenen Daten liegen so lange auf dem Gerät bereit und kommen mit „Beispieldaten entfernen“ zurück.

## Regeln und Texte ändern

Regeln, Schwellen, Hinweise und Quellen stehen in [`src/rules/regelwerk.json`](src/rules/regelwerk.json). Jeder Tipp hat dort Text und eigene Quelle. Die Regeln werden von oben nach unten geprüft, die erste zutreffende bestimmt die Stufe. Nach jeder Änderung `npm test` ausführen. Gespeicherte Einträge behalten ihre damalige Stufe, außer ihre Antworten verlangen nach den aktuellen Regeln eine höhere.

## Auf GitHub Pages bereitstellen

1. Auf GitHub ein leeres Repository anlegen und dieses Projekt hochladen (Zweig `main`).
2. Im Repository unter **Settings → Pages → Source** die Option **GitHub Actions** wählen.
3. Unter **Actions** den Ablauf „Bereitstellen“ starten. Danach läuft er bei jedem Hochladen auf `main`.

Die Seite ist dann öffentlich erreichbar. Eingaben bleiben trotzdem auf dem jeweiligen Gerät.

Nach jedem Hochladen übernimmt die App die neue Fassung beim nächsten Öffnen oder Neuladen von selbst. Ist die App schon länger offen, erscheint „Neue Version verfügbar – tippen zum Aktualisieren“. Während eines Eintrags passiert nichts davon. Die Einträge bleiben erhalten. Die Versionsnummer steht in `package.json`.

## Daten

Alle Eingaben liegen nur im Browserspeicher des Geräts (localStorage). Es gibt keinen eigenen Server, keine Konten und kein Tracking. „Alle Daten löschen“ steht unter Einstellungen. Der Bericht verlässt das Gerät nur, wenn die Person ihn selbst teilt.

## Gestaltungsentscheidungen

- **Eine Frage pro Bildschirm** in Eintrag und Einrichtung, mit Schrittzahl und Fortschrittsbalken. Skalenfragen gehen nach dem Antippen von selbst weiter. Die Warnfragen brauchen eine Bestätigung, weil sie über Stufe 3 entscheiden.
- **Ampel:** Im Ergebnis stehen Farbe, Symbol und Wort. Kleine Farbkreise haben kein Symbol, das Wort steht daneben oder in der Legende. In der Kachel „Letzter Eintrag“ steht nur die Farbe, Vorleseprogramme nennen das Wort.
- **Stufe 3 bleibt nüchtern:** Aussage und Anrufknöpfe zuerst, keine Tipps, keine Online-Buchung.
- **Eine höhere Dosis ist kein Ziel:** Die App zeigt nur die bisherigen Dosisstufen und die aktuelle, keine kommenden Stufen und keinen Fortschritt. Im Verlauf hat jede Dosisstufe eine Zeile mit einem Farbkreis je Eintrag.
- **Rückmeldung ohne Belohnung:** Der Vergleich mit dem letzten Eintrag ist sachlich, mit Pfeil und Wort. Es gibt kein Lob, keine Punkte und keine Serien.
- **Logo und Begleitfigur** sind als SVG nach eigenen Vorlagen nachgezeichnet. Die Vorlagen gehören nicht zur App. Bildzeichen ist die Figur mit Kalender in einem weißen Kreis auf Türkis (`public/logo.svg`). Es ist App-Symbol und Logo. Beim Öffnen erscheint es mit weißem Schriftzug auf Türkis (`public/startbild.svg`).
- **Begleitfigur:** reine Dekoration, nur auf „Start“. Beim Öffnen winkt sie, danach hält sie den Kalender. Nach jedem Eintrag zeigt sie einmal kurz den Kalender mit Häkchen, unabhängig von Stufe und Beschwerden. Bei reduzierter Bewegung steht sie still in neutraler Pose. In den Einstellungen lässt sie sich ausblenden.
- **Rückfragen** erscheinen als Feld von unten, vor allem vor dem Verwerfen, Löschen und Wechseln des Wirkstoffs.
- **Ein Akzent:** Türkis, dazu Weißraum, Karten mit 16 px Radius, heller und dunkler Modus.
- **Barrierefreiheit:** Tippflächen ab 48 px, Kontraste nach WCAG AA, Beschriftungen für Vorleseprogramme, Schrift wächst mit der Systemschrift (iPhone sowie Chrome auf Android in neueren Fassungen), reduzierte Bewegung wird beachtet.

## Festlegungen und offene Punkte

- **B2:** greift, wenn die Schwere mindestens eine Stufe höher ist als im direkt vorherigen Eintrag und die Beschwerde in beiden Einträgen vorkommt. Eine neu dazugekommene Beschwerde löst B2 nicht aus. Ein eigener Test hält das fest.
- **Dosisstufen:** Tirzepatid 2,5 bis 15 mg, Semaglutid 0,25 bis 2,4 mg und 7,2 mg. Sie stehen im Regelwerk.
- **Häufigkeit:** wird erfasst, beeinflusst die Stufe aber nicht. Beispiel: „fast ständiges“ Erbrechen mit Schwere „mäßig“ ergibt in den ersten 28 Tagen Stufe 1, wenn keine andere Regel greift. Fachlich zu klären.
- **Fälligkeit:** Der Wocheneintrag ist ab dem Wochentag fällig, der in der Erinnerung eingestellt ist. So passen Kalender und App zusammen. Er gilt als erledigt, sobald es seit dem letzten fälligen Tag (dieser eingeschlossen) einen Eintrag gibt. Zusätzliche Einträge verschieben den Rhythmus nicht. Der allererste Eintrag ist sofort fällig.
- **Nach Stufe 3:** „Start“ zeigt ganz oben die Warnkarte, bis ein neuer Eintrag eine andere Stufe ergibt oder die Person bestätigt, dass sie die Beschwerden ärztlich abklären ließ. Wochenstatus, „Mir geht’s gut“ und „Tipp für dich“ entfallen so lange.
- **Abklärung bestätigt:** Das Datum wird am Eintrag gespeichert (`abgeklaertAm`) und steht im Bericht. Die Stufe 3 bleibt unverändert. „Start“ zeigt statt der Warnkarte eine schmale Zeile bis zum nächsten Eintrag. Die Angabe stammt von der Person selbst, die App prüft sie nicht.
- **Bericht:** Die App erzeugt die PDF auf dem Gerät (jsPDF, fest eingebaut, ohne Netz) und öffnet das Teilen-Menü. Geht Teilen nicht, wird die Datei heruntergeladen. Schlägt die PDF fehl, entsteht als Notlösung eine HTML-Datei. „Drucken“ fehlt in der installierten App auf iPhone und iPad, weil print() dort gesperrt ist.
- **Anrede im Bericht:** Mit hinterlegtem Praxisnamen „Liebes Team der …“, sonst „Liebes Praxisteam“. Am Ende steht der Vorname, falls hinterlegt. PDF, Anzeige und Ausdruck sind gleich.
- **Erinnerung:** Die App erzeugt aus Wochentag und Uhrzeit einen wöchentlichen Termin (.ics) für den Handykalender. Sie sendet selbst keine Benachrichtigungen. Nach einer Änderung den Termin neu übernehmen und den alten im Kalender löschen.
- **„Mir geht’s gut diese Woche“:** speichert einen Eintrag ohne Beschwerden mit einem Tipp. Die Warnzeichen W1 und W2 werden dabei nicht abgefragt und gelten als „Nein“.
- **Doctolib und TeleClinic:** sind Beispielanbieter ohne Kooperation und nur verlinkt. Erst beim Antippen öffnet sich ihre Seite. In den Einstellungen lassen sie sich durch einen eigenen Link ersetzen oder ausblenden. Die Knöpfe stehen auf „Start“ in der Kachel „Arzttermin vereinbaren“ und im Ergebnis bei Stufe 2. Solange die Warnkarte steht, heißt die Kachel „Praxis anrufen“ und zeigt nur den Anruf.
- **Vergleich:** Nach Stufe 1 und 2 vergleicht das Ergebnis die Schwere je Beschwerde mit dem direkt vorherigen Eintrag. Ohne vorherigen Eintrag, bei Stufe 3 und wenn beide Einträge keine Beschwerden haben, entfällt die Karte.
- **Satz zum Praxisgespräch:** „Wenn die Beschwerden trotz dieser Maßnahmen anhalten, sprich zeitnah mit deiner Praxis.“ steht bei Stufe 1 mit Beschwerden unter „Weitere Hinweise“. Bei Stufe 2 ist er ausgeblendet, weil dieselbe Aufforderung schon oben im Ergebnis steht.
- **Quellen:** stehen bei Tipps und Hinweisen erst nach dem Antippen von „Quelle“ oder „Quellen“ da.
- **Tipp für dich:** kommt aus den Tipps zu den Beschwerden des letzten Eintrags und wechselt jede Woche. Ohne passende Beschwerde ist er allgemein.
- **Bauchschmerzen:** haben keine eigenen Tipps, sondern einen eigenen Hinweis.
- **Sonstiges:** freiwillige Notiz im Eintrag, höchstens 200 Zeichen. Sie beeinflusst die Einordnung nicht und steht nur in Verlauf und Bericht. Zeichen, die die PDF-Schrift nicht kennt, werden dort vereinfacht oder zu „?“.
- **Farben:** Türkis #0B8A8F ist der einzige kräftige Akzent. Flächen mit weißer Schrift nutzen #0A7F84, weil Weiß auf #0B8A8F nur einen Kontrast von 4,16:1 hat und WCAG AA 4,5:1 verlangt. Kleine türkise Schrift nutzt aus demselben Grund #086A6E.
- **Mehrere Beschwerden:** Hinweise stehen nach Beschwerde gruppiert. Tipps, die sich widersprechen, erscheinen nie gemeinsam (`widersprueche` im Regelwerk). Der Tipp zur Beschwerde geht vor dem allgemeinen. Widersprechen sich zwei Beschwerden, etwa Durchfall und Verstopfung bei Ballaststoffen, entfallen beide Seiten.
- **Quellen der Warnzeichen:** W1 und W2 haben je Wirkstoff eine eigene Quelle (`quelleJeWirkstoff`), jeweils mit Fachinformation und Packungsbeilage. Warnfragen und „Über diese App“ richten sich nach dem eingestellten Wirkstoff, das Ergebnis nach dem Wirkstoff zum Zeitpunkt des Eintrags.
- **Datenverlust:** Die App bittet das Handy ab dem ersten Start, die Daten nicht von selbst zu löschen. Ob es zustimmt, entscheidet das Handy. Offene Fenster gleichen sich ab, unlesbare Daten bleiben als Kopie erhalten. Beim Laden prüft die App jeden Eintrag: Beschädigte Einträge lässt sie weg und sagt das auf dem Bildschirm. Ist eine gespeicherte Stufe unlesbar oder niedriger, als es die Antworten verlangen, bestimmt das Regelwerk sie neu. Das gilt auch für alte Einträge, wenn Regeln später strenger werden. Gegen eine gezielte Veränderung aller Angaben am Gerät schützt das nicht.
- **Angefangener Eintrag:** wird auf dem Gerät gemerkt und am selben Tag fortgesetzt. Danach verfällt er, weil sich die Fragen auf die letzten sieben Tage beziehen.
- **Speicher des Browsers:** Löscht das Handy den Browserspeicher, sind die Einträge trotzdem weg.
- **Eintrag:** Ohne ausgewählte Beschwerde geht es nicht weiter. Eine Woche ohne Beschwerden hält „Mir geht’s gut diese Woche“ fest, sobald der Wocheneintrag fällig ist.
- **Dosis:** Erhöhung und Senkung lassen sich eintragen. Nach einer Senkung zählen die Tage weiter ab der letzten Erhöhung. Das ist bewusst so und fachlich bestätigt: Sonst wäre Regel B3 (Beschwerden mehr als 28 Tage nach der letzten Erhöhung) nach jeder Senkung für vier Wochen ausgesetzt. Ein Wechsel des Wirkstoffs wird nicht als eigenes Ereignis erfasst.
