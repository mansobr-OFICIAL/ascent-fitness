// Corpo 3D (three.js): músculos do écorché agrupados nas chaves do app (scripts/build_body3d_ecorche.mjs).
// Um único renderizador WebGL é reaproveitado entre telas (attach/detach).
// Dados: "Male Full Body Ecorche", Diego Luján García (Sketchfab), CC BY 4.0. Até a v0.7.0: BodyParts3D (DBCLS).
import * as THREE from './vendor/three.module.min.js';
import { segmentOf } from './avatar.js';
import { BASE_COLOR, makeMaterial, setupRenderer, addLights } from './body3dlook.js';
import { SKINS } from './progress.js';
import { REGIONS, REGIONS_OF } from './regioes.js';
import { pesosDaPeca } from './regioes3d.js';

const BASE = BASE_COLOR; // cor inicial; a cor de base em uso vem do acabamento (S.skin.base)
const OUTRO = BASE_COLOR;
let S = null;
let loading = null;

// Corpos disponíveis: o perfil escolhe (profile.sex 'F' = feminino; qualquer outro valor = masculino). Cada corpo
// carregado fica em memória; trocar só alterna qual grupo aparece (a cabeça importada fica presa ao masculino).
export const MODELS = { M: 'data/body3d.bin', F: 'data/body3d_f.bin' };
let MODEL = 'M';

async function loadModel(key) {
  const res = await fetch(MODELS[key]);
  if (!res.ok) throw new Error('modelo 3D não encontrado');
  const buf = await res.arrayBuffer();
  const hl = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
  const base = 4 + hl;
  const { THREE } = S;
  const body = new THREE.Group();
  const meshes = [];
  const matOf = (g) => {
    if (!S.mats.has(g)) S.mats.set(g, makeMaterial(THREE, g === 'outro' ? OUTRO : BASE));
    return S.mats.get(g);
  };
  for (const p of head.parts) {
    const vb = p.v * 12; const ib = p.t * 6;
    const pos = new Float32Array(buf.slice(base + p.o, base + p.o + vb));
    const idx = new Uint16Array(buf.slice(base + p.o + vb, base + p.o + vb + ib));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, matOf(p.g));
    mesh.userData.g = p.g;
    mesh.userData.s = p.s;
    mesh.userData.n = p.n;
    mesh.userData.rw = pesosDaPeca(key, p.n, pos); // regiões da peça (peito superior...), calculadas na forma original
    if (mesh.userData.rw) RW_GROUPS.add(p.g);
    meshes.push(mesh);
    body.add(mesh);
  }
  const [x0, y0, z0, x1, y1, z1] = head.bbox;
  body.rotation.x = -Math.PI / 2; // eixo Z do modelo vira "para cima"
  body.position.set(-(x0 + x1) / 2, -(z0 + z1) / 2, (y0 + y1) / 2); // centraliza (após a rotação: x, z, -y)
  body.visible = false;
  S.pivot.add(body);
  const m = { key, body, meshes, size: [x1 - x0, z1 - z0] };
  S.models[key] = m;
  if (key === 'M') await installHead(m);
  return m;
}

// cabeça importada pelo usuário (js/head3d.js), só no masculino: se algo falhar, o corpo segue com a cabeça original
async function installHead(m) {
  try {
    const h = await import('./head3d.js');
    await h.install({ THREE: S.THREE, renderer: S.renderer, body: m.body, meshes: m.meshes, mats: S.mats, makeMaterial: (c) => makeMaterial(S.THREE, c), paint, request, onShape: (f) => S.shapeFns.push(f) });
  } catch (e) { console.warn('cabeça importada indisponível:', e.message); }
}

// Mostra o corpo `m` e reaplica o último estado pedido (cores, acabamento, brilho, aura e forma). Pulso e giro em
// andamento terminam; as âncoras das etiquetas são recalculadas no corpo novo.
function show(m) {
  for (const o of Object.values(S.models)) o.body.visible = o === m;
  S.model = m.key; S.meshes = m.meshes; S.size = m.size; S.anchors.clear();
  S.pulse = null; S.tween = null;
  if (S.shape) setShape(S.shape, true); else setShape(null, true);
  paint();
  request();
}

