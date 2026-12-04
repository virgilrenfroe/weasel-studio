/**
 * Original procedural long-tailed weasel, v2.
 * Rounded tubular body, jointed legs, small rounded paws, round ears.
 * Designed for instancing + VAT. No third-party geometry. MIT with the studio.
 *
 * Units: 1 = nose-to-rump body length. Forward +Z, up +Y, right +X. Feet on y = 0.
 */
export const WEASEL_INFO = {
  name: 'Procedural long-tailed weasel v2',
  license: 'original, MIT with the studio',
};

const C = {
  dorsal: [0.74, 0.45, 0.20],
  dorsalDark: [0.50, 0.28, 0.11],
  belly: [0.96, 0.90, 0.76],
  throat: [0.97, 0.93, 0.84],
  mask: [0.38, 0.20, 0.09],
  nose: [0.07, 0.05, 0.04],
  eye: [0.06, 0.04, 0.03],
  glint: [0.97, 0.94, 0.90],
  earIn: [0.80, 0.54, 0.42],
  pad: [0.42, 0.24, 0.12],
  tailTip: [0.08, 0.06, 0.05],
};

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp3(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function len(a) { return Math.sqrt(dot(a, a)); }
function norm(a) { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

/** Spine stations in rest pose. Slight mid-back arch, round tube, taper into the neck. */
function spineStations() {
  // Nose z=0.70, rump z=-0.30 → body 1.00. Tail tip z=-0.82 → tail 0.52.
  return [
    { z: -0.82, y: 0.145, r: 0.009, part: 'tailTip' },
    { z: -0.74, y: 0.155, r: 0.016, part: 'tailTip' },
    { z: -0.66, y: 0.165, r: 0.024, part: 'tail' },
    { z: -0.56, y: 0.175, r: 0.032, part: 'tail' },
    { z: -0.46, y: 0.185, r: 0.040, part: 'tail' },
    { z: -0.38, y: 0.195, r: 0.052, part: 'tailBase' },
    { z: -0.30, y: 0.205, r: 0.088, part: 'hips' },
    { z: -0.20, y: 0.215, r: 0.100, part: 'hips' },
    { z: -0.10, y: 0.222, r: 0.104, part: 'belly' },
    { z:  0.00, y: 0.224, r: 0.102, part: 'belly' }, // slight arch peak
    { z:  0.12, y: 0.218, r: 0.100, part: 'chest' },
    { z:  0.22, y: 0.210, r: 0.092, part: 'chest' },
    { z:  0.30, y: 0.215, r: 0.072, part: 'chest' }, // taper into neck
    { z:  0.38, y: 0.230, r: 0.056, part: 'neck' },
    { z:  0.46, y: 0.248, r: 0.050, part: 'neck' },
    { z:  0.53, y: 0.262, r: 0.068, part: 'head' },
    { z:  0.59, y: 0.258, r: 0.062, part: 'head' },
    { z:  0.64, y: 0.248, r: 0.040, part: 'muzzle' },
    { z:  0.675, y: 0.242, r: 0.024, part: 'muzzle' },
    { z:  0.70, y: 0.238, r: 0.013, part: 'nose' },
  ];
}

export const BONE_DEFS = [
  { name: 'root', parent: null, x: 0, y: 0, z: 0 },
  { name: 'hips', parent: 'root', x: 0, y: 0.210, z: -0.22 },
  { name: 'belly', parent: 'hips', x: 0, y: 0.224, z: 0.00 },
  { name: 'chest', parent: 'belly', x: 0, y: 0.214, z: 0.20 },
  { name: 'neck', parent: 'chest', x: 0, y: 0.240, z: 0.40 },
  { name: 'head', parent: 'neck', x: 0, y: 0.258, z: 0.56 },
  { name: 'tail0', parent: 'hips', x: 0, y: 0.195, z: -0.36 },
  { name: 'tail1', parent: 'tail0', x: 0, y: 0.175, z: -0.52 },
  { name: 'tail2', parent: 'tail1', x: 0, y: 0.160, z: -0.66 },
  { name: 'tail3', parent: 'tail2', x: 0, y: 0.148, z: -0.78 },
  // Front left: shoulder, elbow, wrist, paw
  { name: 'shoulderFL', parent: 'chest', x: 0.078, y: 0.155, z: 0.20 },
  { name: 'elbowFL', parent: 'shoulderFL', x: 0.086, y: 0.092, z: 0.175 },
  { name: 'wristFL', parent: 'elbowFL', x: 0.084, y: 0.038, z: 0.200 },
  { name: 'pawFL', parent: 'wristFL', x: 0.084, y: 0.014, z: 0.222 },
  { name: 'shoulderFR', parent: 'chest', x: -0.078, y: 0.155, z: 0.20 },
  { name: 'elbowFR', parent: 'shoulderFR', x: -0.086, y: 0.092, z: 0.175 },
  { name: 'wristFR', parent: 'elbowFR', x: -0.084, y: 0.038, z: 0.200 },
  { name: 'pawFR', parent: 'wristFR', x: -0.084, y: 0.014, z: 0.222 },
  // Hind left: hip, knee, hock, paw
  { name: 'hipHL', parent: 'hips', x: 0.082, y: 0.165, z: -0.22 },
  { name: 'kneeHL', parent: 'hipHL', x: 0.090, y: 0.102, z: -0.155 },
  { name: 'hockHL', parent: 'kneeHL', x: 0.086, y: 0.046, z: -0.255 },
  { name: 'pawHL', parent: 'hockHL', x: 0.086, y: 0.014, z: -0.215 },
  { name: 'hipHR', parent: 'hips', x: -0.082, y: 0.165, z: -0.22 },
  { name: 'kneeHR', parent: 'hipHR', x: -0.090, y: 0.102, z: -0.155 },
  { name: 'hockHR', parent: 'kneeHR', x: -0.086, y: 0.046, z: -0.255 },
  { name: 'pawHR', parent: 'hockHR', x: -0.086, y: 0.014, z: -0.215 },
];

function boneIndexByName() {
  const m = {};
  BONE_DEFS.forEach((b, i) => { m[b.name] = i; });
  return m;
}

function nearestSpineBone(z) {
  if (z < -0.72) return 'tail3';
  if (z < -0.58) return 'tail2';
  if (z < -0.44) return 'tail1';
  if (z < -0.32) return 'tail0';
  if (z < -0.08) return 'hips';
  if (z < 0.12) return 'belly';
  if (z < 0.34) return 'chest';
  if (z < 0.50) return 'neck';
  return 'head';
}

function colorFor(part, angle) {
  // angle 0 = +Y (back), pi = -Y (belly). Sharp cream / tawny boundary.
  const down = 0.5 - 0.5 * Math.cos(angle);
  if (part === 'nose' || part === 'tailTip') return C.tailTip.slice();
  if (part === 'eye') return C.eye.slice();
  if (part === 'glint') return C.glint.slice();
  if (part === 'earIn') return C.earIn.slice();
  if (part === 'earOut') return C.dorsalDark.slice();
  if (part === 'pad') return C.pad.slice();
  if (part === 'paw' || part === 'leg') return C.dorsal.slice();
  if (part === 'muzzle') {
    if (down > 0.42) return C.throat.slice();
    return lerp3(C.mask, C.dorsalDark, 0.4);
  }
  if (part === 'head') {
    if (down > 0.55) return C.throat.slice();
    const side = Math.abs(Math.sin(angle));
    if (side > 0.4 && down < 0.5) return C.mask.slice();
    return C.dorsalDark.slice();
  }
  if (part === 'neck') {
    // Cream wraps higher on the throat and chest.
    return down > 0.42 ? C.throat.slice() : C.dorsal.slice();
  }
  if (part === 'chest' || part === 'belly' || part === 'hips') {
    return down > 0.50 ? C.belly.slice() : C.dorsal.slice();
  }
  if (part === 'tail' || part === 'tailBase') {
    return down > 0.62 ? lerp3(C.dorsalDark, C.belly, 0.25) : C.dorsalDark.slice();
  }
  return C.dorsal.slice();
}

function partIdOf(part) {
  switch (part) {
    case 'glint': return 3;
    case 'eye': return 2;
    case 'nose': return 4;
    case 'earIn':
    case 'earOut': return 5;
    case 'paw':
    case 'pad': return 6;
    case 'tailTip': return 7;
    default: return 0;
  }
}

export function buildWeaselData(opts = {}) {
  const radial = opts.radial ?? 12;
  const stations = spineStations();
  const idxMap = boneIndexByName();

  const positions = [];
  const colors = [];
  const parts = [];
  const skinIndex = [];
  const skinWeight = [];
  const indices = [];

  function addVertex(x, y, z, col, part, boneName, w1 = 1, bone2 = 0, w2 = 0) {
    positions.push(x, y, z);
    colors.push(col[0], col[1], col[2]);
    parts.push(partIdOf(part));
    const i1 = idxMap[boneName] ?? 0;
    const i2 = typeof bone2 === 'string' ? (idxMap[bone2] ?? 0) : bone2;
    skinIndex.push(i1, i2, 0, 0);
    skinWeight.push(w1, w2, 0, 0);
    return positions.length / 3 - 1;
  }

  function addTri(a, b, c) { indices.push(a, b, c); }

  function addRingCap(ring, centerIdx, flip) {
    for (let i = 0; i < ring.length; i++) {
      const i2 = (i + 1) % ring.length;
      if (flip) addTri(ring[i2], ring[i], centerIdx);
      else addTri(ring[i], ring[i2], centerIdx);
    }
  }

  // ---- body tube (round cross-section, rotation-minimizing frames) ----
  const spinePts = stations.map((s) => [0, s.y, s.z]);
  const frames = rmf(spinePts);
  const rings = [];
  const order = ['tail3', 'tail2', 'tail1', 'tail0', 'hips', 'belly', 'chest', 'neck', 'head'];
  for (let si = 0; si < stations.length; si++) {
    const s = stations[si];
    const bone = nearestSpineBone(s.z);
    let boneB = bone, wA = 1, wB = 0;
    const oi = order.indexOf(bone);
    if (oi >= 0 && oi < order.length - 1) { boneB = order[oi + 1]; wA = 0.72; wB = 0.28; }
    const { n, b } = frames[si];
    const ring = [];
    for (let i = 0; i < radial; i++) {
      const angle = (i / radial) * Math.PI * 2;
      const ca = Math.cos(angle), sa = Math.sin(angle);
      // Nearly circular — a tube, not a slab. Tiny vertical bias only.
      const rx = s.r * sa * 1.00;
      const ry = s.r * ca * 1.02;
      const px = n[0] * rx + b[0] * ry;
      const py = n[1] * rx + b[1] * ry;
      const pz = n[2] * rx + b[2] * ry;
      const col = colorFor(s.part, angle);
      ring.push(addVertex(s.r && (px + 0), s.y + py, s.z + pz, col, s.part, bone, wA, boneB, wB));
      // overwrite with the actual offset from the station center along the frame:
      // station is at (0, s.y, s.z); offset uses n/b which may include Y and Z.
    }
    // The loop above used n for "side" and b for "up" incorrectly. Rebuild this ring properly below.
    rings.push(ring);
  }
  // The first pass used a messy offset. Recompute positions of body verts correctly.
  // Each ring's vertices were just pushed — we need to set them from the frame's
  // side (X-like) and up (Y-like) axes.
  // Easier: rewrite the last `radial` verts of each ring. Let's just fix in place:
  let cursor = 0;
  for (let si = 0; si < stations.length; si++) {
    const s = stations[si];
    const { n, b: binorm } = frames[si];
    // n should be world +X-ish (side), binorm +Y-ish (up) in the cross section.
    for (let i = 0; i < radial; i++) {
      const angle = (i / radial) * Math.PI * 2;
      const ca = Math.cos(angle), sa = Math.sin(angle);
      // angle 0 → +up (back), then toward -X / +X via sin
      const ox = binorm[0] * (s.r * ca) + n[0] * (s.r * sa);
      const oy = binorm[1] * (s.r * ca) + n[1] * (s.r * sa);
      const oz = binorm[2] * (s.r * ca) + n[2] * (s.r * sa);
      const vi = cursor + i;
      positions[vi * 3] = 0 + ox;
      positions[vi * 3 + 1] = s.y + oy;
      positions[vi * 3 + 2] = s.z + oz;
    }
    cursor += radial;
  }

  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < radial; i++) {
      const i2 = (i + 1) % radial;
      addTri(rings[r][i], rings[r + 1][i], rings[r + 1][i2]);
      addTri(rings[r][i], rings[r + 1][i2], rings[r][i2]);
    }
  }
  const tip = stations[stations.length - 1];
  const noseV = addVertex(0, tip.y, tip.z + 0.010, C.nose, 'nose', 'head');
  addRingCap(rings[rings.length - 1], noseV, false);
  const tu = stations[0];
  const tailV = addVertex(0, tu.y, tu.z - 0.006, C.tailTip, 'tailTip', 'tail3');
  addRingCap(rings[0], tailV, true);

  // ---- jointed legs + rounded paws ----
  function addLimb(chain) {
    // chain: [{x,y,z,r,bone,part}]
    const segs = 8;
    const path = chain.map((c) => [c.x, c.y, c.z]);
    const lf = rmf(path);
    const limbRings = [];
    for (let k = 0; k < chain.length; k++) {
      const c = chain[k];
      const prev = chain[Math.max(0, k - 1)];
      const next = chain[Math.min(chain.length - 1, k + 1)];
      const boneA = c.bone;
      const boneB = k < chain.length - 1 ? next.bone : prev.bone;
      const wA = k < chain.length - 1 ? 0.78 : 0.85;
      const wB = 1 - wA;
      const { n, b: binorm } = lf[k];
      const ring = [];
      for (let i = 0; i < segs; i++) {
        const angle = (i / segs) * Math.PI * 2;
        const ca = Math.cos(angle), sa = Math.sin(angle);
        const ox = binorm[0] * (c.r * ca) + n[0] * (c.r * sa);
        const oy = binorm[1] * (c.r * ca) + n[1] * (c.r * sa);
        const oz = binorm[2] * (c.r * ca) + n[2] * (c.r * sa);
        ring.push(addVertex(c.x + ox, c.y + oy, c.z + oz, C.dorsal, 'leg', boneA, wA, boneB, wB));
      }
      limbRings.push(ring);
    }
    for (let r = 0; r < limbRings.length - 1; r++) {
      for (let i = 0; i < segs; i++) {
        const i2 = (i + 1) % segs;
        addTri(limbRings[r][i], limbRings[r + 1][i], limbRings[r + 1][i2]);
        addTri(limbRings[r][i], limbRings[r + 1][i2], limbRings[r][i2]);
      }
    }
    // rounded paw (squashed sphere) + 3 small toes, tawny (not white sneakers)
    const paw = chain[chain.length - 1];
    const fwd = norm(sub(path[path.length - 1], path[path.length - 2]));
    const side = Math.sign(paw.x) || 1;
    addEllipsoid(
      [paw.x, 0.013, paw.z],
      [0.016, 0.011, 0.020],
      C.dorsal, 'paw', paw.bone, 6, 4, fwd
    );
    // pad on the underside
    addEllipsoid(
      [paw.x, 0.006, paw.z],
      [0.010, 0.004, 0.012],
      C.pad, 'pad', paw.bone, 5, 3, fwd
    );
    const up = [0, 1, 0];
    const right = norm(cross(up, fwd));
    for (let t = -1; t <= 1; t++) {
      const pos = add(
        add([paw.x, 0.010, paw.z], mul(fwd, 0.018)),
        mul(right, t * 0.008)
      );
      pos[1] = 0.008;
      addEllipsoid(pos, [0.0045, 0.0035, 0.0065], C.dorsalDark, 'paw', paw.bone, 4, 3, fwd);
    }
  }

  function addEllipsoid(center, radii, col, part, bone, segs, stacks, axisHint) {
    // axisHint (optional) rotates local +Z toward a direction
    let ax = [1, 0, 0], ay = [0, 1, 0], az = [0, 0, 1];
    if (axisHint) {
      az = norm(axisHint);
      ax = norm(cross([0, 1, 0], az));
      if (len(ax) < 0.2) ax = norm(cross([1, 0, 0], az));
      ay = cross(az, ax);
    }
    const grid = [];
    for (let s = 0; s <= stacks; s++) {
      const v = s / stacks;
      const phi = v * Math.PI;
      const ring = [];
      for (let i = 0; i < segs; i++) {
        const th = (i / segs) * Math.PI * 2;
        const lx = Math.sin(phi) * Math.cos(th) * radii[0];
        const ly = Math.cos(phi) * radii[1];
        const lz = Math.sin(phi) * Math.sin(th) * radii[2];
        const x = center[0] + ax[0] * lx + ay[0] * ly + az[0] * lz;
        const y = center[1] + ax[1] * lx + ay[1] * ly + az[1] * lz;
        const z = center[2] + ax[2] * lx + ay[2] * ly + az[2] * lz;
        ring.push(addVertex(x, Math.max(0.001, y), z, col, part, bone));
      }
      grid.push(ring);
    }
    for (let s = 0; s < stacks; s++) {
      for (let i = 0; i < segs; i++) {
        const i2 = (i + 1) % segs;
        addTri(grid[s][i], grid[s + 1][i], grid[s + 1][i2]);
        addTri(grid[s][i], grid[s + 1][i2], grid[s][i2]);
      }
    }
  }

  // Front legs
  addLimb([
    { x: 0.072, y: 0.168, z: 0.195, r: 0.028, bone: 'shoulderFL' },
    { x: 0.084, y: 0.092, z: 0.175, r: 0.022, bone: 'elbowFL' },
    { x: 0.086, y: 0.038, z: 0.200, r: 0.016, bone: 'wristFL' },
    { x: 0.086, y: 0.014, z: 0.222, r: 0.014, bone: 'pawFL' },
  ]);
  addLimb([
    { x: -0.072, y: 0.168, z: 0.195, r: 0.028, bone: 'shoulderFR' },
    { x: -0.084, y: 0.092, z: 0.175, r: 0.022, bone: 'elbowFR' },
    { x: -0.086, y: 0.038, z: 0.200, r: 0.016, bone: 'wristFR' },
    { x: -0.086, y: 0.014, z: 0.222, r: 0.014, bone: 'pawFR' },
  ]);
  // Hind legs (Z-shape: hip, knee forward, hock back, paw)
  addLimb([
    { x: 0.074, y: 0.175, z: -0.215, r: 0.026, bone: 'hipHL' },
    { x: 0.088, y: 0.102, z: -0.155, r: 0.020, bone: 'kneeHL' },
    { x: 0.086, y: 0.046, z: -0.255, r: 0.014, bone: 'hockHL' },
    { x: 0.086, y: 0.014, z: -0.215, r: 0.012, bone: 'pawHL' },
  ]);
  addLimb([
    { x: -0.074, y: 0.175, z: -0.215, r: 0.026, bone: 'hipHR' },
    { x: -0.088, y: 0.102, z: -0.155, r: 0.020, bone: 'kneeHR' },
    { x: -0.086, y: 0.046, z: -0.255, r: 0.014, bone: 'hockHR' },
    { x: -0.086, y: 0.014, z: -0.215, r: 0.012, bone: 'pawHR' },
  ]);

  // ---- round ears (squashed hemispheres, not triangles) ----
  function addEar(side) {
    const cx = side * 0.028, cy = 0.312, cz = 0.538;
    const segs = 8, stacks = 4;
    const rx = 0.014, ry = 0.020, rz = 0.013;
    const tipTilt = 0.08; // slight outward lean, mostly upright
    const grid = [];
    for (let s = 0; s <= stacks; s++) {
      const v = s / stacks; // 0 at base, 1 at tip
      const phi = v * (Math.PI * 0.55);
      const ring = [];
      for (let i = 0; i < segs; i++) {
        const th = (i / segs) * Math.PI * 2;
        const lx = Math.sin(phi) * Math.cos(th) * rx;
        const ly = Math.cos(phi) * ry * (1 - 0.15 * v);
        const lz = Math.sin(phi) * Math.sin(th) * rz;
        const x = cx + lx + side * tipTilt * v * 0.03;
        const y = cy + ly;
        const z = cz + lz - 0.01 * v;
        const isInner = (side > 0 ? lx < -0.002 : lx > 0.002) && v > 0.2;
        const col = isInner ? C.earIn : C.dorsalDark;
        const part = isInner ? 'earIn' : 'earOut';
        ring.push(addVertex(x, y, z, col, part, 'head'));
      }
      grid.push(ring);
    }
    for (let s = 0; s < stacks; s++) {
      for (let i = 0; i < segs; i++) {
        const i2 = (i + 1) % segs;
        addTri(grid[s][i], grid[s + 1][i], grid[s + 1][i2]);
        addTri(grid[s][i], grid[s + 1][i2], grid[s][i2]);
      }
    }
  }
  addEar(1);
  addEar(-1);

  // ---- eyes + glints ----
  function addSphere(cx, cy, cz, radius, col, part, bone, segs = 7, stacks = 5) {
    addEllipsoid([cx, cy, cz], [radius, radius, radius], col, part, bone, segs, stacks);
  }
  addSphere(0.046, 0.272, 0.605, 0.0155, C.eye, 'eye', 'head', 7, 5);
  addSphere(-0.046, 0.272, 0.605, 0.0155, C.eye, 'eye', 'head', 7, 5);
  addSphere(0.052, 0.280, 0.616, 0.0052, C.glint, 'glint', 'head', 5, 3);
  addSphere(-0.040, 0.280, 0.616, 0.0052, C.glint, 'glint', 'head', 5, 3);

  return {
    positions, colors, parts, skinIndex, skinWeight, indices,
    vertexCount: positions.length / 3,
    triangleCount: indices.length / 3,
    bones: BONE_DEFS,
  };
}

