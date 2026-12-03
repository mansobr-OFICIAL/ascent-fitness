// Alertas e recursos nativos (Capacitor) com alternativas para o navegador.
// No APK: notificação local agendada (toca e vibra mesmo com a tela apagada), vibração nativa e tela ligada.
const cap = window.Capacitor;
const native = !!cap?.isNativePlatform?.();
// iPhone (pasta ios/, docs/ios.md): a ponte do Capacitor iOS NÃO responde quando o plugin não existe (a promessa fica
// pendente para sempre; o Android devolve erro). Por isso, no iOS, os plugins próprios do Android (AcadShare, AcadGps) não
// são chamados, os canais de notificação (que só existem no Android) são pulados e a data do agendamento vai como Date.
export const ios = native && cap?.getPlatform?.() === 'ios';

// O bridge que o Capacitor Android injeta tem nativePromise/Plugins, mas NÃO registerPlugin (isso vem do pacote JS
// do Capacitor, que este app não usa). Por isso os plugins são chamados direto pelo nativePromise.
const call = (plugin, method, opts) => {
  try {
    if (typeof cap?.nativePromise !== 'function') return Promise.reject(new Error('bridge sem nativePromise'));
    return cap.nativePromise(plugin, method, opts || {});
  } catch (e) { return Promise.reject(e); }
};
const LN = native ? {
  checkPermissions: () => call('LocalNotifications', 'checkPermissions'),
  requestPermissions: () => call('LocalNotifications', 'requestPermissions'),
  createChannel: (o) => call('LocalNotifications', 'createChannel', o),
  deleteChannel: (o) => call('LocalNotifications', 'deleteChannel', o),
  schedule: (o) => call('LocalNotifications', 'schedule', o),
  cancel: (o) => call('LocalNotifications', 'cancel', o),
} : null;
const HAPTICS = native ? { vibrate: (o) => call('Haptics', 'vibrate', o) } : null;
/** Instante do agendamento: texto ISO no Android (como sempre foi); objeto Date no iOS, que ignora texto e dispararia na hora. */
const quando = (ms) => (ios ? new Date(ms) : new Date(ms).toISOString());
const NOTIF_ID = 7001;
const CHANNEL = 'rest_v2'; // o Android guarda a configuração do canal na 1ª criação (som, vibração, silenciar): trocar o id recria com som e vibração ligados
const OLD_CHANNELS = ['rest_v1'];
let audio = null;
let prepared = false;
let notifOK = false;
let wake = null;

/** O áudio do app; se o Android o suspendeu (app foi para o segundo plano), retoma antes de tocar. */
function ensureAudio() {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state && audio.state !== 'running') audio.resume?.();
  return audio;
}

/** Chame a partir de um toque do usuário (liberam áudio e pedem permissão de notificação). */
export async function prepare() {
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); await audio.resume?.(); } catch { /* sem áudio */ }
  if (!LN || prepared) return;
  prepared = true;
  try {
    const r = await LN.requestPermissions();
    notifOK = r.display === 'granted';
    if (notifOK && !ios) {
      await LN.createChannel({
        id: CHANNEL, name: 'Fim do descanso', description: 'Avisa quando o descanso entre séries termina',
        importance: 5, visibility: 1, vibration: true, lights: true, sound: 'rest_beep.wav',
      });
      for (const id of OLD_CHANNELS) LN.deleteChannel({ id }).catch(() => {});
    }
  } catch (e) { console.warn('notificações indisponíveis', e); }
}

/** Agenda o aviso para o fim do descanso (vale com o app em segundo plano ou tela apagada). */
export function scheduleRest(endMs) {
  if (!notifOK) return;
  LN.cancel({ notifications: [{ id: NOTIF_ID }] }).catch(() => {});
  LN.schedule({ notifications: [{
    id: NOTIF_ID, title: 'Descanso terminou', body: 'Hora da próxima série.', channelId: CHANNEL, sound: 'rest_beep.wav',
    schedule: { at: quando(endMs), allowWhileIdle: true },
  }] }).catch((e) => console.warn(e));
}

