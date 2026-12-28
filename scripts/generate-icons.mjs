// Genera los iconos PNG de la PWA a partir de public/icon.svg usando sharp.
// Uso: node scripts/generate-icons.mjs
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const svg = path.join(root, 'public', 'icon.svg');
const outDir = path.join(root, 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

const source = fs.readFileSync(svg);

// Iconos normales (esquinas redondeadas, fondo transparente).
for (const size of [192, 512]) {
  const out = path.join(outDir, `icon-${size}.png`);
  await sharp(source, { density: 384 }).resize(size, size).png().toFile(out);
  console.log('ok', path.relative(root, out));
}

// Icono maskable: fondo de marca a sangre y símbolo dentro de la zona segura (80%).
const maskableSize = 512;
const inner = 400;
const offset = Math.round((maskableSize - inner) / 2);
const foreground = await sharp(source, { density: 384 }).resize(inner, inner).png().toBuffer();
const outMaskable = path.join(outDir, 'icon-maskable-512.png');
await sharp({
  create: {
    width: maskableSize,
    height: maskableSize,
    channels: 4,
    background: { r: 242, g: 89, b: 58, alpha: 1 },
  },
})
  .composite([{ input: foreground, top: offset, left: offset }])
  .png()
  .toFile(outMaskable);
console.log('ok', path.relative(root, outMaskable));

// Apple touch icon (opcional, misma imagen que 192).
fs.copyFileSync(path.join(outDir, 'icon-192.png'), path.join(outDir, 'apple-touch-icon.png'));
console.log('ok', 'public/icons/apple-touch-icon.png');
