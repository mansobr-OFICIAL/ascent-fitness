// Tutorial da primeira instalação (pedido do André, 16/11/2026): em cada tela, na primeira vez que a pessoa entra,
// balões curtos apontando os cards principais, com Próximo e Pular. Só em instalação nova (st.tour sem `done`); quem
// já usava o app nunca vê. "Ver o tutorial de novo" (Ajustes) zera o que já foi visto.
// Passos cujo card não está na tela (sem histórico, sem desafio etc.) são pulados sem aviso.

/** Roteiro por tela. `sel`: o card apontado (o primeiro que existir na tela). */
export const TOURS = {
  // revisto em 17/11/2026 para o app de hoje (abas fixas da Rotina, Criar ilustrado, escaneamento etc.) e em 22/11/2026
  // para o Início novo (saudação, duas abas, quatro cards numa página, botão Treinar no card do treino)
  inicio: [
    { sel: '.hhoje', t: 'Treino de hoje', d: 'O treino do dia, conforme a sua agenda. Toque no card ou em Treinar para ver os exercícios e começar.' },
    { sel: '.hero', t: 'Nível e XP', d: 'Cada treino dá XP. Com XP e treinos você sobe de nível e libera auras; treinando toda semana, o avatar ganha acabamentos. Toque para ver níveis, avatar, badges e recordes.' },
    { sel: '.hmeta', t: 'Meta da semana', d: 'Os dias marcados são os treinos da semana. Bater a meta rende XP extra.' },
    { sel: '.chal', t: 'Desafios da semana', d: 'Toda segunda chegam 3 desafios: leve, médio e difícil. Cumprir dá XP.' },
    { sel: '.qh', t: 'Botão ?', d: 'Onde aparecer um ?, toque para ler a explicação.' },
    { sel: 'nav [data-r=recuperar]', t: 'Telas que liberam', d: 'Recuperar libera com 3 treinos e Resumo com 5. Compartilhar chega com 6 e os temas de cor com 7.' },
  ],
  rotinas: [
    { sel: '.seg', t: 'Três abas', d: 'Semana é a agenda, Minhas rotinas guarda os treinos e Exercícios é a biblioteca. O título e as abas ficam fixos no topo.' },
    { sel: '[data-action=create-open]', t: 'Criar', d: 'Em branco, Wod, Cardio, por músculos ou de um modelo. O app pergunta quantos exercícios e dias e já põe na agenda.' },
    { sel: '.days', t: 'Agenda da semana', d: 'Cada dia recebe uma rotina ou um descanso. Dia sem plano ainda está por decidir. Segure e arraste para trocar os dias.' },
    { sel: '.explore', t: 'Modelos', d: 'Rotinas prontas para copiar e ajustar.' },
  ],
  'rotinas-mine': [
    { sel: '.rc', t: 'Suas rotinas', d: 'Toque no cartão para ver os exercícios e no avatar para o mapa de calor. Arraste para a esquerda para excluir.' },
    { sel: '[data-action=create-open]', t: 'Criar', d: 'Monte outra rotina: em branco, Wod, Cardio, por músculos ou de um modelo.' },
    { sel: '.impbtn', t: 'Importar', d: 'Abra aqui uma rotina recebida de outra pessoa (arquivo do Ascent Fitness).' },
  ],
  biblioteca: [
    { sel: '#q', t: 'Busca', d: 'Procure pelo nome. Toque num exercício para ver a execução e o histórico.' },
    { sel: '.exadd', t: 'Incluir numa rotina', d: 'O + inclui o exercício numa das suas rotinas.' },
    { sel: '#libbody', t: 'Filtrar pelo corpo', d: 'Abra e toque num músculo para ver só os exercícios dele.' },
  ],
  treino: [
    { sel: '.coach', t: 'Coach', d: 'Os músculos ainda em recuperação. O ? traz a dica do seu objetivo.' },
    { sel: '.today', t: 'Treino de hoje', d: 'A rotina do dia na agenda. Toque no nome ou no avatar para o mapa de calor; Trocar escolhe outra.' },
    { sel: '.startbar', t: 'Iniciar', d: 'Começa o treino. O cronômetro e o descanso entre as séries correm sozinhos.' },
  ],
  treinando: [
    { sel: '.wbar', t: 'Sempre à mão', d: 'Tempo do treino, ordem dos exercícios, cronômetros e Finalizar ficam fixos no topo.' },
    { sel: '.targets', t: 'Músculos do treino', d: 'O mapa de calor do que este treino trabalha.' },
    { sel: '.entry .sughead', t: 'Próxima série', d: 'O app sugere carga e repetições pela sua última vez. Toque para ver o porquê.' },
    { sel: '.entry .slrow', t: 'Lançar a série', d: 'Toque num campo para abrir a roda e gire o dedo em volta do círculo para mudar o valor. O ✓ conclui a série e o descanso começa sozinho.' },
    { sel: '.entry .sidx', t: 'Aquecimento', d: 'Segure o número da série para marcar como aquecimento (A). Aquecimento não conta XP.' },
    { sel: '.gobtn', t: 'Corrida e bike', d: 'O ▶ conta o tempo e o app pergunta se liga o GPS. A rota aparece no resumo do treino.' },
    { sel: '[data-action=add-ex]', t: 'Mais exercícios', d: 'Busque e veja o cartão do exercício antes de incluir.' },
    { sel: '.finish', t: 'Finalizar', d: 'Ao terminar: XP do treino, recordes e conquistas.' },
  ],
  recuperar: [
    { sel: '.recfig', t: 'Recuperação', d: 'O corpo é escaneado e os músculos cansados ganham cor. Toque num músculo para ver o que gerou o cansaço.' },
    { sel: '.reclist', t: 'Quanto já descansou', d: 'A recuperação de cada músculo, do mais cansado ao mais descansado.' },
    { sel: '.startbar', t: 'Treino sugerido', d: 'Monta um treino só com os músculos descansados.' },
  ],
  resumo: [
    { sel: '.stabs', t: 'Três abas', d: 'Estatísticas traz os números e o gráfico. Corpo mostra o mapa de calor dos músculos. Geral tem o calendário, os treinos e as conquistas.' },
    { sel: '.pseg', t: 'Período', d: 'Vale para as três abas: o dia, a semana, o mês ou todo o histórico.' },
    { sel: '.stats2', t: 'Números do período', d: 'Treinos, tempo, volume levantado, séries e recordes, com a comparação com o período anterior.' },
  ],
  corpo: [
    { sel: '.cfit > .card', t: 'Sua evolução', d: 'Ao abrir, o corpo é escaneado e as etiquetas mostram quanto cada parte mudou. O ? explica cada número.' },
    { sel: '.cmpbar', t: 'Antes, Hoje e Depois', d: 'Antes é a sua primeira medição de fita. Depois é a semana escolhida na linha do tempo. Embaixo, escolha o cenário: manter, mais volume ou pausa.' },
    { sel: '.cseg', t: 'Medidas', d: 'Na aba Medidas ficam o último valor de cada medida, o gráfico e o histórico. Vale medir de novo a cada 4 semanas. O perfil fica em Ajustes.' },
  ],
  conquistas: [
    { sel: '.hero', t: 'Seu nível', d: 'Nível, título e quanto falta para o próximo.' },
    { sel: '.ctabs', t: 'Quatro abas', d: 'Níveis mostra a subida. Avatar tem o corpo, o acabamento e a aura. Badges é a coleção. XP explica a meta da semana, os desafios e quanto vale cada coisa. O app lembra a última aba.' },
    { sel: '.lvnext', t: 'Próximo nível', d: 'O que falta em XP e em treinos, os dois juntos, e qual é o próximo prêmio.' },
    { sel: '.lvpath', t: 'A subida', d: 'Os níveis perto de você, de baixo para cima. Dá para ver os 30 e trocar os nomes.' },
  ],
  // 22/11/2026: Ajustes em quatro abas, com cards que abrem e fecham
  ajustes: [
    { sel: '.aseg', t: 'Quatro abas', d: 'Interface tem as cores, a meta da semana e os seus dados. Pesos guarda o equipamento, as cargas, a barra e os pinos. Perfil é você. Sobre explica o app.' },
    { sel: '.temas', t: 'Cores do app', d: 'Escolha a cor das telas. Libera com 7 treinos.' },
    { sel: '.agrp summary', t: 'Abre e fecha', d: 'Toque no título de um card para abrir ou fechar. O app lembra como você deixou.' },
    { sel: '[data-g=a-dados] summary', t: 'Backup', d: 'Em Dados, guarde um backup fora do app de vez em quando.' },
  ],
  // 25/11/2026 (André): aberto pelo aviso "Você ganhou uma escolha de cume" do fim do treino; conta a novidade e mostra como faz.
  // Não é de primeira instalação: abre sempre que a pessoa toca no aviso, na aba Cumes de Nível e conquistas.
  cumes: [
    { sel: '.cuso', t: 'Novidade: coleção de cumes', d: 'O cume é a foto do alto do seu Início. Agora dá para colecionar: treinando, você ganha o direito de escolher cumes novos.' },
    { sel: '.cgrid', t: 'Sua coleção', d: 'Os cumes que você tem e os que faltam. Toque num cume seu para pôr no Início. Os de cadeado saem nas escolhas ou no Premium.' },
    { sel: '.cprox', t: 'Próxima escolha', d: 'Aqui aparece quanto falta para a próxima. Escolha que você não fizer fica guardada.' },
    { sel: '.cav.esc', t: 'Agora é com você', d: 'Toque em Escolher: o app mostra 3 cumes e você fica com 1. Os outros dois voltam nas próximas escolhas.' },
  ],
};
/** Roteiros que rodam dentro da tela de outro roteiro (o da tela não derruba este). */
export const HOSPEDE = { cumes: 'conquistas' };

