// Pacotes de imagens do Início (05/12/2026): cada cume e cada pedra pertence a exatamente um pacote, para a tela agrupar.
import { CENAS, PEDRAS } from './cumes.js';
import { COMUNS, NOVOS } from './colecao.js';
import * as PD from './pedras.js';

export const PACOTES = [
  { id: 'cumes', nome: 'Cumes', itens: COMUNS.filter((k) => Object.hasOwn(CENAS, k)) },
  { id: 'cumes-premium', nome: 'Cumes Premium', itens: NOVOS.map((x) => x[0]).filter((k) => Object.hasOwn(CENAS, k)) },
  { id: 'pedras', nome: 'Pedras do Wod', itens: PD.COMUNS.filter((k) => Object.hasOwn(PEDRAS, k)) },
  { id: 'pedras-premium', nome: 'Pedras Premium', itens: PD.PREMIUM.filter((k) => Object.hasOwn(PEDRAS, k)) },
];
/** O id do pacote do cume ou da pedra `k`, ou null. */
export const pacoteDe = (k) => PACOTES.find((p) => p.itens.includes(k))?.id ?? null;