async function init() {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  if (!renderer.getContext()) throw new Error('WebGL indisponível');
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  setupRenderer(THREE, renderer);

  const scene = new THREE.Scene();
  const pivot = new THREE.Group();
  scene.add(pivot);
  addLights(THREE, scene);
  // fase 2: luz de contorno colorida (aura do nível) e luz ambiente dos acabamentos metálicos; desligadas por padrão
  const rim = [new THREE.DirectionalLight(0xffffff, 0), new THREE.DirectionalLight(0xffffff, 0)];
  rim[0].position.set(-600, 300, -700); rim[1].position.set(600, 300, -700); rim.forEach((l) => scene.add(l));
  const env = new THREE.HemisphereLight(0xffffff, 0x000000, 0); scene.add(env);

  const camera = new THREE.PerspectiveCamera(28, 1, 50, 12000);
  const s = {
    THREE, renderer, canvas, scene, pivot, camera, mats: new Map(), meshes: [], size: [1, 1], models: {}, model: null, shape: null,
    yaw: 0, zoom: 1, pan: { x: 0, y: 0 }, wpp: 1, tween: null, raf: 0, attached: null, cfg: null, moved: 0,
    ray: new THREE.Raycaster(), ro: null,
    rim, env, skin: SKINS.gesso, colors: null, glow: null, pulse: null,
    inset: 0, hook: null, anchors: new Map(), shapeFns: [],
  };
  S = s;
  try {
    const key = MODEL;
    show(await loadModel(key));
  } catch (e) { S = null; renderer.dispose(); throw e; }
  S.ro = new ResizeObserver(() => resize());
  bindPointer();
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => request());
  S.ready = true;
  if (S.model !== MODEL) await setModel(MODEL);
}

/**
 * Escolhe o corpo ('M' ou 'F'). Antes do 3D existir só guarda a escolha. Se o arquivo do corpo pedido falhar, fica
 * o corpo atual.
 */
let switching = null;
export async function setModel(key) {
  MODEL = key === 'F' ? 'F' : 'M';
  if (!S?.ready) return; // init() carrega o corpo escolhido
  const run = async () => {
    const want = MODEL;
    if (S.model === want) return;
    let m = S.models[want];
    if (!m) { try { m = await loadModel(want); } catch (e) { console.warn('corpo 3D indisponível:', e.message); return; } }
    if (MODEL === want) show(m);
  };
  switching = (switching || Promise.resolve()).then(run, run);
  return switching;
}
export const currentModel = () => S?.model || MODEL;

/** Aproxima a câmera (zoom e deslocamento vertical em unidades do mundo, 0 = centro). Usado pela tela do rosto. */
export function focus(zoom = 1, panY = 0) {
  if (!S) return;
  S.zoom = Math.max(0.8, Math.min(3.5, zoom)); S.pan.x = 0; S.pan.y = panY; clampPan(); syncTouch(); request();
}

/* ---------- vista lembrada por tela (pedido do André, 15/11/2026) ---------- */
// Cada tela com o corpo 3D (cfg.viewKey em attach) lembra giro, zoom e deslocamento ao voltar, também depois de fechar
// o app. Fica só neste aparelho (localStorage 'academinha.b3dview'); é conveniência: falhar ao ler ou gravar não quebra.
const VIEW_KEY = 'academinha.b3dview';
let views = null;
function loadViews() {
  if (views) return views;
  try { views = JSON.parse(localStorage.getItem(VIEW_KEY) || '{}') || {}; } catch { views = {}; }
  if (typeof views !== 'object' || Array.isArray(views)) views = {};
  return views;
}
let saveT = 0;
/** Guarda a vista atual da tela em uso (o giro de destino, se estiver girando). */
function remember() {
  const key = S?.cfg?.viewKey; if (!key) return;
  const yaw = S.tween ? S.tween.to : S.yaw;
  const tau = 2 * Math.PI;
  loadViews()[key] = { yaw: Math.round((((yaw % tau) + tau) % tau) * 1000) / 1000, zoom: Math.round(S.zoom * 1000) / 1000, x: Math.round(S.pan.x), y: Math.round(S.pan.y) };
  clearTimeout(saveT);
  saveT = setTimeout(() => { try { localStorage.setItem(VIEW_KEY, JSON.stringify(views)); } catch { /* sem armazenamento: só nesta sessão */ } }, 250);
}
/** Vista guardada de uma tela, ou null. */
export function savedView(key) {
  const v = key ? loadViews()[key] : null;
  return v && [v.yaw, v.zoom, v.x, v.y].every(Number.isFinite) ? v : null;
}
/** Vista atual (giro, zoom e deslocamento), para testes e diagnóstico. */
export const viewState = () => (S ? { yaw: S.yaw, zoom: S.zoom, x: S.pan.x, y: S.pan.y } : null);

const ensure = () => (S?.ready ? Promise.resolve() : (loading ||= init().catch((e) => { loading = null; throw e; })));

function resize() {
  if (!S?.attached) return;
  const w = S.attached.clientWidth; const h = S.attached.clientHeight;
  if (!w || !h) return;
  S.renderer.setSize(w, h, false);
  S.camera.aspect = w / h;
  S.camera.updateProjectionMatrix();
  request();
}

