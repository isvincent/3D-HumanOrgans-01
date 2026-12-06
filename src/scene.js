import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader, DRACO_GLTF_CONFIG } from 'three/addons/loaders/DRACOLoader.js';
import { makeLaboratory, skinMaterial, organSurface } from './laboratory.js';
import { bodyVessels, buildTissues, fitSkeleton, makeFlow, tissueColors } from './anatomy.js';

const overviewTarget = new THREE.Vector3(0, -0.17, 0.1);
const mobileQuery = matchMedia('(max-width: 620px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const selectedColor = new THREE.Color(0xb9f650);
const dimColor = new THREE.Color(0x5c467b);

function lighting(scene, preview = false) {
  scene.add(new THREE.HemisphereLight(0xe0d7ff, 0x4e245f, preview ? 3.25 : 2.35));
  const lights = [
    [0xffe9fb, 3.45, -4, 6, 7],
    [0x9b79ff, 4.75, 3, 3, -4],
    [0xc393ff, 1.45, 5, 2, 3],
  ];
  for (const [color, intensity, x, y, z] of lights) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }
}

function drawDisplay(canvas, mode, name, time, paused) {
  const context = canvas.getContext('2d');
  context.fillStyle = '#201834';
  context.fillRect(0, 0, 256, 138);
  context.fillStyle = '#332749';
  for (let x = 8; x < 256; x += 14) context.fillRect(x, 3, 1, 132);
  for (let y = 7; y < 138; y += 14) context.fillRect(3, y, 250, 1);
  context.fillStyle = '#cfed88';
  context.font = 'bold 18px sans-serif';
  context.fillText(name === 'guide' ? 'LAB GUIDE' : 'CARDIAC RATE', 13, 29);
  context.font = 'bold 34px sans-serif';
  context.fillText(name === 'guide' ? (paused ? 'HOLD' : 'READY') : String(mode.bpm), 13, 68);
  context.strokeStyle = '#d2fa7d';
  context.lineWidth = 2.5;
  context.beginPath();
  for (let x = 0; x <= 228; x += 2) {
    const stage = (x / 70 + time * mode.bpm / 90) % 1;
    const spike = Math.exp(-Math.pow((stage - 0.28) / 0.03, 2)) - 0.33 * Math.exp(-Math.pow((stage - 0.34) / 0.04, 2));
    const y = 105 - 24 * spike;
    if (x === 0) context.moveTo(13, y);
    else context.lineTo(13 + x, y);
  }
  context.stroke();
}

function screenTextures(laboratory) {
  const screens = [];
  laboratory.traverse((object) => {
    if (!object.userData.display) return;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 138;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    object.material.map = texture;
    object.material.color.setHex(0xffffff);
    screens.push({ canvas, texture, name: object.parent.userData.station });
  });
  return screens;
}