/** Rotation-minimising frames along a polyline. Returns {t, n, b} at each point. */
function rmf(pts) {
  const tangents = pts.map((p, i) => {
    if (i < pts.length - 1 && i > 0) return norm(sub(pts[i + 1], pts[i - 1]));
    if (i === 0) return norm(sub(pts[1] || pts[0], pts[0]));
    return norm(sub(pts[i], pts[i - 1]));
  });
  // Initial normal: prefer world +X projected onto the plane of t0
  const t0 = tangents[0];
  let n0 = cross(t0, [0, 1, 0]);
  if (len(n0) < 0.15) n0 = cross(t0, [1, 0, 0]);
  n0 = norm(n0);
  let b0 = norm(cross(t0, n0));
  // Keep b0 pointing roughly +Y
  if (b0[1] < 0) { n0 = mul(n0, -1); b0 = mul(b0, -1); }
  const frames = [{ t: t0, n: n0, b: b0 }];
  for (let i = 1; i < pts.length; i++) {
    const t = tangents[i];
    const prev = frames[i - 1];
    // Parallel transport
    const axis = cross(prev.t, t);
    const s = len(axis);
    let n = prev.n;
    if (s > 1e-6) {
      const ang = Math.acos(clamp(dot(prev.t, t), -1, 1));
      n = rotateAxis(prev.n, norm(axis), ang);
    }
    n = norm(sub(n, mul(t, dot(n, t))));
    let b = cross(t, n);
    if (b[1] < -0.15) { n = mul(n, -1); b = mul(b, -1); }
    b = norm(b);
    n = norm(cross(b, t));
    frames.push({ t, n, b });
  }
  return frames;
}

