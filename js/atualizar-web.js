// Aviso de versão nova na versão web (pedido do André, 06/12/2026). No navegador (ou no app instalado pelo navegador) o sw.js baixa a
// versão nova por trás e assume a página (skipWaiting + clients.claim), mas a tela aberta segue com o código antigo até recarregar.
// Quando a versão nova assume (evento controllerchange) e havia uma versão anterior controlando, o app mostra "Versão nova pronta" com
// "Atualizar" (recarrega) e "Agora não" (24 horas, como no Android). Nunca recarrega sozinho e nunca com treino em andamento.
// No APK (window.Capacitor) não há service worker: nada disso roda. Este módulo só tem as regras, sem tela; a tela fica em js/app.js.
import { ADIA_MS } from './atualizar.js';

export { ADIA_MS };
export const CONFERE_MS = 30 * 60 * 1000; // com o app aberto, confere se há sw.js novo a cada 30 minutos (e sempre que a pessoa volta ao app)

/** É a versão web? Mesma condição do registro do sw.js em js/app.js. */
export function ehWeb({ capacitor, temSW, protocolo, host }) {
  return !capacitor && !!temSW && String(protocolo || '').startsWith('http') && host !== 'localhost';
}

/** Estado ao abrir: `tinhaControle` = já havia uma versão do sw.js controlando a página (false na primeira instalação). */
export function novo(tinhaControle) { return { controle: !!tinhaControle, pronta: false, adiadoAte: 0 }; }

/** Uma versão do sw.js assumiu a página. Na primeira instalação só passa a haver controle; com versão anterior, é versão nova pronta. */
export function trocouControle(e) {
  if (!e) return e;
  return e.controle ? { ...e, pronta: true } : { ...e, controle: true };
}

/** Mostrar o aviso agora? Espera treino em andamento (`ativo`) e telas que não podem ser cobertas (`ocupado`). */
export function mostrar(e, { ativo, ocupado, agora }) {
  return !!e?.pronta && !ativo && !ocupado && agora >= e.adiadoAte;
}

/** "Agora não": cala o aviso por 24 horas. */
export function agoraNao(e, agora) { return e ? { ...e, adiadoAte: agora + ADIA_MS } : e; }

/** Conferência de tempos em tempos: só com internet e depois de 30 minutos da última. */
export function deveConferir(ultima, agora, online) { return online !== false && agora - ultima >= CONFERE_MS; }