function makeGuide(skin, laboratory) {
  const guide = new THREE.Group();
  guide.userData.station = 'guide';
  guide.position.set(3.84, -3.49, -0.74);
  guide.rotation.y = -0.22;
  const body = skin.clone();
  body.material = new THREE.MeshStandardMaterial({
    color: 0xb4a8dc, emissive: 0x7763a3, emissiveIntensity: 0.25, roughness: 0.65, metalness: 0.04,
  });
  body.material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vBody;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBody = position;');
    shader.fragmentShader = 'varying vec3 vBody;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 uniformColor = vec3(0.30, 0.22, 0.42);
      if (vBody.y > -0.62) uniformColor = vec3(0.72, 0.67, 0.87);
      if (vBody.y > 2.43 || (abs(vBody.x) > 1.03 && vBody.y < 0.15)) uniformColor = vec3(0.52, 0.30, 0.26);
      if (vBody.z > 0.50 && vBody.y > 1.52 && vBody.y < 1.88 && vBody.x > 0.23 && vBody.x < 0.43) uniformColor = vec3(0.58, 0.94, 0.24);
      diffuseColor.rgb *= uniformColor;
    `);
  };
  body.position.y = 3.535 * 0.31;
  body.scale.setScalar(0.31);
  guide.add(body);
  guide.visible = false;
  laboratory.add(guide);
  return guide;
}

function usePreview() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.02, 50);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  lighting(scene, true);
  const specimen = new THREE.Group();
  scene.add(specimen);
  const material = organSurface(0xb7ed60, 0.13);
  const accessory = organSurface(0x8ac62c, 0.10);
  let host;
  let dimensions = '';
  let radius = 1;
  let activeOrgan;
  return {
    set(organ) {
      host = document.querySelector('.organ-preview');
      if (!host || !organ) return;
      if (activeOrgan !== organ) {
        activeOrgan = organ;
        specimen.clear();
        for (const child of organ.children) {
          const piece = new THREE.Mesh(child.geometry, child.userData.accessory ? accessory : material);
          piece.position.copy(child.position);
          specimen.add(piece);
        }
        radius = new THREE.Box3().setFromObject(specimen).getBoundingSphere(new THREE.Sphere()).radius;
      }
      host.querySelector('.preview-fallback').hidden = true;
      host.append(renderer.domElement);
      dimensions = '';
    },
    render(time) {
      if (!host?.isConnected || !activeOrgan) return;
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (dimensions !== width + 'x' + height) {
        dimensions = width + 'x' + height;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        camera.position.set(radius * 0.33, radius * 0.14, radius * 3.45);
        camera.lookAt(0, 0, 0);
      }
      specimen.rotation.y = -0.31 + Math.sin(time * 0.28) * 0.44;
      renderer.render(scene, camera);
    },
  };
}

export async function createScene({ onOrgan, onStation, onFrame, initialMode }) {
  const host = document.querySelector('#scene');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.065, 110);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobileQuery.matches ? 1.5 : 1.65));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute('aria-label', '3D 人體。使用方向鍵旋轉，正負號縮放，Home 回到全景。');
  lighting(scene);
  const { laboratory, ringSweep } = makeLaboratory(scene);
  const screens = screenTextures(laboratory);

  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.105;
  orbit.enablePan = false;
  orbit.rotateSpeed = 0.57;
  orbit.zoomSpeed = 0.65;
  orbit.minDistance = 1.25;
  orbit.maxDistance = 26;
  orbit.minPolarAngle = 0.35;
  orbit.maxPolarAngle = Math.PI * 0.63;
  function overviewPosition() {
    return new THREE.Vector3(0.40, 1.22, mobileQuery.matches ? 13.9 : 12.4);
  }
  camera.position.copy(overviewPosition());
  orbit.target.copy(overviewTarget);
  orbit.update();
  host.append(renderer.domElement);

  const draco = new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const base = import.meta.env.BASE_URL + 'models/';
  const [skinFile, organFile, extraFile, boneFile] = await Promise.all([
    loader.loadAsync(base + 'anatomy-skin.glb'),
    loader.loadAsync(base + 'anatomy-organs.glb'),
    loader.loadAsync(base + 'anatomy-additions.glb'),
    loader.loadAsync(base + 'overview-skeleton.glb').catch(() => null),
  ]).finally(() => draco.dispose());

  const root = new THREE.Group();
  scene.add(root);
  let skin;
  skinFile.scene.traverse((object) => { if (object.isMesh) skin = object; });
  if (!skin.geometry.hasAttribute('normal')) skin.geometry.computeVertexNormals();
  skin.material = skinMaterial();
  skin.renderOrder = 3;
  root.add(skin);
  const guide = makeGuide(skin, laboratory);
  const boneLayer = boneFile && fitSkeleton(boneFile.scene, new THREE.Box3().setFromObject(skin));
  if (boneLayer) root.add(boneLayer.skeleton);
  const { map, organMeshes, auxiliary } = buildTissues(root, organFile.scene, extraFile.scene);
  const vessels = bodyVessels(root);
  const flow = makeFlow(root);
  const preview = usePreview();
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const waypoint = new THREE.Vector3();
  const world = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const spherical = new THREE.Spherical();
  const markerPositions = new Map();
  let width = 0;
  let height = 0;
  let preset;
  let mode = initialMode;
  let paused = false;
  let selected = 'heart';
  let isFocused = false;
  let time = 0;
  let last = performance.now();
  let screensAt = -1;
  let press;
  let multiTouch = false;
  const contacts = new Set();

  function resize() {
    width = host.clientWidth;
    height = host.clientHeight;
    if (width < 1 || height < 1) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  new ResizeObserver(resize).observe(host);
  resize();

  function moveTo(target, position) {
    preset = { target, position };
    if (reducedMotion.matches) {
      orbit.target.copy(target);
      camera.position.copy(position);
      preset = undefined;
    }
  }

  function focusOn(id) {
    const organ = map.get(id);
    if (!organ) return;
    const center = organ.position.clone();
    const distance = new THREE.Box3().setFromObject(organ).getBoundingSphere(new THREE.Sphere()).radius * 4.35;
    const angle = id === 'kidney' ? 2.71 : id === 'spleen' ? 0.95 : 0.33;
    const lookDistance = Math.max(mobileQuery.matches ? 2.55 : 2.22, distance);
    moveTo(center, center.clone().add(new THREE.Vector3(Math.sin(angle) * lookDistance, 0.13, Math.cos(angle) * lookDistance)));
  }

  function select(id, system, focus) {
    selected = id;
    isFocused = focus;
    const affected = {
      circulation: ['heart'], respiration: ['lung'], digestion: ['liver','stomach','intestine','colon','pancreas'],
      nerve: ['brain'], urinary: ['kidney','bladder'], immune: ['spleen'],
    }[system];
    for (const object of organMeshes) {
      const organId = object.userData.id;
      const material = object.userData.surface;
      const active = organId === id;
      const inSystem = !affected || affected.includes(organId);
      const faded = !active && (focus || !inSystem);
      material.color.setHex(tissueColors[organId]);
      if (active) material.color.copy(selectedColor).multiplyScalar(object.userData.accessory ? 0.74 : 1);
      else if (faded) material.color.lerp(dimColor, 0.53);
      material.emissive.copy(material.color);
      material.emissiveIntensity = active ? 0.23 : 0.08;
      if (material.transparent !== faded) {
        material.transparent = faded;
        material.depthWrite = !faded;
        material.needsUpdate = true;
      }
      material.opacity = faded ? (focus ? 0.07 : 0.19) : 1;
      object.renderOrder = faded ? 1 : 0;
      object.visible = true;
    }
    for (const [kind, group] of auxiliary) {
      group.visible = !focus && (system === 'all' || kind === 'artery' && system === 'circulation' ||
        kind === 'vein' && system === 'circulation' || kind === 'airway' && system === 'respiration' || kind === 'urinary' && system === 'urinary' || kind === 'nerve' && system === 'nerve' || kind === 'digestive' && system === 'digestion');
    }
    vessels.visible = !focus && (system === 'all' || system === 'circulation');
    flow.show(id, focus || id === 'heart');
    skin.material.uniforms.uFocus.value = focus ? 1 : 0;
    skin.material.uniforms.uSelected.value.copy(map.get(id).position);
    if (boneLayer) boneLayer.skeleton.visible = !focus;
    preview.set(map.get(id));
    if (focus) focusOn(id);
    else moveTo(overviewTarget, overviewPosition());
  }

  function zoom(delta) {
    preset = undefined;
    offset.copy(camera.position).sub(orbit.target);
    offset.setLength(THREE.MathUtils.clamp(offset.length() * delta, orbit.minDistance, orbit.maxDistance));
    camera.position.copy(orbit.target).add(offset);
    orbit.update();
  }

  function rotate(azimuth, elevation) {
    preset = undefined;
    spherical.setFromVector3(offset.copy(camera.position).sub(orbit.target));
    spherical.theta += azimuth;
    spherical.phi = THREE.MathUtils.clamp(spherical.phi + elevation, orbit.minPolarAngle, orbit.maxPolarAngle);
    camera.position.copy(orbit.target).add(offset.setFromSpherical(spherical));
    orbit.update();
  }

  function hit(event) {
    const box = renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2);
    ray.setFromCamera(pointer, camera);
    const result = ray.intersectObjects([laboratory, ...organMeshes], true).find(({ object }) => {
      if (object.userData.id) return object.userData.surface.opacity >= 0.18;
      for (let node = object.parent; node && node !== laboratory; node = node.parent) {
        if (node.userData.station && node.visible) return true;
      }
      return false;
    });
    if (!result) return;
    const object = result.object;
    if (object.userData.id) onOrgan(object.userData.id);
    else {
      let node = object.parent;
      while (node && !node.userData.station) node = node.parent;
      if (node) onStation(node.userData.station);
    }
  }

  const canvas = renderer.domElement;
  orbit.addEventListener('start', () => { preset = undefined; });
  canvas.addEventListener('pointerdown', (event) => {
    contacts.add(event.pointerId);
    if (contacts.size > 1) multiTouch = true;
    if (contacts.size === 1 && event.button === 0) press = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointerup', (event) => {
    contacts.delete(event.pointerId);
    if (contacts.size > 0) return;
    if (press && !multiTouch && Math.hypot(event.clientX - press.x, event.clientY - press.y) < 6) hit(event);
    press = undefined;
    multiTouch = false;
  });
  canvas.addEventListener('pointercancel', () => { contacts.clear(); press = undefined; multiTouch = false; });
  canvas.addEventListener('keydown', (event) => {
    const actions = {
      ArrowLeft: () => rotate(-0.15, 0), ArrowRight: () => rotate(0.15, 0),
      ArrowUp: () => rotate(0, -0.13), ArrowDown: () => rotate(0, 0.13),
      '=': () => zoom(0.84), '+': () => zoom(0.84), '-': () => zoom(1.19),
      Home: () => document.querySelector('#reset').click(),
    };
    if (actions[event.key]) {
      event.preventDefault();
      actions[event.key]();
    }
  });

  function project() {
    for (const [id, organ] of map) {
      waypoint.copy(organ.userData.anchor ?? world.set(0, 0, 0.1));
      organ.localToWorld(waypoint);
      waypoint.project(camera);
      let entry = markerPositions.get(id);
      if (!entry) {
        entry = {};
        markerPositions.set(id, entry);
      }
      entry.x = (waypoint.x + 1) * width / 2;
      entry.y = (1 - waypoint.y) * height / 2;
      entry.visible = waypoint.z > -1 && waypoint.z < 1 && entry.x > 35 && entry.x < width - 45 && entry.y > 46 && entry.y < height - 48;
    }
    onFrame(time, markerPositions, orbit.getAzimuthalAngle());
  }

  let profileFrame = 0;
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = THREE.MathUtils.clamp((now - last) / 1000, 0, 0.065);
    last = now;
    if (!paused && !reducedMotion.matches) time += dt;
    if (preset) {
      const amount = 1 - Math.exp(-dt * 9.7);
      camera.position.lerp(preset.position, amount);
      orbit.target.lerp(preset.target, amount);
      if (camera.position.distanceToSquared(preset.position) < 0.00004) preset = undefined;
    }
    orbit.update();
    const beat = (time * mode.bpm / 60) % 1;
    const breath = (time * mode.rpm / 60) % 1;
    const rise = (1 - Math.cos(breath * Math.PI * 2)) / 2;
    const pumping = Math.exp(-Math.pow((beat - 0.16) / 0.09, 2)) + 0.32 * Math.exp(-Math.pow((beat - 0.34) / 0.09, 2));
    map.get('heart')?.scale.set(1 + pumping * 0.038, 1 - pumping * 0.051, 1 + pumping * 0.057);
    map.get('lung')?.scale.set(1 + rise * 0.061, 1 + rise * 0.085, 1 + rise * 0.069);
    for (const id of ['stomach', 'intestine', 'colon', 'bladder']) {
      if (isFocused && id === selected) {
        map.get(id)?.scale.set(1 + 0.027 * Math.sin(time * 3), 1 - 0.023 * Math.sin(time * 3), 1);
      } else map.get(id)?.scale.setScalar(1);
    }
    ringSweep.rotation.y = time * 0.41;
    guide.rotation.y = -0.22 + 0.13 * Math.sin(time * 1.7);
    flow.update(time, selected === 'heart' ? mode.bpm / 380 : 0.27);
    if (Math.abs(screensAt - time) > 0.09 || screensAt < 0) {
      screensAt = time;
      for (const { canvas: source, texture, name } of screens) {
        drawDisplay(source, mode, name, time, paused);
        texture.needsUpdate = true;
      }
    }
    if (width && height) {
      renderer.render(scene, camera);
      project();
      if (profileFrame++ % 2 === 0) preview.render(time);
    }
  }
  requestAnimationFrame(animate);

  return {
    select,
    zoom,
    setSkin(visible) { skin.visible = visible; if (boneLayer) boneLayer.material.opacity = visible ? 0.16 : 0.44; },
    setMode(nextMode) { mode = nextMode; screensAt = -1; },
    setPaused(nextPaused) { paused = nextPaused; screensAt = -1; },
    showGuide() { guide.visible = true; },
  };
}