function place(cw = S.canvas.clientWidth, ch = S.canvas.clientHeight) {
  const { camera, size, zoom } = S;
  const vfov = (camera.fov * Math.PI) / 360;
  const w = Math.max(1, cw); const h = Math.max(1, ch);
  const hfov = Math.atan(Math.tan(vfov) * camera.aspect * Math.max(0.2, (w - 2 * S.inset) / w)); // inset: laterais livres (etiquetas)
  const dv = (size[1] / 2) * 1.08 / Math.tan(vfov);
  const dh = (size[0] / 2) * 1.12 / Math.tan(hfov);
  const dist = Math.max(dv, dh) / zoom;
  S.wpp = (2 * dist * Math.tan(vfov)) / h; // unidades do mundo por pixel
  camera.position.set(S.pan.x, S.pan.y, dist);
  camera.lookAt(S.pan.x, S.pan.y, 0);
}

function clampPan() {
  if (S.zoom <= 1.02) { S.pan.x = 0; S.pan.y = 0; return; }
  const mx = (S.size[0] / 2) * (1 - 1 / S.zoom) + 40;
  const my = (S.size[1] / 2) * (1 - 1 / S.zoom) + 60;
  S.pan.x = Math.max(-mx, Math.min(mx, S.pan.x));
  S.pan.y = Math.max(-my, Math.min(my, S.pan.y));
}

// com zoom, o arraste vertical de um dedo move a imagem (e bloqueia a rolagem da página sobre o canvas)
function syncTouch() { S.canvas.style.touchAction = S.zoom > 1.05 ? 'none' : 'pan-y'; }

function request() {
  if (S && !S.raf) S.raf = requestAnimationFrame(frame);
}

function frame(now) {
  S.raf = 0;
  if (!S.attached) return;
  if (S.tween) {
    const t = Math.min(1, (now - S.tween.t0) / S.tween.ms);
    const e = S.tween.ease === 'io' ? 0.5 - 0.5 * Math.cos(Math.PI * t) : 1 - (1 - t) ** 3;
    S.yaw = S.tween.from + (S.tween.to - S.tween.from) * e;
    if (t >= 1) S.tween = null;
  }
  S.pivot.rotation.y = S.yaw;
  place();
  if (S.pulse) pulseStep(now);
  if (S.breath) { const k = 0.5 + 0.5 * Math.sin(now / 420); for (const l of S.rim) l.intensity = 1 + 3 * k; } // aura que respira (~2,6 s)
  S.renderer.render(S.scene, S.camera);
  if (S.hook) { try { S.hook(); } catch (e) { console.warn('3D hook:', e.message); S.hook = null; } }
  if (S.tween || S.pulse || S.breath) request();
}

function bindPointer() {
  const { canvas } = S;
  const pts = new Map();
  let pinch = 0;
  syncTouch();
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture?.(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    S.moved = 0; S.tween = null;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x; const dy = e.clientY - p.y;
    if (pts.size === 1) {
      S.moved += Math.abs(dx) + Math.abs(dy);
      S.yaw += dx * 0.012; // na horizontal, gira sempre (também com zoom: pedido do André, 13/11/2026)
      if (S.zoom > 1.05) { S.pan.y += dy * S.wpp; clampPan(); } // com zoom, na vertical move a imagem (dois dedos movem para os lados)
    } else if (pts.size === 2) {
      const before = [...pts.values()];
      const mx0 = (before[0].x + before[1].x) / 2; const my0 = (before[0].y + before[1].y) / 2;
      p.x = e.clientX; p.y = e.clientY;
      const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) S.zoom = Math.max(0.8, Math.min(3.5, S.zoom * (d / pinch)));
      pinch = d; S.moved += 10;
      const mx1 = (a.x + b.x) / 2; const my1 = (a.y + b.y) / 2;
      S.pan.x -= (mx1 - mx0) * S.wpp; S.pan.y += (my1 - my0) * S.wpp; // dois dedos também deslocam
      clampPan(); syncTouch();
    }
    p.x = e.clientX; p.y = e.clientY;
    request();
  });
  const up = (e) => {
    const wasTap = pts.size === 1 && S.moved < 6 && e.type === 'pointerup';
    pts.delete(e.pointerId); pinch = 0;
    syncTouch();
    if (!wasTap && S.moved) remember();
    if (wasTap) pick(e);
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('dblclick', () => { S.zoom = 1; S.pan.x = 0; S.pan.y = 0; syncTouch(); setSide('front'); request(); });
  canvas.addEventListener('wheel', (e) => { // mouse/desktop
    e.preventDefault();
    S.zoom = Math.max(0.8, Math.min(3.5, S.zoom * (e.deltaY < 0 ? 1.1 : 0.9))); clampPan(); syncTouch(); request(); remember();
  }, { passive: false });
}

