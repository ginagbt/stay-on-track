// Erzeugt die App-Symbole ohne Zusatzpakete: node scripts/icons.mjs
import { writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

const GRUND = [255, 255, 255]
const TUERKIS = [11, 138, 143]
// Eine Strecke mit einem Punkt, Anteile der Kantenlänge
const LINIE = { von: 0.2, bis: 0.8, y: 0.5, halbeDicke: 0.032 }
const PUNKT = { x: 0.6, y: 0.5, radius: 0.13 }

function abstand(x, y) {
  const linie = Math.hypot(x - Math.max(LINIE.von, Math.min(LINIE.bis, x)), y - LINIE.y) - LINIE.halbeDicke
  return Math.min(linie, Math.hypot(x - PUNKT.x, y - PUNKT.y) - PUNKT.radius)
}
function block(typ, daten) {
  const inhalt = Buffer.concat([Buffer.from(typ), daten])
  const laenge = Buffer.alloc(4), summe = Buffer.alloc(4)
  laenge.writeUInt32BE(daten.length)
  summe.writeUInt32BE(crc32(inhalt))
  return Buffer.concat([laenge, inhalt, summe])
}
for (const n of [180, 192, 512]) {
  const roh = Buffer.alloc(n * (n * 3 + 1))
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const anteil = Math.max(0, Math.min(1, 0.5 - abstand((i + 0.5) / n, (j + 0.5) / n) * n))
      GRUND.forEach((g, k) => (roh[j * (n * 3 + 1) + 1 + i * 3 + k] = Math.round(g + (TUERKIS[k] - g) * anteil)))
    }
  const kopf = Buffer.alloc(13)
  kopf.writeUInt32BE(n, 0)
  kopf.writeUInt32BE(n, 4)
  kopf.set([8, 2, 0, 0, 0], 8)
  writeFileSync(
    new URL(`../public/icon-${n}.png`, import.meta.url),
    Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), block('IHDR', kopf), block('IDAT', deflateSync(roh)), block('IEND', Buffer.alloc(0))]),
  )
}
