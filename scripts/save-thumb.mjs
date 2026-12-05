#!/usr/bin/env node
/** Decode base64 JPEG from stdin or argv file → output path */
import fs from 'fs';

const out = process.argv[2];
const b64Path = process.argv[3];
if (!out || !b64Path) {
  console.error('Usage: node save-thumb.mjs <out.jpg> <b64.txt>');
  process.exit(1);
}
const raw = fs.readFileSync(b64Path, 'utf8').trim();
const b64 = raw.includes(',') ? raw.split(',')[1] : raw;
fs.writeFileSync(out, Buffer.from(b64, 'base64'));
const st = fs.statSync(out);
console.log(JSON.stringify({ out, bytes: st.size }));
