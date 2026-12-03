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

  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x38402f, 2.1));
  const key = new THREE.DirectionalLight(0xffdfaa, 3.1);
  key.position.set(3, 4, 3);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x9ac8e8, 1.1);
  fill.position.set(-4, 1, -2);
  scene.add(fill);

  const geometry = new THREE.SphereGeometry(1, 48, 32);
  const material = new THREE.MeshStandardMaterial({ color: "#82bd72", roughness: 0.72, metalness: 0 });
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
    reset() { camera.position.set(3.2, 2.1, 4.2); controls.target.set(0, 0, 0); controls.update(); },
    dispose() { cancelAnimationFrame(frame); observer.disconnect(); controls.dispose(); geometry.dispose(); material.dispose(); renderer.dispose(); }
  };
}
