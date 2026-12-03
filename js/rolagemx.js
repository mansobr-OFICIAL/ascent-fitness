/*
 * Fileiras que rolam de lado (botões de filtro: músculos, atalhos da busca, pastas das rotinas...). Pedido do André, 30/11/2026:
 * tocar num botão do meio da fileira redesenhava a fileira e ela voltava ao primeiro botão. Aqui se guarda onde cada fileira
 * estava antes de redesenhar e se devolve depois. Só as que estavam roladas (scrollLeft > 0); cada uma é achada de novo pelo
 * id ou pela classe, na mesma ordem em que aparece.
 */
const chave = (el) => (el.id ? `#${el.id}` : `${el.tagName}.${el.className}`);
const doMesmoTipo = (root, k) => [...root.querySelectorAll('*')].filter((x) => chave(x) === k);

/** Onde estavam as fileiras roladas de lado dentro de root: [{ k, i, x }]. */
export function guarda(root) {
  if (!root) return [];
  const out = []; const vistos = new Map();
  for (const el of root.querySelectorAll('*')) {
    const k = chave(el); const i = vistos.get(k) || 0; vistos.set(k, i + 1);
    if (el.scrollLeft > 0) out.push({ k, i, x: el.scrollLeft });
  }
  return out;
}

/** Põe cada fileira de volta onde estava (as que não existem mais são ignoradas). */
export function devolve(root, salvas) {
  if (!root || !salvas?.length) return;
  for (const { k, i, x } of salvas) { const el = doMesmoTipo(root, k)[i]; if (el) el.scrollLeft = x; }
}

/** Roda fn (que redesenha o que está dentro de root) mantendo a rolagem de lado das fileiras. */
export function mantem(root, fn) { const s = guarda(root); const r = fn(); devolve(root, s); return r; }
