// Miniaturas com o rosto (o mesmo do 3D: currentHead de js/head3d.js). As miniaturas do corpo são imagens prontas (scripts/build_body_thumbs.mjs), com a
// cabeça original do écorché; o rosto do usuário fica só no aparelho, então as vistas que mostram a cabeça (tronco e
// corpo inteiro, de frente e de costas) são refeitas aqui, no aparelho, com o mesmo enquadramento, luz e acabamento, e
// entram no lugar das prontas (bodythumb.js: setOverride + refreshThumbs). Também refaz as máscaras do pescoço e do
// trapézio, que a pele nova cobre em parte, e as das regiões dessas peças (js/regioes3d.js). Nada é gravado: as imagens
// vivem na memória (blob:) enquanto o app está aberto. Só para o corpo masculino (data/thumbs), o único com rosto.
import * as THREE from './vendor/three.module.min.js';
import { BASE_COLOR, makeMaterial, setupRenderer, addLights } from './body3dlook.js';
import { SKINS } from './progress.js';
import { VIEWS, SETS, currentSet, setOverride, clearOverrides, setMissHook, refreshThumbs } from './bodythumb.js';
import { autoFit, placeHead, fitNeck, clipSlope, clipPlaneLocal, clampAdjust, bboxOf, vertexNormals, headPartIndices } from './headfit.js';
import { currentHead, onChange } from './head3d.js';
import { REGIONS } from './regioes.js';
import { pesosDaPeca } from './regioes3d.js';

export const HEAD_VIEWS = ['fu', 'bu', 'ff', 'bf']; // as vistas em que a cabeça aparece
const MASK_GROUPS = ['pescoco', 'trapezio']; // máscaras que mudam com a pele do pescoço
const CLIP_GROUPS = ['pescoco', 'trapezio', 'outro']; // as mesmas de head3d.js
const BASE = SETS.M.base;

let S = null; // cena montada (corpo carregado uma vez)
let head = null; // { pos, idx, clipZ } ou null
let done = new Set(); // acabamentos já gerados para a cabeça atual
let urls = []; let gen = 0; let busy = Promise.resolve();
let tried = false; // a cabeça já foi procurada para a geração atual (o avatar feminino só procura se uma miniatura masculina for pedida)

async function scene() {
  if (S) return S;
  const buf = await (await fetch('data/body3d.bin')).arrayBuffer();
  const hl = new DataView(buf).getUint32(0, true);
  const hd = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))); const base = 4 + hl;
  const sc = new THREE.Scene(); const pivot = new THREE.Group(); const body = new THREE.Group();
  const shaded = makeMaterial(THREE, BASE_COLOR);
  const clipped = makeMaterial(THREE, BASE_COLOR); clipped.side = THREE.DoubleSide;
  const skinMat = makeMaterial(THREE, BASE_COLOR); skinMat.side = THREE.DoubleSide;
  const black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const meshes = []; const parts = []; const neck = [];
  for (const p of hd.parts) {
    const pos = new Float32Array(buf.slice(base + p.o, base + p.o + p.v * 12));
    const idx = new Uint16Array(buf.slice(base + p.o + p.v * 12, base + p.o + p.v * 12 + p.t * 6));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, shaded); mesh.userData.g = p.g; mesh.userData.rw = pesosDaPeca('M', p.n, pos);
    meshes.push(mesh); body.add(mesh);
    let z = 0; for (let i = 2; i < pos.length; i += 3) z += pos[i] / p.v;
    parts.push({ g: p.g, c: [0, 0, z] });
  }
  const hidden = new Set(headPartIndices(parts));
  meshes.forEach((m, i) => {
    if (hidden.has(i)) { m.userData.hidden = true; return; }
    if (!CLIP_GROUPS.includes(m.userData.g)) return;
    m.userData.clip = true;
    const p = m.geometry.attributes.position.array;
    for (let k = 0; k < p.length; k += 3) if (p[k + 2] > 1280 && p[k + 2] < 1470) neck.push(p[k], p[k + 1], p[k + 2]);
  });
  const [x0, y0, z0, x1, y1, z1] = hd.bbox;
  body.rotation.x = -Math.PI / 2; body.position.set(-(x0 + x1) / 2, -(z0 + z1) / 2, (y0 + y1) / 2);
  pivot.add(body); sc.add(pivot); addLights(THREE, sc);
  const env = new THREE.HemisphereLight(0xffffff, 0x000000, 0); sc.add(env);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0); setupRenderer(THREE, renderer);
  renderer.localClippingEnabled = true;
  const headMesh = new THREE.Mesh(new THREE.BufferGeometry(), skinMat); headMesh.visible = false; headMesh.frustumCulled = false;
  body.add(headMesh);
  // regiões (js/regioes3d.js) das peças que a pele nova corta: as máscaras delas também são refeitas
  const regs = new Set(); for (const m of meshes) if (m.userData.clip && m.userData.rw) m.userData.rw.ids.forEach((id) => regs.add(id));
  const weighted = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  S = { regs: [...regs], weighted, weightedClip: weighted.clone(), sc, pivot, body, meshes, shaded, clipped, skinMat, black, white, blackClip: black.clone(), whiteClip: white.clone(), env, renderer, headMesh, neck: new Float32Array(neck), size: [x1 - x0, z1 - z0] };
  return S;
}