function rotateAxis(v, axis, ang) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const k = axis;
  // Rodrigues
  return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)));
}

export function toThreeGeometry(THREE, data) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(data.colors, 3));
  g.setAttribute('partId', new THREE.Float32BufferAttribute(data.parts, 1));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(data.skinIndex, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(data.skinWeight, 4));
  g.setIndex(data.indices);
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

export function restWorldMatrices() {
  return composeWorlds(poseLocals('rest', 0));
}

function multiply(a, b) {
  const r = new Array(16);
  for (let c = 0; c < 4; c++) {
    for (let row = 0; row < 4; row++) {
      r[c * 4 + row] =
        a[0 * 4 + row] * b[c * 4 + 0] +
        a[1 * 4 + row] * b[c * 4 + 1] +
        a[2 * 4 + row] * b[c * 4 + 2] +
        a[3 * 4 + row] * b[c * 4 + 3];
    }
  }
  return r;
}

function invertAffine(m) {
  const r00 = m[0], r01 = m[4], r02 = m[8];
  const r10 = m[1], r11 = m[5], r12 = m[9];
  const r20 = m[2], r21 = m[6], r22 = m[10];
  const tx = m[12], ty = m[13], tz = m[14];
  return [
    r00, r10, r20, 0,
    r01, r11, r21, 0,
    r02, r12, r22, 0,
    -(r00 * tx + r01 * ty + r02 * tz),
    -(r10 * tx + r11 * ty + r12 * tz),
    -(r20 * tx + r21 * ty + r22 * tz),
    1,
  ];
}

