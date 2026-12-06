// Lembretes do Android (24/11/2026, pedido do André): "lembrar de montar o treino do dia seguinte, se a rotina ainda não
// estiver planejada", "escolher o cume, caso tenha ganhado e não ter escolhido" e lembrar de treinar quando um dia passar sem treino.
// Funções puras, sem DOM: daqui sai só a lista do que agendar. Quem agenda é js/native.js (notificação local do Android).
//
// O app não roda em segundo plano: a lista é refeita toda vez que o app abre ou vai para o fundo, com o que se sabe naquele
// momento, e cobre os dias seguintes como se a pessoa não voltasse. Quando ela volta, tudo é cancelado e agendado de novo.
//
// Regras finais do André (25/11/2026). Cada dia tem um de três estados (js/agenda.js): treino (rotina na agenda), descanso
// programado ou vazio. "Se tem rotina e não cumpriu, cobra, se tem treino livre planejado, montado, e não fez, cobra, se tem
// descanso programado, não cobra, se não tem treino nem descanso programado, cobra."
// - Treino de amanhã: "Basta não ter treino ou descanso programado pro dia seguinte. O ideal é sempre montar o treino no dia
//   anterior." Avisa na véspera de um dia vazio, às 18h. Treino livre já montado conta como plano do primeiro dia vazio.
// - Dia que passou sem treino: dia com rotina não feita, ou dia vazio sem treino. Descanso programado nunca cobra. O aviso
//   chega na manhã seguinte, às 9h. "Incentivando a treinar sempre, não deixar o ritmo cair, ou a disciplina falhar."
// - Cume: "somente se há cume pra escolher, mas ainda não foi escolhido" (escolha de cume comum, js/colecao.js).
// - Semana com a meta batida não cobra (nem a véspera, nem o dia).
// - Repetição: "diariamente por 3 dias seguidos". Sem a pessoa abrir o app, cada lembrete chega no máximo 3 vezes e para.
import { weekStart, dayIndex, repairAgenda, restDays, weekPlan, DAY_NAMES } from './agenda.js';
import { XP_RULES } from './gamify.js';
import { treinoCount } from './series.js';

/** Preferências de fábrica: tudo ligado; `noite` = hora do lembrete do treino de amanhã; `dia` = hora dos outros dois. */
export const PADRAO = { plano: true, cume: true, treino: true, noite: 18, dia: 9 };
/**
 * `repete`: dias depois em que o lembrete do cume e o do dia sem treino chegam (3 dias seguidos), e então param.
 * `vezes`: quantas vésperas o lembrete do treino de amanhã cobre, dentro das próximas `noites` noites. `olha`: até onde procurar o dia sem treino.
 */
