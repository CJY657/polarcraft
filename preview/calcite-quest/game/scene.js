import * as THREE from './assets/three/three.module.js';
import { makeCharacter } from './three/character.js';
import { makeCameraRig, CAMERA_PRESETS } from './three/camera.js';

const DEG = Math.PI / 180;
const BEAM_Y = 0.72;
const BENCH_Y = -0.22;

// PolariScope DESIGN.md §2.1 physical polarization color wheel (0° red, 45° amber, 90° green, 135° blue)
const POL_STOPS = [
  { deg: 0, color: new THREE.Color(0xff4444) },
  { deg: 45, color: new THREE.Color(0xffaa00) },
  { deg: 90, color: new THREE.Color(0x44ff44) },
  { deg: 135, color: new THREE.Color(0x4466ff) },
  { deg: 180, color: new THREE.Color(0xff4444) },
];

export function polarizationColor(angleDeg, target = new THREE.Color()) {
  const a = ((angleDeg % 180) + 180) % 180;
  for (let i = 0; i < POL_STOPS.length - 1; i++) {
    const lo = POL_STOPS[i];
    const hi = POL_STOPS[i + 1];
    if (a >= lo.deg && a <= hi.deg) {
      const t = (a - lo.deg) / (hi.deg - lo.deg);
      return target.copy(lo.color).lerp(hi.color, t);
    }
  }
  return target.setHex(0xfff6dc);
}

function buildVoxelInstanced(boxesByColor) {
  const group = new THREE.Group();
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const dummy = new THREE.Object3D();
  for (const [hex, items] of boxesByColor.entries()) {
    const mat = new THREE.MeshLambertMaterial({ color: hex });
    const mesh = new THREE.InstancedMesh(unitBox, mat, items.length);
    for (let i = 0; i < items.length; i++) {
      const [x, y, z, w, h, d] = items[i];
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
  }
  return group;
}

function makeShearedCalciteGeometry(w = 0.62, h = 0.66, d = 0.62) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const shear = new THREE.Matrix4().set(
    1, 0.24, 0, 0,
    0, 1, 0.22, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  );
  geo.applyMatrix4(shear);
  geo.computeVertexNormals();
  return geo;
}

function createPolarizerMount({ radius = 0.44, brassHex = 0xc89232, tintHex = 0x5c8090, tallPost = true } = {}) {
  const root = new THREE.Group();
  const brassMat = new THREE.MeshLambertMaterial({ color: brassHex });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x2a2f33 });

  if (tallPost) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.38), darkMat);
    base.position.set(0, BENCH_Y + 0.07, 0);
    root.add(base);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, BEAM_Y - BENCH_Y - radius + 0.05, 8), brassMat);
    stem.position.set(0, (BENCH_Y + 0.12 + BEAM_Y - radius) * 0.5, 0);
    root.add(stem);
  }

  // Rotating ring assembly centered at (0, BEAM_Y, 0), normal along +X
  const rotor = new THREE.Group();
  rotor.position.set(0, BEAM_Y, 0);
  root.add(rotor);

  const ringGeo = new THREE.TorusGeometry(radius, 0.055, 8, 12);
  ringGeo.rotateY(Math.PI / 2);
  rotor.add(new THREE.Mesh(ringGeo, brassMat));

  const lensGeo = new THREE.CylinderGeometry(radius - 0.04, radius - 0.04, 0.04, 14);
  lensGeo.rotateZ(Math.PI / 2);
  const lensMat = new THREE.MeshLambertMaterial({ color: tintHex, transparent: true, opacity: 0.46 });
  rotor.add(new THREE.Mesh(lensGeo, lensMat));

  // Parallel wire-grid transmission bars aligned with local Y (0° = vertical/Y, rotates around X!)
  const barMat = new THREE.MeshBasicMaterial({ color: 0xf7df9c });
  for (const offset of [-0.22, -0.11, 0, 0.11, 0.22]) {
    const chord = Math.sqrt(Math.max(0.04, (radius - 0.07) ** 2 - offset ** 2)) * 1.88;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.065, chord, 0.022), barMat);
    bar.position.set(0, 0, offset);
    rotor.add(bar);
  }

  // Prominent brass axis pointer arrow on outer rim
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  arrow.position.set(0, radius + 0.13, 0);
  rotor.add(arrow);

  return { root, rotor, lensMat };
}

function createSensorTower({ isAlarm = false, labelColor = 0x2aa876 } = {}) {
  const root = new THREE.Group();
  const housingMat = new THREE.MeshLambertMaterial({ color: 0x2b3135 });
  const brassMat = new THREE.MeshLambertMaterial({ color: 0xb8842c });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.56), housingMat);
  base.position.set(0, BENCH_Y + 0.11, 0);
  root.add(base);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.42), brassMat);
  collar.position.set(0, BENCH_Y + 0.27, 0);
  root.add(collar);

  const glassTube = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.88, 0.32),
    new THREE.MeshLambertMaterial({ color: 0x1d2528, transparent: true, opacity: 0.52 }),
  );
  glassTube.position.set(0, BENCH_Y + 0.76, 0);
  root.add(glassTube);

  const fillMat = new THREE.MeshBasicMaterial({ color: isAlarm ? 0xd94b43 : labelColor });
  const fillBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.8, 0.22), fillMat);
  fillBar.position.set(0, BENCH_Y + 0.36, 0);
  root.add(fillBar);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.42), brassMat);
  cap.position.set(0, BENCH_Y + 1.24, 0);
  root.add(cap);

  const beaconMat = new THREE.MeshBasicMaterial({ color: 0x454e52 });
  const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), beaconMat);
  beacon.position.set(0, BENCH_Y + 1.44, 0);
  root.add(beacon);

  // Target aperture face on -X side facing incoming beam
  const apertureMat = new THREE.MeshBasicMaterial({ color: isAlarm ? 0xaa3834 : 0x3b6e61 });
  const aperture = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12), apertureMat);
  aperture.rotation.z = Math.PI / 2;
  aperture.position.set(-0.22, BEAM_Y, 0);
  root.add(aperture);

  function setLevel(level, active) {
    const clamped = Math.max(0.03, Math.min(1, level));
    fillBar.scale.y = clamped;
    fillBar.position.y = BENCH_Y + 0.36 + 0.40 * clamped;
    if (isAlarm) {
      const hot = level > 0.08;
      fillMat.color.setHex(hot ? 0xe0483f : 0x324044);
      beaconMat.color.setHex(hot ? 0xff4b42 : 0x2d8a64);
      apertureMat.color.setHex(hot ? 0xff5a4f : 0x2d8a64);
    } else {
      fillMat.color.setHex(active ? 0x35c98a : 0xd49a38);
      beaconMat.color.setHex(active ? 0x38d892 : 0x525d62);
      apertureMat.color.setHex(active ? 0x47e8a1 : 0x6c8085);
    }
  }

  return { root, setLevel };
}