function matFromPosRot(px, py, pz, rx, ry, rz) {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);
  const r00 = cz * cy;
  const r01 = cz * sy * sx - sz * cx;
  const r02 = cz * sy * cx + sz * sx;
  const r10 = sz * cy;
  const r11 = sz * sy * sx + cz * cx;
  const r12 = sz * sy * cx - cz * sx;
  const r20 = -sy;
  const r21 = cy * sx;
  const r22 = cy * cx;
  return [
    r00, r10, r20, 0,
    r01, r11, r21, 0,
    r02, r12, r22, 0,
    px, py, pz, 1,
  ];
}

function applyMat(m, x, y, z) {
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ];
}

function composeWorlds(locals) {
  const idx = boneIndexByName();
  const worlds = BONE_DEFS.map(() => null);
  function worldOf(i) {
    if (worlds[i]) return worlds[i];
    const b = BONE_DEFS[i];
    if (b.parent == null) worlds[i] = locals[i];
    else worlds[i] = multiply(worldOf(idx[b.parent]), locals[i]);
    return worlds[i];
  }
  BONE_DEFS.forEach((_, i) => worldOf(i));
  return worlds;
}

export function poseLocals(clip, u) {
  const locals = BONE_DEFS.map((b) => {
    if (b.parent == null) return matFromPosRot(b.x || 0, b.y, b.z, 0, 0, 0);
    const p = BONE_DEFS.find((d) => d.name === b.parent);
    return matFromPosRot((b.x || 0) - (p.x || 0), b.y - p.y, b.z - p.z, 0, 0, 0);
  });

  const by = boneIndexByName();
  const t = (name, rx, ry, rz, dx = 0, dy = 0, dz = 0) => {
    const i = by[name];
    const b = BONE_DEFS[i];
    const p = b.parent == null ? { x: 0, y: 0, z: 0 } : BONE_DEFS.find((d) => d.name === b.parent);
    const px = (b.x || 0) - (p.x || 0) + dx;
    const py = b.y - (p.y || 0) + dy;
    const pz = b.z - (p.z || 0) + dz;
    locals[i] = matFromPosRot(px, py, pz, rx, ry, rz);
  };

  const p = u * Math.PI * 2;
  if (clip === 'idle' || clip === 'sniff') {
    const nod = Math.sin(p) * 0.16;
    t('neck', 0.18 + nod, Math.sin(p * 0.5) * 0.07, 0, 0, 0.006 * Math.sin(p), 0.006 * Math.sin(p));
    t('head', 0.12 + nod * 0.7, Math.sin(p * 0.5 + 0.4) * 0.10, 0);
    t('chest', 0.04, 0, 0, 0, 0.005 * Math.sin(p));
    t('tail1', 0, 0.12 * Math.sin(p * 0.5), 0.06 * Math.sin(p));
    t('tail2', 0, 0.16 * Math.sin(p * 0.5 + 0.3), 0.08 * Math.sin(p + 0.3));
    t('tail3', 0, 0.16 * Math.sin(p * 0.5 + 0.6), 0.10 * Math.sin(p + 0.6));
    t('elbowFL', 0.12, 0, 0, 0, 0.008 * Math.max(0, Math.sin(p)));
    t('elbowFR', 0.12, 0, 0);
  } else if (clip === 'scurry') {
    // Mustelid bound: gather (arch, legs under) ↔ stretch (long, low, reach).
    const gather = Math.cos(p);          // +1 gathered, -1 stretched
    const hop = Math.max(0, -gather) * 0.012; // slightly airborne at full stretch
    t('hips', 0.28 * gather, 0, 0, 0, 0.018 * gather + hop, 0.03 * gather);
    t('belly', -0.22 * gather, 0, 0, 0, 0.045 * Math.max(0, gather) + hop, 0);
    t('chest', -0.26 * gather, 0, 0, 0, 0.014 * gather + hop, -0.028 * gather);
    t('neck', 0.10 * gather, 0, 0);
    t('head', 0.14 * gather, Math.sin(p) * 0.04, 0);
    t('tail0', 0.16 * gather, 0, 0);
    t('tail1', 0.18 * gather, 0, Math.sin(p) * 0.06);
    t('tail2', 0.16 * gather, 0, Math.sin(p + 0.4) * 0.08);
    t('tail3', 0.12 * gather, 0, Math.sin(p + 0.8) * 0.10);
    const reach = -gather;
    // Front pair: tuck under when gathered, reach forward when stretched
    t('shoulderFL', 0.35 * reach, 0, 0, 0, 0.012 * Math.max(0, gather), 0.03 * reach);
    t('shoulderFR', 0.35 * reach, 0, 0, 0, 0.012 * Math.max(0, gather), 0.03 * reach);
    t('elbowFL', 0.45 * reach + 0.25 * gather, 0, 0);
    t('elbowFR', 0.45 * reach + 0.25 * gather, 0, 0);
    t('wristFL', 0.20 * reach, 0, 0);
    t('wristFR', 0.20 * reach, 0, 0);
    // Hind pair: coil when gathered, extend back when stretched
    t('hipHL', -0.30 * reach, 0, 0, 0, 0.014 * Math.max(0, gather), -0.04 * reach);
    t('hipHR', -0.30 * reach, 0, 0, 0, 0.014 * Math.max(0, gather), -0.04 * reach);
    t('kneeHL', 0.40 * gather - 0.15 * reach, 0, 0);
    t('kneeHR', 0.40 * gather - 0.15 * reach, 0, 0);
    t('hockHL', -0.35 * reach, 0, 0);
    t('hockHR', -0.35 * reach, 0, 0);
  } else if (clip === 'flinch' || clip === 'shiver') {
    const spike = Math.sin(Math.PI * u);
    const shiver = Math.sin(p * 6) * 0.045 * (clip === 'shiver' ? 1 : 0.45);
    t('chest', 0.16 * spike, shiver, 0, 0, -0.010 * spike);
    t('belly', 0.10 * spike, -shiver, 0, 0, 0.014 * spike);
    t('neck', 0.32 * spike + shiver, shiver * 2, 0);
    t('head', 0.24 * spike, shiver * 3, 0);
    t('hips', -0.08 * spike, 0, 0, 0, -0.006 * spike);
    t('tail1', 0, shiver * 2, spike * 0.18);
    t('tail2', 0, shiver * 3, spike * 0.24);
    t('tail3', 0, shiver * 4, spike * 0.28);
    t('shoulderFL', 0.18 * spike, 0, 0);
    t('shoulderFR', 0.18 * spike, 0, 0);
  } else if (clip === 'crushed') {
    const k = u * u * (3 - 2 * u);
    t('hips', 0.06 * k, 0, 0, 0, -0.04 * k, 0);
    t('belly', 0.02 * k, 0, 0, 0, -0.06 * k, 0);
    t('chest', 0.06 * k, 0, 0, 0, -0.04 * k, 0);
    t('neck', 0.16 * k, 0.10 * k, 0, 0, -0.016 * k, 0);
    t('head', 0.10 * k, 0.18 * k, 0.06 * k, 0, -0.012 * k, 0);
    t('tail0', 0.10 * k, 0, 0.08 * k, 0, -0.024 * k, 0);
    t('tail1', 0.08 * k, 0, 0.10 * k, 0, -0.016 * k, 0);
    t('tail2', 0.06 * k, 0, 0.10 * k);
    t('shoulderFL', 0.20 * k, 0, 0.28 * k, 0.022 * k, -0.016 * k, 0);
    t('shoulderFR', 0.20 * k, 0, -0.28 * k, -0.022 * k, -0.016 * k, 0);
    t('hipHL', 0.20 * k, 0, 0.28 * k, 0.024 * k, -0.016 * k, 0);
    t('hipHR', 0.20 * k, 0, -0.28 * k, -0.024 * k, -0.016 * k, 0);
  } else if (clip === 'wiggle') {
    t('chest', 0, Math.sin(p) * 0.10, 0);
    t('belly', 0, Math.sin(p + 0.8) * 0.14, 0);
    t('hips', 0, Math.sin(p + 1.6) * 0.10, 0);
    t('neck', 0, Math.sin(p + 0.4) * 0.08, 0);
    t('head', 0, Math.sin(p + 0.2) * 0.07, 0);
    t('tail1', 0, Math.sin(p + 2) * 0.20, 0);
    t('tail2', 0, Math.sin(p + 2.4) * 0.26, 0);
    t('tail3', 0, Math.sin(p + 2.8) * 0.30, 0);
  }
  return locals;
}