function pick(e) {
  const r = S.canvas.getBoundingClientRect();
  const ndc = new S.THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  S.ray.setFromCamera(ndc, S.camera);
  const hit = S.ray.intersectObjects(S.meshes, false)[0];
  const g = hit?.object.userData.g;
  if (g && g !== 'outro') S.cfg?.onPick?.(g);
}

export function setColors(map) {
  if (!S) return;
  S.colors = map || null;
  paint();
}

/* ---------- fase 2: acabamento, brilho, aura e pulso (só material e luz; a geometria não muda) ---------- */

// Aplica acabamento, cores de dados (calor, recuperação) e brilho por volume em todos os materiais.
// Com alguma cor de região no mapa (js/regioes.js: 'peito-sup', 'ombro-lat'...), peito, costas, ombros e trapézio pintam por
// vértice (paintRegions); só com cores de grupo, cada grupo tem uma cor só, como sempre.
const REG_GROUPS = new Set(Object.keys(REGIONS_OF));
// Grupos com alguma peça pintada por região de outro grupo (no masculino, o glúteo médio está no grupo abdutores e o vasto
// medial no adutores): também pintam por vértice, e as peças sem região deles levam a cor do grupo, como antes.
const RW_GROUPS = new Set();
const porVertice = (g) => REG_GROUPS.has(g) || RW_GROUPS.has(g);
function paint() {
  const { THREE, skin } = S;
  const regOn = !!S.colors && Object.keys(S.colors).some((k) => REGIONS[k] && S.colors[k]);
  for (const [g, m] of S.mats) {
    let c = new THREE.Color(skin.base);
    const v = S.colors?.[g]; const gl = S.glow?.[g];
    if (v) { try { c = new THREE.Color(v); } catch { /* cor inválida: mantém a base */ } } else if (gl) c = new THREE.Color(gl.color);
    const vc = regOn && porVertice(g);
    if (m.vertexColors !== vc) { m.vertexColors = vc; m.needsUpdate = true; }
    if (vc) c = new THREE.Color(0xffffff); // a cor vem dos vértices
    m.color.copy(c);
    m.metalness = skin.metal; m.roughness = skin.rough; // tudo brilhante como a pele (pedido do usuário)
    if (gl?.emit) { m.emissive.set(gl.color); m.emissiveIntensity = gl.emit; } else { m.emissive.set(0x000000); m.emissiveIntensity = 0; }
  }
  S.env.color.set(skin.env?.[0] || '#ffffff'); S.env.intensity = skin.env?.[1] || 0;
  if (regOn) paintRegions();
  request();
}

// Cor por vértice das peças de peito, costas, ombros e trapézio: mistura das cores das regiões pelos pesos da peça. Região
// sem cor no mapa: se o grupo dela tem outra região no mapa, fica na base (aquela parte não trabalhou); se o grupo não
// tem nenhuma, leva a cor do grupo.
function paintRegions() {
  const { THREE, skin } = S; const cols = S.colors;
  const base = (g) => new THREE.Color(S.glow?.[g]?.color || skin.base);
  const cor = (v, g) => { try { return new THREE.Color(v); } catch { return base(g); } };
  const grupo = (g) => (cols[g] ? cor(cols[g], g) : base(g));
  const cache = {};
  const regiao = (id) => {
    if (cache[id]) return cache[id];
    const g = REGIONS[id].g;
    const c = cols[id] ? cor(cols[id], g) : REGIONS_OF[g].some((r) => cols[r]) ? base(g) : grupo(g);
    return (cache[id] = c);
  };
  for (const mesh of S.meshes) {
    if (!porVertice(mesh.userData.g)) continue;
    const geo = mesh.geometry; const nv = geo.attributes.position.count;
    let attr = geo.attributes.color;
    if (!attr || attr.count !== nv) { attr = new THREE.BufferAttribute(new Float32Array(nv * 3), 3); geo.setAttribute('color', attr); }
    const a = attr.array; const rw = mesh.userData.rw;
    if (!rw) { const c = grupo(mesh.userData.g); for (let v = 0; v < nv; v++) { a[v * 3] = c.r; a[v * 3 + 1] = c.g; a[v * 3 + 2] = c.b; } } else {
      const k = rw.ids.length; const cs = rw.ids.map(regiao);
      for (let v = 0; v < nv; v++) {
        let r = 0; let gg = 0; let b = 0;
        for (let j = 0; j < k; j++) { const w = rw.w[v * k + j]; r += cs[j].r * w; gg += cs[j].g * w; b += cs[j].b * w; }
        a[v * 3] = r; a[v * 3 + 1] = gg; a[v * 3 + 2] = b;
      }
    }
    attr.needsUpdate = true;
  }
}

