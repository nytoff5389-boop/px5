// HUMnoi · ระบบท่าทาง (Terms of movement) — ขยับโมเดลตามข้อต่อจริงจากตำแหน่งกระดูก
// กระดูก: หมุนทั้งชิ้นรอบจุดหมุนของข้อต่อ · กล้ามเนื้อ: บิดตามน้ำหนักทีละจุด (ส่วนที่ข้ามข้อต่อจึงยืด/งอตามไปด้วย)

const DEG = Math.PI / 180;
const ease = k => (1 - Math.cos(Math.PI * k)) / 2;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- รายการท่าทาง (ตามสรุปบทที่ 1) ----------
// frames: [วินาที, { op: องศา }, ป้ายระยะ]  ·  op ที่ไม่มีข้าง (R/L) = ทั้งสองข้าง  ·  fn(t) = ท่าที่เคลื่อนต่อเนื่อง
const both = (k, d) => ({ [k + 'R']: d, [k + 'L']: d });
const fingers = (s, mcp, pip, dip) => Object.assign({}, ...[2, 3, 4, 5].map(k => ({ ['mcp' + k + s]: mcp, ['pip' + k + s]: pip, ['dip' + k + s]: dip })));
const spread = (s, d) => ({ ['fab2' + s]: d, ['fab4' + s]: d, ['fab5' + s]: d * 1.6 });
export const MOVES = [
  { id: 'anat', g: 'ท่ามาตรฐานและแนวแบ่ง', t: 'Anatomical position', th: 'ท่ามาตรฐานทางกายวิภาคศาสตร์', view: 'front', pg: ['i:6', 'i:8'],
    def: ['ยืนตัวตรง', 'ตามองตรงไปข้างหน้า', 'แขนเหยียดตรงอยู่ข้างลำตัว', 'หงายฝ่ามือ หันฝ่ามือไปด้านหน้า', 'เท้าขนานกัน ปลายเท้าชี้ไปด้านหน้า'] },
  { id: 'pl-frontal', g: 'ท่ามาตรฐานและแนวแบ่ง', t: 'Frontal (coronal) plane', th: 'แนวแบ่งด้านหน้า–ด้านหลัง', view: 'right3', plane: 'frontal', pg: ['i:9', 'i:10'],
    def: ['แนวที่แบ่งร่างกายออกเป็นด้านหน้า (anterior) และด้านหลัง (posterior)'] },
  { id: 'pl-sagittal', g: 'ท่ามาตรฐานและแนวแบ่ง', t: 'Sagittal plane', th: 'แนวแบ่งซ้าย–ขวา', view: 'front3', plane: 'sagittal', pg: ['i:11', 'i:12'],
    def: ['แนวที่แบ่งร่างกายจากบนลงล่าง ทำให้แบ่งเป็นซ้ายและขวา', 'Midsagittal (median) plane = แบ่งซ้าย–ขวาเท่า ๆ กัน', 'Parasagittal plane = แบ่งสองซีกไม่เท่ากัน'] },
  { id: 'pl-transverse', g: 'ท่ามาตรฐานและแนวแบ่ง', t: 'Transverse (horizontal) plane', th: 'แนวแบ่งบน–ล่าง', view: 'front3', plane: 'transverse', pg: ['i:13'],
    def: ['แนวที่แบ่งร่างกายออกเป็นส่วนบน (superior) และส่วนล่าง (inferior)'] },

  { id: 'fx-shoulder', g: 'Flexion / Extension', t: 'Flexion / Extension · ข้อไหล่', th: 'งอแขน–เหยียดแขนที่ข้อไหล่', view: 'right', pg: ['i:29', 'i:30'], dur: 1.3,
    frames: [[0.5, {}, ''], [1, both('shF', 165), 'Flexion'], [1, {}, ''], [1, both('shF', -55), 'Extension']] },
  { id: 'fx-elbow', g: 'Flexion / Extension', t: 'Flexion / Extension · ข้อศอก', th: 'งอศอก–เหยียดศอก', view: 'right', focus: 'arm', pg: ['i:29', 'i:30'],
    frames: [[0.5, {}, 'Extension'], [1, both('elF', 140), 'Flexion']] },
  { id: 'fx-wrist', g: 'Flexion / Extension', t: 'Flexion / Extension · ข้อมือ', th: 'งอข้อมือ–กระดกข้อมือ', view: 'right', focus: 'forearm', pg: ['i:29'],
    frames: [[0.5, {}, ''], [1, both('wrF', 75), 'Flexion'], [1, {}, ''], [1, both('wrF', -65), 'Extension']] },
  { id: 'fx-fingers', g: 'Flexion / Extension', t: 'Flexion / Extension · นิ้วมือ', th: 'กำมือ–แบมือ', view: 'right', focus: 'hand', pg: ['i:29'],
    frames: [[0.5, {}, 'Extension'], [1, { ...fingers('R', 85, 95, 65), ...fingers('L', 85, 95, 65) }, 'Flexion']] },
  { id: 'fx-hip', g: 'Flexion / Extension', t: 'Flexion / Extension · ข้อสะโพก', th: 'ยกต้นขาไปด้านหน้า–เหยียดไปด้านหลัง', view: 'right', pg: ['i:29'],
    frames: [[0.5, {}, ''], [1, { hpFR: 95, knFR: 95 }, 'Flexion'], [1, {}, ''], [1, { hpFR: -25 }, 'Extension']] },
  { id: 'fx-knee', g: 'Flexion / Extension', t: 'Flexion / Extension · ข้อเข่า', th: 'งอเข่า–เหยียดเข่า', view: 'right', pg: ['i:29'],
    frames: [[0.5, {}, 'Extension'], [1, { knFR: 120 }, 'Flexion']] },
  { id: 'fx-trunk', g: 'Flexion / Extension', t: 'Flexion / Extension · ลำตัว', th: 'ก้มตัว–แอ่นตัว', view: 'right', pg: ['i:29'],
    frames: [[0.5, {}, ''], [1.2, { trF: 70 }, 'Flexion (ก้มตัว)'], [1, {}, ''], [1, { trF: -25 }, 'Extension']] },
  { id: 'fx-neck', g: 'Flexion / Extension', t: 'Flexion / Extension · คอ', th: 'ก้มหน้า–เงยหน้า', view: 'right', focus: 'head', pg: ['i:29'],
    frames: [[0.5, {}, ''], [1, { nkF: 45 }, 'Flexion'], [1, {}, ''], [1, { nkF: -45 }, 'Extension']] },

  { id: 'ab-shoulder', g: 'Abduction / Adduction', t: 'Abduction / Adduction · แขน', th: 'กางแขน–หุบแขน', view: 'front', pg: ['i:29', 'i:30'],
    frames: [[0.5, {}, 'Adduction'], [1.3, both('shA', 165), 'Abduction']], phase: ['Abduction', 'Adduction'] },
  { id: 'ab-hip', g: 'Abduction / Adduction', t: 'Abduction / Adduction · ขา', th: 'กางขา–หุบขา', view: 'front', pg: ['i:29'],
    frames: [[0.5, {}, 'Adduction'], [1, { hpAR: 45 }, 'Abduction']], phase: ['Abduction', 'Adduction'] },
  { id: 'ab-fingers', g: 'Abduction / Adduction', t: 'Abduction / Adduction · นิ้วมือ', th: 'กางนิ้ว–หุบนิ้ว', view: 'front', focus: 'hand', pg: ['i:29'],
    frames: [[0.5, {}, 'Adduction'], [1, { ...spread('R', 18), ...spread('L', 18) }, 'Abduction']], phase: ['Abduction', 'Adduction'] },

  { id: 'rot-shoulder', g: 'Rotation', t: 'Internal / External rotation · แขน', th: 'หมุนแขนเข้า–ออก', view: 'topfront', pg: ['i:31', 'i:32', 'i:33'],
    frames: [[0.6, both('elF', 90), ''], [1, { ...both('elF', 90), ...both('shR', 75) }, 'Internal rotation'], [1, both('elF', 90), ''], [1, { ...both('elF', 90), ...both('shR', -60) }, 'External rotation']] },
  { id: 'rot-hip', g: 'Rotation', t: 'Internal / External rotation · ขา', th: 'หมุนขาเข้า–ออก', view: 'topfront', focus: 'legs', pg: ['i:31', 'i:32'],
    frames: [[0.5, {}, ''], [1, both('hpR', 35), 'Internal rotation'], [1, {}, ''], [1, both('hpR', -45), 'External rotation']] },

  { id: 'sup-pron', g: 'ปลายแขน', t: 'Supination / Pronation', th: 'หงายฝ่ามือ–คว่ำฝ่ามือ', view: 'topfront', focus: 'arms', pg: ['i:36'],
    frames: [[0.7, both('elF', 90), 'Supination'], [1.1, { ...both('elF', 90), ...both('pro', 165) }, 'Pronation']] },
  { id: 'opposition', g: 'นิ้วหัวแม่มือ', t: 'Opposition', th: 'แตะนิ้วหัวแม่มือกับนิ้วอื่น', view: 'front', focus: 'hand', pg: ['i:37'],
    frames: [[0.5, {}, ''], [1, { ...both('thO1', 70), ...both('thO2', 42), ...both('mcp5', 35), ...both('pip5', 30) }, 'Opposition']] },
  { id: 'circum', g: 'Circumduction', t: 'Circumduction · แขน', th: 'แกว่งแขนเป็นวง', view: 'front3', pg: ['i:38'],
    fn: t => { const a = t * 2 * Math.PI / 2.6; return { shFR: 55 + 45 * Math.sin(a), shAR: 45 + 40 * Math.cos(a) }; }, label: 'Circumduction' },

  { id: 'foot-inv', g: 'การเคลื่อนไหวของเท้า', t: 'Inversion / Eversion', th: 'หงายฝ่าเท้าเข้าใน–ออกนอก', view: 'front', focus: 'feet', pg: ['i:39', 'i:40'],
    frames: [[0.5, {}, ''], [1, both('ftI', 30), 'Inversion'], [1, {}, ''], [1, both('ftI', -18), 'Eversion']] },
  { id: 'foot-pd', g: 'การเคลื่อนไหวของเท้า', t: 'Plantar flexion / Dorsiflexion', th: 'กระดกข้อเท้าลง–ขึ้น', view: 'right', focus: 'feet', pg: ['i:39', 'i:40'],
    frames: [[0.5, {}, ''], [1, both('anD', -45), 'Plantar flexion'], [1, {}, ''], [1, both('anD', 22), 'Dorsiflexion']] },
];
export const MOVE_DEF = {
  Flexion: 'การงอเข้ามา เช่น งอแขน งอข้อมือ งอข้อศอก งอนิ้วมือ ก้มตัว งอเข่า',
  Extension: 'การเหยียดออกไป เช่น เหยียดแขน เหยียดเข่า เหยียดนิ้วมือ',
  Abduction: 'การกางออก เช่น กางแขน กางขา กางนิ้วมือ',
  Adduction: 'การหุบ เช่น หุบแขน หุบขา หุบนิ้วมือ',
  'Internal rotation': 'หรือ medial rotation · การหมุนแขนหรือขาเข้าหาแนวกลางตัว',
  'External rotation': 'หรือ lateral rotation · การหมุนแขนหรือขาออกนอกแนวกลางลำตัว',
  Supination: 'การหงายฝ่ามือ', Pronation: 'การคว่ำฝ่ามือ',
  Opposition: 'การแตะกันระหว่างนิ้วหัวแม่มือและนิ้วอื่น ๆ',
  Circumduction: 'การหมุนหรือแกว่งแขนขาให้เป็นวง',
  Inversion: 'หงายฝ่าเท้าเข้าด้านใน', Eversion: 'หงายฝ่าเท้าออกด้านนอก',
  'Plantar flexion': 'การกระดกข้อเท้าลง', Dorsiflexion: 'การกระดกข้อเท้าขึ้น',
};

