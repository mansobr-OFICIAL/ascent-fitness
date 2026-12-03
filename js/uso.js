// Dados de uso do app, para o André saber quem está usando (pedido dele em 26/11/2026, ao enviar o APK a um familiar e a um amigo).
//
// O que existe: na primeira abertura o app pede NOME e TELEFONE (obrigatórios, com aviso e aceite) e os envia à planilha Google do André
// (Google Apps Script, ver docs/planilha-uso/). Depois, a cada abertura envia "abriu"; enquanto o app está aberto (na tela ou no fundo) envia "ativo" a cada
// minuto (é daí que sai "quem está online agora" e o tempo de uso); ao sair envia "saiu". Vai junto só o que é do app: um código
// aleatório da instalação, a versão e a plataforma. NÃO vai nenhum treino, medida, foto ou outro dado pessoal do app.
//
// Nome, telefone e e-mail (27/11/2026) moram no PERFIL do app (Ajustes > Perfil), onde a pessoa vê e corrige; são obrigatórios e nunca ficam
// vazios. Toda mudança neles é reenviada à planilha (evento "cadastro" de novo, que atualiza a linha da pessoa). Daqui só sai o que é
// destes três campos e do uso do próprio app; nenhum treino, medida ou foto.
// Aqui estão as contas e o envio, sem tela. A tela de cadastro e a ligação com o app ficam em js/app.js.
import { USO_URL, USO_CHAVE } from './uso-config.js';

export const KEY = 'academinha.uso'; // { id, ok (cadastro enviado), pend (cadastro por enviar), sig (o que a planilha já recebeu) }: fora de academinha.v1, então nunca entra em backup
export const KEY_URL = 'academinha.uso.url'; // só para testes: troca o endereço de envio neste aparelho
export const PING_MS = 60000;

/** Endereço de envio de agora ('' = recurso desligado). */
export function endereco() {
  try { const o = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY_URL) : null; if (o) return o; } catch { /* sem armazenamento */ }
  if (typeof navigator !== 'undefined' && navigator.webdriver) return ''; // testes automáticos (e2e) nunca enviam nada à planilha de verdade, a menos que usem o endereço de teste acima
  return USO_URL;
}

/* ---------- contas ---------- */

/** Nome limpo: espaços repetidos viram um, no máximo 40 letras (o mesmo limite do nome do perfil). */
export const nomeLimpo = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
/** O nome serve? Pelo menos 2 letras. */
export const nomeOk = (s) => (nomeLimpo(s).match(/\p{L}/gu) || []).length >= 2;
/** Só os dígitos do telefone, sem o 55 do Brasil na frente quando sobram 10 ou 11 dígitos. */
export function telefoneLimpo(s) {
  let d = String(s ?? '').replace(/\D/g, '');
  if (d.length >= 12 && d.startsWith('55')) d = d.slice(2);
  return d.slice(0, 15);
}
/** O telefone serve? DDD + número: 10 ou 11 dígitos (e o número de celular, com 9 na frente, tem 11). */
export const telefoneOk = (s) => { const d = telefoneLimpo(s); return d.length === 10 || d.length === 11; };
/** "(11) 91234-5678" enquanto a pessoa digita. */
export function telefoneBonito(s) {
  const d = telefoneLimpo(s); if (d.length <= 2) return d;
  const ddd = `(${d.slice(0, 2)}) `; const r = d.slice(2); if (r.length <= 4) return ddd + r;
  const corte = d.length === 11 ? 5 : 4; // celular (11 dígitos) corta depois de 5; fixo ou número ainda incompleto, depois de 4
  return `${ddd}${r.slice(0, corte)}-${r.slice(corte)}`;
}
/** E-mail limpo: sem espaços nas pontas, em minúsculas, no máximo 80 letras (espaço no meio faz o e-mail ser recusado, não é apagado). */
export const emailLimpo = (s) => String(s ?? '').trim().toLowerCase().slice(0, 80);
/** O e-mail serve? algo@dominio.xx (só a forma; o app não confere se a caixa existe). */
export const emailOk = (s) => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(emailLimpo(s));
/** Mensagem de cada campo que não serve (a mesma no cadastro e no Perfil). */
export const ERRO = { nome: 'Escreva o seu nome.', telefone: 'Escreva o telefone com DDD, por exemplo (11) 91234-5678.', email: 'Escreva o seu melhor e-mail, por exemplo nome@email.com.' };
/** Os três campos juntos: { ok, nome, telefone, email, erros: { nome?, telefone?, email?, aceite? } }. `aceite: null` = não pedir (quem já aceitou antes). */
export function conferir({ nome, telefone, email, aceite }) {
  const erros = {};
  if (!nomeOk(nome)) erros.nome = ERRO.nome;
  if (!telefoneOk(telefone)) erros.telefone = ERRO.telefone;
  if (!emailOk(email)) erros.email = ERRO.email;
  if (aceite === false || aceite === undefined) erros.aceite = 'Marque que você está de acordo.';
  return { ok: !Object.keys(erros).length, nome: nomeLimpo(nome), telefone: telefoneLimpo(telefone), email: emailLimpo(email), erros };
}