export const CLIPS = {
  scurry: { frames: 24, fps: 24, loop: true },
  sniff: { frames: 24, fps: 18, loop: true },
  wiggle: { frames: 16, fps: 20, loop: true },
  flinch: { frames: 16, fps: 24, loop: false },
  crushed: { frames: 16, fps: 24, loop: false },
};

export function skinPose(data, clip, u) {
  const rest = restWorldMatrices();
  const inv = rest.map(invertAffine);
  const worlds = composeWorlds(poseLocals(clip, u));
  const palette = worlds.map((w, i) => multiply(w, inv[i]));
  const out = new Float32Array(data.vertexCount * 3);
  const p = data.positions, si = data.skinIndex, sw = data.skinWeight;
  for (let v = 0; v < data.vertexCount; v++) {
    const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2];
    let ox = 0, oy = 0, oz = 0;
    for (let k = 0; k < 4; k++) {
      const w = sw[v * 4 + k];
      if (w === 0) continue;
      const m = palette[si[v * 4 + k]];
      const [px, py, pz] = applyMat(m, x, y, z);
      ox += px * w; oy += py * w; oz += pz * w;
    }
    out[v * 3] = ox; out[v * 3 + 1] = oy; out[v * 3 + 2] = oz;
  }
  let minY = Infinity;
  for (let v = 0; v < data.vertexCount; v++) if (out[v * 3 + 1] < minY) minY = out[v * 3 + 1];
  if (minY < 0) {
    for (let v = 0; v < data.vertexCount; v++) out[v * 3 + 1] -= minY;
  }
  return out;
}

