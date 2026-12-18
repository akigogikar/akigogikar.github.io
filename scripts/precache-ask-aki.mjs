// Regenerate assets/ask-aki-precached.json: asks the live Ask Aki model every fixed starter and follow-up
// question through the same transport and output filter the widget uses. Run after the knowledge or prompt changes:
//   node scripts/precache-ask-aki.mjs
import fs from 'node:fs/promises';
import { sendQuestion, validateConfig } from '../assets/ask-aki-transport.mjs';

const root = new URL('../', import.meta.url);
const read = name => fs.readFile(new URL(name, root), 'utf8');
const unescape = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const questions = [...new Set([
  ...[...(await read('index.html')).matchAll(/data-aki-question="([^"]+)"/g)].map(m => unescape(m[1])),
  ...[...(await read('assets/ask-aki.js')).matchAll(/prompt: '([^']+)'/g)].map(m => m[1]),
])];
const config = validateConfig(JSON.parse(await read('assets/ask-aki-config.json')));
const fetchImpl = (url, init) => fetch(url, { ...init, headers: { ...init.headers, Origin: 'https://akigogikar.com', 'User-Agent': 'Mozilla/5.0 ask-aki-precache' } });
const answers = {};
for (const q of questions) {
  const started = Date.now();
  const result = await sendQuestion({ config, sessionId: crypto.randomUUID(), message: q, fetchImpl });
  if (result.blocked) throw new Error(`Output filter blocked the answer to: ${q}`);
  answers[q] = { text: result.text, sources: result.sources };
  console.log(`${((Date.now() - started) / 1000).toFixed(1)}s  ${result.text.length} chars  ${q}`);
  await new Promise(r => setTimeout(r, 4500)); // stay under the public rate limit
}
await fs.writeFile(new URL('assets/ask-aki-precached.json', root), JSON.stringify({ generatedAt: new Date().toISOString(), model: 'Maple 20B-A1B via TurboServe', answers }, null, 2) + '\n');
console.log(`wrote ${Object.keys(answers).length} answers`);
