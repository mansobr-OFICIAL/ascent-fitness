// Cabeça importada no avatar 3D: troca a cabeça do écorché por uma malha de pele (GLB do usuário, guardada só no
// aparelho), no mesmo material do corpo. Carregado por js/body3d.js (import dinâmico); se falhar, nada muda.
//
// Prioridade da cabeça: importada pelo usuário (IndexedDB) > padrão embarcado (EMBEDDED) > cabeça do écorché.
// Essa escolha mora só aqui (currentHead): o 3D e as miniaturas dos cards (js/headthumbs.js) perguntam a ela. Em
// 08/12/2026 os cards ficaram sem o rosto padrão porque as miniaturas escolhiam sozinhas (tests/head.test.mjs trava isso).
// O material entra no mapa de materiais do corpo com a chave 'cabeca': paint() aplica a cor de base, o brilho e a
// rugosidade do acabamento em uso (gesso, grafite, bronze, ouro) e nunca a cor do mapa de calor (que é por grupo).
import { readGlb } from './glbread.js';
import { toModelFrame, autoFit, placeHead, applyCollar, fitNeck, vertexNormals, headPartIndices, clampAdjust, bboxOf, clipSlope, clipPlaneLocal, DEFAULT_ADJUST } from './headfit.js';
import * as store from './headstore.js';

export const PROFILE = 'masculino';
// Cabeças padrão embarcadas no app, por avatar: { masculino: 'data/heads/masculino.glb' }. O André autorizou colocar o
// rosto dele como padrão (27/11/2026, ver docs/rosto-3d.md); a cabeça importada no aparelho continua tendo prioridade.
export const EMBEDDED = { masculino: 'data/heads/masculino.glb' };

let R = null; // { THREE, body, meshes, mats, makeMaterial, paint, request, onShape }
let cur = null; // { m: geometria no sistema do modelo, fit, adjust, name, tris, source }
let mesh = null; let hidden = []; let neckK = 1; let drawnK = null;
let saveTimer = 0; let lastError = null;
const listeners = new Set();
const emit = () => listeners.forEach((f) => { try { f(info()); } catch { /* ouvinte com erro não derruba o resto */ } });

export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export function info() {
  return cur ? { has: true, name: cur.name, tris: cur.tris, method: cur.fit.method, adjust: { ...cur.adjust }, source: cur.source, error: lastError }
    : { has: false, error: lastError };
}

function fromRecord(rec, source) {
  const m = { pos: rec.pos, idx: rec.idx, tris: rec.tris, chinZ: rec.chinZ, topZ: rec.topZ, bbox: null };
  m.bbox = bboxOf(rec.pos);
  return { m, fit: autoFit(m), adjust: clampAdjust(rec.adjust), name: rec.name, tris: rec.tris, source };
}

/**
 * A cabeça do avatar, decidida num lugar só: a importada no aparelho; sem ela, a padrão embarcada (EMBEDDED); sem as
 * duas, rec null (fica a do écorché). Devolve { rec: { pos, idx, tris, chinZ, topZ, adjust, name } | null, source:
 * 'importada' | 'padrão' | null, error }. deps só para os testes (no lugar de js/headstore.js).
 */
export async function currentHead(profile = PROFILE, deps = store) {
  let error = null;
  try {
    const rec = await deps.loadHead(profile);
    if (rec) return { rec, source: 'importada', error };
  } catch (e) { error = e.message; }
  if (EMBEDDED[profile]) {
    try {
      const res = await fetch(EMBEDDED[profile]);
      if (res.ok) {
        const g = toModelFrame(readGlb(await res.arrayBuffer()));
        return { rec: { pos: g.pos, idx: g.idx, tris: g.tris, chinZ: g.chinZ, topZ: g.topZ, adjust: { ...DEFAULT_ADJUST }, name: 'padrão' }, source: 'padrão', error };
      }
    } catch (e) { error = e.message; }
  }
  return { rec: null, source: null, error };
}