export function cancelRest() {
  if (notifOK) LN.cancel({ notifications: [{ id: NOTIF_ID }] }).catch(() => {});
}

/* ---------- lembretes (js/avisos.js): treino de amanhã, cume por escolher e dia sem treinar ---------- */
const CANAL_LEMBRETES = 'lembretes_v1'; // canal próprio, separado do "Fim do descanso": dá para silenciar um sem mexer no outro
let lembOK = false; // permissão conferida e canal criado (à parte do notifOK, que só vale depois de prepare() criar o canal do descanso)

/** Só no APK há notificação do Android; no navegador os lembretes não existem. */
export const temLembretes = () => !!LN;

async function canalLembretes(pedir) {
  if (!LN) return false;
  if (lembOK) return true;
  const r = await (pedir ? LN.requestPermissions() : LN.checkPermissions());
  if (r?.display !== 'granted') return false;
  if (!ios) await LN.createChannel({ id: CANAL_LEMBRETES, name: 'Lembretes', description: 'Treino de amanhã, cume por escolher e dia sem treinar', importance: 3, visibility: 1, vibration: true, lights: true });
  lembOK = true;
  return true;
}

/** Pede a permissão de notificação (chame a partir de um toque). Devolve se o Android liberou. */
export async function pedirLembretes() {
  try { return await canalLembretes(true); } catch (e) { console.warn('lembretes indisponíveis', e); return false; }
}

/**
 * Pergunta pela permissão de notificação uma vez, sem esperar a pessoa ligar uma chave nos Ajustes ou iniciar um treino
 * (o Android 13+ não libera sozinho, e sem ela os lembretes nem são agendados). Só pergunta se ainda não foi perguntado ou se foi
 * negado uma vez; depois de "negar de vez" o Android não mostra mais a janela e aqui não se insiste. Devolve se está liberada.
 */
export async function pedirPermissaoSeNova() {
  try {
    if (!LN) return false;
    const e = (await LN.checkPermissions())?.display;
    if (e === 'granted') return true;
    if (e === 'denied') return false;
    return (await LN.requestPermissions())?.display === 'granted';
  } catch (err) { console.warn('permissão de notificação', err); return false; }
}

/**
 * Troca os lembretes agendados: cancela os números de `ids` e agenda `lista` ([{ id, title, body, at (ms) }]).
 * Sem permissão não pergunta nada (só um toque pode pedir) e devolve false.
 */
export async function lembretes(lista, ids) {
  try {
    if (!(await canalLembretes(false))) return false;
    await LN.cancel({ notifications: ids.map((id) => ({ id })) });
    if (lista.length) await LN.schedule({ notifications: lista.map((x) => ({ id: x.id, title: x.title, body: x.body, channelId: CANAL_LEMBRETES, extra: { rota: x.rota || '' }, schedule: { at: quando(x.at), allowWhileIdle: true } })) });
    return true;
  } catch (e) { console.warn('lembretes indisponíveis', e); return false; }
}

/**
 * Toque num lembrete (26/11/2026): chama `fn(rota)` com a tela que o aviso pede ('#/treino', '#/conquistas/cumes'...).
 * O plugin guarda o toque até alguém escutar, então vale também para o app que estava fechado e abriu por causa do aviso.
 * Só aceita rota interna do app (começa com '#/'). Fora do APK não faz nada.
 */
