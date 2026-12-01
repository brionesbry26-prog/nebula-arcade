// Copies the web game into www/ for the Android app (Capacitor). Run: node scripts/build-web.js
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'www');
const FILES = fs.readdirSync(ROOT).filter((f) => /\.(html|css|js)$/.test(f));
const DIRS = ['arcade', 'games'];
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
for (const f of FILES) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
for (const d of DIRS) fs.cpSync(path.join(ROOT, d), path.join(OUT, d), { recursive: true });
console.log(`www/ ready: ${FILES.length} files + ${DIRS.join(', ')}`);