/** Para os testes: cor média (r, g, b) dos vértices da peça `nome` em que a região `id` pesa mais de 0,9; null se a peça não
 *  está pintando por vértice agora. */
export function regionColorOf(nome, id) {
  const mesh = S?.meshes.find((m) => m.userData.n === nome);
  const rw = mesh?.userData.rw; const a = mesh?.geometry.attributes.color?.array;
  if (!rw || !a || !mesh.material.vertexColors) return null;
  const j = rw.ids.indexOf(id); const k = rw.ids.length; if (j < 0) return null;
  const s = [0, 0, 0]; let c = 0;
  for (let v = 0; v < a.length / 3; v++) if (rw.w[v * k + j] > 0.9) { s[0] += a[v * 3]; s[1] += a[v * 3 + 1]; s[2] += a[v * 3 + 2]; c++; }
  return c ? s.map((x) => x / c) : null;
}

/** Para os testes: cor (r, g, b) do material de um grupo. */
export const groupColorOf = (g) => { const m = S?.mats.get(g); return m ? [m.color.r, m.color.g, m.color.b] : null; };

/** Acabamento (objeto de progress.SKINS). */
export function setSkin(skin) {
  if (!S) return;
  S.skin = skin || SKINS.gesso;
  paint();
}

/** Brilho por músculo: { grupo: { color, emit } } ou null. */
export function setGlow(map) {
  if (!S) return;
  S.glow = map || null;
  paint();
}

/** Aura do nível: cor da luz de contorno, ou null para desligar. */
export function setAura(color) {
  if (!S) return;
  S.auraColor = color || null; if (!color) S.breath = false;
  for (const l of S.rim) { l.color.set(color || '#ffffff'); l.intensity = color ? 2.4 : 0; }
  request();
}

/** Aura que "respira" (azul gelo, pedido do André em 17/11/2026): a luz de contorno sobe e desce sem parar. Só quando o app
 *  liga (animações ativas, sem "reduzir movimento"); desligada, a aura fica fixa. */
export function setAuraBreath(on) {
  if (!S) return;
  S.breath = !!on && !!S.auraColor;
  if (!S.breath) for (const l of S.rim) l.intensity = S.auraColor ? 2.4 : 0;
  request();
}

/** Pulso verde nos grupos (cerca de 1,8 s, 3 batidas). Com "reduzir movimento", só acende. */
export function pulse(groups, ms = 1800) {
  if (!S || !groups?.length) return;
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  S.pulse = { groups: new Set(groups), t0: performance.now(), ms: reduce ? 0 : ms };
  request();
}
function pulseStep(now) {
  const p = S.pulse; const t = p.ms ? (now - p.t0) / p.ms : 1;
  if (t >= 1) { S.pulse = null; paint(); return; }
  const k = 0.5 - 0.5 * Math.cos(t * Math.PI * 6); // 3 batidas
  for (const g of p.groups) { const m = S.mats.get(g); if (!m) continue; m.emissive.set(getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#c6ff3d'); m.emissiveIntensity = 0.15 + 0.55 * k; }
}

/** side: 'front' | 'back'. Gira pelo caminho mais curto. */
export function setSide(side, instant = false) {
  if (!S) return;
  const target = side === 'back' ? Math.PI : 0;
  const k = Math.round((S.yaw - target) / (2 * Math.PI));
  const to = target + k * 2 * Math.PI;
  if (instant) { S.yaw = to; S.tween = null; } else S.tween = { from: S.yaw, to, t0: performance.now(), ms: 450 };
  request();
  remember();
}

/** Uma volta inteira, devagar (fim do treino). Com "reduzir movimento" não gira. Tocar no corpo interrompe. */
export function spin(ms = 6000) {
  if (!S?.attached) return false;
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  S.tween = { from: S.yaw, to: S.yaw + 2 * Math.PI, t0: performance.now(), ms, ease: 'io' };
  request();
  return true;
}

export const currentSide = () => (S && Math.cos(S.yaw) < 0 ? 'back' : 'front');

/* ---------- forma do corpo (proporções do usuário e crescimento simulado) ---------- */

/** Centro e eixo principal (PCA por iteração de potência) de uma lista de posições xyz. */
function pcaAxis(pos) {
  const n = pos.length / 3; const c = [0, 0, 0];
  for (let i = 0; i < pos.length; i += 3) { c[0] += pos[i]; c[1] += pos[i + 1]; c[2] += pos[i + 2]; }
  c[0] /= n; c[1] /= n; c[2] /= n;
  const C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < pos.length; i += 3) {
    const d0 = pos[i] - c[0]; const d1 = pos[i + 1] - c[1]; const d2 = pos[i + 2] - c[2];
    C[0] += d0 * d0; C[1] += d0 * d1; C[2] += d0 * d2; C[4] += d1 * d1; C[5] += d1 * d2; C[8] += d2 * d2;
  }
  C[3] = C[1]; C[6] = C[2]; C[7] = C[5];
  let v = [0, 0, 1];
  for (let it = 0; it < 40; it++) {
    const w = [C[0] * v[0] + C[1] * v[1] + C[2] * v[2], C[3] * v[0] + C[4] * v[1] + C[5] * v[2], C[6] * v[0] + C[7] * v[1] + C[8] * v[2]];
    const len = Math.hypot(w[0], w[1], w[2]) || 1; v = [w[0] / len, w[1] / len, w[2] / len];
  }
  return { c, a: v };
}

// escala radial: afasta o ponto do eixo (c, a) pelo fator k, sem mexer na posição ao longo do eixo
function radial(out, i, c, a, k) {
  const d0 = out[i] - c[0]; const d1 = out[i + 1] - c[1]; const d2 = out[i + 2] - c[2];
  const t = d0 * a[0] + d1 * a[1] + d2 * a[2];
  out[i] = c[0] + a[0] * t + (d0 - a[0] * t) * k;
  out[i + 1] = c[1] + a[1] * t + (d1 - a[1] * t) * k;
  out[i + 2] = c[2] + a[2] * t + (d2 - a[2] * t) * k;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Aplica a forma. spec = { seg: {segmento: k}, grow: {grupo: fator de raio}, axes: ref.axes } ou null (forma original).
 * 1º) cada músculo engrossa em volta do próprio eixo (crescimento simulado);
 * 2º) o segmento inteiro engrossa em volta do eixo do segmento (proporções medidas). No tórax o efeito some aos
 *     poucos para baixo, para não abrir degrau com o abdômen e a lombar (que não são escalados).
 */