/** Os três dados que moram no perfil (profile.name, profile.phone, profile.email), já limpos. */
export const dadosDoPerfil = (p) => ({ nome: nomeLimpo(p?.name), telefone: telefoneLimpo(p?.phone), email: emailLimpo(p?.email) });
/** O perfil tem os três, todos válidos? */
export const perfilCompleto = (p) => { const d = dadosDoPerfil(p); return nomeOk(d.nome) && telefoneOk(d.telefone) && emailOk(d.email); };
/** Texto que identifica os três dados (para saber se a planilha já recebeu a versão de agora). */
export const assinatura = (d) => `${nomeLimpo(d?.nome)}|${telefoneLimpo(d?.telefone)}|${emailLimpo(d?.email)}`;
/** O cadastro é obrigatório quando o recurso está ligado (os campos do Perfil não podem ficar vazios). */
export const obrigatorio = (url = endereco()) => !!url;

/** Código aleatório da instalação (não é o nome nem o telefone, e não liga a nada do aparelho). */
export function novoId(rnd = Math.random) {
  try { if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID(); } catch { /* segue */ }
  const h = () => Math.floor(rnd() * 0x10000).toString(16).padStart(4, '0');
  return `${h()}${h()}-${h()}-${h()}-${h()}-${h()}${h()}${h()}`;
}

export const EVENTOS = ['cadastro', 'abriu', 'ativo', 'saiu', 'treinou'];
/** Segundos inteiros de 0 a 600 (um aviso não leva mais que isso). */
const seg_ = (n) => Math.max(0, Math.min(600, Math.round(Number(n) || 0)));
/**
 * O que é enviado a cada evento. Só `cadastro` leva nome, telefone e e-mail. `ativo` e `saiu` levam também os segundos desde o aviso anterior
 * com o app na tela (`tela`) e em segundo plano (`fundo`). `treinou` não leva nada além do comum: só o fato de que um treino foi finalizado
 * (nenhum exercício, série, carga ou duração). Nada além disto sai do aparelho.
 */
export function carga(evento, { id, versao, plataforma, nome, telefone, email, tela, fundo }, chave = USO_CHAVE) {
  if (!EVENTOS.includes(evento)) throw new Error(`evento desconhecido: ${evento}`);
  const o = { chave, id, evento, versao: String(versao || ''), plataforma: plataforma || 'web' };
  if (evento === 'cadastro') { o.nome = nomeLimpo(nome); o.telefone = telefoneLimpo(telefone); o.email = emailLimpo(email); }
  if ((evento === 'ativo' || evento === 'saiu') && (tela !== undefined || fundo !== undefined)) { o.tela = seg_(tela); o.fundo = seg_(fundo); }
  return o;
}

/* ---------- tempo com o app aberto: na tela e em segundo plano (27/11/2026, pedido do André) ---------- */

/** Intervalo maior que isto entre duas marcações não conta (o Android congelou o app): o mesmo limite do script da planilha. */
export const SALTO_MAX_S = 150;
/** Contador novo: `t` = a hora da última marcação, `fundo` = em que estado o app estava desde então. */
export const novoTempo = (t = Date.now(), fundo = false) => ({ t, fundo: !!fundo, tela: 0, fund: 0 });
/** Marca o instante `t`: o tempo desde a marcação anterior vai para o estado em que o app estava (na tela ou em segundo plano); `fundo` é o estado de agora. */
export function acumular(c, t, fundo) {
  const d = (t - c.t) / 1000;
  if (d > 0 && d <= SALTO_MAX_S) c[c.fundo ? 'fund' : 'tela'] += d;
  c.t = t; c.fundo = !!fundo; return c;
}
/** Tira do contador os segundos inteiros acumulados ({ tela, fundo }) e guarda as frações para o próximo aviso. */
export function retirar(c) { const tela = Math.floor(c.tela); const fundo = Math.floor(c.fund); c.tela -= tela; c.fund -= fundo; return { tela, fundo }; }