async function loadCurrent() {
  const h = await currentHead();
  lastError = h.error;
  return h.rec ? fromRecord(h.rec, h.source) : null;
}

/** Chamado por body3d.js quando o 3D é criado. Carrega a cabeça (currentHead), se houver. */
export async function install(rig) {
  R = rig;
  R.onShape((spec) => { neckK = spec?.seg?.neck ?? 1; if (mesh && (drawnK == null || Math.abs(neckK - drawnK) > 1e-4)) draw(); });
  cur = await loadCurrent();
  draw();
}

function headParts() {
  if (!hidden.length) {
    const parts = R.meshes.map((mm) => { const a = mm.geometry.attributes.position; let z = 0; for (let i = 2; i < a.array.length; i += 3) z += a.array[i]; return { g: mm.userData.g, c: [0, 0, z / a.count] }; });
    hidden = headPartIndices(parts).map((i) => R.meshes[i]);
  }
  return hidden;
}
function showOriginal(on) {
  if (!R) return;
  for (const mm of headParts()) mm.visible = on;
}

// Pontos do pescoço do corpo (forma original, sem as peças da cabeça do écorché), para fitNeck casar a borda do pescoço
// da cabeça com ele. A forma do usuário (pescoço fino ou grosso) entra depois, por applyCollar.
let neckPts = null;
function bodyNeck() {
  if (neckPts) return neckPts;
  const skip = new Set(headParts()); const a = [];
  for (const mm of R.meshes) {
    if (skip.has(mm) || !CLIP_GROUPS.includes(mm.userData.g)) continue;
    const p = mm.userData.orig ?? mm.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) if (p[i + 2] > 1280 && p[i + 2] < 1470) a.push(p[i], p[i + 1], p[i + 2]);
  }
  return (neckPts = new Float32Array(a));
}

function dispose() {
  if (!mesh) return;
  mesh.parent?.remove(mesh); mesh.geometry.dispose(); mesh = null; drawnK = null;
  clip(null);
}