export function setShape(spec, reapply = false) {
  if (!S) return;
  if (!reapply) S.shape = spec || null;
  if (!spec && !S.meshes.some((m) => m.userData.orig)) return;
  for (const f of S.shapeFns || []) { try { f(spec); } catch (e) { console.warn('3D forma (cabeça):', e.message); } }
  for (const mesh of S.meshes) {
    const attr = mesh.geometry.attributes.position;
    const ud = mesh.userData;
    if (!ud.orig) { if (!spec) continue; ud.orig = attr.array.slice(); ud.ax = pcaAxis(ud.orig); }
    const out = attr.array; out.set(ud.orig);
    if (spec) {
      const g = spec.grow?.[ud.g] ?? 1;
      const seg = segmentOf(ud.g, ud.s);
      const k = seg ? spec.seg?.[seg] ?? 1 : 1;
      const ax = seg ? spec.axes?.[seg] : null;
      for (let i = 0; i < out.length; i += 3) {
        if (g !== 1) radial(out, i, ud.ax.c, ud.ax.a, g);
        if (k !== 1 && ax) radial(out, i, ax.c, ax.a, seg === 'chest' ? 1 + (k - 1) * smooth(950, 1100, ud.orig[i + 2]) : k);
      }
    }
    attr.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
    mesh.geometry.computeBoundingSphere();
  }
  request();
}

/* ---------- etiquetas da tela Corpo: enquadramento, gancho por quadro e projeção de pontos ---------- */

/** Reserva `px` de cada lado do canvas: o corpo é enquadrado na faixa do meio (a tela Corpo põe etiquetas nas laterais). */
export function setInset(px) {
  if (!S) return;
  S.inset = Math.max(0, px || 0);
  request();
}

/** `fn` roda depois de cada quadro desenhado (giro, zoom, forma, cores). null desliga. Zera a cada attach. */
export function setFrameHook(fn) {
  if (!S) return;
  S.hook = fn || null;
  request();
}

