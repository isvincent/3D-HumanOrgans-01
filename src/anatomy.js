import * as THREE from 'three';
import { curve, tube, organSurface } from './laboratory.js';

const pale = 0xb9a3e6;
export const tissueColors = {
  heart: 0xcf587f, lung: 0xa07bc6, brain: 0xbb83d8, liver: 0x9469b1,
  stomach: 0xc07a9f, intestine: 0xa879bf, colon: 0x875aab, pancreas: 0xba95d3,
  kidney: 0xc16d9e, bladder: 0xad7cd5, spleen: 0xa26ac2,
};

const originalOrgans = { stomach:'stomach', liver:'liver', kidneys:'kidney', lungs:'lung', heart:'heart', intestines:'intestine', brain:'brain' };

export const paths = {
  heart: [
    [[0.12,1.53,.56],[0.02,1.75,.46],[-.07,1.91,.48],[.06,1.99,.36],[.08,1.74,.23],[-.06,1.17,.23],[-.05,.38,.27],[-.23,-.17,.28],[-.34,-.76,.22],[-.38,-1.57,.28],[-.40,-2.57,.21],[-.41,-3.28,.22]],
    [[0.12,1.53,.56],[.23,1.7,.55],[.41,1.87,.45],[.66,1.99,.33],[.86,1.75,.26],[1.00,1.05,.29],[1.12,.43,.32],[1.21,-.35,.33]],
  ],
  lung: [[[-.005,2.41,.41],[0,2.11,.37],[-.01,1.92,.31],[-.21,1.81,.31],[-.30,1.58,.42],[-.4,1.32,.45]], [[0,2.41,.41],[0,2.11,.37],[-.01,1.92,.31],[.21,1.78,.28],[.30,1.56,.44],[.41,1.32,.45]]],
  brain: [[[0,2.94,.43],[-.16,2.89,.50],[.02,2.68,.38],[0,2.46,.28],[0,1.98,.15],[0,1.45,.14],[0,.65,.12],[0,.15,.12]]],
  liver: [[[-.37,1.17,.58],[-.28,1.03,.60],[-.16,.95,.60],[-.03,.92,.58],[.03,.83,.56]]],
  stomach: [[[.13,1.39,.50],[.24,1.24,.56],[.37,1.20,.62],[.29,1.05,.70],[.15,.99,.68],[.02,.94,.59],[-.12,.91,.57]]],
  intestine: [[[-.18,.82,.61],[.08,.75,.59],[.27,.65,.58],[.19,.58,.59],[-.14,.58,.61],[-.26,.45,.59],[.17,.36,.59],[.27,.23,.58],[.04,.21,.61],[-.29,.12,.58],[-.32,.01,.51]]],
  colon: [[[-.37,.10,.55],[-.37,.42,.57],[-.35,.72,.62],[-.21,.77,.70],[.06,.69,.70],[.30,.67,.63],[.39,.57,.48],[.38,.32,.43],[.37,.15,.44],[.31,-.06,.45],[.13,-.12,.47],[.05,-.28,.38]]],
  pancreas: [[[.31,.92,.44],[.13,.89,.46],[-.08,.88,.45],[-.18,.83,.50],[-.13,.76,.56],[.03,.72,.57]]],
  kidney: [[[-.29,.81,.33],[-.17,.64,.36],[-.14,.40,.38],[-.12,.14,.38],[-.13,-.18,.41],[-.05,-.27,.43]], [[.27,.81,.33],[.18,.65,.37],[.16,.40,.36],[.15,.17,.39],[.12,-.15,.42],[.04,-.26,.45]]],
  bladder: [[[-.13,-.21,.43],[-.07,-.25,.46],[0,-.26,.48],[0,-.36,.44],[0,-.46,.43]]],
  spleen: [[[.15,.95,.38],[.27,1.03,.38],[.36,1.10,.41],[.39,1.13,.44]]],
};
const activityColors = { heart:0xfabbcb, lung:0x97eaff, brain:0xddbaff, liver:0xe3ff7e, stomach:0xffcd97, intestine:0xffcd97, colon:0xffcd97, pancreas:0xf2ff9d, kidney:0xfeec73, bladder:0xfeec73, spleen:0xfbb4d2 };

