import * as THREE from 'three';

export function curve(points) {
  return new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
}

export function tube(path, radius, material, segments = 30) {
  return new THREE.Mesh(new THREE.TubeGeometry(path, segments, radius, 8, false), material);
}

function mesh(parent, geometry, material, x, y, z) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

export function makeLaboratory(scene) {
  const floorY = -3.55;
  const laboratory = new THREE.Group();
  scene.add(laboratory);
  const floor = new THREE.MeshBasicMaterial({ color: 0x120e1d });
  mesh(laboratory, new THREE.PlaneGeometry(240, 240), floor, 0, floorY - 0.18, 0).rotation.x = -Math.PI / 2;

  const fineGrid = new THREE.GridHelper(62, 80, 0x574479, 0x45365e);
  fineGrid.position.y = floorY - 0.17;
  fineGrid.material.transparent = true;
  fineGrid.material.opacity = 0.31;
  laboratory.add(fineGrid);

  const metal = new THREE.MeshStandardMaterial({ color: 0x272037, metalness: 0.65, roughness: 0.31 });
  const blackMetal = new THREE.MeshStandardMaterial({ color: 0x191524, metalness: 0.52, roughness: 0.46 });
  const ultraviolet = new THREE.MeshBasicMaterial({ color: 0x9c72ea, transparent: true, opacity: 0.76 });
  const faintLight = new THREE.MeshBasicMaterial({ color: 0x634995, transparent: true, opacity: 0.58 });
  const activeLight = new THREE.MeshBasicMaterial({ color: 0xd2ff8b });

  mesh(laboratory, new THREE.CylinderGeometry(2.44, 2.55, 0.17, 96), blackMetal, 0, floorY - 0.085, 0.38);
  mesh(laboratory, new THREE.CylinderGeometry(2.29, 2.4, 0.08, 96), metal, 0, floorY + 0.01, 0.38);
  for (const [radius, thickness, material, height] of [
    [2.46, 0.021, ultraviolet, -0.095],
    [2.36, 0.012, faintLight, 0.038],
    [2.13, 0.022, ultraviolet, 0.056],
    [1.96, 0.009, faintLight, 0.057],
    [1.38, 0.008, faintLight, 0.057],
    [0.99, 0.007, faintLight, 0.057],
  ]) {
    mesh(laboratory, new THREE.TorusGeometry(radius, thickness, 7, 128), material, 0, floorY + height, 0.38).rotation.x = -Math.PI / 2;
  }
  const ringSweep = new THREE.Group();
  ringSweep.position.set(0, floorY + 0.065, 0.38);
  const arc = mesh(ringSweep, new THREE.TorusGeometry(2.13, 0.024, 8, 40, Math.PI / 4), activeLight, 0, 0, 0);
  arc.rotation.x = -Math.PI / 2;
  laboratory.add(ringSweep);
  const ticksGeometry = new THREE.BoxGeometry(0.017, 0.008, 0.075);
  for (let index = 0; index < 64; index += 1) {
    const angle = index / 64 * Math.PI * 2;
    const tick = mesh(laboratory, ticksGeometry, index % 8 === 0 ? ultraviolet : faintLight, Math.sin(angle) * 2.24, floorY + 0.06, 0.38 + Math.cos(angle) * 2.24);
    tick.rotation.y = angle;
  }

  const architectureMaterial = new THREE.MeshBasicMaterial({ color: 0x171127 });
  const edgeMaterial = new THREE.MeshBasicMaterial({ color: 0x38284f });
  const windowMaterial = new THREE.MeshBasicMaterial({ color: 0x483468, transparent: true, opacity: 0.12, side: THREE.DoubleSide });
  const wall = new THREE.Group();
  wall.position.z = -3.38;
  const wallSurface = new THREE.ShaderMaterial({
    vertexShader: `
      varying vec2 vPanel;
      void main() {
        vPanel = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vPanel;
      void main() {
        vec2 center = (vPanel - vec2(0.0, -1.4)) / vec2(5.0, 4.7);
        float light = exp(-dot(center, center) * 1.5);
        float sideGlow = exp(-pow(abs(vPanel.x) - 4.15, 2.0) * 1.6) * 0.16;
        float mottling = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.92, 73.25))) * 43758.5453) * 0.012;
        vec3 color = vec3(0.061, 0.048, 0.093) + (light + sideGlow) * vec3(0.135, 0.097, 0.222);
        gl_FragColor = vec4(color + mottling, 1.0);
      }
    `,
  });
  mesh(wall, new THREE.PlaneGeometry(48, 15), wallSurface, 0, 2.7, -0.15);
  for (const direction of [-1, 1]) {
    for (const distance of [3.04, 5.44, 8.4, 11.3]) {
      const x = distance * direction;
      mesh(wall, new THREE.BoxGeometry(0.28, 9.5, 0.35), architectureMaterial, x, 0.6, 0);
      mesh(wall, new THREE.BoxGeometry(0.023, 8.9, 0.025), edgeMaterial, x - 0.16 * direction, 0.35, 0.19);
      mesh(wall, new THREE.PlaneGeometry(1.94, 6.4), windowMaterial, x + direction * 1.1, 0.05, 0.12);
      mesh(wall, new THREE.BoxGeometry(0.025, 2.3, 0.024), faintLight, x + direction * 0.16, 0.45, 0.19);
    }
    const station = new THREE.Group();
    station.position.set(direction * 3.37, floorY - 0.02, -0.22);
    station.rotation.y = -direction * 0.2;
    station.userData.station = direction < 0 ? 'mode' : 'guide';
    mesh(station, new THREE.BoxGeometry(0.76, 0.13, 0.66), metal, 0, 0, 0);
    mesh(station, new THREE.BoxGeometry(0.35, 1.17, 0.4), blackMetal, 0, 0.55, 0);
    mesh(station, new THREE.BoxGeometry(0.047, 0.77, 0.035), ultraviolet, 0, 0.6, 0.215);
    const displayHousing = mesh(station, new THREE.BoxGeometry(0.82, 0.51, 0.064), metal, 0, 1.22, 0.07);
    displayHousing.rotation.x = -0.2;
    const display = mesh(station, new THREE.PlaneGeometry(0.69, 0.37), new THREE.MeshBasicMaterial({ color: 0x43375f }), 0, 1.22, 0.117);
    display.rotation.x = -0.2;
    display.userData.display = true;
    mesh(station, new THREE.BoxGeometry(0.073, 0.03, 0.03), activeLight, 0.32, 1.44, 0.15);
    laboratory.add(station);
  }
  mesh(wall, new THREE.BoxGeometry(46, 0.12, 0.4), architectureMaterial, 0, 4.09, 0.21);
  mesh(wall, new THREE.BoxGeometry(46, 0.024, 0.03), edgeMaterial, 0, 4.02, 0.43);
  laboratory.add(wall);
  return { laboratory, ringSweep };
}

