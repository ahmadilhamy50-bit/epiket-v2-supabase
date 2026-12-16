import fs from 'fs';
import path from 'path';

const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });

const svgLogo = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0e7490" />
      <stop offset="100%" stop-color="#0c4a6e" />
    </linearGradient>
    <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="100%" stop-color="#e0f2fe" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bgGrad)" />
  <rect x="20" y="20" width="472" height="472" rx="96" fill="none" stroke="#38bdf8" stroke-opacity="0.35" stroke-width="4" />
  <path d="M256 88 L392 142 V252 C392 338 334 406 256 434 C178 406 120 338 120 252 V142 L256 88 Z" fill="url(#shieldGrad)" />
  <path d="M198 258 L238 298 L318 214" fill="none" stroke="#0e7490" stroke-width="28" stroke-linecap="round" stroke-linejoin="round" />
  <circle cx="256" cy="146" r="12" fill="#f59e0b" />
</svg>`;

fs.writeFileSync(path.join(publicDir, 'icon.svg'), svgLogo);
console.log('public/icon.svg berhasil dibuat!');