// Ponto de âncora de um grupo, visto de frente (dir 'front', −y do modelo) ou de costas, na metade x<0 (half −1) ou x>0:
// o vértice mais exposto naquela direção perto do centro do grupo. Guarda a malha e o índice do vértice, então o ponto
// acompanha a forma (setShape); a normal é a média das normais vizinhas na geometria original.
function anchorOf(g, dir, half) {
  const key = `${g}|${dir}|${half}`;
  if (S.anchors.has(key)) return S.anchors.get(key);
  const sgn = dir === 'back' ? 1 : -1;
  const list = S.meshes.filter((m) => m.userData.g === g);
  let n = 0; let cx = 0; let cz = 0;
  const src = (m) => m.userData.orig || m.geometry.attributes.position.array;
  for (const m of list) { const a = src(m); for (let i = 0; i < a.length; i += 3) if (a[i] * half > 0) { cx += a[i]; cz += a[i + 2]; n++; } }
  let best = null;
  if (n) {
    cx /= n; cz /= n;
    let sx = 0; let sz = 0;
    for (const m of list) { const a = src(m); for (let i = 0; i < a.length; i += 3) if (a[i] * half > 0) { sx += (a[i] - cx) ** 2; sz += (a[i + 2] - cz) ** 2; } }
    const rx = Math.max(12, Math.sqrt(sx / n) * 0.6); const rz = Math.max(12, Math.sqrt(sz / n) * 0.6);
    const cand = [];
    for (const m of list) {
      const a = src(m);
      for (let i = 0; i < a.length; i += 3) {
        if (a[i] * half <= 0) continue;
        const d = ((a[i] - cx) / rx) ** 2 + ((a[i + 2] - cz) / rz) ** 2;
        if (d > 2.5) continue;
        cand.push({ score: a[i + 1] * sgn - 15 * d, mesh: m, i: i / 3, d }); // mais exposto na direção, preferindo o centro
      }
    }
    // O melhor ponto que nenhuma outra peça cobre, olhando de frente (ou de costas). Ex.: no corpo feminino o centro do
    // peitoral fica atrás da mama, e o ponto do peito tem que cair no peitoral visível, não na mama.
    cand.sort((p, q) => (p.d <= 1) - (q.d <= 1) || p.score - q.score).reverse();
    // Teste no referencial do próprio modelo (vista ortográfica de frente ou de costas): não depende do giro do momento
    // em que a etiqueta pede o ponto. Raio central primeiro; a margem de 5 mm só no candidato que passar.
    const { THREE } = S; S.scene.updateMatrixWorld();
    const others = S.meshes.filter((m) => m.visible);
    const mw = list[0].matrixWorld;
    const wd = new THREE.Vector3(0, sgn, 0).transformDirection(mw); // do ponto para o observador
    const ax = new THREE.Vector3(1, 0, 0).transformDirection(mw); const az = new THREE.Vector3(0, 0, 1).transformDirection(mw);
    const back = wd.clone().negate();
    const o = new THREE.Vector3();
    const sees = (target, exact) => {
      S.ray.set(target.clone().addScaledVector(wd, 5000), back);
      const hit = S.ray.intersectObjects(others, false)[0];
      return hit && hit.object.userData.g === g && (!exact || hit.point.distanceTo(target) < 3); // o próprio ponto, não outra face
    };
    for (const c of cand.slice(0, 60)) {
      const a = src(c.mesh);
      o.set(a[c.i * 3], a[c.i * 3 + 1], a[c.i * 3 + 2]).applyMatrix4(c.mesh.matrixWorld);
      if (!sees(o, true)) continue;
      if ([[5, 0], [-5, 0], [0, 5], [0, -5]].every(([dx, dz]) => sees(o.clone().addScaledVector(ax, dx).addScaledVector(az, dz), false))) { best = c; break; }
    }
    best ||= cand.filter((c) => c.d <= 1).sort((p, q) => q.score - p.score)[0] || null;
  }
  if (best) {
    const a = src(best.mesh); const nr = best.mesh.geometry.attributes.normal.array; const i = best.i * 3;
    const nv = [0, 0, 0];
    for (let j = 0; j < a.length; j += 3) {
      if ((a[j] - a[i]) ** 2 + (a[j + 1] - a[i + 1]) ** 2 + (a[j + 2] - a[i + 2]) ** 2 > 900) continue; // 30 mm
      if (nr[j] * nr[i] + nr[j + 1] * nr[i + 1] + nr[j + 2] * nr[i + 2] < 0) continue; // a outra face de uma peça fina
      nv[0] += nr[j]; nv[1] += nr[j + 1]; nv[2] += nr[j + 2];
    }
    const len = Math.hypot(...nv) || 1;
    best.n = new S.THREE.Vector3(nv[0] / len, nv[1] / len, nv[2] / len);
  }
  S.anchors.set(key, best);
  return best;
}

/**
 * Projeta as âncoras na tela. list = [{ g, dir: 'front'|'back', half: −1|1 }]. Devolve, na mesma ordem,
 * { x, y } em px do canvas, `facing` (cosseno entre a normal e a direção da câmera; > 0 = virado para ela) e
 * `inside` (dentro do canvas), ou null se o grupo não existe no modelo.
 */