export function bakeVAT(data, clipOrder = ['scurry', 'sniff', 'wiggle', 'flinch', 'crushed']) {
  const rows = [];
  const layout = [];
  let row = 0;
  for (const name of clipOrder) {
    const clip = CLIPS[name];
    layout.push({ name, startRow: row, frames: clip.frames, fps: clip.fps, loop: clip.loop });
    for (let f = 0; f < clip.frames; f++) rows.push(skinPose(data, name, f / clip.frames));
    row += clip.frames;
  }
  const width = data.vertexCount;
  const height = rows.length;
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (const r of rows) {
    for (let i = 0; i < width; i++) {
      const x = r[i * 3], y = r[i * 3 + 1], z = r[i * 3 + 2];
      if (x < minX) minX = x; if (y < minY) minY = y; if (z < minZ) minZ = z;
      if (x > maxX) maxX = x; if (y > maxY) maxY = y; if (z > maxZ) maxZ = z;
    }
  }
  const origin = [minX, minY, minZ];
  const scale = [maxX - minX || 1, maxY - minY || 1, maxZ - minZ || 1];
  const posF32 = new Float32Array(width * height * 4);
  const packed = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const r = rows[y];
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const px = r[x * 3], py = r[x * 3 + 1], pz = r[x * 3 + 2];
      posF32[i] = px; posF32[i + 1] = py; posF32[i + 2] = pz; posF32[i + 3] = 1;
      packed[i] = Math.round(((px - origin[0]) / scale[0]) * 255);
      packed[i + 1] = Math.round(((py - origin[1]) / scale[1]) * 255);
      packed[i + 2] = Math.round(((pz - origin[2]) / scale[2]) * 255);
      packed[i + 3] = 255;
    }
  }
  return {
    width, height, origin, scale, layout,
    vertexCount: data.vertexCount,
    triangleCount: data.triangleCount,
    posF32, packedRGBA: packed,
    bytesF32: posF32.byteLength,
    bytesPacked: packed.byteLength,
  };
}

export function vatMeta(vat) {
  return {
    width: vat.width,
    height: vat.height,
    origin: vat.origin,
    scale: vat.scale,
    layout: vat.layout,
    vertexCount: vat.vertexCount,
    triangleCount: vat.triangleCount,
    bytesF32: vat.bytesF32,
    bytesPacked: vat.bytesPacked,
    format: 'rows are frames, columns are vertices; RGB = object-space position',
    packed: 'RGBA8, rgb = (pos - origin) / scale',
    recommended: 'Use a Float32 DataTexture baked at runtime from this module.',
  };
}
