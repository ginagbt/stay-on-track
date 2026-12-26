import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Dosis } from '../logic/typen'
import { bisherigeStufen, Strecke } from './Strecke'

const d = (mg: number, datum: string, wirkstoff: Dosis['wirkstoff'] = 'tirzepatid'): Dosis => ({ wirkstoff, mg, datum })
const dosen = [d(2.5, '2026-09-01'), d(5, '2026-11-01')]

describe('Bisherige Dosisstufen', () => {
  it('zeigen nur Stufen, die die Person hatte, keine kommenden', () => {
    expect(bisherigeStufen(dosen, 'tirzepatid')).toEqual([2.5, 5])
    const html = renderToStaticMarkup(<Strecke dosen={dosen} wirkstoff="tirzepatid" />)
    expect(html).toContain('2,5 mg, frühere Stufe')
    expect(html).toContain('5 mg, aktuelle Stufe')
    expect(html).not.toMatch(/7,5|10|12,5|15/)
    expect(html).not.toMatch(/erreicht|geschafft|kommend/)
  })
  it('zeigen bei einer einzigen Angabe nur diese Stufe', () => {
    expect(bisherigeStufen([d(7.5, '2026-11-01')], 'tirzepatid')).toEqual([7.5])
  })
  it('trennen die Wirkstoffe', () => {
    expect(bisherigeStufen([...dosen, d(0.25, '2026-12-01', 'semaglutid')], 'semaglutid')).toEqual([0.25])
  })
})
