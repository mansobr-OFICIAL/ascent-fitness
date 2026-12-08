// Dados de uso do app, para o André saber quem está usando (pedido dele em 26/11/2026, ao enviar o APK a um familiar e a um amigo).
//
// O que existe: na primeira abertura o app pede NOME e TELEFONE (obrigatórios, com aviso e aceite) e os envia à planilha Google do André
// (Google Apps Script, ver docs/planilha-uso/). Depois, a cada abertura envia "abriu"; enquanto o app está aberto (na tela ou no fundo) envia "ativo" a cada
// minuto (é daí que sai "quem está online agora" e o tempo de uso); ao sair envia "saiu". Vai junto só o que é do app: um código
// aleatório da instalação, a versão e a plataforma. NÃO vai nenhum treino, medida, foto ou outro dado pessoal do app. Desde 07/12/2026, com o
// aceite da pessoa, "abriu" e "treinou" levam também um resumo das conquistas (nível, XP, acabamento do avatar e badges com a data).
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
/* CPF (05/12/2026, bloqueio de usuários): serve só para impedir que quem foi bloqueado ou deletado volte com outra conta. */
/** Só os dígitos do CPF, no máximo 11. */
export const cpfLimpo = (s) => String(s ?? '').replace(/\D/g, '').slice(0, 11);
/** CPF com os dígitos verificadores certos; 11 dígitos iguais (111.111.111-11) não valem. */
export function cpfOk(s) {
  const t = String(s ?? '').replace(/\D/g, '');
  if (t.length !== 11 || /^(\d)\1{10}$/.test(t)) return false;
  for (const k of [9, 10]) {
    let soma = 0; for (let i = 0; i < k; i++) soma += Number(t[i]) * (k + 1 - i);
    if ((soma * 10) % 11 % 10 !== Number(t[k])) return false;
  }
  return true;
}
/** "123.456.789-09" enquanto a pessoa digita. */
export function cpfBonito(s) {
  const d = cpfLimpo(s);
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6, 9)].filter(Boolean).join('.') + (d.length > 9 ? `-${d.slice(9)}` : '');
}
/** Aviso de privacidade que fica junto do campo de CPF (texto da especificação). */
export const AVISO_CPF = 'O CPF serve só para impedir cadastros repetidos. Ele fica na planilha do Ascent, que só o administrador vê.';
/** Título da tela de bloqueio (texto exato da especificação). */
export const TITULO_BLOQUEIO = 'Seu acesso foi bloqueado. Entre em contato para esclarecimentos';
/** CPF preso ao e-mail (06/12/2026, decisão do André): um CPF, uma conta; o e-mail da conta com CPF só o André troca. */
export const TEXTO_CPF_CONTA = 'Este CPF já está em outra conta. Fale com o administrador.';
/** E-mail único (07/12/2026, decisão do André): o e-mail de outra conta só entra com o CPF dela. */
export const TEXTO_EMAIL_CONTA = 'Este e-mail já está em outra conta. Fale com o administrador.';
export const TEXTO_PRESO = 'Para trocar o e-mail, fale com o administrador.';

/** Aviso de uso da tela de cadastro (07/12/2026: ganhou o resumo de conquistas; texto da docs/especificacao-conquistas.md do Ascent Painel). */
export const AVISO_USO = 'Seu nome, telefone e e-mail são enviados só ao André, junto com dados de uso do próprio app: a versão, quando você abre, por quanto tempo fica com ele aberto (na tela e em segundo plano), se você finaliza um treino e um resumo das suas conquistas: nível, XP, acabamento do avatar e as badges que você ganhou, com a data de cada uma. Servem apenas para pesquisa e teste de uso e não são compartilhados com mais ninguém. Você os vê e corrige em Ajustes > Perfil. Os seus treinos (exercícios, séries e cargas), medidas, fotos e outros dados pessoais do app ficam só no seu celular e não são enviados.';
/** Janela única para quem aceitou o aviso antigo (07/12/2026). */
export const TITULO_CONQ_MUDOU = 'O que o app envia mudou';
export const TEXTO_CONQ_MUDOU = 'Agora o app também envia ao André um resumo das suas conquistas: nível, XP, acabamento do avatar e as badges que você ganhou, com a data de cada uma. Seus treinos, medidas e fotos continuam só no seu celular.';

