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

Prüft die Fallbeispiele F1 bis F4, die Regeln B1 bis B4, die Berechnung der Tage und die Ausgabe je Stufe.

## Regeln und Texte ändern

Regeln, Schwellen, Hinweise und Quellen stehen in [`src/rules/regelwerk.json`](src/rules/regelwerk.json). Die Regeln werden von oben nach unten geprüft, die erste zutreffende bestimmt die Stufe. Nach jeder Änderung `npm test` ausführen. Gespeicherte Einträge behalten ihre damalige Stufe.

## Auf GitHub Pages bereitstellen

1. Auf GitHub ein leeres Repository anlegen und dieses Projekt hochladen (Zweig `main`).
2. Im Repository unter **Settings → Pages → Source** die Option **GitHub Actions** wählen.
3. Unter **Actions** den Ablauf „Bereitstellen“ starten. Danach läuft er bei jedem Hochladen auf `main`.

Die Seite ist dann öffentlich erreichbar. Eingaben bleiben trotzdem auf dem jeweiligen Gerät.

## Daten

Alle Eingaben liegen nur im Browserspeicher des Geräts (localStorage). Es gibt keinen eigenen Server, keine Konten und kein Tracking. „Alle Daten löschen“ steht unter Einstellungen. Der Bericht verlässt das Gerät nur, wenn die Person ihn selbst teilt.

## Festlegungen und offene Punkte

- **B2:** greift, wenn die Schwere höher ist als im direkt vorherigen Eintrag und die Beschwerde in beiden Einträgen vorkommt.
- **Häufigkeit:** wird erfasst, beeinflusst die Stufe aber nicht. Beispiel: „fast ständiges“ Erbrechen mit Schwere „mäßig“ ergibt in den ersten 28 Tagen Stufe 1, wenn keine andere Regel greift. Fachlich zu klären.
- **Erinnerung:** Wochentag und Uhrzeit sind einstellbar, die App zeigt fällige Eingaben unter „Heute“ an. Benachrichtigungen fehlen noch.
- **Dosis:** Senkung der Dosis und Wechsel des Wirkstoffs werden nicht als eigenes Ereignis erfasst.
