import { Component, type ReactNode } from 'react'

/** Letztes Netz: Statt eines weißen Bildschirms erscheint eine verständliche Meldung, bewusst ohne Einordnung */
export class Fehlergrenze extends Component<{ children: ReactNode }, { fehler: boolean }> {
  state = { fehler: false }
  static getDerivedStateFromError = () => ({ fehler: true })

  render() {
    if (!this.state.fehler) return this.props.children
    return (
      <main>
        <h1>Das hat nicht geklappt</h1>
        <p role="alert">Die App kann diese Seite gerade nicht anzeigen. Deine gespeicherten Einträge sind noch auf diesem Gerät.</p>
        <button
          type="button"
          className="haupt"
          onClick={() => {
            location.hash = '/start'
            location.reload()
          }}
        >
          Neu laden
        </button>
      </main>
    )
  }
}
