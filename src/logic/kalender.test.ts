import { expect, it } from 'vitest'
import { kalenderdatei } from './kalender'

const freitagAbend = new Date(2026, 11, 25, 20, 0)

it('erstellt einen wöchentlichen Termin mit Erinnerung', () => {
  const ics = kalenderdatei(0, '18:00', freitagAbend)
  expect(ics).toContain('DTSTART:20261227T180000\r\n')
  expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=SU\r\n')
  expect(ics).toContain('BEGIN:VALARM')
  expect(ics).toContain('SUMMARY:Wocheneintrag\r\n')
  expect(ics).not.toContain('Wocheneingabe')
})
it('beginnt nie in der Vergangenheit', () => {
  expect(kalenderdatei(5, '18:00', freitagAbend)).toContain('DTSTART:20270101T180000')
  expect(kalenderdatei(5, '21:30', freitagAbend)).toContain('DTSTART:20261225T213000')
})
it('verrät im Kalender nichts über die Therapie', () => {
  expect(kalenderdatei(0, '18:00', freitagAbend)).not.toMatch(/GLP|Tirzepatid|Semaglutid|Beschwerde|Dosis/i)
})
