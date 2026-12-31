// Genera public/og.png (1200x630): imagen Open Graph por defecto de Sello Libre.
// Uso: node scripts/build-og.mjs
// Fondo y formas en SVG; textos con Bebas Neue y Space Grotesk (OFL), que se descargan una vez
// de google/fonts a un directorio temporal. Sharp compone todo en un PNG.
import sharp from 'sharp'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const W = 1200
const H = 630
const ACCENT = '#ff6b35'
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'og.png')

const FONTS = {
  'BebasNeue.ttf': 'https://raw.githubusercontent.com/google/fonts/main/ofl/bebasneue/BebasNeue-Regular.ttf',
  'SpaceGrotesk.ttf': 'https://raw.githubusercontent.com/google/fonts/main/ofl/spacegrotesk/SpaceGrotesk%5Bwght%5D.ttf',
}
const fontDir = join(tmpdir(), 'sello-libre-fonts')
mkdirSync(fontDir, { recursive: true })
for (const [name, url] of Object.entries(FONTS)) {
  const file = join(fontDir, name)
  if (existsSync(file)) continue
  const res = await fetch(url)
  if (!res.ok) throw new Error(`No se pudo descargar ${name}: ${res.status}`)
  writeFileSync(file, Buffer.from(await res.arrayBuffer()))
}

// Barras de ecualizador (alusión al audio) a la derecha
const heights = [90, 170, 120, 250, 190, 310, 220, 150, 280, 200, 120, 170]
const bars = heights
  .map((h, i) => {
    const x = 700 + i * 41
    const fill = i === 5 ? ACCENT : '#262626'
    return `<rect x="${x}" y="${470 - h}" width="26" height="${h}" fill="${fill}"/>`
  })
  .join('')

const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="${W}" height="${H}" fill="#000"/>
  ${bars}
  <rect x="0" y="0" width="${W}" height="16" fill="${ACCENT}"/>
  <rect x="64" y="470" width="${W - 128}" height="2" fill="#fff"/>
  <rect x="64" y="64" width="72" height="72" fill="${ACCENT}"/>
  <circle cx="100" cy="100" r="22" fill="#000"/>
  <circle cx="100" cy="100" r="7" fill="${ACCENT}"/>
</svg>`)

const text = (markup, font, fontfile, width) =>
  sharp({ text: { text: markup, font, fontfile: join(fontDir, fontfile), rgba: true, dpi: 72, width } })
    .png()
    .toBuffer()

const title = await text('<span foreground="#ffffff">SELLO LIBRE</span>', 'Bebas Neue 210', 'BebasNeue.ttf', 800)
const tagline = await text(
  `<span foreground="#ffffff">Música libre, catálogo abierto</span>`,
  'Space Grotesk 38',
  'SpaceGrotesk.ttf',
  760,
)
const footer = await text(
  `<span foreground="${ACCENT}">CREATIVE COMMONS · NETLABEL</span>`,
  'Space Grotesk Bold 26',
  'SpaceGrotesk.ttf',
  760,
)

await sharp(bg)
  .composite([
    { input: title, left: 60, top: 190 },
    { input: tagline, left: 64, top: 500 },
    { input: footer, left: 64, top: 556 },
  ])
  .png({ compressionLevel: 9, palette: true })
  .toFile(out)

console.log(`OK ${out}`)
