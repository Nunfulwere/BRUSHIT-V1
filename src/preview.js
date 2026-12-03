import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export function createPreview(host) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#202a38");
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(3.2, 2.1, 4.2);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setSize(host.clientWidth, host.clientHeight);
  host.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x38402f, 1.7));
  const key = new THREE.DirectionalLight(0xffdfaa, 2.8);
  key.position.set(3, 4, 3);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x9ac8e8, 0.9);
  fill.position.set(-4, 1, -2);
  scene.add(fill);

  const geometry = new THREE.SphereGeometry(1, 48, 32);
  const material = new THREE.MeshStandardMaterial({ color: "#82bd72", roughness: 0.78, metalness: 0 });
  const settings = { facet: 0.72, bands: 4, variation: 0.055, seed: 7 };
  const shaderUniforms = {};
  material.onBeforeCompile = (shader) => {
    shader.uniforms.brushFacet = { value: settings.facet };
    shader.uniforms.brushBands = { value: settings.bands };
    shader.uniforms.brushVariation = { value: settings.variation };
    shader.uniforms.brushSeed = { value: settings.seed };
    Object.assign(shaderUniforms, shader.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vBrushObjectPosition;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBrushObjectPosition = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec3 vBrushObjectPosition;
uniform float brushFacet;
uniform float brushBands;
uniform float brushVariation;
uniform float brushSeed;
float brushHash(vec3 p) {
  p = fract(p * 0.1031 + brushSeed * 0.017);
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}`)
      .replace("#include <output_fragment>", `// BRUSHIT: face-aware, object-locked paint treatment.
vec3 brushFace = normalize(cross(dFdx(vBrushObjectPosition), dFdy(vBrushObjectPosition)));
float brushLight = max(dot(brushFace, normalize(vec3(0.35, 0.82, 0.44))), 0.0);
float brushStepped = floor(brushLight * brushBands + 0.5) / brushBands;
float brushShade = mix(1.0, 0.48 + brushStepped * 0.72, brushFacet);
float brushNoise = brushHash(floor(vBrushObjectPosition * 18.0));
float brushTint = (brushNoise - 0.5) * 2.0 * brushVariation;
outgoingLight *= brushShade * (1.0 + brushTint);
outgoingLight *= vec3(1.0 + brushTint * 0.35, 1.0 + brushTint * 0.12, 1.0 - brushTint * 0.22);
#include <output_fragment>`);
  };
  material.customProgramCacheKey = () => "brushit-painterly-v1";
  const sphere = new THREE.Mesh(geometry, material);
  scene.add(sphere);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.45, 48), new THREE.MeshBasicMaterial({ color: "#293746" }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.13;
  scene.add(floor);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 2.4;
  controls.maxDistance = 8;
  controls.target.set(0, 0, 0);
  let frame = 0;
  const resize = () => {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  function animate() {
    frame = requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  return {
    setColor(color) { material.color.set(color); },
    setRoughness(value) { material.roughness = value; },
    setPainterly(next) {
      Object.assign(settings, next);
      if (!shaderUniforms.brushFacet) return;
      shaderUniforms.brushFacet.value = settings.facet;
      shaderUniforms.brushBands.value = settings.bands;
      shaderUniforms.brushVariation.value = settings.variation;
      shaderUniforms.brushSeed.value = settings.seed;
    },
    reset() { camera.position.set(3.2, 2.1, 4.2); controls.target.set(0, 0, 0); controls.update(); },
    dispose() { cancelAnimationFrame(frame); observer.disconnect(); controls.dispose(); geometry.dispose(); material.dispose(); renderer.dispose(); }
  };
}
