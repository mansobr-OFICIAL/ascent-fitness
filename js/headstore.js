// Guarda a cabeça importada só no aparelho (IndexedDB). Nada disso vai para o backup JSON nem para o esquema de dados:
// o rosto é dado pessoal e pesa centenas de KB. Guarda a malha já convertida (sem textura, sem nome de arquivo de
// origem além do rótulo que o usuário vê) e o ajuste manual.
import { clampAdjust } from './headfit.js';

const DB = 'academinha-rosto';
const STORE = 'cabecas';
export const PROFILES = ['masculino', 'feminino']; // um rosto por avatar (o feminino só existirá com o corpo feminino)

/** Confere um registro lido do disco: um banco corrompido ou de versão antiga não pode derrubar o 3D. Devolve null se ruim. */
export function sanitizeRecord(rec) {
  try {
    if (!rec || rec.v !== 1 || !(rec.pos instanceof Float32Array) || !(rec.idx instanceof Uint32Array || rec.idx instanceof Uint16Array)) return null;
    if (rec.pos.length < 9 || rec.pos.length % 3 || rec.idx.length < 3 || rec.idx.length % 3) return null;
    if (rec.idx.length / 3 > 60000) return null;
    const n = rec.pos.length / 3;
    for (let i = 0; i < rec.idx.length; i++) if (!(rec.idx[i] < n)) return null;
    for (let i = 0; i < rec.pos.length; i++) if (!Number.isFinite(rec.pos[i])) return null;
    return {
      v: 1, pos: rec.pos, idx: Uint32Array.from(rec.idx), tris: rec.idx.length / 3,
      chinZ: Number.isFinite(rec.chinZ) ? rec.chinZ : null, topZ: Number.isFinite(rec.topZ) ? rec.topZ : null,
      adjust: clampAdjust(rec.adjust), name: String(rec.name || 'rosto').slice(0, 60), date: Number(rec.date) || 0,
    };
  } catch { return null; }
}

function open() {
  return new Promise((ok, no) => {
    const idb = globalThis.indexedDB;
    if (!idb) { no(new Error('IndexedDB indisponível')); return; }
    const r = idb.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error || new Error('falha ao abrir o armazenamento'));
    r.onblocked = () => no(new Error('armazenamento bloqueado'));
  });
}
async function tx(mode, fn) {
  const db = await open();
  try {
    return await new Promise((ok, no) => {
      const t = db.transaction(STORE, mode); const st = t.objectStore(STORE);
      const req = fn(st);
      t.oncomplete = () => ok(req?.result);
      t.onerror = () => no(t.error || new Error('falha na gravação'));
      t.onabort = () => no(t.error || new Error('gravação cancelada (sem espaço?)'));
    });
  } finally { db.close(); }
}

export async function loadHead(profile) { return sanitizeRecord(await tx('readonly', (s) => s.get(profile))); }
export async function saveHead(profile, rec) { await tx('readwrite', (s) => s.put(rec, profile)); }
export async function deleteHead(profile) { await tx('readwrite', (s) => s.delete(profile)); }