/** Chave do roteiro para a tela atual (o Treino tem um com treino em andamento e outro sem; a Rotina, um por aba). */
export const tourKey = (name, active, tab = 'week') => (name === 'treino' ? (active ? 'treinando' : 'treino')
  : name === 'rotinas' && tab === 'mine' ? 'rotinas-mine' : TOURS[name] ? name : null);

/** Precisa mostrar o roteiro desta tela? */
export const pending = (tour, key) => !!(key && tour && !tour.done && !tour.seen?.[key] && TOURS[key]);

let cur = null; // { key, steps, i, done }

const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
const find = (sel) => [...document.querySelectorAll(sel)].find(visible) || null;

function place() {
  const box = document.getElementById('tour'); if (!box || !cur) return;
  const el = find(cur.steps[cur.i].sel);
  const hole = box.querySelector('.tour-hole'); const tip = box.querySelector('.tour-tip');
  if (!el) { hole.style.cssText = 'display:none'; tip.style.top = '30%'; return; }
  const r = el.getBoundingClientRect(); const pad = 6; const vh = window.innerHeight;
  const top = Math.max(4, r.top - pad); const bottom = Math.min(vh - 4, r.bottom + pad);
  hole.style.cssText = `display:block;left:${Math.max(4, r.left - pad)}px;top:${top}px;width:${Math.min(window.innerWidth - 8, r.width + pad * 2)}px;height:${Math.max(24, bottom - top)}px`;
  const th = tip.offsetHeight || 160;
  const below = bottom + 12 + th < vh; const above = top - 12 - th > 0;
  tip.style.top = `${below ? bottom + 12 : above ? top - 12 - th : Math.max(12, vh - th - 12)}px`;
}