function createBeamSegment(maxFins = 4) {
  const root = new THREE.Group();
  const coreGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
  coreGeo.rotateZ(Math.PI / 2); // aligned with +X
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff6dc, transparent: true, opacity: 0.92 });
  const core = new THREE.Mesh(coreGeo, coreMat);
  root.add(core);

  const haloGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
  haloGeo.rotateZ(Math.PI / 2);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xfff6dc,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  root.add(halo);

  // Transverse E-field polarization oscillation fins
  const finGeo = new THREE.BoxGeometry(0.035, 0.30, 0.032);
  const finMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  const fins = [];
  for (let i = 0; i < maxFins; i++) {
    const finGroup = new THREE.Group();
    const bar1 = new THREE.Mesh(finGeo, finMat);
    const bar2 = new THREE.Mesh(finGeo, finMat);
    bar2.rotation.x = Math.PI / 2;
    finGroup.add(bar1, bar2);
    finGroup.userData = { bar1, bar2 };
    root.add(finGroup);
    fins.push(finGroup);
  }

  const tmpFrom = new THREE.Vector3();
  const tmpTo = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();
  const tmpMid = new THREE.Vector3();
  const xAxis = new THREE.Vector3(1, 0, 0);
  const tmpQuat = new THREE.Quaternion();
  const tmpCol = new THREE.Color();

  function update({ from, to, intensity, polAngle = null, time = 0 }) {
    if (intensity <= 0.015) {
      root.visible = false;
      return;
    }
    root.visible = true;
    tmpFrom.set(from[0], from[1], from[2]);
    tmpTo.set(to[0], to[1], to[2]);
    tmpDir.subVectors(tmpTo, tmpFrom);
    const len = tmpDir.length();
    if (len < 0.02) {
      root.visible = false;
      return;
    }
    tmpMid.addVectors(tmpFrom, tmpTo).multiplyScalar(0.5);
    root.position.copy(tmpMid);
    tmpDir.normalize();
    tmpQuat.setFromUnitVectors(xAxis, tmpDir);
    root.quaternion.copy(tmpQuat);

    if (polAngle === null) {
      tmpCol.setHex(0xfff6dc);
    } else {
      polarizationColor(polAngle, tmpCol);
    }
    const radius = 0.028 + 0.044 * Math.sqrt(intensity);
    core.scale.set(len, radius, radius);
    coreMat.color.copy(tmpCol);
    coreMat.opacity = Math.min(0.96, 0.25 + 0.72 * Math.sqrt(intensity));

    halo.scale.set(len, radius * 2.4, radius * 2.4);
    haloMat.color.copy(tmpCol);
    haloMat.opacity = 0.26 * intensity;

    finMat.color.copy(tmpCol);
    finMat.opacity = Math.min(0.92, 0.28 + 0.65 * intensity);
    const finScale = 0.55 + 0.55 * Math.sqrt(intensity);
    const phase = (time * 0.65) % 1;

    for (let i = 0; i < fins.length; i++) {
      const f = fins[i];
      const u = ((i + phase) / fins.length) - 0.5;
      f.position.set(u * len * 0.88, 0, 0);
      f.scale.set(1, finScale, finScale);
      if (polAngle === null) {
        f.userData.bar2.visible = true;
        f.rotation.x = time * 1.4 + i * 0.8;
      } else {
        f.userData.bar2.visible = false;
        f.rotation.x = polAngle * DEG;
      }
    }
  }

  return { root, update };
}

function createPedestalUnit() {
  const root = new THREE.Group();
  const baseMat = new THREE.MeshLambertMaterial({ color: 0x4b433b });
  const brassMat = new THREE.MeshLambertMaterial({ color: 0xc89232 });
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x866142 });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.62), baseMat);
  plinth.position.set(0, 0.11, 0);
  root.add(plinth);

  const column = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.44), woodMat);
  column.position.set(0, 0.51, 0);
  root.add(column);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.52), brassMat);
  cap.position.set(0, 0.85, 0);
  root.add(cap);

  // Rotating brass handwheel / dial on top
  const dialGroup = new THREE.Group();
  dialGroup.position.set(0, 0.96, 0);
  root.add(dialGroup);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 12), brassMat);
  dialGroup.add(wheel);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.34), new THREE.MeshBasicMaterial({ color: 0xffdf7e }));
  needle.position.set(0, 0.04, -0.08);
  dialGroup.add(needle);

  // Linkage shaft extending from pedestal back toward the optical bench
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 1.5), brassMat);
  shaft.position.set(0, 0.08, -0.9);
  root.add(shaft);

  // Selection ring around walkable tile in front of pedestal
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xe8b94a, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 20), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.025, 0.82);
  root.add(ring);

  return { root, dialGroup, shaft, ring, ringMat };
}