function useSkin(id) {
  const k = SKINS[id] || SKINS.gesso;
  for (const m of [S.shaded, S.clipped, S.skinMat]) { m.color.set(k.base); m.metalness = k.metal; m.roughness = k.rough; }
  S.env.color.set(k.env?.[0] || '#ffffff'); S.env.intensity = k.env?.[1] || 0;
}

// Uma foto por vez, só com o app parado (08/12/2026): desde que o rosto padrão vale aqui, todo avatar masculino refaz as
// miniaturas ao abrir; em sequência, elas travavam a abertura e as animações (escaneamento do Corpo) por segundos.
const idle = () => new Promise((ok) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(() => ok(), { timeout: 1500 }) : setTimeout(ok, 30)));

// mesma câmera de scripts/thumbs.html
function frame(v) {
  const cam = new THREE.PerspectiveCamera(20, v.w / v.h, 50, 20000);
  const vf = (cam.fov * Math.PI) / 360; const hf = Math.atan(Math.tan(vf) * cam.aspect);
  const ch = S.size[1] * (v.crop[1] - v.crop[0]); const cy = -S.size[1] / 2 + S.size[1] * (v.crop[0] + v.crop[1]) / 2;
  const dist = Math.max((ch / 2) * 1.04 / Math.tan(vf), (S.size[0] / 2) * 1.04 / Math.tan(hf));
  cam.position.set(0, cy, dist); cam.lookAt(0, cy, 0);
  S.pivot.rotation.y = v.back ? Math.PI : 0;
  return cam;
}

// renderiza em 2x e reduz, como o script
function shot(cam, w, h) {
  S.renderer.setSize(w * 2, h * 2, false);
  if (S.clipPl && S.clipS) { const [nx, ny, nz, c] = clipPlaneLocal(S.clipS); S.clipPl.normal.set(nx, ny, nz); S.clipPl.constant = c; S.body.updateWorldMatrix(true, false); S.clipPl.applyMatrix4(S.body.matrixWorld); }
  S.renderer.render(S.sc, cam);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  x.drawImage(S.renderer.domElement, 0, 0, w, h);
  return c;
}
const blobUrl = (c, q) => new Promise((ok) => c.toBlob((b) => ok(b ? URL.createObjectURL(b) : null), 'image/webp', q));

const lin = (v) => new THREE.Color().setRGB(v, v, v, THREE.SRGBColorSpace).r; // peso direto na imagem, como em scripts/thumbs.html
function dress(mode) { // mode: 'shade' | grupo da máscara | região da máscara (branco = peso da região no vértice)
  if (REGIONS[mode]) {
    for (const m of S.meshes) {
      m.visible = !m.userData.hidden; const c = m.userData.clip;
      const rw = m.userData.rw; const j = rw ? rw.ids.indexOf(mode) : -1;
      if (j < 0) { m.material = c ? S.blackClip : S.black; continue; }
      const k = rw.ids.length; const n = m.geometry.attributes.position.count; const col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = lin(rw.w[i * k + j]);
      m.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
      m.material = c ? S.weightedClip : S.weighted;
    }
    S.headMesh.material = S.black;
    return;
  }
  for (const m of S.meshes) {
    m.visible = !m.userData.hidden;
    const c = m.userData.clip;
    if (mode === 'shade') m.material = c ? S.clipped : S.shaded;
    else if (m.userData.g === mode) m.material = c ? S.whiteClip : S.white;
    else m.material = c ? S.blackClip : S.black;
  }
  S.headMesh.material = mode === 'shade' ? S.skinMat : S.black;
}

