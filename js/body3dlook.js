// Aparência do corpo 3D (material, luz e tom), compartilhada entre o viewer (js/body3d.js) e o gerador de
// miniaturas (scripts/build_body_thumbs.mjs), para as duas saírem iguais.
// Estilo: gesso claro, bordas de cada músculo escurecidas (separa um músculo do outro) e cor forte no destaque.
// Só cor e sombreamento: a geometria (proporções do "Meu corpo") não é tocada aqui.

export const BASE_COLOR = 0xe4e0da; // músculo sem destaque
export const EXPOSURE = 0.85;

/** Escurece as bordas de cada peça (onde a superfície vira de lado para a câmera). */
const RIM = 0.72;

export function makeMaterial(THREE, color = BASE_COLOR) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = { value: RIM };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uRim;')
      .replace('#include <opaque_fragment>', `float ndv = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);
outgoingLight *= mix(1.0 - uRim, 1.0, smoothstep(0.0, 0.75, ndv));
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'academinha-rim';
  return m;
}

export function setupRenderer(THREE, renderer) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = EXPOSURE;
}

export function addLights(THREE, scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3f5c, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(250, 650, 900); scene.add(key);
  const fill = new THREE.DirectionalLight(0xdfe6ff, 0.7); fill.position.set(-700, 100, 500); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 1.2); rim.position.set(0, 400, -900); scene.add(rim);
}