export function skinMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    uniforms: {
      uFocus: { value: 0 },
      uSelected: { value: new THREE.Vector3(0, 1.52, 0.58) },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec3 vLocal;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vView = normalize(-view.xyz);
        vNormal = normalize(normalMatrix * normal);
        vLocal = position;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      uniform float uFocus;
      uniform vec3 uSelected;
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec3 vLocal;
      void main() {
        vec3 norm = normalize(vNormal);
        float rim = pow(1.0 - abs(dot(norm, normalize(vView))), 2.2);
        float key = clamp(dot(norm, normalize(vec3(-0.55, 0.72, 0.72))), 0.0, 1.0);
        float fill = clamp(dot(norm, normalize(vec3(0.72, 0.3, 0.35))), 0.0, 1.0);
        float lines = 0.5 + 0.5 * sin(vLocal.y * 235.0);
        vec3 color = mix(vec3(0.27, 0.17, 0.53), vec3(0.64, 0.47, 0.95), key * 0.72 + fill * 0.25);
        color += rim * vec3(0.31, 0.29, 0.28);
        float specimen = exp(-dot(vLocal - uSelected, vLocal - uSelected) * 4.0);
        float alpha = (0.18 + 0.24 * key + rim * 0.46 + lines * 0.028);
        alpha *= (1.0 - 0.60 * uFocus) * (1.0 - 0.52 * specimen);
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });
}

export function organSurface(color, strength = 0.12) {
  const surface = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: strength, metalness: 0.12, roughness: 0.49,
  });
  surface.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vTissue;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTissue = position;');
    shader.fragmentShader = 'varying vec3 vTissue;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float grain = sin(vTissue.x * 112.0 + cos(vTissue.z * 67.0)) * cos(vTissue.y * 161.0 - sin(vTissue.z * 83.0));
      diffuseColor.rgb *= 0.94 + 0.09 * grain;
    `);
  };
  return surface;
}