/** Gera (ou refaz) as vistas com o rosto num acabamento; com masks, também as máscaras do pescoço. */
async function renderSkin(skin, masks, my) {
  await scene(); if (my !== gen || !head) return;
  useSkin(skin);
  S.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  dress('shade');
  for (const v of HEAD_VIEWS) {
    await idle(); if (my !== gen) return;
    const u = await blobUrl(shot(frame(VIEWS[v]), VIEWS[v].w, VIEWS[v].h), 0.84);
    if (my !== gen) { if (u) URL.revokeObjectURL(u); return; }
    if (u) { urls.push(u); setOverride(`${BASE}|${skin}|${v}`, u); }
  }
  if (masks) {
    S.renderer.toneMapping = THREE.NoToneMapping;
    for (const g of [...MASK_GROUPS, ...S.regs]) {
      dress(g);
      for (const v of HEAD_VIEWS) {
        if (REGIONS[g] && !SETS.M.thumbs[v]?.masks[g]) continue; // região que não aparece nesta vista
        await idle(); if (my !== gen) return;
        const c = shot(frame(VIEWS[v]), VIEWS[v].w, VIEWS[v].h); const x = c.getContext('2d');
        const img = x.getImageData(0, 0, c.width, c.height); const d = img.data;
        for (let i = 0; i < d.length; i += 4) { const a = Math.round((d[i] * d[i + 3]) / 255); d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = a; }
        x.putImageData(img, 0, 0);
        const u = await blobUrl(c, 0.9);
        if (my !== gen) { if (u) URL.revokeObjectURL(u); return; }
        if (u) { urls.push(u); setOverride(`${BASE}|m|${v}-${g}`, u); }
      }
    }
    dress('shade');
  }
  done.add(skin);
  refreshThumbs();
}

/** Pega a cabeça do avatar (currentHead, a mesma do 3D), posiciona como no 3D (encaixe, ajuste, pescoço casado com o corpo, corte) e põe na cena. */
async function mountHead() {
  const { rec } = await currentHead();
  if (!rec) return null;
  await idle(); await scene(); await idle();
  const m = { pos: rec.pos, idx: rec.idx, chinZ: rec.chinZ, topZ: rec.topZ, bbox: bboxOf(rec.pos) };
  const fit = autoFit(m);
  const pos = fitNeck(placeHead(m, fit, clampAdjust(rec.adjust)), fit.chinZ, S.neck);
  const geo = S.headMesh.geometry;
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(vertexNormals(pos, rec.idx), 3));
  geo.setIndex(new THREE.BufferAttribute(rec.idx, 1));
  S.headMesh.visible = true;
  const cs = clipSlope(pos, fit.chinZ); // inclinado como a borda da pele (28/11/2026); refeito a cada foto, pois a vista de costas gira o corpo
  S.clipPl = new THREE.Plane(); S.clipS = cs;
  for (const mat of [S.clipped, S.blackClip, S.whiteClip, S.weightedClip]) { mat.clippingPlanes = [S.clipPl]; mat.needsUpdate = true; }
  return { clipZ: cs.a };
}

function reset() {
  gen++; clearOverrides(); done = new Set(); tried = false;
  for (const u of urls) URL.revokeObjectURL(u);
  urls = [];
}

/** (Re)gera tudo para a cabeça de agora, no acabamento indicado. Sem cabeça, volta às miniaturas prontas. */
function rebuild(skin, force = false) {
  reset(); const my = gen;
  // avatar feminino: nada de baixar o corpo masculino nem refazer miniaturas que não aparecem; se uma miniatura
  // masculina for pedida mesmo assim, o setMissHook chama de novo com force
  if (!force && currentSet().base !== BASE) { head = null; return busy; }
  tried = true;
  busy = busy.then(async () => {
    try {
      await idle(); if (my !== gen) return;
      head = await mountHead();
      if (my !== gen) return;
      if (!head) { refreshThumbs(); return; }
      await renderSkin(skin, true, my);
    } catch (e) { console.warn('miniaturas com o rosto:', e.message); }
  });
  return busy;
}

let started = false;
/**
 * Chamado uma vez por app.js. skin(): acabamento em uso. Gera as vistas se houver rosto (importado ou padrão); quando uma miniatura
 * pede um acabamento ainda não gerado, gera esse também; quando o rosto muda (importar, ajustar, remover), refaz.
 */
export function init(skin = () => 'gesso') {
  if (started || typeof document === 'undefined') return busy;
  started = true;
  setMissHook((base, sk) => {
    if (base !== BASE) return;
    if (!tried) { rebuild(skin(), true); return; }
    if (!head || done.has(sk)) return;
    done.add(sk); const my = gen;
    busy = busy.then(() => renderSkin(sk, false, my)).catch((e) => console.warn('miniaturas com o rosto:', e.message));
  });
  let t = 0;
  onChange(() => { clearTimeout(t); t = setTimeout(() => rebuild(skin()), 700); });
  return rebuild(skin());
}

/** Para os testes: vistas trocadas agora. */
export function state() { return { head: !!head, skins: [...done], urls: urls.length }; }
