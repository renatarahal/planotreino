import sharp from 'sharp'
import { readFileSync } from 'fs'

const svg = readFileSync('public/icon-192.svg')

for (const size of [192, 512]) {
  await sharp(svg).resize(size, size).png().toFile(`public/icon-${size}.png`)
  console.log(`✓ icon-${size}.png`)
}

// Ícone quadrado sem cantos arredondados para iOS
const svgQuadrado = svg.toString().replace('rx="40"', 'rx="0"')
await sharp(Buffer.from(svgQuadrado)).resize(180, 180).png().toFile('public/apple-touch-icon.png')
console.log('✓ apple-touch-icon.png')