// Corte nas peças do écorché que sobem do pescoço para dentro da cabeça nova: músculos do pescoço, trapézio
// e as peças "outro" que não foram escondidas (a coluna sobe até 1506 mm e furava a nuca). O corte vem de clipSlope
// (headfit.js): onde a pele do pescoço da cabeça nova termina, inclinado como a borda dela (28/11/2026: a cabeça v6 tem o
// corte subindo para a nuca; com o corte reto sobrava uma fresta na nuca). Inclinado, o plano gira com o corpo: é refeito
// do sistema do modelo para o da cena a cada desenho. Os materiais são por grupo e COMPARTILHADOS com o corpo
// feminino, então o corte só vale enquanto o corpo masculino (o que tem a cabeça) está na tela: syncClip roda antes de
// cada desenho da cena e liga ou desliga os planos quando isso muda (sem o corte, a cabeça feminina sumiria).
const CLIP_GROUPS = ['pescoco', 'trapezio', 'outro'];
let clipS = null; let clipOn = null; let clipPl = null;
function clip(s) { clipS = s; clipOn = null; syncClip(); }
function shown(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
function syncClip() {
  if (!R?.renderer) return;
  const on = clipS != null && shown(R.body);
  if (on) {
    if (!clipPl) clipPl = new R.THREE.Plane();
    const [nx, ny, nz, c] = clipPlaneLocal(clipS);
    clipPl.normal.set(nx, ny, nz); clipPl.constant = c;
    R.body.updateWorldMatrix(true, false); clipPl.applyMatrix4(R.body.matrixWorld);
  }
  if (on === clipOn) return;
  clipOn = on;
  const planes = on ? [clipPl] : null;
  if (planes) R.renderer.localClippingEnabled = true;
  // os músculos cortados são cascas ocas: com o corte, o lado de dentro também é desenhado (senão a boca do corte, vista
  // de cima ou de lado, aparece como uma mancha preta em volta da base do pescoço)
  for (const g of CLIP_GROUPS) {
    const m = R.mats.get(g); if (!m) continue;
    if (m.userData.sideOrig == null) m.userData.sideOrig = m.side;
    m.clippingPlanes = planes; m.side = on ? R.THREE.DoubleSide : m.userData.sideOrig; m.needsUpdate = true;
  }
}
/** Estado do corte, para os testes: on = planos ligados agora (corpo masculino na tela); o corte fica em z = a + b·y (mm). */
export function clipInfo() { return { on: !!clipOn, z: clipS?.a ?? null, b: clipS?.b ?? 0 }; }
function hookScene() {
  let root = R.body; while (root.parent) root = root.parent;
  if (!root.isScene || root.userData.headClipHook) return;
  root.userData.headClipHook = true;
  const prev = root.onBeforeRender;
  root.onBeforeRender = function (...a) { prev?.apply(this, a); syncClip(); };
}

function draw() {
  if (!R) return;
  if (!cur) { dispose(); showOriginal(true); R.request(); return; }
  const { THREE } = R;
  const placed = fitNeck(placeHead(cur.m, cur.fit, cur.adjust), cur.fit.chinZ, bodyNeck());
  const pos = applyCollar(placed, neckK, cur.fit.chinZ);
  drawnK = neckK;
  if (!mesh) {
    if (!R.mats.has('cabeca')) {
      const mat = R.makeMaterial(0xe4e0da);
      mat.side = THREE.DoubleSide; // o pescoço é um tubo aberto embaixo: visto de baixo, o lado de dentro aparece como pele, não como furo
      R.mats.set('cabeca', mat);
    }
    mesh = new THREE.Mesh(new THREE.BufferGeometry(), R.mats.get('cabeca'));
    mesh.userData.g = 'outro'; mesh.userData.head = true; mesh.frustumCulled = false;
    R.body.add(mesh);
  }
  const geo = mesh.geometry;
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(vertexNormals(pos, cur.m.idx), 3));
  geo.setIndex(new THREE.BufferAttribute(cur.m.idx, 1));
  geo.computeBoundingSphere();
  showOriginal(false);
  clip(clipSlope(pos, cur.fit.chinZ));
  hookScene();
  R.paint(); // aplica a cor de base do acabamento ao material novo
}

/**
 * Importa um GLB (ArrayBuffer): valida, converte, encaixa, guarda no aparelho e mostra.
 * Lança GlbError (mensagem em português) se o arquivo não servir; o avatar continua como estava.
 */
export async function importGlb(buf, name = 'rosto') {
  const g = readGlb(buf);
  const m = toModelFrame(g);
  const fit = autoFit(m);
  const next = { m, fit, adjust: { ...DEFAULT_ADJUST }, name: String(name).replace(/\.glb$/i, '').slice(0, 60) || 'rosto', tris: g.tris, source: 'importada' };
  await persist(next); // se o armazenamento falhar, não troca nada
  cur = next; lastError = null;
  draw(); emit();
  return info();
}

async function persist(c) {
  await store.saveHead(PROFILE, { v: 1, pos: c.m.pos, idx: c.m.idx, chinZ: c.m.chinZ, topZ: c.m.topZ, adjust: c.adjust, name: c.name, date: Date.now() });
}

/** Ajuste manual (tamanho, altura, frente/trás, inclinação). Mostra na hora e guarda logo depois do último gesto. */
export function setAdjust(adj) {
  if (!cur) return;
  cur.adjust = clampAdjust({ ...cur.adjust, ...adj });
  draw(); emit();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { if (cur?.source === 'importada') persist(cur).catch((e) => { lastError = e.message; emit(); }); }, 400);
}

export function resetAdjust() { setAdjust({ ...DEFAULT_ADJUST }); }

/** Remove o rosto importado: o avatar volta ao padrão embarcado (se houver) ou à cabeça original. */
export async function remove() {
  clearTimeout(saveTimer);
  await store.deleteHead(PROFILE);
  cur = null; lastError = null;
  cur = await loadCurrent();
  draw(); emit();
}
