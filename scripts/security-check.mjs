// Run with:  node scripts/security-check.mjs
// Fails (exit 1) if someone re-introduces a pattern that weakens the app's security.
import { readFileSync, readdirSync } from 'node:fs';
const files = readdirSync('.').filter(f => /\.(html|js|css|json|webmanifest)$/.test(f));
const bad = [];
const say = (f, m) => bad.push(`${f}: ${m}`);
for (const f of files) {
  const t = readFileSync(f, 'utf8');
  if (f === 'index.html') {
    if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(t)) say(f, 'inline <script> (blocked by the page policy)');
    if (/<style[\s>]/i.test(t)) say(f, 'inline <style> block');
    if (/\sstyle="/i.test(t)) say(f, 'inline style="" attribute');
    if (/\son[a-z]+\s*=/i.test(t)) say(f, 'inline event handler');
    if (!/Content-Security-Policy/.test(t)) say(f, 'missing Content-Security-Policy meta tag');
    if (/https?:\/\/(?!www\.w3\.org)/i.test(t)) say(f, 'external URL in the page');
  }
  if (f.endsWith('.js') && !f.startsWith('sw')) {
    if (/\beval\s*\(|new Function\s*\(|document\.write\s*\(/.test(t)) say(f, 'eval / new Function / document.write');
    if (/javascript:/i.test(t.replace(/\/\^?javascript:[^\n]*/g, ''))) say(f, 'javascript: URL');
  }
  if (/(api[_-]?key|secret|password|token)\s*[:=]\s*['"][A-Za-z0-9_\-]{12,}/i.test(t)) say(f, 'looks like a secret');
  if (/target="_blank"/.test(t) && /target="_blank"(?![^>]*noopener)/.test(t)) say(f, 'target=_blank without noopener');
}
const v = JSON.parse(readFileSync('vercel.json', 'utf8'));
const keys = v.headers.flatMap(h => h.headers.map(x => x.key));
for (const k of ['Content-Security-Policy','X-Frame-Options','X-Content-Type-Options','Referrer-Policy','Permissions-Policy','Strict-Transport-Security'])
  if (!keys.includes(k)) say('vercel.json', `missing header ${k}`);
const csp = v.headers[0].headers.find(x => x.key === 'Content-Security-Policy').value;
if (/unsafe-inline|unsafe-eval/.test(csp)) say('vercel.json', "CSP allows 'unsafe-inline' or 'unsafe-eval'");
if (!/frame-ancestors 'none'/.test(csp)) say('vercel.json', 'CSP missing frame-ancestors');
const sw = readFileSync('sw.js', 'utf8');
const pre = [...sw.matchAll(/'([^']+\.(?:js|css|html|png|webmanifest))'/g)].map(m => m[1]);
for (const f of pre) { try { readFileSync(f); } catch { say('sw.js', `precache lists missing file ${f}`); } }
if (bad.length) { console.error('SECURITY CHECK FAILED\n - ' + bad.join('\n - ')); process.exit(1); }
console.log(`Security check passed (${files.length} files).`);
