// Temas de cor da interface (escolha em Ajustes, guardada em settings.theme; ausente = ASCENT, o padrão da 1.0).
// As cores completas de cada tema estão em styles.css (:root e :root[data-theme=...]); aqui ficam só as que o JS precisa:
// amostras da escolha, cor da barra do sistema, cartão de compartilhar e brilho do corpo.
// Só a interface muda: corpo 3D, acabamentos, auras por nível e a abertura com o logo continuam iguais.
// Volt e Ultravioleta são temas anteriores à 1.0 e continuam à escolha, com as mesmas cores. O Oceano saiu em 22/11/2026
// (pedido do André: parecido demais com o ASCENT); quem estava nele passa a ver o padrão, sem nada ser apagado.

/** Tema padrão: é o :root do CSS (sem atributo data-theme) e não é gravado em settings.theme. */
export const PADRAO = 'ascent';

export const TEMAS = {
  ascent: { nome: 'ASCENT', bg: '#0B0F16', surface: '#1F2E3A', accent: '#20D7DF', accent2: '#8BEDF1', ink: '#04141A', glow: '#0B2A33' },
  volt: { nome: 'Volt', bg: '#0c0d0f', surface: '#212429', accent: '#c6ff3d', accent2: '#e2ff9a', ink: '#0c0d0f', glow: '#1d2410' },
  violeta: { nome: 'Ultravioleta', bg: '#0d0b14', surface: '#221d2d', accent: '#b48cff', accent2: '#dccbff', ink: '#120c1f', glow: '#1f1733' },
};

/** Tema em uso: o escolhido, se existir; senão o padrão (ASCENT). */
export const temaId = (settings) => (settings && Object.hasOwn(TEMAS, settings.theme) ? settings.theme : PADRAO);

/** Aplica o tema no documento: atributo data-theme no <html> (o padrão = sem atributo) e cor da barra do sistema. */
export function aplicarTema(id, doc = document) {
  const t = TEMAS[id] || TEMAS[PADRAO];
  if (id === PADRAO || !TEMAS[id]) doc.documentElement.removeAttribute('data-theme');
  else doc.documentElement.setAttribute('data-theme', id);
  doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bg);
  return t;
}