export const REGRAS = { repete: [1, 2, 3], vezes: 3, noites: 7, olha: 14 };
// Números das notificações (o aviso do descanso usa 7001). Desde 25/11/2026 o número é o do tipo + o DIA do aviso (dias desde 1970),
// e não a posição na lista (1º, 2º, 3º). Motivo: o plugin do Android tira da bandeja qualquer aviso que tenha o mesmo número de um
// aviso agendado de novo, e o app reagenda ao abrir, ao sair e ao mexer nos Ajustes. Com número por posição, abrir o app apagava
// o aviso que acabara de chegar. Com número por dia, o que já chegou (hoje ou antes) nunca volta à lista, e o seu número nunca é reusado.
const BASE = { plano: 7100000, cume: 7200000, treino: 7300000 };
const idDe = (tipo, at) => { const d = new Date(at); return BASE[tipo] + Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
/** Números por posição das versões 1.0.6 e 1.0.7 (24 e 25/11/2026): continuam sendo cancelados, para quem atualiza com avisos já agendados. */
const LEGADO = [...Array.from({ length: 7 }, (_, i) => 7101 + i), 7111, 7112, 7113, 7121, 7122, 7123];
/** Dias à frente que uma lista pode alcançar: olhar até REGRAS.olha dias + o último repete. */
const ALCANCE = REGRAS.olha + Math.max(...REGRAS.repete) + 3;
/**
 * O que se cancela antes de agendar de novo: tudo o que uma lista feita agora pode ter (hoje até o alcance, os três tipos) e os
 * números antigos. De fora ficam os dias que já passaram: avisos já entregues não são cancelados nem reagendados.
 */
export function idsParaCancelar(now = Date.now()) {
  const out = [...LEGADO];
  for (let k = 0; k <= ALCANCE; k++) for (const tipo of Object.keys(BASE)) out.push(idDe(tipo, mais(zero(now), k)));
  return out;
}

/** Tela que abre ao tocar no aviso (26/11/2026): montar o treino de amanhã vai à semana da rotina (a agenda, em Rotina); treinar vai ao Treino; o cume vai à coleção de cumes. */
export const ROTA = { plano: '#/rotinas', cume: '#/conquistas/cumes', treino: '#/treino' };

const hora = (v, padrao) => (Number.isInteger(v) && v >= 0 && v <= 23 ? v : padrao);
/** As preferências guardadas (`settings.avisos`, opcional), consertadas. */
export function cfgDe(c) {
  const o = c && typeof c === 'object' && !Array.isArray(c) ? c : {};
  return { plano: o.plano !== false, cume: o.cume !== false, treino: o.treino !== false, noite: hora(o.noite, PADRAO.noite), dia: hora(o.dia, PADRAO.dia) };
}

const zero = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const mais = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); }; // por data, para não escorregar em horário de verão
const as = (dia, h) => { const d = new Date(dia); d.setHours(h, 0, 0, 0); return d.getTime(); };

/** Textos do lembrete do dia sem treino, por vez (0, 1, 2) e pelo que havia no dia: 'treino' (rotina), 'livre' (montado) ou 'vazio'. */
function textoTreino(n, oque, nome, diaNome) {
  if (oque === 'treino') {
    return [{ title: 'Ontem era dia de treino', body: `Faltou ${nome}. Bora retomar a subida hoje?` },
      { title: `${nome} continua esperando`, body: `Era o treino de ${diaNome}. A subida continua de onde você parou.` },
      { title: `Último chamado para ${nome}`, body: 'Depois deste, o app para de lembrar. Disciplina é voltar hoje.' }][n];
  }
  return [oque === 'livre' ? { title: 'O treino livre ficou esperando', body: 'Ele continua montado: abra o Ascent Fitness e toque em Iniciar agora.' }
    : { title: 'Ontem passou sem treino', body: 'Não havia treino nem descanso marcado. Um treino hoje mantém o ritmo da subida.' },
  { title: 'O ritmo da subida está caindo', body: 'Disciplina é voltar: um treino hoje, mesmo curto, e a subida segue.' },
  { title: 'Não deixe a trilha esfriar', body: 'Este é o último lembrete. Abra o Ascent Fitness e retome a subida hoje.' }][n];
}

/**
 * O que agendar: [{ id, tipo: 'plano' | 'cume' | 'treino', title, body, at (ms) }], em ordem e só no futuro.
 * `goal` = meta semanal (número, ou função segunda-feira → meta daquela semana); `cumePend` = escolhas de cume por fazer;
 * `pedraPend` = escolhas de pedra do Wod por fazer (comuns e Premium; 05/12/2026: usam o mesmo lembrete, a mesma chave e a mesma rota do cume);
 * `ativo` = há treino em andamento (conta como treinou hoje); `livre` = há treino livre montado, com exercícios, ainda não iniciado;
 * `cfg` = cfgDe(settings.avisos).
 */