function show() {
  const box = document.getElementById('tour'); if (!box || !cur) return;
  const s = cur.steps[cur.i]; const last = cur.i === cur.steps.length - 1;
  box.querySelector('.tour-tip').innerHTML = `<small class="tour-n">${cur.i + 1} de ${cur.steps.length}</small><b>${s.t}</b><p>${s.d}</p>
    <div class="tour-btns"><button class="btn ghost small" data-tour="skip">Pular</button><button class="btn primary small" data-tour="next">${last ? 'Entendi' : 'Próximo'}</button></div>`;
  const el = find(s.sel);
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (el) {
    const r = el.getBoundingClientRect();
    if (r.top < 60 || r.bottom > window.innerHeight - 200) el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }
  place(); setTimeout(place, reduce ? 0 : 350);
  box.querySelector('[data-tour=next]')?.focus({ preventScroll: true });
}

function end() {
  const c = cur; cur = null;
  document.getElementById('tour')?.remove();
  window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true);
  c?.done(c.key);
}

/** Abre o roteiro `key`. `done(key)` é chamado ao terminar ou pular (para marcar como visto). Devolve false se não abriu. */
export function start(key, done) {
  if (cur || !TOURS[key]) return false;
  const steps = TOURS[key].filter((s) => find(s.sel));
  if (!steps.length) return false;
  cur = { key, steps, i: 0, done };
  const box = document.createElement('div'); box.id = 'tour'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Tutorial');
  box.innerHTML = '<div class="tour-hole"></div><div class="tour-tip" aria-live="polite"></div>';
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tour]'); if (!b) return;
    if (b.dataset.tour === 'skip' || cur.i >= cur.steps.length - 1) end(); else { cur.i += 1; show(); }
  });
  document.body.appendChild(box);
  window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
  show();
  return true;
}

export const running = () => !!cur;
export const runningKey = () => cur?.key || null;
/** A tela foi redesenhada (cronômetro, mudança de dado): reposiciona o destaque no card novo. */
export const refresh = () => { if (cur) place(); };
/** Fecha sem marcar nada (mudou de tela no meio do roteiro: ele volta na próxima vez que a tela abrir). */
export function abort() { if (!cur) return; const c = cur; c.done = () => {}; end(); }