/** Mensagem de cada campo que não serve (a mesma no cadastro e no Perfil). */
export const ERRO = { nome: 'Escreva o seu nome.', telefone: 'Escreva o telefone com DDD, por exemplo (11) 91234-5678.', email: 'Escreva o seu melhor e-mail, por exemplo nome@email.com.', cpf: 'Confira o CPF.' };
/**
 * Os campos juntos: { ok, nome, telefone, email, cpf, erros: { nome?, telefone?, email?, cpf?, aceite? } }. `aceite: null` = não pedir (quem já aceitou antes).
 * O CPF só é conferido quando vem (`cpf` undefined = a tela não o pede).
 */
export function conferir({ nome, telefone, email, cpf, aceite }) {
  const erros = {};
  if (!nomeOk(nome)) erros.nome = ERRO.nome;
  if (!telefoneOk(telefone)) erros.telefone = ERRO.telefone;
  if (!emailOk(email)) erros.email = ERRO.email;
  if (cpf !== undefined && !cpfOk(cpf)) erros.cpf = ERRO.cpf;
  if (aceite === false || aceite === undefined) erros.aceite = 'Marque que você está de acordo.';
  return { ok: !Object.keys(erros).length, nome: nomeLimpo(nome), telefone: telefoneLimpo(telefone), email: emailLimpo(email), cpf: cpfLimpo(cpf), erros };
}

/** Os três dados que moram no perfil (profile.name, profile.phone, profile.email), já limpos. */
export const dadosDoPerfil = (p) => ({ nome: nomeLimpo(p?.name), telefone: telefoneLimpo(p?.phone), email: emailLimpo(p?.email) });
/** O perfil tem os três, todos válidos? */
export const perfilCompleto = (p) => { const d = dadosDoPerfil(p); return nomeOk(d.nome) && telefoneOk(d.telefone) && emailOk(d.email); };
/** Texto que identifica os três dados, e o CPF quando há (para saber se a planilha já recebeu a versão de agora). */
export const assinatura = (d) => `${nomeLimpo(d?.nome)}|${telefoneLimpo(d?.telefone)}|${emailLimpo(d?.email)}${cpfOk(d?.cpf) ? `|${cpfLimpo(d.cpf)}` : ''}`;
/** O e-mail que a planilha já tem desta instalação ('' se nenhum): outro e-mail precisa do código de confirmação. */
export const emailNaPlanilha = (e) => String(e?.sig || '').split('|')[2] || '';
/** O e-mail desta instalação está preso ao CPF (cadastro feito, com CPF): no Perfil não se troca. */
export const emailPreso = (e) => !!e?.ok && cpfOk(e?.cpf);
/** O André trocou o e-mail na planilha (status trouxe o novo): a assinatura passa a ter o e-mail novo, o resto igual. */
export function comEmailDaPlanilha(e, email) { const p = String(e?.sig || '').split('|'); if (p.length < 3) return e; p[2] = emailLimpo(email); return { ...e, sig: p.join('|') }; }
/** O cadastro é obrigatório quando o recurso está ligado (os campos do Perfil não podem ficar vazios). */
export const obrigatorio = (url = endereco()) => !!url;

/** Código aleatório da instalação (não é o nome nem o telefone, e não liga a nada do aparelho). */
export function novoId(rnd = Math.random) {
  try { if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID(); } catch { /* segue */ }
  const h = () => Math.floor(rnd() * 0x10000).toString(16).padStart(4, '0');
  return `${h()}${h()}-${h()}-${h()}-${h()}-${h()}${h()}${h()}`;
}

