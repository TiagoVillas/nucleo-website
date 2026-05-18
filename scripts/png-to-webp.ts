/**
 * Converte PNGs grandes em /public para .webp.
 * Mantém originais — rode `npm run convert:images -- --delete` para apagar.
 *
 * Uso:
 *   npx tsx scripts/png-to-webp.ts            # lista o que faria
 *   npx tsx scripts/png-to-webp.ts --apply    # converte
 *   npx tsx scripts/png-to-webp.ts --apply --delete  # converte e apaga PNGs
 */

import { readdir, stat, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'

const PUBLIC_DIR = join(process.cwd(), 'public')
const MIN_BYTES = 50 * 1024 // pula assets pequenos (favicon, ícones)
const QUALITY = 82
// Mantém em PNG: scrapers de OG/social ainda preferem PNG/JPG.
const EXCLUDE = new Set(['webshare.png', 'favicon.png'])

async function walk(dir: string): Promise<string[]> {
  const out: string[] = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...(await walk(full)))
    else if (entry.isFile() && /\.png$/i.test(entry.name)) out.push(full)
  }
  return out
}

async function main() {
  const apply = process.argv.includes('--apply')
  const del = process.argv.includes('--delete')
  const pngs = await walk(PUBLIC_DIR)

  let totalBefore = 0
  let totalAfter = 0

  for (const png of pngs) {
    const base = png.split('/').pop()!
    if (EXCLUDE.has(base)) continue
    const st = await stat(png)
    if (st.size < MIN_BYTES) continue
    const webp = png.replace(/\.png$/i, '.webp')
    totalBefore += st.size

    if (!apply) {
      console.log(`would convert: ${png.replace(PUBLIC_DIR, 'public')} (${(st.size / 1024).toFixed(1)} KB)`)
      continue
    }

    await sharp(png).webp({ quality: QUALITY }).toFile(webp)
    const newSize = (await stat(webp)).size
    totalAfter += newSize
    const saved = (((st.size - newSize) / st.size) * 100).toFixed(1)
    console.log(
      `converted: ${png.replace(PUBLIC_DIR, 'public')} → .webp (${(st.size / 1024).toFixed(1)} KB → ${(newSize / 1024).toFixed(1)} KB, -${saved}%)`
    )
    if (del) await unlink(png)
  }

  if (apply) {
    console.log(`\ntotal: ${(totalBefore / 1024).toFixed(1)} KB → ${(totalAfter / 1024).toFixed(1)} KB`)
  } else {
    console.log('\n(dry-run — passe --apply para converter)')
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