export function lembretes({ agenda, routines, sessions, goal = 4, cumePend = 0, pedraPend = 0, ativo = false, livre = false, now = Date.now(), cfg = PADRAO }) {
  const rot = routines || []; const ss = sessions || []; const hoje = zero(now); const out = [];
  const metaDe = (wk) => Math.max(1, +(typeof goal === 'function' ? goal(wk) : goal) || 1);
  const validos = new Map(); for (const s of ss) if (treinoCount(s) >= XP_RULES.minSets) { const k = weekStart(s.date); validos.set(k, (validos.get(k) || 0) + 1); }
  const batida = (dia) => (validos.get(weekStart(dia)) || 0) >= metaDe(weekStart(dia));
  const fixa = repairAgenda(agenda, rot); const dias = fixa.days; const folga = restDays(fixa);
  const feitos = weekPlan({ agenda, routines: rot, sessions: ss, now }).slots; // desta semana: rotina já feita, em qualquer dia
  const mesmaSemana = (dia) => weekStart(dia) === weekStart(now);
  const treinouHoje = ativo || ss.some((s) => zero(s.date) === hoje);
  /** 'treino' (rotina por fazer), 'descanso' (programado, ou rotina já feita na semana) ou 'vazio'. */
  const estado = (dia) => { const i = dayIndex(dia); return dias[i] ? (mesmaSemana(dia) && feitos[i].done ? 'descanso' : 'treino') : folga[i] ? 'descanso' : 'vazio'; };
  const conta = (dia) => !batida(dia) && !(dia === hoje && treinouHoje); // o dia ainda pede treino ou plano
  // o treino livre montado é o plano do primeiro dia vazio, de hoje em diante
  let diaLivre = null;
  if (livre) for (let k = 0; k < REGRAS.olha && diaLivre == null; k++) { const dia = mais(hoje, k); if (conta(dia) && estado(dia) === 'vazio') diaLivre = dia; }

  if (cfg.plano) {
    let n = 0;
    for (let k = 0; k < REGRAS.noites && n < REGRAS.vezes; k++) {
      const at = as(mais(hoje, k), cfg.noite); if (at <= now) continue;
      const amanha = mais(hoje, k + 1);
      if (estado(amanha) !== 'vazio' || batida(amanha) || amanha === diaLivre) continue;
      out.push({ id: idDe('plano', at), tipo: 'plano', rota: ROTA.plano, at, title: 'Amanhã ainda está sem rota',
        body: rot.length ? 'Monte o treino de amanhã ou marque descanso, e chegue com tudo pronto.' : 'Monte a sua primeira rotina para começar a subida.' });
      n += 1;
    }
  }

  const cp = Math.max(0, +cumePend || 0); const pp = Math.max(0, +pedraPend || 0);
  if (cfg.cume && cp + pp > 0) {
    // o primeiro chega na próxima vez que a hora escolhida passar (hoje, se ainda não passou; senão amanhã), e mais dois dias seguidos
    const ini = as(hoje, cfg.dia) > now ? 0 : 1;
    const txt = !pp ? { title: 'Um cume espera a sua escolha', body: cp > 1 ? `Você tem ${cp} escolhas de cume guardadas. Em cada uma, 1 entre 3.` : 'Você ganhou um cume novo. Escolha 1 entre 3.' }
      : !cp ? { title: 'Uma pedra espera a sua escolha', body: 'Você ganhou uma pedra nova. Escolha a sua.' }
        : { title: 'Cume e pedra esperam a sua escolha', body: 'Você tem cume e pedra para escolher.' };
    REGRAS.repete.forEach((_, i) => { const at = as(mais(hoje, ini + i), cfg.dia); out.push({ id: idDe('cume', at), tipo: 'cume', rota: ROTA.cume, at, ...txt }); });
  }

  if (cfg.treino) {
    let faltou = null; // o primeiro dia, de hoje em diante, que passaria sem treino (rotina não feita ou dia vazio)
    for (let k = 0; k < REGRAS.olha && faltou == null; k++) { const dia = mais(hoje, k); if (conta(dia) && estado(dia) !== 'descanso') faltou = dia; }
    if (faltou != null) {
      const i = dayIndex(faltou); const oque = estado(faltou) === 'treino' ? 'treino' : faltou === diaLivre ? 'livre' : 'vazio';
      const nome = rot.find((r) => r.id === dias[i])?.name || 'O treino';
      REGRAS.repete.forEach((d, n) => { const at = as(mais(faltou, d), cfg.dia); out.push({ id: idDe('treino', at), tipo: 'treino', rota: ROTA.treino, at, ...textoTreino(n, oque, nome, DAY_NAMES[i]) }); });
    }
  }
  return out.filter((x) => x.at > now).sort((a, b) => a.at - b.at);
}