export function projectAnchors(list) {
  if (!S?.attached) return list.map(() => null);
  const { THREE, camera, canvas } = S;
  const w = canvas.clientWidth; const h = canvas.clientHeight;
  const p = new THREE.Vector3(); const nw = new THREE.Vector3(); const v = new THREE.Vector3();
  return list.map(({ g, dir, half }) => {
    const an = anchorOf(g, dir, half);
    if (!an) return null;
    const a = an.mesh.geometry.attributes.position.array; const i = an.i * 3;
    p.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(an.mesh.matrixWorld);
    nw.copy(an.n).transformDirection(an.mesh.matrixWorld);
    const facing = v.copy(camera.position).sub(p).normalize().dot(nw);
    p.project(camera);
    const x = ((p.x + 1) / 2) * w; const y = ((1 - p.y) / 2) * h;
    return { x, y, facing, inside: x >= 0 && x <= w && y >= 0 && y <= h };
  });
}

/**
 * Foto do corpo 3D num canvas 2D, para os cartões de compartilhar (fundo transparente). Usa a forma atual (na tela
 * Corpo, as proporções e a semana da barra) e o acabamento em uso.
 * opts: { w, h, colors, glow, yaw (radianos; 0 = de frente) } ou { w, keepView: true } para a mesma posição, zoom e
 * enquadramento da tela (a altura sai da proporção do canvas na tela). Sem WebGL devolve null.
 */
export async function snapshot({ w = 900, h = 1200, colors, glow, yaw = 0, keepView = false } = {}) {
  try { await ensure(); } catch { return null; }
  await (switching || Promise.resolve());
  const cw = S.canvas.clientWidth; const ch = S.canvas.clientHeight;
  if (keepView && cw && ch) h = Math.round((w * ch) / cw);
  const keep = { colors: S.colors, glow: S.glow, yaw: S.yaw, zoom: S.zoom, pan: { ...S.pan }, inset: S.inset, pr: S.renderer.getPixelRatio(), aspect: S.camera.aspect };
  try {
    if (colors !== undefined) S.colors = colors || null;
    if (glow !== undefined) S.glow = glow || null;
    paint();
    if (!keepView) { S.yaw = yaw; S.zoom = 1; S.pan.x = 0; S.pan.y = 0; S.inset = 0; } else if (S.tween) S.yaw = S.tween.to;
    const inset = keepView && cw ? (S.inset * w) / cw : 0;
    S.renderer.setPixelRatio(1);
    S.renderer.setSize(w, h, false);
    S.camera.aspect = w / h; S.camera.updateProjectionMatrix();
    S.pivot.rotation.y = S.yaw;
    const inset0 = S.inset; S.inset = inset;
    place(w, h);
    S.inset = inset0;
    S.renderer.render(S.scene, S.camera);
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    out.getContext('2d').drawImage(S.canvas, 0, 0, w, h); // no mesmo passo do desenho (sem preserveDrawingBuffer)
    return out;
  } finally {
    S.colors = keep.colors; S.glow = keep.glow; S.yaw = keep.yaw; S.zoom = keep.zoom; S.pan.x = keep.pan.x; S.pan.y = keep.pan.y; S.inset = keep.inset;
    S.renderer.setPixelRatio(keep.pr); S.camera.aspect = keep.aspect; S.camera.updateProjectionMatrix();
    paint();
    if (S.attached) resize(); else request();
  }
}

/** Encaixa o canvas em `el`. Retorna true se o 3D está ativo (senão o conteúdo 2D de `el` permanece). */
export async function attach(el, cfg) {
  try { await ensure(); } catch (e) { console.warn('3D indisponível:', e.message); return false; }
  if (!el.isConnected) return false;
  detach();
  el.replaceChildren(S.canvas);
  S.attached = el; S.cfg = null; S.zoom = 1; S.pan.x = 0; S.pan.y = 0; S.inset = 0; S.hook = null; syncTouch(); // cfg só depois de posicionar
  S.ro.observe(el);
  resize();
  S.colors = cfg.colors || null; S.glow = cfg.glow || null; S.pulse = null;
  S.skin = cfg.skin || SKINS.gesso;
  paint();
  setAura(cfg.aura || null);
  if (cfg.pulse) pulse(cfg.pulse);
  const v = savedView(cfg.viewKey);
  if (v) { S.yaw = v.yaw; S.tween = null; S.zoom = Math.max(0.8, Math.min(3.5, v.zoom)); S.pan.x = v.x; S.pan.y = v.y; clampPan(); syncTouch(); } else setSide(cfg.side || 'front', true);
  S.cfg = cfg;
  request();
  return true;
}

export function detach() {
  if (!S?.attached) return;
  S.ro.disconnect();
  S.attached = null; S.hook = null;
  if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
}