function prepareSurface(object) {
  if (!object.geometry.hasAttribute('normal')) object.geometry.computeVertexNormals();
}

function addOrganMesh(map, id, object, root) {
  prepareSurface(object);
  if (!map.has(id)) {
    const group = new THREE.Group();
    group.userData.id = id;
    map.set(id, group);
    root.add(group);
  }
  object.userData.id = id;
  object.userData.surface = organSurface(tissueColors[id]);
  object.material = object.userData.surface;
  map.get(id).add(object);
}

export function buildTissues(root, glb, extras) {
  const map = new Map();
  const organMeshes = [];
  const auxiliary = new Map();
  // Take a snapshot before reparenting meshes out of the loaded scenes.
  const imported = [];
  glb.traverse((object) => { if (object.isMesh) imported.push(object); });
  extras.traverse((object) => { if (object.isMesh) imported.push(object); });
  for (const object of imported) {
    const [name, fma] = object.name.split('__');
    const id = originalOrgans[name] ?? name;
    if (!tissueColors[id]) {
      prepareSurface(object);
      object.material = organSurface(name === 'artery' ? 0xc24c7d : name === 'vein' ? 0x6752b4 : 0x8b7fc6);
      if (!auxiliary.has(name)) auxiliary.set(name, new THREE.Group());
      auxiliary.get(name).add(object);
      continue;
    }
    if (id === 'heart' && fma !== 'FMA7274') {
      object.userData.accessory = true;
    }
    addOrganMesh(map, id, object, root);
    organMeshes.push(object);
  }
  for (const group of auxiliary.values()) root.add(group);
  for (const [id, group] of map) {
    const center = new THREE.Box3().setFromObject(group).getCenter(new THREE.Vector3());
    for (const object of group.children) object.position.sub(center);
    group.position.copy(center);
    group.userData.center = center;
    if (id === 'heart') group.userData.anchor = new THREE.Vector3(0.07, 1.53, 0.73).sub(center);
    if (id === 'lung') group.userData.anchor = new THREE.Vector3(-0.36, 1.77, 0.68).sub(center);
    if (id === 'liver') group.userData.anchor = new THREE.Vector3(-0.31, 1.09, 0.77).sub(center);
    if (id === 'stomach') group.userData.anchor = new THREE.Vector3(0.32, 0.98, 0.76).sub(center);
    if (id === 'kidney') group.userData.anchor = new THREE.Vector3(0.28, 0.75, 0.39).sub(center);
    if (id === 'intestine') group.userData.anchor = new THREE.Vector3(-0.16, 0.29, 0.73).sub(center);
    if (id === 'colon') group.userData.anchor = new THREE.Vector3(0.37, 0.51, 0.64).sub(center);
    if (id === 'brain') group.userData.anchor = new THREE.Vector3(0.01, 2.88, 0.60).sub(center);
  }
  return { map, organMeshes, auxiliary };
}

export function fitSkeleton(glb, skinBox) {
  const material = new THREE.MeshStandardMaterial({ color: pale, transparent: true, opacity: 0.16, depthWrite: false, roughness: 0.54 });
  const skeleton = new THREE.Group();
  const rawBox = new THREE.Box3().setFromObject(glb);
  const height = skinBox.getSize(new THREE.Vector3()).y;
  const scale = height / rawBox.getSize(new THREE.Vector3()).y;
  skeleton.scale.setScalar(scale);
  skeleton.position.set(0, skinBox.min.y - rawBox.min.y * scale, 0.38);
  const included = /rib|vertebra|sternum|xiphoid|femur|tibia|fibula|hip bone|sacrum|patella|clavicle|scapula|coccyx/i;
  glb.traverse((object) => {
    if (!object.isMesh || !included.test(object.name)) return;
    prepareSurface(object);
    const part = new THREE.Mesh(object.geometry, material);
    part.renderOrder = 1;
    skeleton.add(part);
    if (/\.r\.?$/.test(object.name)) {
      const left = part.clone();
      left.scale.x = -1;
      skeleton.add(left);
    }
  });
  return { skeleton, material };
}

