import { heute, plusTage, wochentag } from './datum'

const ICS_TAGE = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

/**
 * Wöchentlicher Termin als Kalenderdatei. Ohne Zeitzone, er gilt also immer in der Ortszeit des Handys.
 * Der Titel bleibt neutral, damit im Kalender nichts über die Therapie steht.
 */
export function kalenderdatei(tag: number, zeit: string, jetzt = new Date()): string {
  const [stunde, minute] = zeit.split(':')
  const stichtag = heute(jetzt)
  const vorbei = jetzt.getHours() * 60 + jetzt.getMinutes() >= Number(stunde) * 60 + Number(minute)
  const abstand = (tag - wochentag(stichtag) + 7) % 7
  const start = plusTage(stichtag, abstand === 0 && vorbei ? 7 : abstand).replaceAll('-', '')
  const erstellt = jetzt.toISOString().replace(/[-:]|\.\d+/g, '')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Stay on Track//Wocheneingabe//DE',
    'BEGIN:VEVENT',
    `UID:${jetzt.getTime()}@stay-on-track`,
    `DTSTAMP:${erstellt}`,
    `DTSTART:${start}T${stunde}${minute}00`,
    'DURATION:PT5M',
    `RRULE:FREQ=WEEKLY;BYDAY=${ICS_TAGE[tag]}`,
    'SUMMARY:Wocheneingabe',
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Wocheneingabe',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
