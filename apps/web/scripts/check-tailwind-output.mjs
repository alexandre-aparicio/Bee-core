#!/usr/bin/env node
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = 'dist';
const cssFiles = [];
async function walk(directory) {
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (entry.isFile() && entry.name.endsWith('.css')) cssFiles.push(path);
  }
}
await walk(root);
if (!cssFiles.length) {
  console.error('Tailwind check failed: no production CSS files found under dist/. Run npm run build first.');
  process.exit(1);
}
const bundles = await Promise.all(cssFiles.map(path => readFile(path, 'utf8')));
const css = bundles.join('\n');
const required = [
  ['prefixed flex utility', /\.tw\\:flex(?:\{|,)/],
  ['prefixed grid utility', /\.tw\\:grid(?:\{|,)/],
  ['responsive grid utility', /\.tw\\:md\\:grid-cols-2(?:\{|,)/],
  ['Bee semantic surface utility', /\.tw\\:bg-bee-surface(?:\{|,)/],
  ['Bee semantic text utility', /\.tw\\:text-bee-text(?:\{|,)/],
  ['Bee semantic border utility', /\.tw\\:border-bee-border(?:\{|,)/]
];
const missing = required.filter(([, pattern]) => !pattern.test(css)).map(([label]) => label);
const preflightSignatures = [
  /\*,::before,::after\s*\{[^}]*box-sizing:border-box[^}]*border-width:0/,
  /::before,::after\s*\{--tw-content:""/
];
const preflightFound = preflightSignatures.some(pattern => pattern.test(css));
if (missing.length || preflightFound) {
  if (missing.length) console.error('Missing generated utilities: ' + missing.join(', '));
  if (preflightFound) console.error('Tailwind Preflight/reset signature detected in production CSS.');
  process.exit(1);
}
console.log('Tailwind production CSS verified: ' + cssFiles.length + ' stylesheet(s), prefixed responsive utilities and Bee semantic tokens present; Preflight absent.');