export const EVENTOS = ['cadastro', 'abriu', 'ativo', 'saiu', 'treinou', 'codigo', 'confirmar', 'status', 'mensagem'];
/** Mensagem de quem está bloqueado: no máximo 1000 caracteres (o mesmo limite do script da planilha). */
export const MSG_MAX = 1000;
/** Segundos inteiros de 0 a 600 (um aviso não leva mais que isso). */
const seg_ = (n) => Math.max(0, Math.min(600, Math.round(Number(n) || 0)));
/**
 * O que é enviado a cada evento. Só `cadastro` leva nome, telefone, e-mail e CPF (o CPF só no app novo, 05/12/2026). `ativo` e `saiu` levam
 * também os segundos desde o aviso anterior com o app na tela (`tela`) e em segundo plano (`fundo`). `treinou` leva só o fato de que um treino
 * foi finalizado (nenhum exercício, série, carga ou duração). Com o aceite (07/12/2026), `abriu` e `treinou` levam também `conq`, o resumo de
 * nível, XP, acabamento e badges (resumoConq).
 * Bloqueio (05/12/2026): `codigo` leva o e-mail (para receber o código), `confirmar` o e-mail e o código digitado, `status` o e-mail do
 * Perfil (06/12/2026: se o André o trocou, a resposta traz o novo),
 * `mensagem` o texto escrito na tela de bloqueio, com o nome e o e-mail do Perfil. Nada além disto sai do aparelho.
 */
export function carga(evento, { id, versao, plataforma, nome, telefone, email, cpf, comCpf, tela, fundo, codigo, texto, conq }, chave = USO_CHAVE) {
  if (!EVENTOS.includes(evento)) throw new Error(`evento desconhecido: ${evento}`);
  const o = { chave, id, evento, versao: String(versao || ''), plataforma: plataforma || 'web' };
  if (evento === 'cadastro') { o.nome = nomeLimpo(nome); o.telefone = telefoneLimpo(telefone); o.email = emailLimpo(email); if (cpfOk(cpf)) o.cpf = cpfLimpo(cpf); }
  if (evento === 'codigo') o.email = emailLimpo(email);
  if (evento === 'status' && email) o.email = emailLimpo(email);
  if (evento === 'status' && comCpf === true) o.comCpf = true; // 07/12/2026: só o aviso de que este aparelho tem CPF, nunca o CPF
  if (evento === 'confirmar') { o.email = emailLimpo(email); o.codigo = String(codigo ?? '').replace(/\D/g, '').slice(0, 6); }
  if (evento === 'mensagem') { o.texto = String(texto ?? '').trim().slice(0, MSG_MAX); o.nome = nomeLimpo(nome); o.email = emailLimpo(email); }
  if ((evento === 'ativo' || evento === 'saiu') && (tela !== undefined || fundo !== undefined)) { o.tela = seg_(tela); o.fundo = seg_(fundo); }
  // nível e badges (07/12/2026): só em abriu e treinou, só o resumo feito por resumoConq, e só com o aceite (quem chama decide: sem aceite, conq nulo)
  if ((evento === 'abriu' || evento === 'treinou') && conq && conq.v === 1) o.conq = conq;
  return o;
}

/* ---------- nível e badges (07/12/2026, docs/especificacao-conquistas.md do Ascent Painel) ----------
 * Com o aceite da pessoa, "abriu" e "treinou" levam um resumo das conquistas: nível, XP, acabamento do avatar e as badges ganhas, cada uma
 * com o dia em que foi ganha. Nada do treino em si (exercícios, séries, cargas) sai do aparelho. */
