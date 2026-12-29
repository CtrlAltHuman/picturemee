// Key/value persistence: Netlify Blobs when deployed, JSON files on localhost, memory in tests.
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';

export function memoryStore() {
  const m = new Map();
  return {
    kind: 'memory',
    async get(k) { return m.has(k) ? JSON.parse(m.get(k)) : null; },
    async set(k, v) { m.set(k, JSON.stringify(v)); },
    async setIfNew(k, v) { if (m.has(k)) return false; m.set(k, JSON.stringify(v)); return true; },
    async delete(k) { m.delete(k); },
  };
}

export function fileStore(dir) {
  const path = (k) => join(dir, `${encodeURIComponent(k)}.json`);
  const ready = mkdir(dir, { recursive: true });
  return {
    kind: 'file',
    async get(k) {
      try { return JSON.parse(await readFile(path(k), 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
    },
    async set(k, v) { await ready; await writeFile(path(k), JSON.stringify(v)); },
    async setIfNew(k, v) {
      await ready;
      try { await writeFile(path(k), JSON.stringify(v), { flag: 'wx' }); return true; } catch (e) { if (e.code === 'EEXIST') return false; throw e; }
    },
    async delete(k) { await rm(path(k), { force: true }); },
  };
}

async function blobStore() {
  const { getStore } = await import('@netlify/blobs');
  const s = getStore({ name: 'picturemee', consistency: 'strong' });
  await s.get('probe'); // throws when this process has no Netlify context
  return {
    kind: 'blobs',
    async get(k) { return (await s.get(k, { type: 'json', consistency: 'strong' })) ?? null; },
    async set(k, v) { await s.setJSON(k, v); },
    async setIfNew(k, v) { return (await s.setJSON(k, v, { onlyIfNew: true })).modified; },
    async delete(k) { await s.delete(k); },
  };
}

export async function openStore(dir) {
  try {
    return await blobStore();
  } catch (e) {
    console.log(`Netlify Blobs unavailable (${e.name}); saving to ${dir}`);
    return fileStore(dir);
  }
}
