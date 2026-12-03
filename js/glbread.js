// Leitor mínimo de GLB (glTF binário 2.0) para a cabeça do avatar. Função pura, sem DOM, testada em Node.
// Lê só geometria: posições, índices e as transformações dos nós. Texturas, materiais, imagens, animações e
// metadados de pessoa (nome do arquivo, câmeras, luzes) são ignorados e nunca guardados.
// Recusa o que não sabe ler com mensagem clara (compressão Draco/meshopt, acima dos limites).

export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_TRIS = 40000;
const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const NCOMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

export class GlbError extends Error {}
const fail = (m) => { throw new GlbError(m); };

function toBuffer(data) {
  if (data instanceof ArrayBuffer) return data;
  if (ArrayBuffer.isView(data)) return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
  return fail('Arquivo inválido.');
}

/** Separa o GLB em { json, bin }. */
export function parseContainer(data) {
  const buf = toBuffer(data);
  if (buf.byteLength > MAX_BYTES) fail('Arquivo grande demais (máximo 10 MB). Exporte a cabeça sem textura.');
  if (buf.byteLength < 28) fail('Arquivo vazio ou truncado.');
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) fail('Não é um arquivo .glb (esperava glTF binário).');
  if (dv.getUint32(4, true) !== 2) fail('Só glTF 2.0 é aceito.');
  const total = Math.min(dv.getUint32(8, true), buf.byteLength);
  let off = 12; let json = null; let bin = null;
  while (off + 8 <= total) {
    const len = dv.getUint32(off, true); const type = dv.getUint32(off + 4, true); off += 8;
    if (off + len > buf.byteLength) fail('Arquivo truncado.');
    if (type === 0x4e4f534a && !json) {
      try { json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off, len))); } catch { fail('Cabeçalho do glTF ilegível.'); }
    } else if (type === 0x004e4942 && !bin) bin = new Uint8Array(buf, off, len);
    off += len + ((4 - (len % 4)) % 4);
  }
  if (!json) fail('glTF sem cabeçalho.');
  return { json, bin };
}

function accessor(json, bin, i, wantComps) {
  const a = json.accessors?.[i]; if (!a) fail('Acessor inexistente.');
  if (a.sparse) fail('Acessor esparso não é aceito. Exporte sem "sparse".');
  const T = CT[a.componentType]; const nc = NCOMP[a.type];
  if (!T || !nc) fail('Tipo de dado não suportado.');
  if (wantComps && nc !== wantComps) fail('Dimensão de dado inesperada.');
  if (a.bufferView == null) return new T(a.count * nc);
  const v = json.bufferViews?.[a.bufferView]; if (!v) fail('bufferView inexistente.');
  if (v.buffer !== 0 || !bin) fail('Dados externos ao arquivo (.bin separado) não são aceitos.');
  const off = (v.byteOffset || 0) + (a.byteOffset || 0);
  const stride = v.byteStride || T.BYTES_PER_ELEMENT * nc;
  if (off + (a.count - 1) * stride + T.BYTES_PER_ELEMENT * nc > bin.byteLength) fail('Dados fora do arquivo.');
  const out = new T(a.count * nc);
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
  for (let e = 0; e < a.count; e++) for (let c = 0; c < nc; c++) out[e * nc + c] = dv[get](off + e * stride + c * T.BYTES_PER_ELEMENT, true);
  return out;
}

const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
// colunas (formato do glTF): m[col*4+row]
function mul(a, b) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}
function nodeMatrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1]; const [sx, sy, sz] = n.scale || [1, 1, 1]; const [tx, ty, tz] = n.translation || [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1,
  ];
}

/**
 * Lê o GLB e devolve a geometria já no mundo da cena (transformações dos nós aplicadas), juntando todas as malhas:
 * { pos: Float32Array (xyz), idx: Uint32Array, tris, bbox: [x0,y0,z0,x1,y1,z1], extras } (eixos do glTF: Y para cima,
 * rosto para +Z). `extras` é o que o script do Blender gravou em extras.academinha (marcos), se existir.
 */
export function readGlb(data) {
  const { json, bin } = parseContainer(data);
  const req = json.extensionsRequired || [];
  if (req.includes('KHR_draco_mesh_compression')) fail('Compressão Draco não é aceita. Exporte o GLB sem compressão.');
  if (req.includes('EXT_meshopt_compression')) fail('Compressão meshopt não é aceita. Exporte o GLB sem compressão.');
  if (req.length) fail(`Extensão obrigatória não suportada: ${req[0]}.`);
  const nodes = json.nodes || [];
  const sceneNodes = json.scenes?.[json.scene ?? 0]?.nodes ?? nodes.map((_, i) => i).filter((i) => !nodes.some((n) => n.children?.includes(i)));
  const pos = []; const idx = []; let base = 0; let tris = 0;
  const visit = (i, parent, depth) => {
    if (depth > 64) fail('Hierarquia de nós profunda demais.');
    const n = nodes[i]; if (!n) return;
    const m = mul(parent, nodeMatrix(n));
    if (n.mesh != null) {
      const mesh = json.meshes?.[n.mesh];
      for (const p of mesh?.primitives || []) {
        if ((p.mode ?? 4) !== 4) continue; // só triângulos
        if (p.attributes?.POSITION == null) continue;
        const P = accessor(json, bin, p.attributes.POSITION, 3);
        const nv = P.length / 3;
        const I = p.indices != null ? accessor(json, bin, p.indices, 1) : Uint32Array.from({ length: nv }, (_, k) => k);
        if (I.length % 3) fail('Índices não formam triângulos.');
        tris += I.length / 3;
        if (tris > MAX_TRIS) fail(`Malha com triângulos demais (máximo ${MAX_TRIS}). Reduza no Blender (Decimate).`);
        for (let k = 0; k < nv; k++) {
          const x = P[k * 3]; const y = P[k * 3 + 1]; const z = P[k * 3 + 2];
          pos.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
        }
        for (const v of I) { if (v >= nv) fail('Índice fora da malha.'); idx.push(v + base); }
        base += nv;
        // espelhamento (determinante negativo) vira os triângulos do avesso: corrige o sentido
        const det = m[0] * (m[5] * m[10] - m[9] * m[6]) - m[4] * (m[1] * m[10] - m[9] * m[2]) + m[8] * (m[1] * m[6] - m[5] * m[2]);
        if (det < 0) for (let t = idx.length - I.length; t < idx.length; t += 3) { const s = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = s; }
      }
    }
    for (const c of n.children || []) visit(c, m, depth + 1);
  };
  for (const i of sceneNodes) visit(i, IDENT, 0);
  if (!tris) fail('Nenhuma malha de triângulos no arquivo.');
  const P = Float32Array.from(pos);
  for (const v of P) if (!Number.isFinite(v)) fail('Coordenadas inválidas (NaN) na malha.');
  const bbox = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { bbox[k] = Math.min(bbox[k], P[i + k]); bbox[k + 3] = Math.max(bbox[k + 3], P[i + k]); }
  // o exportador do Blender grava as propriedades personalizadas em extras do nó, da cena ou do arquivo
  const extras = json.extras?.academinha ?? json.scenes?.find((x) => x.extras?.academinha)?.extras.academinha
    ?? nodes.find((x) => x.extras?.academinha)?.extras.academinha ?? null;
  return { pos: P, idx: Uint32Array.from(idx), tris, bbox, extras };
}
