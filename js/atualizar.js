// Aviso de versão nova (pedido do André, 28 e 29/11/2026; desenho em docs/superpowers/specs/2026-11-28-aviso-de-atualizacao-design.md).
// No Android, ao abrir, o app pergunta à planilha de uso (o doGet do script em docs/planilha-uso/Codigo.gs) qual é a versão mais nova e o
// link do APK no Drive. Se for mais nova que a instalada, o app mostra a janela com "Atualizar" (abre o link; o celular baixa e a pessoa toca
// para instalar) e "Agora não" (cala aquela versão por 24 horas). Este módulo só tem as regras, sem tela; a tela fica em js/app.js.
import { cmpVer } from './changelog.js';

export const ADIA_MS = 86400000; // "Agora não" dura 24 horas
export const BUSCA_MS = 8000;    // planilha que não responde em 8 s: desiste sem avisar, sem travar a abertura

const VERSAO = /^\d{1,3}(\.\d{1,3}){0,3}$/;

/** Link que baixa o APK direto: os formatos de compartilhar do Drive viram `uc?export=download&id=`; outro https fica; o resto vira ''. */
export function linkBaixar(link) {
  if (typeof link !== 'string') return '';
  const s = link.trim();
  if (!/^https:\/\//i.test(s)) return '';
  const m = s.match(/^https:\/\/drive\.google\.com\/(?:file\/d\/([\w-]+)|(?:open|uc)\?(?:[^#]*&)?id=([\w-]+))/i);
  return m ? `https://drive.google.com/uc?export=download&id=${m[1] || m[2]}` : s;
}

/** true se `remota` (vinda da planilha) for uma versão válida e maior que a `instalada`. */
export function temNova(instalada, remota) {
  return typeof remota === 'string' && VERSAO.test(remota) && cmpVer(remota, instalada) > 0;
}

/** O "Agora não" de `adia` ({ v, ate }) ainda vale para a versão `remota`? Versão diferente da adiada avisa na hora. */
export function adiado(adia, remota, agora) {
  return !!adia && adia.v === remota && Number(adia.ate) > agora;
}

/** O que gravar ao tocar em "Agora não". */
export function adiar(remota, agora) { return { v: remota, ate: agora + ADIA_MS }; }

/** Pergunta à planilha; { versao, link } (link já de baixar direto) ou null se não houver endereço, falhar, demorar ou vier torta. */
export async function buscar(url, { fetcher = globalThis.fetch, ms = BUSCA_MS } = {}) {
  if (!url || typeof fetcher !== 'function') return null;
  const ctl = new AbortController(); const tempo = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetcher(url, { signal: ctl.signal, cache: 'no-store' });
    if (!r || !r.ok) return null;
    const o = await r.json();
    const versao = typeof o?.versao === 'string' ? o.versao.trim() : '';
    const link = linkBaixar(o?.link);
    return versao && link ? { versao, link } : null;
  } catch { return null; } finally { clearTimeout(tempo); }
}