// ---------- ตัวขยับโมเดล ----------
export function createPoser(T, { byName, bones, muscles, armMus, legMus }) {
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
  const pts = (n, max = 3000) => { const m = byName[n]; if (!m) return []; const a = m.geometry.attributes.position, st = Math.max(1, a.count / max | 0), o = [];
    for (let i = 0; i < a.count; i += st) o.push(V().fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld)); return o; };
  const cen = P => { const c = V(); P.forEach(p => c.add(p)); return c.divideScalar(Math.max(1, P.length)); };
  const ext = P => { let lo = 1e9, hi = -1e9; P.forEach(p => { lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); }); return [lo, hi]; };
  const bot = (n, d) => { const P = pts(n), [lo] = ext(P); return cen(P.filter(p => p.y < lo + d)); };
  const top = (n, d) => { const P = pts(n), [, hi] = ext(P); return cen(P.filter(p => p.y > hi - d)); };

  // ---- จุดหมุนของข้อต่อ (คำนวณจากรูปทรงกระดูกจริง) ----
  const J = {}, SIDES = ['R', 'L'];
  for (const s of SIDES) {
    const lat = V(Math.sign(cen(pts('humerus_' + s, 300)).x) || (s === 'R' ? -1 : 1), 0, 0);
    const fP = pts('femur_' + s), [, fhi] = ext(fP), fTop = fP.filter(p => p.y > fhi - 0.045), mx = fTop.map(p => Math.abs(p.x)).sort((a, b) => a - b)[fTop.length >> 1];
    const j = J[s] = { lat,
      S: top('humerus_' + s, 0.03), E: bot('humerus_' + s, 0.02), W: bot('radius_' + s, 0.012), rTop: top('radius_' + s, 0.012), uBot: bot('ulna_' + s, 0.012),
      H: cen(fTop.filter(p => Math.abs(p.x) <= mx)), K: bot('femur_' + s, 0.02), A: top('talus_' + s, 0.012), ST: cen(pts('talus_' + s)),
      TP: cen(pts('trapezium_' + s)), mcp: {}, pip: {}, dip: {}, tip: {} };
    j.S.addScaledVector(lat, -0.012);   // ศูนย์กลางหัวกระดูก humerus อยู่ด้านในกว่าจุดสูงสุดเล็กน้อย
    for (let k = 1; k <= 5; k++) {
      j.mcp[k] = bot(`metacarpal_${k}_${s}`, 0.006); j.pip[k] = bot(`phalanx_h_${k}p_${s}`, 0.004);
      j.dip[k] = k > 1 ? bot(`phalanx_h_${k}m_${s}`, 0.003) : j.pip[k]; j.tip[k] = bot(`phalanx_h_${k}d_${s}`, 0.003);
    }
  }
  J.L3 = cen(pts('vert_L3')); J.C4 = cen(pts('vert_C4'));
  const FRONT = Z, BACK = V(0, 0, -1), UP = Y;

  // ---- ชุดกระดูกของแต่ละส่วน ----
  const nm = (arr, s) => arr.map(n => n + '_' + s).filter(n => byName[n]);
  const set = {}; for (const s of SIDES) {
    const hand = nm(['scaphoid', 'lunate', 'triquetrum', 'pisiform', 'trapezium', 'trapezoid', 'capitate', 'hamate', ...[1, 2, 3, 4, 5].map(k => 'metacarpal_' + k),
      ...[1, 2, 3, 4, 5].flatMap(k => ['p', 'm', 'd'].map(q => `phalanx_h_${k}${q}`))], s);
    const foot2 = nm(['calcaneus', 'navicular', 'cuboid', 'cuneiform_1', 'cuneiform_2', 'cuneiform_3', ...[1, 2, 3, 4, 5].map(k => 'metatarsal_' + k),
      ...[1, 2, 3, 4, 5].flatMap(k => ['p', 'm', 'd'].map(q => `phalanx_f_${k}${q}`))], s);
    set['hand' + s] = hand; set['fore' + s] = [...nm(['radius', 'ulna'], s), ...hand]; set['radhand' + s] = [...nm(['radius'], s), ...hand];
    set['arm' + s] = [...nm(['humerus'], s), ...set['fore' + s]]; set['thumb' + s] = nm(['metacarpal_1', 'phalanx_h_1p', 'phalanx_h_1d'], s);
    set['foot2' + s] = foot2; set['foot' + s] = [...nm(['talus'], s), ...foot2]; set['shank' + s] = [...nm(['tibia', 'fibula'], s), ...set['foot' + s]];
    set['leg' + s] = [...nm(['femur', 'patella'], s), ...set['shank' + s]];
    for (let k = 1; k <= 5; k++) { set[`f${k}p` + s] = nm([`phalanx_h_${k}p`, `phalanx_h_${k}m`, `phalanx_h_${k}d`], s); set[`f${k}m` + s] = nm([`phalanx_h_${k}m`, `phalanx_h_${k}d`], s); set[`f${k}d` + s] = nm([`phalanx_h_${k}d`], s); }
  }
  const stay = new Set(['hip_L', 'hip_R', 'sacrum', 'vert_L4', 'vert_L5', 'disc_L3', 'disc_L4', 'disc_L5', ...set.legR, ...set.legL]);
  set.trunk = bones.map(m => m.userData.n).filter(n => !stay.has(n));
  const NECK_IDS = ['frontal', 'parietal', 'temporal', 'occipital', 'sphenoid', 'ethmoid', 'nasal', 'maxilla', 'zygomatic', 'lacrimal', 'palatine', 'vomer', 'concha', 'mandible', 'hyoid'];
  set.neck = bones.map(m => m.userData.n).filter(n => NECK_IDS.includes(n.replace(/_[LR]$/, '')) || ['vert_C1', 'vert_C2', 'vert_C3', 'disc_C2', 'disc_C3'].includes(n));

  // ---- นิยามการหมุนของแต่ละข้อ (pivot, แกน, กระดูก, น้ำหนักกล้ามเนื้อ, ทิศทดสอบ) ----
  const OPS = {};
  const op = (key, o) => { // หาทิศหมุนบวกให้ปลายส่วนที่ขยับไปทาง dir
    const ax = o.axis.clone().normalize(), q = o.test.pt.clone().sub(o.pivot).applyAxisAngle(ax, 0.05).add(o.pivot);
    if (q.sub(o.test.pt).dot(o.test.dir) < 0) ax.negate();
    OPS[key] = { ...o, axis: ax, bones: new Set(o.bones) };
  };
  for (const s of SIDES) {
    const j = J[s], L = j.lat, M = j.lat.clone().negate(), aM = m => armMus(m, s), lM = m => legMus(m, s), Sx = Math.abs(j.S.x);
    const wSh = p => sstep(Sx - 0.075, Sx - 0.03, Math.abs(p.x)) * sstep(j.S.y + 0.07, j.S.y, p.y);
    const wEl = p => sstep(j.E.y + 0.035, j.E.y - 0.035, p.y), wWr = p => sstep(j.W.y + 0.012, j.W.y - 0.02, p.y);
    const wTw = p => p.y >= j.E.y ? 0 : p.y <= j.W.y ? 1 : ease((j.E.y - p.y) / (j.E.y - j.W.y));
    const wHp = p => sstep(j.H.y + 0.03, j.H.y - 0.07, p.y), wKn = p => sstep(j.K.y + 0.035, j.K.y - 0.035, p.y);
    const wAn = p => sstep(j.A.y + 0.015, j.A.y - 0.015, p.y), wFt = p => sstep(j.A.y, j.A.y - 0.03, p.y);
    const arm = set['arm' + s], legB = set['leg' + s];
    op('shF' + s, { pivot: j.S, axis: X, bones: arm, mus: aM, w: wSh, test: { pt: j.E, dir: FRONT } });
    op('shA' + s, { pivot: j.S, axis: Z, bones: arm, mus: aM, w: wSh, test: { pt: j.E, dir: L } });
    op('shR' + s, { pivot: j.S, axis: j.E.clone().sub(j.S), bones: arm, mus: aM, w: wSh, test: { pt: j.E.clone().add(V(0, 0, 0.15)), dir: M } });
    op('elF' + s, { pivot: j.E, axis: X, bones: set['fore' + s], mus: aM, w: wEl, test: { pt: j.W, dir: FRONT } });
    op('pro' + s, { pivot: j.rTop, axis: j.uBot.clone().sub(j.rTop), bones: set['radhand' + s], mus: aM, w: wTw, test: { pt: j.W.clone().addScaledVector(L, 0.04), dir: BACK } });
    op('wrF' + s, { pivot: j.W, axis: X, bones: set['hand' + s], mus: aM, w: wWr, test: { pt: j.tip[3], dir: FRONT } });
    for (let k = 2; k <= 5; k++) {
      op(`mcp${k}` + s, { pivot: j.mcp[k], axis: X, bones: set[`f${k}p` + s], test: { pt: j.tip[k], dir: FRONT } });
      op(`pip${k}` + s, { pivot: j.pip[k], axis: X, bones: set[`f${k}m` + s], test: { pt: j.tip[k], dir: FRONT } });
      op(`dip${k}` + s, { pivot: j.dip[k], axis: X, bones: set[`f${k}d` + s], test: { pt: j.tip[k], dir: FRONT } });
      if (k !== 3) op(`fab${k}` + s, { pivot: j.mcp[k], axis: Z, bones: set[`f${k}p` + s], test: { pt: j.tip[k], dir: V(Math.sign(j.mcp[k].x - j.mcp[3].x), 0, 0) } });
    }
    op('thO1' + s, { pivot: j.TP, axis: Y, bones: set['thumb' + s], test: { pt: j.tip[1], dir: FRONT } });
    op('thO2' + s, { pivot: j.TP, axis: Z, bones: set['thumb' + s], test: { pt: j.tip[1], dir: M } });
    op('hpF' + s, { pivot: j.H, axis: X, bones: legB, mus: lM, w: wHp, test: { pt: j.K, dir: FRONT } });
    op('hpA' + s, { pivot: j.H, axis: Z, bones: legB, mus: lM, w: wHp, test: { pt: j.K, dir: L } });
    op('hpR' + s, { pivot: j.H, axis: j.K.clone().sub(j.H), bones: legB, mus: lM, w: wHp, test: { pt: j.A.clone().add(V(0, 0, 0.12)), dir: M } });
    op('knF' + s, { pivot: j.K, axis: X, bones: set['shank' + s], mus: lM, w: wKn, test: { pt: j.A, dir: BACK } });
    op('anD' + s, { pivot: j.A, axis: X, bones: set['foot' + s], mus: lM, w: wAn, test: { pt: j.A.clone().add(V(0, -0.03, 0.13)), dir: UP } });
    op('ftI' + s, { pivot: j.ST, axis: Z, bones: set['foot2' + s], mus: lM, w: wFt, test: { pt: j.ST.clone().add(V(0, -0.05, 0)), dir: M } });
  }
  const isLegMus = m => legMus(m, 'R') || legMus(m, 'L'), isArmMus = m => armMus(m, 'R') || armMus(m, 'L');
  op('trF', { pivot: J.L3, axis: X, bones: set.trunk, mus: () => true, w: (p, m) => isArmMus(m) ? 1 : sstep(J.L3.y - 0.04, J.L3.y + 0.08, p.y), test: { pt: J.L3.clone().add(V(0, 0.5, 0)), dir: FRONT } });
  op('nkF', { pivot: J.C4, axis: X, bones: set.neck, mus: m => !isLegMus(m), w: p => sstep(J.C4.y - 0.025, J.C4.y + 0.045, p.y) * sstep(0.13, 0.09, Math.abs(p.x)), test: { pt: J.C4.clone().add(V(0, 0.15, 0)), dir: FRONT } });
  // ลำดับ: ข้อส่วนปลายก่อน แล้วค่อยข้อต้น (ข้อต้นพาส่วนปลายที่ขยับแล้วไปด้วย)
  const ORDER = ['dip', 'pip', 'mcp', 'fab', 'thO1', 'thO2', 'wrF', 'pro', 'elF', 'shR', 'shA', 'shF', 'ftI', 'anD', 'knF', 'hpR', 'hpA', 'hpF', 'nkF', 'trF'];
  const rank = k => { const i = ORDER.findIndex(p => k.startsWith(p)); return i < 0 ? 99 : i; };

  // ---- สถานะเดิม ----
  const restB = new Map(); bones.forEach(m => restB.set(m, { local: m.matrix.clone(), world: m.matrixWorld.clone(), pInv: m.parent.matrixWorld.clone().invert(), auto: m.matrixAutoUpdate }));
  let musRest = new Map();   // mesh -> { attr, normal, P (world), N, W: {op: Float32Array} }
  const mat = (o, ang) => new T.Matrix4().makeTranslation(o.pivot.x, o.pivot.y, o.pivot.z).multiply(new T.Matrix4().makeRotationAxis(o.axis, ang)).multiply(new T.Matrix4().makeTranslation(-o.pivot.x, -o.pivot.y, -o.pivot.z));

  function prepMus(m, keys) {   // แปลงเป็นพิกัดโลก (float) ครั้งเดียว แล้วคำนวณน้ำหนักของแต่ละข้อ
    let r = musRest.get(m);
    if (!r) {
      const g = m.geometry, a = g.attributes.position, n = g.attributes.normal, P = new Float32Array(a.count * 3), N = new Float32Array(a.count * 3);
      const v = V(), nm3 = new T.Matrix3().getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); P.set([v.x, v.y, v.z], i * 3); v.fromBufferAttribute(n, i).applyMatrix3(nm3).normalize(); N.set([v.x, v.y, v.z], i * 3); }
      r = { attr: a, normal: n, local: m.matrix.clone(), auto: m.matrixAutoUpdate, cull: m.frustumCulled, P, N, W: {} };
      g.setAttribute('position', new T.BufferAttribute(P.slice(), 3)); g.setAttribute('normal', new T.BufferAttribute(N.slice(), 3));
      m.matrixAutoUpdate = false; m.matrix.copy(m.parent.matrixWorld).invert(); m.updateMatrixWorld(true); m.frustumCulled = false;
      musRest.set(m, r);
    }
    for (const k of keys) if (!r.W[k]) { const o = OPS[k], w = new Float32Array(r.P.length / 3), p = V(); let any = 0;
      for (let i = 0; i < w.length; i++) { p.fromArray(r.P, i * 3); w[i] = o.w(p, m); if (w[i] > 0.001) any = 1; } r.W[k] = any ? w : null; }
    return r;
  }

  let cur = null;   // { keys, mus: [mesh] }
  function use(keys, withMus = true) {   // เตรียมข้อที่ท่านี้ใช้
    keys = [...new Set(keys)].filter(k => OPS[k]).sort((a, b) => rank(a) - rank(b));
    const mus = withMus ? muscles().filter(m => keys.some(k => OPS[k].mus && OPS[k].mus(m))) : [];
    mus.forEach(m => prepMus(m, keys.filter(k => OPS[k].mus && OPS[k].mus(m))));
    cur = { keys, mus };
  }
  function apply(ang) {   // ang: { op: องศา }
    if (!cur) return;
    const Ms = cur.keys.map(k => [k, Math.abs(ang[k] || 0) > 1e-4 ? mat(OPS[k], (ang[k] || 0) * DEG) : null]);
    for (const m of bones) {
      const r = restB.get(m); let W = r.world.clone(), moved = false;
      for (const [k, M] of Ms) if (M && OPS[k].bones.has(m.userData.n)) { W = M.clone().multiply(W); moved = true; }
      if (moved || m.userData._posed) { m.matrixAutoUpdate = false; m.matrix.copy(r.pInv).multiply(W); m.matrixWorldNeedsUpdate = true; m.userData._posed = moved; }
    }
    const v = V(), q = V(), n = V(), qn = V();
    const R3 = Ms.map(([k, M]) => [k, M, M && new T.Matrix3().setFromMatrix4(M)]);
    for (const m of cur.mus) {
      const r = musRest.get(m), pa = m.geometry.attributes.position, na = m.geometry.attributes.normal, P = pa.array, N = na.array, cnt = P.length / 3;
      P.set(r.P); N.set(r.N);
      for (const [k, M, M3] of R3) { const w = r.W[k]; if (!M || !w) continue;
        for (let i = 0; i < cnt; i++) { const wi = w[i]; if (wi < 0.001) continue; const i3 = i * 3;
          v.set(P[i3], P[i3 + 1], P[i3 + 2]); q.copy(v).applyMatrix4(M); P[i3] = v.x + (q.x - v.x) * wi; P[i3 + 1] = v.y + (q.y - v.y) * wi; P[i3 + 2] = v.z + (q.z - v.z) * wi;
          n.set(N[i3], N[i3 + 1], N[i3 + 2]); qn.copy(n).applyMatrix3(M3); n.lerp(qn, wi).normalize(); N[i3] = n.x; N[i3 + 1] = n.y; N[i3 + 2] = n.z; } }
      pa.needsUpdate = true; na.needsUpdate = true;
    }
  }
  function reset() {
    for (const m of bones) { const r = restB.get(m); if (m.userData._posed || m.matrixAutoUpdate !== r.auto) { m.matrix.copy(r.local); m.matrixAutoUpdate = r.auto; m.matrixWorldNeedsUpdate = true; m.userData._posed = false; } }
    for (const [m, r] of musRest) { const g = m.geometry; g.setAttribute('position', r.attr); g.setAttribute('normal', r.normal); m.matrix.copy(r.local); m.matrixAutoUpdate = r.auto; m.frustumCulled = r.cull; m.updateMatrixWorld(true); }
    musRest = new Map(); cur = null;
  }

  // ---- เล่นท่า ----
  let play = null;
  function poseAt(mv, t) {   // ค่ามุมของท่า ณ เวลา t (วินาที)
    if (mv.fn) return { a: mv.fn(t), label: mv.label };
    const F = mv.frames, total = F.reduce((s, f) => s + f[0], 0) * 2;   // ไป-กลับ (เหมือนลูกตุ้ม)
    let u = t % total; const seq = [...F, ...F.slice(0, -1).reverse().map((f, i) => [F[F.length - 1 - i][0], f[1], f[2]])];
    let prev = seq[seq.length - 1][1];
    for (let i = 0; i < seq.length; i++) {
      const [d, a] = seq[i];
      if (u <= d || i === seq.length - 1) { const k = ease(Math.min(1, u / d)), keys = new Set([...Object.keys(prev), ...Object.keys(a)]), o = {};
        keys.forEach(x => { o[x] = (prev[x] || 0) + ((a[x] || 0) - (prev[x] || 0)) * k; });
        const lab = (k > 0.5 ? seq[i][2] : (seq[i - 1] || seq[seq.length - 1])[2]) || '';
        return { a: o, label: lab };
      }
      u -= d; prev = a;
    }
    return { a: {}, label: '' };
  }
  const keysOf = mv => mv.fn ? Object.keys(mv.fn(0)) : [...new Set(mv.frames.flatMap(f => Object.keys(f[1])))];
  function start(mv) {
    stop(); if (!mv.frames && !mv.fn) return;
    use(keysOf(mv)); play = { mv, t0: performance.now(), paused: false, pt: 0, label: '' };
  }
  function stop() { play = null; reset(); }
  function tick(now) {   // คืนค่า true ถ้าต้องวาดใหม่
    if (!play || play.paused) return false;
    const t = (now - play.t0) / 1000 * (play.mv.speed || 1), r = poseAt(play.mv, t);
    apply(r.a); play.label = r.label; play.pt = t; return true;
  }
  function pause(p) { if (!play) return; if (p) { play.paused = true; } else { play.paused = false; play.t0 = performance.now() - play.pt * 1000; } }
  function boxOf(mv, list) {   // กรอบที่ครอบทุกจังหวะของท่า (ใช้จัดกล้อง)
    const b = new T.Box3(); list.forEach(m => b.expandByObject(m)); if (!mv.frames && !mv.fn) return b;
    const was = cur; use(keysOf(mv), false);
    const samples = mv.fn ? [0, .65, 1.3, 1.95].map(t => mv.fn(t)) : mv.frames.map(f => f[1]);
    for (const a of samples) { apply(a); list.forEach(m => { m.updateMatrixWorld(true); b.expandByObject(m); }); }
    apply({}); list.forEach(m => m.updateMatrixWorld(true)); cur = was;
    return b;
  }
  return { start, stop, tick, pause, boxOf, get label() { return play?.label || ''; }, get playing() { return !!play && !play.paused; }, get active() { return !!play; }, J, OPS };
}
