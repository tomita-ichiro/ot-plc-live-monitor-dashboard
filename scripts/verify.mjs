import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const errors = [];

function check(cond, msg) {
  if (!cond) errors.push(msg);
}

const requiredFiles = [
  'site/index.html',
  'site/.nojekyll',
  'server.js',
  'start-dashboard.bat',
  'nodered/Build_Website_Status.js',
  'nodered/OT_Website_Bridge_Import.json',
  'README.md',
  'LICENSE',
];

for (const rel of requiredFiles) {
  check(fs.existsSync(path.join(root, rel)), `Missing required file: ${rel}`);
}

const html = fs.readFileSync(path.join(root, 'site/index.html'), 'utf8');
check(html.includes('<!doctype html>'), 'site/index.html missing doctype');
check(html.includes('ws://localhost:1880/ot-live'), 'site/index.html should default to ws://localhost:1880/ot-live');
check(!html.includes('192.168.5.72'), 'site/index.html contains hardcoded lab LAN IP');
check(html.includes('prefers-reduced-motion'), 'site/index.html missing reduced-motion support');
check(html.includes('skip-link'), 'site/index.html missing skip link');

// Syntax-check inline script in site/index.html
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
check(Boolean(scriptMatch), 'site/index.html missing inline script');
if (scriptMatch) {
  try {
    new vm.Script(scriptMatch[1]);
  } catch (err) {
    errors.push(`Inline script syntax error: ${err.message}`);
  }
}

// Syntax-check server.js
try {
  new vm.Script(fs.readFileSync(path.join(root, 'server.js'), 'utf8'));
} catch (err) {
  errors.push(`server.js syntax error: ${err.message}`);
}

// Validate Node-RED bridge JSON and Function node
const bridgeRaw = fs.readFileSync(path.join(root, 'nodered/OT_Website_Bridge_Import.json'), 'utf8');
let bridgeJson = null;
try {
  bridgeJson = JSON.parse(bridgeRaw);
  check(Array.isArray(bridgeJson) && bridgeJson.length === 4, 'OT_Website_Bridge_Import.json should contain 4 nodes');
} catch (err) {
  errors.push(`OT_Website_Bridge_Import.json parse error: ${err.message}`);
}

// Scan public text files for private lab IP or unwanted references
const textFiles = [
  'site/index.html',
  'server.js',
  'start-dashboard.bat',
  'nodered/Build_Website_Status.js',
  'nodered/OT_Website_Bridge_Import.json',
  'README.md',
];

const forbiddenPatterns = [
  { re: /192\.168\.5\.72/g, label: 'hardcoded lab LAN IP' },
  { re: /C:\\Users\\/gi, label: 'local Windows user path' },
  { re: /\bchatgpt\b|\bopenai\b|\bcodex\b/gi, label: 'unwanted AI tool mention' },
];

for (const rel of textFiles) {
  const content = fs.readFileSync(path.join(root, rel), 'utf8');
  for (const { re, label } of forbiddenPatterns) {
    if (re.test(content)) {
      errors.push(`Forbidden pattern (${label}) found in ${rel}`);
    }
  }
}

if (errors.length > 0) {
  console.error('Verification FAILED:');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log('Verification PASSED: all required files, syntax checks, and sanitization checks succeeded.');
