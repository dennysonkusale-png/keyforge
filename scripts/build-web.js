#!/usr/bin/env node
/**
 * Builds www/ — the folder Capacitor copies into the native Android and iOS shells.
 * The web app itself stays a single file at the repo root; this only collects
 * the files the native shells need.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'www');

const FILES = ['index.html', 'manifest.webmanifest', 'sw.js'];
const DIRS = ['icons'];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

let copied = 0;
for (const file of FILES) {
  const from = path.join(root, file);
  if (!fs.existsSync(from)) throw new Error('Missing required file: ' + file);
  fs.copyFileSync(from, path.join(out, file));
  copied++;
}

for (const dir of DIRS) {
  const from = path.join(root, dir);
  const to = path.join(out, dir);
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from)) {
    fs.copyFileSync(path.join(from, entry), path.join(to, entry));
    copied++;
  }
}

const kb = (p) => (fs.statSync(p).size / 1024).toFixed(1);
console.log('www/ built — ' + copied + ' files, index.html ' + kb(path.join(out, 'index.html')) + ' KB');
