/** Speichert eine Datei auf dem Gerät. Das Betriebssystem bietet danach an, sie zu öffnen. */
export function dateiSpeichern(datei: File) {
  const url = URL.createObjectURL(datei)
  const link = document.createElement('a')
  link.href = url
  link.download = datei.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