export function aoTocarLembrete(fn) {
  try {
    if (!native || typeof cap?.addListener !== 'function') return false;
    cap.addListener('LocalNotifications', 'localNotificationActionPerformed', (ev) => {
      const rota = ev?.notification?.extra?.rota;
      if (typeof rota === 'string' && /^#\/[\w\-/]*$/.test(rota)) fn(rota);
    });
    return true;
  } catch (e) { console.warn('toque no lembrete indisponível', e); return false; }
}

export function beep() {
  try {
    audio = ensureAudio();
    const t0 = audio.currentTime;
    [0, 0.34, 0.68].forEach((dt, i) => {
      const o = audio.createOscillator(); const g = audio.createGain();
      o.type = 'square'; o.frequency.value = i === 2 ? 1175 : 880;
      g.gain.setValueAtTime(0.0001, t0 + dt);
      g.gain.exponentialRampToValueAtTime(0.5, t0 + dt + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.27);
      o.connect(g); g.connect(audio.destination);
      o.start(t0 + dt); o.stop(t0 + dt + 0.3);
    });
  } catch { /* sem áudio */ }
}

/** Bipe curto (fases do tabata): `high` = troca de fase, senão contagem dos 3 últimos segundos. */
export function blip(high) {
  try {
    audio = ensureAudio();
    const t0 = audio.currentTime; const o = audio.createOscillator(); const g = audio.createGain();
    o.type = 'sine'; o.frequency.value = high ? 1320 : 880;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.45, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + (high ? 0.28 : 0.12));
    o.connect(g); g.connect(audio.destination); o.start(t0); o.stop(t0 + 0.3);
  } catch { /* sem áudio */ }
  if (high) navigator.vibrate?.(80);
}

/** Fim do tempo do exercício (prancha em contagem regressiva): duas notas descendo, mais longas e suaves, para não confundir com o
 *  bipe do fim do descanso (três bipes quadrados, o último mais agudo). */
export function timeUp() {
  try {
    audio = ensureAudio();
    const t0 = audio.currentTime;
    [[0, 784], [0.42, 523]].forEach(([dt, hz]) => {
      const o = audio.createOscillator(); const g = audio.createGain();
      o.type = 'triangle'; o.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, t0 + dt);
      g.gain.exponentialRampToValueAtTime(0.5, t0 + dt + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.4);
      o.connect(g); g.connect(audio.destination);
      o.start(t0 + dt); o.stop(t0 + dt + 0.42);
    });
  } catch { /* sem áudio */ }
  navigator.vibrate?.([180, 90, 180]);
}

/** Comemoração curta e leve (exercício concluído): duas notas subindo, ~0,4 s, volume baixo. */
export function chime() {
  try {
    audio = ensureAudio();
    const t0 = audio.currentTime;
    [[0, 784], [0.09, 1175]].forEach(([dt, f]) => {
      for (const [type, mul, peak] of [['sine', 1, 0.16], ['triangle', 2, 0.035]]) { // nota + um brilho uma oitava acima
        const o = audio.createOscillator(); const g = audio.createGain();
        o.type = type; o.frequency.value = f * mul;
        g.gain.setValueAtTime(0.0001, t0 + dt);
        g.gain.exponentialRampToValueAtTime(peak, t0 + dt + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.32);
        o.connect(g); g.connect(audio.destination);
        o.start(t0 + dt); o.stop(t0 + dt + 0.34);
      }
    });
  } catch { /* sem áudio */ }
}

/**
 * Baque (comemoração de peso: badge ou nível novo): vibração forte com dois ecos e, com `sound`, um som grave e curto.
 * Pedido do André em 21/11/2026 ("cai pesado na tela, tremendo o celular").
 */
export function thud(sound = true) {
  if (HAPTICS) {
    const v = (duration) => HAPTICS.vibrate({ duration }).catch(() => {});
    v(190); setTimeout(() => v(70), 270); setTimeout(() => v(40), 400);
  } else navigator.vibrate?.([190, 80, 70, 60, 40]);
  if (!sound) return;
  try {
    audio = ensureAudio();
    const t0 = audio.currentTime;
    for (const [type, f0, f1, peak, dur] of [['sine', 150, 36, 0.9, 0.42], ['triangle', 420, 170, 0.16, 0.09]]) { // corpo grave + estalo curto do metal
      const o = audio.createOscillator(); const g = audio.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur * 0.8);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(audio.destination); o.start(t0); o.stop(t0 + dur + 0.03);
    }
  } catch { /* sem áudio */ }
}

