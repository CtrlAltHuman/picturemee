import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const seen = new Map();
for (const f of readdirSync('data').filter(f => f.endsWith('.txt')).sort()) {
  let head = null;
  for (const line of readFileSync(`data/${f}`, 'utf8').split('\n')) {
    if (line.startsWith('#')) continue;
    if (line.startsWith('@')) { head = line.slice(1).split('|'); continue; }
    for (const w of line.split(/\s+/).filter(Boolean)) {
      if (!/^[a-z]+$/.test(w)) throw new Error(`bad word "${w}" in ${f}`);
      const e = seen.get(w) ?? seen.set(w, { w, c: head[1], l: +head[2], t: [] }).get(w);
      if (!e.t.includes(head[0])) e.t.push(head[0]);
    }
  }
}
const list = [...seen.values()];
writeFileSync('src/words.json', JSON.stringify(list));
const by = k => list.reduce((m, e) => { for (const v of [].concat(e[k])) m[v] = (m[v] ?? 0) + 1; return m; }, {});
console.log('unique', list.length, by('t'), by('c'), by('l'));