const ACABS = ['gesso', 'grafite', 'bronze', 'ouro', 'adamantium'];
const BADGE_RE = /^[A-Za-z][A-Za-z0-9]{0,19}-\d{1,6}$/; // o id do catálogo (métrica-meta), o mesmo formato que o script da planilha confere
export const BADGES_MAX = 200;
const dois = (n) => String(n).padStart(2, '0');
/** O dia (AAAA-MM-DD) de um instante, pelo relógio do celular. */
export function diaLocal(ms) { const d = new Date(ms); return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`; }
/**
 * O resumo que vai à planilha: { v: 1, nivel, xp, acab, badges: 'id@AAAA-MM-DD;...' } (badges ganhas, em ordem de data, no máximo 200).
 * `badges` é a lista do app ({ id, got, date }). Nível, XP ou acabamento fora do combinado: null (nada é enviado).
 */
export function resumoConq({ nivel, xp, acab, badges } = {}) {
  const n = Math.floor(Number(nivel)); const x = Math.floor(Number(xp));
  if (!(n >= 1 && n <= 999) || !(x >= 0 && x <= 10000000) || !ACABS.includes(acab)) return null;
  const quando = (b) => (b.date === null || b.date === undefined || b.date === '' || !Number.isFinite(Number(b.date)) ? Infinity : Number(b.date));
  const ganhas = (Array.isArray(badges) ? badges : []).filter((b) => b && b.got && BADGE_RE.test(String(b.id)))
    .map((b, i) => ({ id: String(b.id), t: quando(b), i })).sort((a, b) => a.t - b.t || a.i - b.i);
  const vistos = new Set(); const partes = [];
  for (const b of ganhas) {
    if (vistos.has(b.id) || partes.length >= BADGES_MAX) continue;
    vistos.add(b.id); partes.push(Number.isFinite(b.t) ? `${b.id}@${diaLocal(b.t)}` : b.id);
  }
  return { v: 1, nivel: n, xp: x, acab, badges: partes.join(';') };
}
/** A escolha de enviar o resumo ('sim', 'nao' ou '' = ainda sem resposta). Chave própria, fora de academinha.v1: nunca entra em backup. */
export const KEY_CONQ = 'academinha.uso.conq';
export function lerConq() { try { const v = localStorage.getItem(KEY_CONQ); return v === 'sim' || v === 'nao' ? v : ''; } catch { return ''; } }
export function guardarConq(v) { try { if (v === 'sim' || v === 'nao') localStorage.setItem(KEY_CONQ, v); else localStorage.removeItem(KEY_CONQ); return true; } catch { return false; } }
/** Envia o resumo? Só com "Concordo" (ou com o aceite da tela de cadastro com o texto novo). */
export const enviaConq = (escolha) => escolha === 'sim';
/** Mostra a janela "O que o app envia mudou"? Quem já se cadastrou com o texto antigo e ainda não respondeu (fechar a janela não é resposta). */
export const perguntarConq = (e, escolha) => !!e?.ok && !e?.bloq && escolha === '';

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
  const e = { id: typeof o.id === 'string' && o.id.length >= 8 ? o.id : '', ok: o.ok === true, pend, sig: typeof o.sig === 'string' ? o.sig : '' };
  // bloqueio (05/12/2026): o CPF (para reenviar o cadastro) e a última situação que a planilha deu; só aparecem quando existem
  if (cpfOk(o.cpf)) e.cpf = cpfLimpo(o.cpf);
  if (o.bloq === 'bloqueado' || o.bloq === 'deletado') e.bloq = o.bloq;
  return e;
}
export function ler() { try { return estadoDe(localStorage.getItem(KEY)); } catch { return estadoDe(null); } }
export function guardar(e) {
  const o = { id: e.id, ok: !!e.ok, pend: e.pend || null, sig: e.sig || '' };
  if (cpfOk(e.cpf)) o.cpf = cpfLimpo(e.cpf);
  if (e.bloq === 'bloqueado' || e.bloq === 'deletado') o.bloq = e.bloq;
  try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch { return false; }
}
/** Grava a situação que a planilha deu ('bloqueado', 'deletado'; qualquer outra coisa apaga a marca). Sem internet, vale a última gravada. */
export function marcarSituacao(sit, opts = {}) { const e = estado_({ ...(opts.estado || ler()), bloq: sit }); (opts.guardar || guardar)(e); return e; }
/**
 * A tela de cadastro tem de aparecer? Com o recurso ligado: quando ainda não houve cadastro neste aparelho, quando o perfil está sem
 * algum dos três dados (instalação de antes do e-mail, backup restaurado, perfil esvaziado) ou, desde 05/12/2026, sem o CPF neste aparelho
 * (quem se cadastrou antes do bloqueio de usuários): ninguém usa o app com esses campos vazios.
 */
export const precisaCadastro = (e, perfil, url = endereco()) => !!url && (!perfilCompleto(perfil) || (!e.ok && !e.pend) || !cpfOk(e.cpf));
/** O perfil mudou desde o último envio (ou o envio ficou pendente com dados de antes)? Então é preciso mandar o cadastro de novo. */
export function precisaReenviar(e, perfil, url = endereco()) {
  if (!url || !perfilCompleto(perfil) || (!e.ok && !e.pend) || !e.id) return false;
  return assinatura({ ...dadosDoPerfil(perfil), cpf: e.cpf }) !== (e.pend ? assinatura(e.pend) : e.sig);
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
 * Envia um evento cuja resposta o app lê (05/12/2026: cadastro, codigo, confirmar, status, mensagem), em modo `cors`: o Google responde de
 * googleusercontent.com com Access-Control-Allow-Origin: *. Devolve o JSON da planilha ({ ok, motivo?, situacao? }) ou null (sem internet,
 * sem endereço, resposta que não se lê). O script antigo responde só "ok": para o cadastro isso quer dizer gravado.
 */
export async function pedir(corpo, { url = endereco(), fetcher = globalThis.fetch?.bind(globalThis) } = {}) {
  if (!url || !fetcher) return null;
  try {
    const r = await fetcher(url, { method: 'POST', mode: 'cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo) });
    if (!r || r.ok === false || typeof r.text !== 'function') return null;
    const t = (await r.text()).trim();
    if (t === 'ok') return corpo.evento === 'cadastro' ? { ok: true } : null;
    const o = JSON.parse(t); return o && typeof o === 'object' && !Array.isArray(o) ? o : null;
  } catch { return null; }
}

/** O estado só com os campos que existem (cpf e bloq aparecem só quando há). */
const estado_ = (o) => estadoDe(JSON.stringify(o));
/**
 * O que fazer com a resposta da planilha a um cadastro (`pend`): gravado = enviado; recusado por 'bloqueado' = marca de bloqueio (e o
 * pendente sai); 'cpf' = o CPF guardado sai (a tela de cadastro pede de novo); 'email' = o e-mail precisa do código (o pendente fica);
 * sem resposta ou outro erro = continua pendente. O estado devolvido traz `recusa` (não guardado) quando a planilha recusou.
 */
function aplicar_(e, pend, r, opts) {
  const g = opts.guardar || guardar;
  if (r?.ok === true) { const n = estado_({ id: e.id, ok: true, pend: null, sig: assinatura(pend), cpf: pend.cpf || e.cpf }); g(n); return n; }
  if (r?.motivo === 'bloqueado') { const n = estado_({ ...e, pend: null, bloq: 'bloqueado' }); g(n); return { ...n, recusa: 'bloqueado' }; }
  if (r?.motivo === 'cpf') { const n = estado_({ ...e, pend: null, cpf: '' }); g(n); return { ...n, recusa: 'cpf' }; }
  if (r?.motivo === 'email') return { ...e, recusa: 'email' };
  // CPF de outra conta: o CPF digitado sai daqui (a tela de cadastro pede de novo); e-mail ou CPF de conta com CPF não troca
  if (r?.motivo === 'cpfconta' || r?.motivo === 'emailconta') { const n = estado_({ ...e, pend: null, cpf: '' }); g(n); return { ...n, recusa: r.motivo }; } // emailconta: e-mail único, 07/12/2026
  if (r?.motivo === 'preso') { const n = estado_({ ...e, pend: null }); g(n); return { ...n, recusa: 'preso' }; }
  return e;
}

/**
 * Registra o cadastro (primeiro envio ou atualização depois de mudar o perfil): guarda como pendente, tenta enviar e lê a resposta.
 * Sem internet, a pessoa segue usando o app e o envio é refeito nas próximas aberturas. Devolve o estado novo (com `recusa` se recusado).
 * `ok` continua verdadeiro numa atualização que ainda não saiu: a pessoa já estava cadastrada. `cpf` vazio = o CPF já guardado.
 */
export async function cadastrar({ nome, telefone, email, cpf, versao, plataforma }, opts = {}) {
  const atual = opts.estado || ler(); const id = atual.id || novoId(); const c = cpfOk(cpf) ? cpfLimpo(cpf) : atual.cpf;
  const pend = carga('cadastro', { id, versao, plataforma, nome, telefone, email, cpf: c });
  const e = estado_({ id, ok: !!atual.ok, pend, sig: atual.sig || '', cpf: c, bloq: atual.bloq }); (opts.guardar || guardar)(e);
  return aplicar_(e, pend, await pedir(pend, opts), opts);
}

/** Tenta enviar um cadastro que ficou pendente (sem internet na hora). Devolve o estado novo (com `recusa` se recusado). */
export async function reenviar(e, opts = {}) {
  if (!e.pend) return e;
  return aplicar_(e, e.pend, await pedir(e.pend, opts), opts);
}