export function makeFlow(root) {
  const flow = new THREE.Group();
  root.add(flow);
  const bead = new THREE.SphereGeometry(0.027, 8, 5);
  const size = 48;
  const cells = new THREE.InstancedMesh(bead, new THREE.MeshBasicMaterial({ color: 0xffb6d5 }), size);
  cells.frustumCulled = false;
  flow.add(cells);
  const routeMaterial = new THREE.MeshBasicMaterial({ color: 0xf3a7de, transparent: true, opacity: 0.12, depthWrite: false });
  const routes = new Map();
  for (const [id, markers] of Object.entries(paths)) {
    const curves = markers.map(curve);
    const group = new THREE.Group();
    group.visible = false;
    for (const path of curves) group.add(tube(path, 0.009, routeMaterial, 44));
    flow.add(group);
    routes.set(id, { group, curves });
  }
  const dummy = new THREE.Object3D();
  let active = 'heart';
  let isVisible = true;
  return {
    show(id, visible) {
      active = id;
      isVisible = visible;
      flow.visible = visible;
      cells.material.color.setHex(activityColors[id]);
      routeMaterial.color.setHex(activityColors[id]);
      for (const [routeId, route] of routes) route.group.visible = visible && routeId === id;
    },
    update(time, speed) {
      if (!isVisible) return;
      const { curves } = routes.get(active);
      const amount = active === 'heart' ? 34 : 15;
      cells.count = amount;
      for (let index = 0; index < amount; index += 1) {
        const path = curves[index % curves.length];
        const reverse = active === 'lung' && Math.sin(time * 1.45) < 0;
        const phase = (index / amount + time * speed) % 1;
        path.getPointAt(reverse ? 1 - phase : phase, dummy.position);
        dummy.scale.setScalar(0.52 + Math.sin(phase * Math.PI) * 0.58);
        dummy.updateMatrix();
        cells.setMatrixAt(index, dummy.matrix);
      }
      cells.instanceMatrix.needsUpdate = true;
    },
  };
}

export function bodyVessels(root) {
  const material = new THREE.MeshStandardMaterial({ color: 0x975bba, emissive: 0x613a90, emissiveIntensity: 0.35, roughness: 0.56 });
  const group = new THREE.Group();
  for (const side of [-1, 1]) {
    for (const [radius, coordinates] of [
      [0.024,[[0.05,1.91,.34],[.27,2.00,.34],[.56,2.02,.33],[.74,1.89,.26],[.93,1.40,.23],[1.04,.82,.30],[1.16,.31,.34],[1.22,-.28,.37],[1.16,-.55,.38]]],
      [0.020,[[.01,.32,.26],[.19,.02,.32],[.32,-.37,.37],[.35,-.93,.29],[.38,-1.56,.30],[.39,-2.09,.32],[.42,-2.74,.27],[.43,-3.24,.33],[.43,-3.40,.59]]],
      [0.011,[[.34,-.48,.38],[.25,-.90,.40],[.26,-1.30,.39],[.37,-1.63,.34],[.48,-2.02,.32],[.45,-2.53,.32]]],
      [0.012,[[.78,1.81,.23],[.77,1.46,.34],[.91,1.09,.37],[1.04,.88,.37],[1.11,.41,.38]]],
      [0.013,[[.10,1.92,.27],[.17,2.17,.32],[.15,2.39,.34],[.18,2.58,.33],[.20,2.81,.39],[.13,2.99,.42]]],
    ]) {
      group.add(tube(curve(coordinates.map(([x, y, z]) => [x * side, y, z])), radius, material, 39));
    }
  }
  root.add(group);
  return group;
}