export function vibrate() {
  if (HAPTICS) HAPTICS.vibrate({ duration: 700 }).catch(() => {});
  else navigator.vibrate?.([300, 120, 300, 120, 500]);
}

/** Som e vibração com o app aberto. */
export function alertEnd() { beep(); vibrate(); }

export async function keepAwake(on) {
  try {
    if (on && !wake && document.visibilityState === 'visible') {
      wake = await navigator.wakeLock?.request('screen');
      wake?.addEventListener('release', () => { wake = null; });
    } else if (!on && wake) { await wake.release(); wake = null; }
  } catch { /* sem suporte */ }
}

/* ---------- treino em andamento (plugin próprio AcadTreino: android/app/src/main/java/app/ascentfitness/TreinoService.java) ----------
   28/11/2026 (André): com o app no segundo plano e o treino rolando, o Android congelava o app em cerca de 1 minuto e a
   planilha de uso tirava a pessoa do online. Enquanto há treino, um serviço em primeiro plano (notificação fixa e
   silenciosa) mantém o app vivo. Só no APK do Android; é chamado a cada tela, mas só fala com o Android quando muda.
   28/11/2026, 2ª rodada (André): vale o tempo todo em que o app está aberto, não só no treino. Com treino, a notificação
   diz "Treino em andamento" e o toque volta ao treino; sem treino, ela só diz que o app está aberto e o toque volta ao
   app. O serviço só desliga quando a pessoa fecha o app pelos "recentes" (TreinoService.onTaskRemoved). */
let avisoAtual = null;
export function appAberto(treino, nome = '') {
  if (!native || ios) return;
  const n = String(nome || '');
  const k = treino ? `T:${n}` : 'A';
  if (k === avisoAtual) return;
  avisoAtual = k;
  const o = treino
    ? { title: 'Treino em andamento', text: n ? `${n} · toque para voltar ao treino` : 'Toque para voltar ao treino' }
    : { title: 'Ascent Fitness aberto', text: 'Toque para voltar ao app' };
  call('AcadTreino', 'start', o).catch(() => { avisoAtual = null; });
}

/* ---------- compartilhar (plugin próprio AcadShare: android/app/src/main/java/app/ascentfitness/SharePlugin.java) ---------- */
const SHARE = native && !ios ? {
  share: (o) => call('AcadShare', 'share', o),
  received: () => call('AcadShare', 'received'),
} : null;

const blobBase64 = (blob) => new Promise((ok, err) => {
  const fr = new FileReader();
  fr.onload = () => ok(String(fr.result).split(',')[1] || '');
  fr.onerror = () => err(fr.error);
  fr.readAsDataURL(blob);
});

/**
 * Envia uma imagem (blob) ou um arquivo de texto. No APK abre o menu "Compartilhar" do Android; no navegador usa o
 * compartilhamento do navegador ou baixa o arquivo. Devolve 'shared', 'downloaded' ou 'cancelled'.
 */
export async function shareFile({ name, mime, blob, text, title = 'Compartilhar', caption = '' }) {
  if (SHARE) {
    const o = { name, mime, title, caption };
    if (blob) o.base64 = await blobBase64(blob); else o.text = text;
    await SHARE.share(o);
    return 'shared';
  }
  const file = new File([blob || text], name, { type: mime });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title, text: caption || undefined }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancelled'; if (ios) throw e; }
  }
  if (ios) throw new Error('este iPhone não abriu o compartilhamento'); // no app do iPhone o download por link não existe (e poderia tirar o app da tela)
  const url = URL.createObjectURL(file);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return 'downloaded';
}

/** Arquivo aberto com o Academinha (só no APK): { name, text } ou { error }, ou null se não houver. */
export async function receivedFile() {
  if (!SHARE) return null;
  try { const r = await SHARE.received(); return r && (r.text != null || r.error) ? r : null; } catch { return null; }
}