export function createWorkshopScene(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'low-power',
    alpha: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false; // Zero shadow map passes for low GPU load

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1f2528);
  scene.fog = new THREE.Fog(0x1f2528, 22, 44);

  // 2-light budget (Hemisphere + warm key Directional)
  const hemi = new THREE.HemisphereLight(0xfff5e4, 0x3b484d, 1.15);
  scene.add(hemi);
  const dir = new THREE.DirectionalLight(0xffeed4, 1.05);
  dir.position.set(7, 14, 9);
  scene.add(dir);

  const rig = makeCameraRig(THREE, 'diorama', { orbit: true });

  // Build batched static voxel workshop
  const buckets = new Map();
  const pushBox = (hex, x, y, z, w, h, d) => {
    if (!buckets.has(hex)) buckets.set(hex, []);
    buckets.get(hex).push([x, y, z, w, h, d]);
  };

  // Walk deck voxel tiles: x in [-3..3], z in [0..2]
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = 0; gz <= 2; gz++) {
      const hex = (gx + gz) % 2 === 0 ? 0xede3ce : 0xe1d4b9;
      pushBox(hex, gx, -0.18, gz, 0.96, 0.36, 0.96);
    }
  }
  // Oak deck timber frame border
  pushBox(0x7c5a3d, 0, -0.22, 2.58, 7.36, 0.44, 0.22);
  pushBox(0x7c5a3d, -3.58, -0.22, 1.0, 0.22, 0.44, 3.36);
  pushBox(0x7c5a3d, 3.58, -0.22, 1.0, 0.22, 0.44, 3.36);
  pushBox(0x6b4c33, -0.5, -0.18, -0.54, 6.2, 0.42, 0.14);

  // Recessed dark optical bench (x in [-3.5..2.3], z in [-3.6..-0.6])
  pushBox(0x151b1d, -0.6, BENCH_Y - 0.18, -2.1, 6.0, 0.36, 3.1);
  // Subtle machined optical breadboard socket pegs
  for (let bx = -3.0; bx <= 1.8; bx += 0.8) {
    for (let bz = -3.2; bz <= -1.0; bz += 0.75) {
      pushBox(0x242e32, bx, BENCH_Y + 0.015, bz, 0.12, 0.03, 0.12);
    }
  }
  // Brass parallel optical bench rails along z = -2.0
  pushBox(0x9a7028, -0.6, BENCH_Y + 0.03, -2.28, 5.4, 0.06, 0.08);
  pushBox(0x9a7028, -0.6, BENCH_Y + 0.03, -1.72, 5.4, 0.06, 0.08);

  // Warm plaster low cutaway back-wall + oak pillars
  pushBox(0xd9ceb8, -0.1, 0.65, -3.76, 7.6, 2.1, 0.26);
  pushBox(0x7c5a3d, -3.76, 0.78, -3.76, 0.34, 2.4, 0.34);
  pushBox(0x7c5a3d, 0.0, 0.78, -3.76, 0.28, 2.4, 0.32);
  pushBox(0x7c5a3d, 3.76, 0.78, -3.76, 0.34, 2.4, 0.34);
  pushBox(0x634832, -0.1, 1.78, -3.74, 7.8, 0.18, 0.36);

  // Side left bench parapet
  pushBox(0x283135, -3.68, 0.12, -2.1, 0.22, 0.96, 3.3);
  // Chasm side trim along bridge pit (x = 2.42)
  pushBox(0x283135, 2.42, -0.42, -2.1, 0.16, 0.8, 3.2);
  pushBox(0x283135, 3.58, -0.42, -2.1, 0.16, 0.8, 3.2);

  // Portal landing stone pad at (3, 0, -3)
  pushBox(0xd9ceb8, 3.0, -0.18, -3.0, 1.06, 0.36, 1.06);
  // Portal voxel archway pillars + brass lintel
  pushBox(0x4c443b, 2.52, 0.82, -3.32, 0.26, 1.72, 0.28);
  pushBox(0x4c443b, 3.48, 0.82, -3.32, 0.26, 1.72, 0.28);
  pushBox(0xc89232, 3.0, 1.76, -3.32, 1.32, 0.26, 0.36);

  // Fixed optical lamp tower on far left of bench (-3.25, -2.0)
  pushBox(0x30363a, -3.25, BENCH_Y + 0.56, -2.0, 0.62, 1.12, 0.62);
  pushBox(0xc89232, -2.92, BEAM_Y, -2.0, 0.12, 0.44, 0.44);

  scene.add(buildVoxelInstanced(buckets));

  // Glowing lamp lens face
  const lampLens = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.32, 0.32),
    new THREE.MeshBasicMaterial({ color: 0xfff6dc }),
  );
  lampLens.position.set(-2.84, BEAM_Y, -2.0);
  scene.add(lampLens);

  // Dynamic voxel lift bridge at x = 3, z in [-2, -1]
  const bridgeGroup = new THREE.Group();
  const bridgePlankMat = new THREE.MeshLambertMaterial({ color: 0x5c5852 });
  const bridgeRailMat = new THREE.MeshBasicMaterial({ color: 0x5b6469 });
  for (const bz of [-1, -2]) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.34, 0.94), bridgePlankMat);
    plank.position.set(3.0, -0.17, bz);
    bridgeGroup.add(plank);
    for (const side of [-0.44, 0.44]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.92), bridgeRailMat);
      rail.position.set(3.0 + side, 0.04, bz);
      bridgeGroup.add(rail);
    }
  }
  bridgeGroup.position.y = -1.0;
  scene.add(bridgeGroup);

  // Portal energy curtain + floating octahedron crystal beacon
  const portalCurtainMat = new THREE.MeshBasicMaterial({
    color: 0x2e4541,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
  });
  const portalCurtain = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 1.56), portalCurtainMat);
  portalCurtain.position.set(3.0, 0.82, -3.30);
  scene.add(portalCurtain);

  const portalCrystalMat = new THREE.MeshLambertMaterial({ color: 0x627378 });
  const portalCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), portalCrystalMat);
  portalCrystal.position.set(3.0, 2.22, -3.32);
  scene.add(portalCrystal);

  // Invisible raycast plane covering walk deck & bridge for click-to-walk
  const walkPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 7),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  walkPlane.rotation.x = -Math.PI / 2;
  walkPlane.position.set(0, 0.01, -0.5);
  scene.add(walkPlane);

  // Subtle tile click destination ring
  const clickMarkerMat = new THREE.MeshBasicMaterial({ color: 0x2a9d8f, transparent: true, opacity: 0, side: THREE.DoubleSide });
  const clickMarker = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.36, 18), clickMarkerMat);
  clickMarker.rotation.x = -Math.PI / 2;
  clickMarker.position.set(0, 0.03, 1);
  scene.add(clickMarker);

  // Articulated 3D Voxel Explorer Character (Game-Anything kit)
  const explorer = makeCharacter(THREE, { coat: 0xc55a33, helmet: 0xf1c770, accent: 0x2a9d8f });
  scene.add(explorer.root);

  // Two reusable interactive brass control pedestals on the deck edge
  const pedestals = [createPedestalUnit(), createPedestalUnit()];
  pedestals.forEach((p) => { p.root.visible = false; scene.add(p.root); });

  // Optical apparatus groups (one per chamber, toggled by state.stage)
  const stageGroups = [new THREE.Group(), new THREE.Group(), new THREE.Group(), new THREE.Group()];
  stageGroups.forEach((g) => { g.visible = false; scene.add(g); });

  // ---------- STAGE 0: Malus's Gate ----------
  const s0P1 = createPolarizerMount({ radius: 0.42, brassHex: 0x8d7244, tintHex: 0x5c7c89 });
  s0P1.root.position.set(-1.9, 0, -2.0);
  const s0P2 = createPolarizerMount({ radius: 0.46, brassHex: 0xd49a34, tintHex: 0x4b778d });
  s0P2.root.position.set(-0.55, 0, -2.0);
  const s0Sensor = createSensorTower({ isAlarm: false });
  s0Sensor.root.position.set(1.75, 0, -2.0);
  const s0BeamA = createBeamSegment(3);
  const s0BeamB = createBeamSegment(3);
  const s0BeamC = createBeamSegment(4);
  stageGroups[0].add(s0P1.root, s0P2.root, s0Sensor.root, s0BeamA.root, s0BeamB.root, s0BeamC.root);

  // ---------- STAGE 1: Calcite Double Split ----------
  const s1Carriage = new THREE.Group();
  s1Carriage.position.set(-1.55, 0, -2.0);
  const carriageRail = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.12, 2.0),
    new THREE.MeshLambertMaterial({ color: 0x444b4f }),
  );
  carriageRail.position.set(0, BENCH_Y + 0.06, 0);
  s1Carriage.add(carriageRail);

  const s1Slider = new THREE.Group();
  s1Carriage.add(s1Slider);

  // Ordinary crown glass rectangular prism at local z = 0
  const glassMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.64, 0.62),
    new THREE.MeshLambertMaterial({ color: 0xaed4e6, transparent: true, opacity: 0.46 }),
  );
  glassMesh.position.set(0, BEAM_Y, 0);
  const glassEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.63, 0.65, 0.63)),
    new THREE.LineBasicMaterial({ color: 0xdaf2ff }),
  );
  glassEdges.position.copy(glassMesh.position);
  s1Slider.add(glassMesh, glassEdges);

  // Sheared calcite rhombohedron at local z = -0.95 (slides into z = 0 when selected!)
  const s1CalciteRotor = new THREE.Group();
  s1CalciteRotor.position.set(0, BEAM_Y, -0.95);
  const calciteGeo = makeShearedCalciteGeometry(0.62, 0.66, 0.62);
  const calciteMesh = new THREE.Mesh(
    calciteGeo,
    new THREE.MeshLambertMaterial({ color: 0xf7e4ba, transparent: true, opacity: 0.54 }),
  );
  const calciteEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(calciteGeo),
    new THREE.LineBasicMaterial({ color: 0xffe49e }),
  );
  const principalRod = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.92, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xffb732 }),
  );
  s1CalciteRotor.add(calciteMesh, calciteEdges, principalRod);
  s1Slider.add(s1CalciteRotor);

  // Back projection observation screen at x = 1.72 so player sees classic fixed o-spot & orbiting e-spot!
  const s1Screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 1.72, 1.72),
    new THREE.MeshLambertMaterial({ color: 0x1d2629 }),
  );
  s1Screen.position.set(1.74, BEAM_Y, -2.0);
  const s1ScreenFrame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.10, 1.74, 1.74)),
    new THREE.LineBasicMaterial({ color: 0xb8862d }),
  );
  s1ScreenFrame.position.copy(s1Screen.position);

  const orbitRingGeo = new THREE.TorusGeometry(0.66, 0.034, 8, 28);
  orbitRingGeo.rotateY(Math.PI / 2);
  const orbitRing = new THREE.Mesh(orbitRingGeo, new THREE.MeshBasicMaterial({ color: 0x99804a }));
  orbitRing.position.set(1.68, BEAM_Y, -2.0);

  const s1SpotO = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12),
    new THREE.MeshBasicMaterial({ color: 0x8be0ff }),
  );
  s1SpotO.rotation.z = Math.PI / 2;
  s1SpotO.position.set(1.67, BEAM_Y, -2.0);

  const s1SpotE = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.04, 12),
    new THREE.MeshBasicMaterial({ color: 0xffc845 }),
  );
  s1SpotE.rotation.z = Math.PI / 2;
  s1SpotE.visible = false;

  const s1SensorO = createSensorTower({ isAlarm: false, labelColor: 0x5ea3cc });
  s1SensorO.root.position.set(2.05, 0, -2.0);
  // Target receiver node on the orbit ring for the orbiting e-ray
  const s1TargetNodeMat = new THREE.MeshBasicMaterial({ color: 0xe5a230 });
  const s1TargetNode = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), s1TargetNodeMat);
  const s1TargetHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.038, 8, 16),
    new THREE.MeshBasicMaterial({ color: 0xffe078 }),
  );
  s1TargetHalo.rotation.y = Math.PI / 2;
  const s1TargetGroup = new THREE.Group();
  s1TargetGroup.add(s1TargetNode, s1TargetHalo);

  const s1BeamIn = createBeamSegment(3);
  const s1BeamO = createBeamSegment(4);
  const s1BeamE = createBeamSegment(4);
  stageGroups[1].add(
    s1Carriage, s1Screen, s1ScreenFrame, orbitRing, s1SpotO, s1SpotE,
    s1SensorO.root, s1TargetGroup, s1BeamIn.root, s1BeamO.root, s1BeamE.root,
  );

  // ---------- STAGE 2: Selective Shadow Erasure ----------
  const s2Calcite = new THREE.Group();
  s2Calcite.position.set(-1.95, BEAM_Y, -2.0);
  s2Calcite.add(
    new THREE.Mesh(calciteGeo, new THREE.MeshLambertMaterial({ color: 0xf7e4ba, transparent: true, opacity: 0.56 })),
    new THREE.LineSegments(new THREE.EdgesGeometry(calciteGeo), new THREE.LineBasicMaterial({ color: 0xffe49e })),
  );
  const s2Analyzer = createPolarizerMount({ radius: 0.62, brassHex: 0xd49a34, tintHex: 0x456b78 });
  s2Analyzer.root.position.set(-0.2, 0, -2.0);
  const s2SensorE = createSensorTower({ isAlarm: false });
  s2SensorE.root.position.set(1.8, 0, -2.42);
  const s2SensorOAlarm = createSensorTower({ isAlarm: true });
  s2SensorOAlarm.root.position.set(1.8, 0, -1.58);
  const s2BeamIn = createBeamSegment(2);
  const s2BeamE1 = createBeamSegment(3);
  const s2BeamO1 = createBeamSegment(3);
  const s2BeamE2 = createBeamSegment(3);
  const s2BeamO2 = createBeamSegment(3);
  stageGroups[2].add(
    s2Calcite, s2Analyzer.root, s2SensorE.root, s2SensorOAlarm.root,
    s2BeamIn.root, s2BeamE1.root, s2BeamO1.root, s2BeamE2.root, s2BeamO2.root,
  );

  // ---------- STAGE 3: Brewster Glare Shield & Optic Axis ----------
  // Back glare emitter plate at (-3.1, -2.9)
  const glarePlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.52, 0.62),
    new THREE.MeshLambertMaterial({ color: 0x568298, transparent: true, opacity: 0.72 }),
  );
  glarePlate.position.set(-3.05, BEAM_Y, -2.9);
  glarePlate.rotation.y = 0.35;
  const s3Shield = createPolarizerMount({ radius: 0.42, brassHex: 0xd49a34, tintHex: 0x3b4d56 });
  s3Shield.root.position.set(-1.85, 0, -2.9);
  const s3GlareAlarm = createSensorTower({ isAlarm: true });
  s3GlareAlarm.root.position.set(0.15, 0, -2.9);

  // Front optic-axis gimbal crystal at (0.55, -1.65)
  const s3Gimbal = new THREE.Group();
  s3Gimbal.position.set(0.55, BEAM_Y, -1.65);
  const gimbalRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.045, 8, 18),
    new THREE.MeshLambertMaterial({ color: 0xd49a34 }),
  );
  gimbalRing.rotation.x = Math.PI / 2;
  s3Gimbal.add(gimbalRing);
  const s3CrystalRotor = new THREE.Group();
  s3CrystalRotor.add(
    new THREE.Mesh(calciteGeo, new THREE.MeshLambertMaterial({ color: 0xf7e4ba, transparent: true, opacity: 0.56 })),
    new THREE.LineSegments(new THREE.EdgesGeometry(calciteGeo), new THREE.LineBasicMaterial({ color: 0xffe49e })),
  );
  // Prominent golden Optic Axis rod piercing the crystal (aligned with local +X when angle === 0)
  const opticAxisRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 1.18, 8),
    new THREE.MeshBasicMaterial({ color: 0xffc83b }),
  );
  opticAxisRod.rotation.z = Math.PI / 2;
  const rodTip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 6), new THREE.MeshBasicMaterial({ color: 0xffe078 }));
  rodTip.rotation.z = -Math.PI / 2;
  rodTip.position.set(0.64, 0, 0);
  s3CrystalRotor.add(opticAxisRod, rodTip);
  s3Gimbal.add(s3CrystalRotor);

  // Reference beam-axis guide arrow right under the gimbal so player can visually align the gold axis
  const s3BeamGuide = new THREE.Group();
  s3BeamGuide.position.set(0.55, BENCH_Y + 0.08, -1.65);
  const guideLine = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.04, 0.08),
    new THREE.MeshBasicMaterial({ color: 0x38d892 }),
  );
  s3BeamGuide.add(guideLine);

  const s3CoreSensor = createSensorTower({ isAlarm: false });
  s3CoreSensor.root.position.set(1.95, 0, -1.65);

  const s3GlareIn = createBeamSegment(3);
  const s3GlareOut = createBeamSegment(3);
  const s3MainIn = createBeamSegment(4);
  const s3MainO = createBeamSegment(3);
  const s3MainE = createBeamSegment(3);
  stageGroups[3].add(
    glarePlate, s3Shield.root, s3GlareAlarm.root,
    s3Gimbal, s3BeamGuide, s3CoreSensor.root,
    s3GlareIn.root, s3GlareOut.root, s3MainIn.root, s3MainO.root, s3MainE.root,
  );

  // Smooth animation state (strictly view-side; rules stay pure discrete!)
  let renderX = -2;
  let renderZ = 2;
  let smoothBridgeY = -1.0;
  let smoothSliderZ = 0;
  let smoothAngles = { p2: 0, az: 0, ana: 0, shield: 0, optic: 0 };
  let actorPose = { state: 'idle', age: 999 };
  let lastTurnSeen = -1;
  let lastStageSeen = -1;
  let clickMarkerAlpha = 0;

  // Interactive camera orbit offset (for diorama / isometric manual drag)
  let orbitYawOffset = 0;
  let orbitPitchOffset = 0;
  let zoomScale = 1;
  let ecoMode = true;
  let dirty = true;
  let lastActivityAt = performance.now();

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const obstacles = [{ id: 'backwall', x: -0.1, y: 0, z: -3.76, w: 7.6, h: 2.1, d: 0.36 }];

  function markActive() {
    dirty = true;
    lastActivityAt = performance.now();
  }

  function resize() {
    const w = Math.max(1, canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, canvas.clientHeight || window.innerHeight);
    const maxDpr = ecoMode ? 1.15 : 1.5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(w, h, false);
    markActive();
  }

  function snapToState(s) {
    renderX = s.x;
    renderZ = s.z;
    smoothBridgeY = s.solved ? 0 : -1.0;
    smoothSliderZ = s.medium === 'calcite' ? 0.95 : 0;
    smoothAngles = {
      p2: s.p2Angle,
      az: s.crystalAzimuth,
      ana: s.analyzerAngle,
      shield: s.shieldAngle,
      optic: s.opticAxisAngle,
    };
    lastStageSeen = s.stage;
    lastTurnSeen = s.turn;
    actorPose = { state: 'idle', age: 999 };
    markActive();
  }

  function lerpAngle(cur, target, modBase, alpha) {
    let diff = ((target - cur) % modBase + modBase) % modBase;
    if (diff > modBase / 2) diff -= modBase;
    return cur + diff * alpha;
  }

  function syncPedestals(s, time) {
    const specs = [
      [{ x: -1, z: -0.35, val: s.p2Angle, benchZ: -2.0 }],
      [
        { x: -2, z: -0.35, val: s.medium === 'calcite' ? 90 : 0, benchZ: -2.0 },
        { x: 1, z: -0.35, val: s.crystalAzimuth, benchZ: -2.0 },
      ],
      [{ x: 0, z: -0.35, val: s.analyzerAngle, benchZ: -2.0 }],
      [
        { x: -2, z: -0.35, val: s.shieldAngle, benchZ: -2.9 },
        { x: 1, z: -0.35, val: s.opticAxisAngle, benchZ: -1.65 },
      ],
    ][s.stage];

    for (let i = 0; i < pedestals.length; i++) {
      const unit = pedestals[i];
      const spec = specs[i];
      if (!spec) {
        unit.root.visible = false;
        continue;
      }
      unit.root.visible = true;
      unit.root.position.set(spec.x, 0, spec.z);
      unit.dialGroup.rotation.y = -spec.val * DEG;
      const shaftLen = Math.abs(spec.benchZ - spec.z) - 0.15;
      unit.shaft.scale.z = Math.max(0.4, shaftLen / 1.5);
      unit.shaft.position.z = -shaftLen * 0.5;
      const active = s.nearPedestal === i;
      unit.ringMat.opacity = active ? 0.65 + 0.25 * Math.sin(time * 5.2) : 0.14;
      unit.ringMat.color.setHex(active ? 0xf2c14e : 0x8e7c59);
    }
  }

  function updateOpticsVisuals(s, dt, time) {
    const k = 1 - Math.exp(-12 * dt);
    smoothAngles.p2 = lerpAngle(smoothAngles.p2, s.p2Angle, 180, k);
    smoothAngles.az = lerpAngle(smoothAngles.az, s.crystalAzimuth, 360, k);
    smoothAngles.ana = lerpAngle(smoothAngles.ana, s.analyzerAngle, 180, k);
    smoothAngles.shield = lerpAngle(smoothAngles.shield, s.shieldAngle, 180, k);
    smoothAngles.optic = lerpAngle(smoothAngles.optic, s.opticAxisAngle, 180, k);
    smoothSliderZ = THREE.MathUtils.lerp(smoothSliderZ, s.medium === 'calcite' ? 0.95 : 0, k);

    for (let i = 0; i < 4; i++) stageGroups[i].visible = (i === s.stage);

    if (s.stage === 0) {
      s0P1.rotor.rotation.x = s.p1Angle * DEG;
      s0P2.rotor.rotation.x = smoothAngles.p2 * DEG;
      s0BeamA.update({ from: [-2.82, BEAM_Y, -2.0], to: [-1.92, BEAM_Y, -2.0], intensity: 1, polAngle: null, time });
      s0BeamB.update({ from: [-1.88, BEAM_Y, -2.0], to: [-0.57, BEAM_Y, -2.0], intensity: 0.95, polAngle: s.p1Angle, time });
      s0BeamC.update({ from: [-0.53, BEAM_Y, -2.0], to: [1.55, BEAM_Y, -2.0], intensity: s.primaryPower, polAngle: smoothAngles.p2, time });
      s0Sensor.setLevel(s.primaryPower, s.solved);
    } else if (s.stage === 1) {
      s1Slider.position.z = smoothSliderZ;
      s1CalciteRotor.rotation.x = smoothAngles.az * DEG;
      const tRad = s.targetAzimuth * DEG;
      const tY = BEAM_Y + 0.66 * Math.sin(tRad);
      const tZ = -2.0 + 0.66 * Math.cos(tRad);
      s1TargetGroup.position.set(1.66, tY, tZ);
      s1TargetNodeMat.color.setHex(s.solved ? 0x38d892 : 0xe5a230);

      s1BeamIn.update({ from: [-2.82, BEAM_Y, -2.0], to: [-1.82, BEAM_Y, -2.0], intensity: 1, polAngle: null, time });
      if (s.medium === 'glass') {
        s1BeamO.update({ from: [-1.25, BEAM_Y, -2.0], to: [1.66, BEAM_Y, -2.0], intensity: 1, polAngle: null, time });
        s1BeamE.update({ from: [0, 0, 0], to: [0, 0, 0], intensity: 0, polAngle: null, time });
        s1SpotE.visible = false;
        s1SensorO.setLevel(1, false);
      } else {
        const azRad = smoothAngles.az * DEG;
        const eY = BEAM_Y + 0.66 * Math.sin(azRad);
        const eZ = -2.0 + 0.66 * Math.cos(azRad);
        s1BeamO.update({ from: [-1.25, BEAM_Y, -2.0], to: [1.66, BEAM_Y, -2.0], intensity: 0.78, polAngle: (smoothAngles.az + 90) % 180, time });
        s1BeamE.update({ from: [-1.25, BEAM_Y, -2.0], to: [1.66, eY, eZ], intensity: 0.96, polAngle: smoothAngles.az % 180, time });
        s1SpotE.visible = true;
        s1SpotE.position.set(1.67, eY, eZ);
        s1SensorO.setLevel(1, s.solved);
      }
    } else if (s.stage === 2) {
      const eAng = s.calciteAxis % 180;
      const oAng = (s.calciteAxis + 90) % 180;
      s2Calcite.rotation.x = eAng * DEG;
      s2Analyzer.rotor.rotation.x = smoothAngles.ana * DEG;
      s2BeamIn.update({ from: [-2.82, BEAM_Y, -2.0], to: [-2.22, BEAM_Y, -2.0], intensity: 1, polAngle: null, time });
      s2BeamE1.update({ from: [-1.68, BEAM_Y, -2.08], to: [-0.22, BEAM_Y, -2.42], intensity: 0.85, polAngle: eAng, time });
      s2BeamO1.update({ from: [-1.68, BEAM_Y, -1.92], to: [-0.22, BEAM_Y, -1.58], intensity: 0.85, polAngle: oAng, time });
      s2BeamE2.update({ from: [-0.18, BEAM_Y, -2.42], to: [1.58, BEAM_Y, -2.42], intensity: s.primaryPower, polAngle: smoothAngles.ana, time });
      s2BeamO2.update({ from: [-0.18, BEAM_Y, -1.58], to: [1.58, BEAM_Y, -1.58], intensity: s.alarmPower, polAngle: smoothAngles.ana, time });
      s2SensorE.setLevel(s.primaryPower, s.solved);
      s2SensorOAlarm.setLevel(s.alarmPower, s.alarmPower <= 0.08);
    } else {
      s3Shield.rotor.rotation.x = smoothAngles.shield * DEG;
      s3GlareIn.update({ from: [-2.96, BEAM_Y, -2.9], to: [-1.88, BEAM_Y, -2.9], intensity: 0.95, polAngle: s.glareAngle, time });
      s3GlareOut.update({ from: [-1.82, BEAM_Y, -2.9], to: [-0.08, BEAM_Y, -2.9], intensity: s.alarmPower, polAngle: smoothAngles.shield, time });
      s3GlareAlarm.setLevel(s.alarmPower, s.alarmPower <= 0.08);

      // Optic axis rotation around Y (horizontal tabletop yaw so player sees the gold optic axis align with green reference!)
      const relYaw = (smoothAngles.optic - s.beamAxisAngle) * DEG;
      s3CrystalRotor.rotation.y = relYaw;
      s3BeamGuide.rotation.y = 0;

      // Real-time visual beam walk-off that FUSES to 0 when optic axis aligns with beam!
      const psi = Math.abs(Math.sin(relYaw));
      const splitOffset = 0.44 * Math.abs(Math.sin(2 * relYaw)) + 0.16 * psi;
      s3MainIn.update({ from: [-2.82, BEAM_Y, -1.65], to: [0.22, BEAM_Y, -1.65], intensity: 0.96, polAngle: s.beamAxisAngle, time });
      s3MainO.update({ from: [0.85, BEAM_Y, -1.65], to: [1.74, BEAM_Y, -1.65 - splitOffset], intensity: 0.85, polAngle: (s.beamAxisAngle + 90) % 180, time });
      s3MainE.update({ from: [0.85, BEAM_Y, -1.65], to: [1.74, BEAM_Y, -1.65 + splitOffset], intensity: 0.85, polAngle: s.beamAxisAngle, time });
      s3CoreSensor.setLevel(s.primaryPower, s.solved);
    }
  }

  function update(state, dt, time) {
    if (state.stage !== lastStageSeen) {
      snapToState(state);
    }
    if (state.turn !== lastTurnSeen) {
      lastTurnSeen = state.turn;
      const ev = state.lastEvent?.kind || '';
      if (ev === 'dial-turn' || ev === 'medium-swap') actorPose = { state: 'work', age: 0 };
      else if (ev === 'bridge-unlocked' || ev === 'victory' || ev === 'stage-advance') actorPose = { state: 'celebrate', age: 0 };
      else if (ev === 'optical-fault' || ev === 'lamp-depleted') actorPose = { state: 'fail', age: 0 };
      markActive();
    }

    // Smooth character movement toward rule grid cell
    const dx = state.x - renderX;
    const dz = state.z - renderZ;
    const dist = Math.hypot(dx, dz);
    const moving = dist > 0.025;
    if (moving) {
      const step = Math.min(dist, dt * 8.5);
      renderX += (dx / dist) * step;
      renderZ += (dz / dist) * step;
      actorPose = { state: 'walk', age: 0 };
      markActive();
    } else {
      renderX = state.x;
      renderZ = state.z;
      actorPose.age = Math.min(1000, actorPose.age + dt * 1000);
      if (actorPose.state === 'walk') actorPose = { state: 'idle', age: 999 };
    }

    const heading = state.yaw * (Math.PI / 2);
    explorer.draw({ x: renderX, y: 0, z: renderZ, heading }, actorPose, { time, dt });

    // Smooth voxel bridge rise & portal activation
    const targetBridgeY = state.solved ? 0 : -1.0;
    if (Math.abs(smoothBridgeY - targetBridgeY) > 0.004) {
      smoothBridgeY = THREE.MathUtils.lerp(smoothBridgeY, targetBridgeY, 1 - Math.exp(-9 * dt));
      markActive();
    } else {
      smoothBridgeY = targetBridgeY;
    }
    bridgeGroup.position.y = smoothBridgeY;
    bridgePlankMat.color.setHex(state.solved ? 0xc79d63 : 0x514e4a);
    bridgeRailMat.color.setHex(state.solved ? 0x38d892 : 0x525a5e);

    portalCurtainMat.color.setHex(state.solved ? 0x2ec486 : 0x2a3b39);
    portalCurtainMat.opacity = state.solved ? 0.56 + 0.14 * Math.sin(time * 3.8) : 0.18;
    portalCrystalMat.color.setHex(state.solved ? 0x4ef0a8 : 0x5b696e);
    portalCrystal.rotation.y = time * (state.solved ? 1.8 : 0.45);
    portalCrystal.position.y = 2.22 + Math.sin(time * 2.5) * 0.06;

    if (clickMarkerAlpha > 0.01) {
      clickMarkerAlpha = Math.max(0, clickMarkerAlpha - dt * 1.8);
      clickMarkerMat.opacity = clickMarkerAlpha;
      clickMarker.scale.setScalar(1 + (1 - clickMarkerAlpha) * 0.45);
      markActive();
    } else {
      clickMarkerMat.opacity = 0;
    }

    syncPedestals(state, time);
    updateOpticsVisuals(state, dt, time);

    const aspect = (canvas.clientWidth || window.innerWidth) / Math.max(1, canvas.clientHeight || window.innerHeight);
    const camYaw = rig.preset === 'follow' ? heading + orbitYawOffset : orbitYawOffset;
    rig.update({
      x: renderX,
      y: 0,
      z: renderZ,
      yaw: camYaw,
      aspect,
      dt,
      obstacles,
      pitch: Math.max(0.18, Math.min(0.68, 0.34 + orbitPitchOffset)),
    });

    // Frame our cozy 8x7 voxel optical workshop heroically inside overview presets & keep raycast exact
    if (rig.preset !== 'follow') {
      const target = new THREE.Vector3(0, 0.35, -0.55);
      if (Math.abs(orbitYawOffset) > 0.001 || Math.abs(orbitPitchOffset) > 0.001) {
        const offset = rig.camera.position.clone().sub(target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), orbitYawOffset);
        offset.y = Math.max(4.5, offset.y + orbitPitchOffset * 8);
        rig.camera.position.copy(target).add(offset);
        rig.camera.lookAt(target);
        rig.camera.updateMatrixWorld(true);
      }
      const baseFramingZoom = aspect < 0.85 ? 1.55 : 1.72;
      const effectiveZoom = baseFramingZoom / zoomScale;
      const proj = rig.camera.projectionMatrix.elements;
      proj[0] *= effectiveZoom;
      proj[5] *= effectiveZoom;
      rig.camera.projectionMatrixInverse.copy(rig.camera.projectionMatrix).invert();
    }
  }

  function renderFrame() {
    renderer.render(scene, rig.camera);
    dirty = false;
  }

  function shouldRender(now, paused) {
    if (document.hidden) return false;
    if (paused) return dirty;
    const idleMs = now - lastActivityAt;
    if (dirty || idleMs < 1600) return true;
    // In eco mode, halt GPU rendering once animations settle!
    if (ecoMode) return false;
    return true;
  }

  function pickTile(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, rig.camera);
    const hits = raycaster.intersectObject(walkPlane, false);
    if (!hits.length) return null;
    const pt = hits[0].point;
    const gx = Math.round(pt.x);
    const gz = Math.round(pt.z);
    if (gx < -3 || gx > 3 || gz < -3 || gz > 2) return null;
    clickMarker.position.set(gx, 0.03, gz);
    clickMarkerAlpha = 0.85;
    markActive();
    return { x: gx, z: gz };
  }

  function cycleCamera() {
    const idx = CAMERA_PRESETS.indexOf(rig.preset);
    const next = CAMERA_PRESETS[(idx + 1) % CAMERA_PRESETS.length];
    rig.select(next);
    orbitYawOffset = 0;
    orbitPitchOffset = 0;
    zoomScale = 1;
    markActive();
    return next;
  }

  function nudgeOrbit(dx, dy) {
    orbitYawOffset = Math.max(-0.85, Math.min(0.85, orbitYawOffset - dx * 0.006));
    orbitPitchOffset = Math.max(-0.35, Math.min(0.42, orbitPitchOffset + dy * 0.004));
    markActive();
  }

  function nudgeZoom(deltaY) {
    zoomScale = Math.max(0.75, Math.min(1.35, zoomScale + Math.sign(deltaY) * 0.06));
    markActive();
  }

  function setEcoMode(next) {
    ecoMode = Boolean(next);
    resize();
    markActive();
    return ecoMode;
  }

  function stats() {
    return {
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      preset: rig.preset,
      ecoMode,
    };
  }

  resize();

  return {
    resize,
    snapToState,
    update,
    renderFrame,
    shouldRender,
    markActive,
    pickTile,
    cycleCamera,
    nudgeOrbit,
    nudgeZoom,
    setEcoMode,
    get preset() { return rig.preset; },
    get ecoMode() { return ecoMode; },
    stats,
  };
}