/* ---------- estado guardado neste aparelho ---------- */

/** O estado lido do texto guardado (conserta o que vier estranho). */
export function estadoDe(raw) {
  let o = null; try { o = raw ? JSON.parse(raw) : null; } catch { o = null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
  const pend = o.pend && typeof o.pend === 'object' && o.pend.evento === 'cadastro' && o.pend.id ? o.pend : null;
  return { id: typeof o.id === 'string' && o.id.length >= 8 ? o.id : '', ok: o.ok === true, pend, sig: typeof o.sig === 'string' ? o.sig : '' };
}
export function ler() { try { return estadoDe(localStorage.getItem(KEY)); } catch { return estadoDe(null); } }
export function guardar(e) { try { localStorage.setItem(KEY, JSON.stringify({ id: e.id, ok: !!e.ok, pend: e.pend || null, sig: e.sig || '' })); return true; } catch { return false; } }
/**
 * A tela de cadastro tem de aparecer? Com o recurso ligado: quando ainda não houve cadastro neste aparelho, ou quando o perfil está sem
 * algum dos três dados (instalação de antes do e-mail, backup restaurado, perfil esvaziado): ninguém usa o app com esses campos vazios.
 */
export const precisaCadastro = (e, perfil, url = endereco()) => !!url && (!perfilCompleto(perfil) || (!e.ok && !e.pend));
/** O perfil mudou desde o último envio (ou o envio ficou pendente com dados de antes)? Então é preciso mandar o cadastro de novo. */
export function precisaReenviar(e, perfil, url = endereco()) {
  if (!url || !perfilCompleto(perfil) || (!e.ok && !e.pend) || !e.id) return false;
  return assinatura(dadosDoPerfil(perfil)) !== (e.pend ? assinatura(e.pend) : e.sig);
}

/* ---------- envio ---------- */

/**
 * Envia um evento ao Google Apps Script. `no-cors`: o navegador não deixa ler a resposta (o Google responde de outro endereço),
 * então só se sabe se o envio saiu do aparelho; falha de rede devolve false. `keepalive` deixa o "saiu" partir mesmo com a tela fechando.
 */
export async function enviar(corpo, { url = endereco(), fetcher = globalThis.fetch?.bind(globalThis), keepalive = false } = {}) {
  if (!url || !fetcher) return false;
  try { await fetcher(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo), keepalive }); return true; } catch { return false; }
}

/**
 * Registra o cadastro (primeiro envio ou atualização depois de mudar o perfil): guarda como pendente, tenta enviar e, se saiu, marca
 * como enviado. Se não saiu (sem internet), a pessoa segue usando o app e o envio é refeito nas próximas aberturas. Devolve o estado novo.
 * `ok` continua verdadeiro numa atualização que ainda não saiu: a pessoa já estava cadastrada.
 */
export async function cadastrar({ nome, telefone, email, versao, plataforma }, opts = {}) {
  const atual = opts.estado || ler(); const id = atual.id || novoId();
  const pend = carga('cadastro', { id, versao, plataforma, nome, telefone, email });
  let e = { id, ok: !!atual.ok, pend, sig: atual.sig || '' }; (opts.guardar || guardar)(e);
  if (await enviar(pend, opts)) { e = { id, ok: true, pend: null, sig: assinatura(pend) }; (opts.guardar || guardar)(e); }
  return e;
}

/** Tenta enviar um cadastro que ficou pendente (sem internet na hora). Devolve o estado novo. */
export async function reenviar(e, opts = {}) {
  if (!e.pend) return e;
  if (!(await enviar(e.pend, opts))) return e;
  const novo = { id: e.id, ok: true, pend: null, sig: assinatura(e.pend) }; (opts.guardar || guardar)(novo); return novo;
}
