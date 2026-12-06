// Vias clássicas: marcas Bronze, Prata e Ouro por Wod clássico e o Grau de Wod (funções puras, sem imports, sem DOM).
// As marcas vêm só dos carimbos da sessão (wod.xp, wod.cl e wod.via, gravados uma vez ao finalizar o treino).
// Este arquivo nunca lê o catálogo, para que corrigir um número do catálogo não tire marca de ninguém.

export const MARCAS = ['', 'Bronze', 'Prata', 'Ouro'];
export const GRAUS = [1, 4, 8, 12, 16, 22, 28, 36, 45];

const CL = /^([a-z0-9-]{1,24})\.(ini|rx)$/;

/** Carimbo de via de uma sessão: { id, nivel, via } ou null quando o carimbo não é válido. */
export function viaDe(sess) {
  const w = sess?.wod;
  if (!w || w.xp !== 2 || !Number.isInteger(w.via) || w.via < 1 || w.via > 3 || typeof w.cl !== 'string') return null;
  const m = CL.exec(w.cl);
  return m ? { id: m[1], nivel: m[2], via: w.via } : null;
}

/** Refaz o histórico em ordem de data: marca por via, sessões que trouxeram marca nova e total de marcas. */
export function marcas(sessions) {
  const porVia = Object.create(null);
  const novas = new Map();
  let total = 0;
  const ordem = (sessions || []).map((x, i) => [x, i]).sort((a, b) => (a[0].date - b[0].date) || (a[1] - b[1]));
  for (const [sess] of ordem) {
    const v = viaDe(sess);
    if (!v) continue;
    const p = porVia[v.id] || (porVia[v.id] = { marca: 0, datas: [null, null, null], sess: [null, null, null] });
    if (v.via <= p.marca) continue;
    const ganhas = [];
    for (let m = p.marca + 1; m <= v.via; m++) { p.datas[m - 1] = sess.date; p.sess[m - 1] = sess.id; ganhas.push(m); }
    p.marca = v.via;
    total += ganhas.length;
    novas.set(sess, { id: v.id, marcas: ganhas });
  }
  return { porVia, novas, total };
}

/** Grau de Wod: quantos limites já foram batidos, o próximo limite e quantas marcas faltam. */
export function grau(total) {
  const n = GRAUS.filter((g) => g <= total).length;
  const prox = n < GRAUS.length ? GRAUS[n] : null;
  return { n, prox, faltam: prox === null ? 0 : prox - total };
}

/** Nomes das marcas em texto: "Bronze", "Bronze e Prata", "Bronze, Prata e Ouro". */
export function marcasTxt(list) {
  const nomes = (list || []).map((m) => MARCAS[m]);
  return nomes.length < 2 ? nomes.join('') : nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1];
}

/** Marcas que somem do paredão se a sessão s for apagada (as que nenhum outro treino dá). */
export function perdidas(sessions, s) {
  const antes = marcas(sessions).porVia;
  const depois = marcas((sessions || []).filter((x) => x !== s)).porVia;
  const out = [];
  for (const id of Object.keys(antes)) {
    const a = antes[id].marca;
    const d = depois[id]?.marca || 0;
    if (a > d) out.push({ id, marcas: Array.from({ length: a - d }, (_, i) => d + 1 + i) });
  }
  return out;
}
