// Erzeugt die App-Symbole ohne Zusatzpakete: node scripts/icons.mjs
import { writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

const GRUND = [23, 92, 85]
const HELL = [255, 255, 255]
// Eine Wegstrecke aus drei Punkten [x, y, Radius], Anteile der Kantenlänge
const PUNKTE = [[0.29, 0.66, 0.06], [0.48, 0.5, 0.08], [0.69, 0.33, 0.105]]

function abstandZurLinie(x, y) {
  const [ax, ay] = PUNKTE[0], [bx, by] = PUNKTE[2]
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))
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
      const x = (i + 0.5) / n, y = (j + 0.5) / n
      const d = Math.min(abstandZurLinie(x, y) - 0.018, ...PUNKTE.map(([px, py, r]) => Math.hypot(x - px, y - py) - r))
      const anteil = Math.max(0, Math.min(1, 0.5 - d * n))
      GRUND.forEach((g, k) => (roh[j * (n * 3 + 1) + 1 + i * 3 + k] = Math.round(g + (HELL[k] - g) * anteil)))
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
