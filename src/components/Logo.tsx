import schriftzug from './logo.json'

/** Dasselbe Bild wie App-Symbol und Startbild: public/logo.svg */
export const Bildzeichen = () => <img className="bildzeichen" src="./logo.svg" alt="" width="80" height="80" />

export function LogoMitSchriftzug() {
  return (
    <div className="logo" role="img" aria-label="Stay on Track">
      <Bildzeichen />
      <svg viewBox="0 0 470 255" aria-hidden="true">
        <path className="logo-schrift" transform="scale(.25)" fillRule="evenodd" d={schriftzug.schrift} />
      </svg>
    </div>
  )
}
