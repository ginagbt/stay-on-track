import { NEUTRAL } from './Begleiter'
import logo from './logo.json'

/** Die Figur in neutraler Pose, ohne Bewegung */
export function Bildzeichen() {
  return (
    <svg className="bildzeichen" viewBox="-5 5 188 230" aria-hidden="true">
      {NEUTRAL}
    </svg>
  )
}

export function LogoMitSchriftzug() {
  return (
    <svg className="logo" viewBox="0 0 770 340" role="img" aria-label="Stay on Track">
      <g transform="translate(6 -4) scale(1.45)">{NEUTRAL}</g>
      <path className="logo-schrift" transform="translate(296 48) scale(.25)" fillRule="evenodd" d={logo.schrift} />
    </svg>
  )
}
