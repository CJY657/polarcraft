/* global THREE */
'use strict';

// Standalone optics book: ideal EM-wave/polarization models followed by calcite.
// Calcite uses near-normal incidence on parallel faces and the uniaxial index
// ellipsoid for e-ray walk-off, not arbitrary ray tracing.
const lessons = [
  {
    kind: 'wave',
    title: '光的本质', english: 'LIGHT IS AN ELECTROMAGNETIC WAVE',
    intro: '光无需借助介质，也能跨越真空。\n电场与磁场彼此垂直，\n相伴向前传播。',
    heading: '看见的，是电磁场的周期律动。',
    body: '光是一种横电磁波。在自由空间传播时，电场 E、磁场 B 与传播方向 k 两两正交，且 E 与 B 始终同相消长。波长 λ 与频率 f 的乘积恒等于真空光速 c。',
    task: '拖动波长滑杆，观察波疏波密与频率变化。\n关掉磁场 B，单独观察电场 E 的振动。',
    note: '先看振动，再谈偏振。', figure: '电场与磁场，同相同行', instruction: '调节波长与振幅；点击底部胶囊栏可暂停波动',
    caption: '朱红曲线为电场 E，青蓝曲线为磁场 B；画面振幅仅作示意。',
    extraTitle: '为什么偏振只看电场？',
    extra: '在绝大多数光学介质与探测器中，光与物质的相互作用主要由电场主导，因此光学上约定以电场矢量 E 的振动方向与端点轨迹来定义偏振。磁场 B 始终与电场相伴，并按右手定则与传播方向 k 保持正交。波长缩短时，真空波速不变，频率 f 升高，单光子能量 E = hf 也随之增大。',
  },
  {
    kind: 'polarization',
    title: '偏振类型与表示', english: 'TRACE THE ELECTRIC FIELD',
    intro: '把电场拆成两个正交分量。\n改变它们的振幅与相位差，\n直线、圆与椭圆便依次浮现。',
    heading: '偏振态，是电场端点描出的轨迹。',
    body: '迎着光束观察，同一截面上的电场矢量端点随时间周期运动。两个正交分量同相或反相时合成线偏振；等振幅且相位差为 ±90° 时合成圆偏振；其余情形则为椭圆偏振。',
    task: '依次切换 45° 线、右旋圆与椭圆预设。\n再调节 δ、Eₓ 与 Eᵧ，印证合成规律。',
    note: '两个正交分量，合成万千轨迹。', figure: '从空间波动到截面轨迹', instruction: '拖动三维图示旋转视角；点击预设或调节右侧滑杆',
    caption: '左侧展示空间传播波形，右端圆盘展示迎光看到的电场端点轨迹。',
    extraTitle: '怎样用数学参数描述偏振？',
    extra: '本页取 Eₓ = Aₓ cosτ，Eᵧ = Aᵧ cos(τ + δ)。偏振椭圆的方位角为 ψ = ½ atan2(2AₓAᵧcosδ, Aₓ²−Aᵧ²)，椭圆率角为 χ = ½ arcsin[2AₓAᵧsinδ/(Aₓ²+Aᵧ²)]。左旋与右旋的命名依赖观察方向与相位约定：本页统一采用迎着光传播方向的接收端视角，规定 δ = 90° 为右旋、δ = 270° 为左旋。',
  },
  {
    kind: 'brewster',
    title: '布儒斯特角', english: 'WHEN REFLECTION BECOMES POLARIZED',
    intro: '让自然光斜射向透明界面，\n一部分反射，一部分折射。\n恰在某个角度，p 偏振不再反射。',
    heading: '界面反射，天生偏爱一种方向。',
    body: '光斜射向透明界面时，反射光可分解为垂直入射面的 s 光与平行入射面的 p 光。当反射光与折射光恰好垂直时，p 分量反射率归零，反射光成为纯 s 线偏振光，此入射角即布儒斯特角 θB。',
    task: '拖动入射角，对比 Rₚ 与 Rₛ 的变化。\n点击「设为 θB」，再切换水与金刚石比较。',
    note: '找准一个角度，滤出纯粹偏振。', figure: '在界面上滤除 p 偏振分量', instruction: '拖动三维光路调整视角；滑动改变入射角或切换介质',
    caption: '入射角 θ₁ 与折射角 θ₂ 均自法线量起；s 垂直入射面，p 平行入射面。',
    extraTitle: '为什么此时 p 分量不反射？',
    extra: '以布儒斯特角入射时，反射方向与折射方向恰好垂直（θB + θ₂ = 90°）。介质中被折射光激发的电偶极子沿自身振动方向辐射为零，使平行入射面的 p 分量无法沿反射方向辐射能量；而垂直入射面的 s 分量仍正常反射，于是反射光成为纯粹的 s 线偏振光。',
  },
  {
    title: '一个字，两个像', english: 'ONE WORD, TWO IMAGES',
    intro: '将一块透明的冰洲石搁在纸面，\n奇妙的一幕出现了：\n纸上的一个「光」字，分成了两个。',
    heading: '不是字变多了，是一束光分成了两路。',
    body: '冰洲石是无色透明的方解石，属于典型的单轴各向异性晶体。光穿过它时，通常会分裂为寻常光 o 光与非常光 e 光；两条不同的传播路径，让同一个字呈现出两个清晰的像。',
    task: '先把晶体转到 90°，再拨开「放入检偏片」。\n转动检偏片，试试能否让其中一个像消失。',
    note: '先看现象，再寻机理。', figure: '透过冰洲石看纸上的「光」字', instruction: '直接拖动书页上的晶体，或把转角滑杆推到 90°',
    caption: '青色标示 o 光，朱红标示 e 光；色彩仅用于区分两路光束。',
    extraTitle: '为什么会分成两束光？',
    extra: '单轴晶体对不同偏振方向的光具有不同的光学响应：o 光的折射率处处恒定；e 光的有效折射率则随传播方向与光轴夹角而变。光束进入晶体后分裂为两种正交偏振模式，沿各自能量方向传播；穿出平行上表面后，两束光恢复平行，但横向位置已然错开。',
  },
  {
    title: '转动晶体', english: 'FOLLOW THE TWO IMAGES',
    intro: '保持视线与纸面不动，\n贴着书页缓缓旋转冰洲石。\n盯住那两个像，看谁在移动。',
    heading: 'o 像安然不动，e 像绕它而行。',
    body: '当光线垂直入射平行晶面时，o 光严格遵循常规折射定律直穿而过，像点稳居原位；e 光的能量传播方向则向光轴所在的主截面偏折，像点随晶体旋转而绕着 o 像画圆。',
    task: '依次转到 90° 与 180°，观察双像连线方位。\n再展开「更多实验条件」，改变晶体厚度。',
    note: '转晶体看方位，改厚度看间距。', figure: '追踪旋转中的 o 像与 e 像', instruction: '转到 90° 与 180° 观察方位，再展开「更多实验条件」调节厚度',
    caption: 'e 光光线方向偏离波法线的夹角称为离散角 δ，决定双像横向偏移。',
    extraTitle: '方位改变时，双像间距变吗？',
    extra: '绕晶面法线旋转晶体时，光轴与入射方向的夹角保持不变，因此离散角 δ 与双像间距 Δx 恒定不变，改变的只是主截面方位与双像连线方向。若增大晶体厚度 t，e 光在晶体内累积的横向偏移 Δx = t·tan δ 便成正比增大。',
  },
  {
    title: '让一个像消失', english: 'A DIFFERENT WAY TO SEE',
    intro: '在眼睛与冰洲石之间，\n轻轻悬入一片检偏片。\n缓缓旋动它，其中一个字悄然隐去。',
    heading: '两个像背后，是两个正交的偏振方向。',
    body: '从冰洲石分离出的 o 光与 e 光，本身就是振动方向互相垂直的线偏振光。旋转检偏片时，两像明暗按马吕斯定律此消彼长；每转过 90°，两个像的明暗便彻底互换。',
    task: '依次点击检偏角 0°、45°、90° 预设。\n再在「更多实验条件」中将入射光改为线偏振光。',
    note: '转检偏片，验证正交偏振。', figure: '用检偏片筛选正交的 o 光与 e 光', instruction: '切换 0°、45°、90° 检偏角，对照右侧偏振方向罗盘观察',
    caption: '检偏角 θ 以 o 光振动方向为 0° 基准；理想模型忽略吸收与反射损耗。',
    extraTitle: '自然光入射与线偏振光入射',
    extra: '自然光进入晶体时，o 光与 e 光各分得总光强的 50%。若改用线偏振光入射，两束光的初始分配由入射偏振角 φ 决定，分别为 cos²φ 与 sin²φ；随后检偏片再按 cos²θ 与 sin²θ 选择透射光强。因此仅当自然光入射且 θ = 45° 时，两像才各占总光强的 25%。',
  },
  {
    title: '光的两种旅程', english: 'TWO PATHS, ONE DISCOVERY',
    intro: '从一字双像，到一静一动，\n再到正交消光——\n双折射的拼图已然完整。',
    heading: '光轴，是两条旅程重归于一的方向。',
    body: '冰洲石对钠黄光的主折射率约为 nₒ = 1.658、nₑ = 1.486。唯独当光束沿着晶体光轴传播时，o 光与 e 光传播速度相同、不再分道扬镳，分开的两个像便重新合二为一。',
    task: '切换入射波长，留意双像间距的细微色散。\n点击「沿光轴观察」见证重合，再恢复普通方向。',
    note: '两条旅程，终在光轴相遇。', figure: '同一束光，两种折射率与两条路径', instruction: '在「更多实验条件」中切换波长，或点击「沿光轴观察」对比',
    caption: '光轴并非晶体里的某一条固定直线，而是贯穿晶格的一个特殊方向。',
    extraTitle: '折射率也会随波长细微改变',
    extra: '本实验提供 400 nm、550 nm、589 nm 三组主折射率。波长缩短时，nₒ、nₑ 及双折射率差 |nₒ − nₑ| 均略有增大，离散角 δ 与双像间距 Δx 也随之发生细微变化，这体现了晶体的色散效应。',
  },
  {
    kind: 'rotation',
    title: '量糖计与旋光色散', english: 'SUGAR TURNS THE PLANE OF LIGHT',
    intro: '让线偏振光穿过一管糖水，\n光束依旧笔直向前，\n偏振方向却在液管中悄然旋动。',
    heading: '手性分子旋动偏振面，将白光拆成斑斓色彩。',
    body: '蔗糖分子具有手性。线偏振光穿过糖液时，偏振面转角与浓度 c、管长 L 成正比。因比旋光度 [α]λ 随波长缩短而增大，紫光转得最急、红光最缓，白光经检偏器后便呈现旋光色散。',
    task: '点击「钠黄光最亮」，找到 589 nm 最亮方位。\n再旋动起偏器，观察液管内彩色条纹的推移。',
    note: '量出一个转角，读出一管甜度。', figure: '糖液管中的旋光色散与检偏选色', instruction: '调节起偏器、检偏器、浓度与管长；拖动三维装置旋转视角',
    caption: '管壁色彩对应俯视散射光强；管口彩针指示各波长出射时的偏振方向。',
    extraTitle: '量糖计怎样测出糖液浓度？',
    extra: '标准量糖计常以单色钠黄光（589 nm）照明：放入样品前先令检偏器与起偏器正交消光；置入糖液管后，再次旋转检偏器重回消光位置，转过的角度即为旋光角 Φ。已知 20 °C 下蔗糖的 [α]₅₈₉ ≈ 66.5°·mL/(g·dm) 与管长 L，即可由 c = Φ / ([α]·L) 算出浓度。改用白光时，不同波长的偏振面转角各异，无法同时消光，观察屏便呈现出随检偏角流转的互补色彩。',
  },
];
const wavelengths = {
  400: { nO: 1.681, nE: 1.497, name: '400 nm 蓝光' },
  550: { nO: 1.662, nE: 1.488, name: '550 nm 绿光' },
  589: { nO: 1.658, nE: 1.486, name: '589 nm 钠黄光' },
};
const polarizationPresets = {
  horizontal: { phase: 0, x: 1, y: 0 },
  linear: { phase: 0, x: 1, y: 1 },
  right: { phase: 90, x: 1, y: 1 },
  left: { phase: 270, x: 1, y: 1 },
  elliptical: { phase: 45, x: 1, y: .6 },
};
const brewsterMedia = {
  glass: { n: 1.5, name: '玻璃' },
  water: { n: 1.33, name: '水' },
  diamond: { n: 2.42, name: '金刚石' },
};
// Sucrose at 20 °C, degrees·mL/(g·dm); same table and linear interpolation as src/lib/physics/Saccharimetry.ts.
const sucroseRotation = [[400,115.0],[450,95.8],[500,81.5],[550,71.2],[589,66.5],[600,60.8],[650,52.3],[700,45.5]];
const ROTATION_WAVELENGTHS = [400,450,500,550,600,650,700];
const ROTATION_SAMPLES = [];
for (let wl = 400; wl <= 700; wl += 15) ROTATION_SAMPLES.push({ wl, rgb: wavelengthToComponents(wl) });
const tasks = [
  [
    { id: 'wave-length', text: '调节波长并观察频率变化', test: () => state.waveLength !== 550 },
    { id: 'wave-amplitude', text: '改变电场振幅大小', test: () => state.waveAmplitude !== 50 },
    { id: 'wave-b', text: '隐藏并重新显示磁场 B', test: () => !state.showB },
  ],
  [
    { id: 'pol-linear', text: '合成一种线偏振态', test: () => polarizationInfo().isLinear },
    { id: 'pol-circle', text: '合成右旋圆偏振态', test: () => polarizationInfo().isCircular && Math.abs(state.phaseDiff - 90) <= 2 },
    { id: 'pol-ellipse', text: '合成一种椭圆偏振态', test: () => polarizationInfo().isElliptical },
  ],
  [
    { id: 'brew-angle', text: '改变入射角并对比反射率', test: () => state.brewsterAngle !== 45 },
    { id: 'brew-null', text: '在 θB 处令 p 分量反射归零', test: () => brewsterModel().atBrewster },
    { id: 'brew-medium', text: '切换折射介质并比较 θB', test: () => state.brewsterMedium !== 'glass' },
  ],
  [
    { id: '0-split', text: '观察清晰分离的双像', test: m => m.separation > .01 },
    { id: '0-turn', text: '将晶体旋转至 90° 附近', test: () => Math.abs(state.crystal - 90) <= 3 },
    { id: '0-polarize', text: '放入检偏片并只保留 o 像', test: m => state.analyzer && nearAngle(state.angle, 0) && m.inputO > .1 },
  ],
  [
    { id: '1-quarter', text: '观察晶体转至 90° 时的双像方位', test: () => Math.abs(state.crystal - 90) <= 3 },
    { id: '1-half', text: '继续将晶体转至 180° 附近', test: () => state.crystal >= 177 },
    { id: '1-thick', text: '调节晶体厚度并比较双像间距', test: () => state.thickness !== 8 },
  ],
  [
    { id: '2-o', text: '消去 e 像，仅留 o 像', test: m => state.analyzer && nearAngle(state.angle, 0) && m.inputE > .01 },
    { id: '2-equal', text: '调至 45° 让两像等亮', test: m => state.analyzer && Math.abs(m.o - m.e) < .006 && m.o > .01 },
    { id: '2-e', text: '消去 o 像，仅留 e 像', test: m => state.analyzer && nearAngle(state.angle, 90) && m.inputO > .01 },
  ],
  [
    { id: '3-color', text: '切换入射波长并比较折射率', test: () => state.wavelength !== 589 },
    { id: '3-axis', text: '沿光轴观察双像重合', test: () => state.axisAligned },
    { id: '3-return', text: '恢复普通方向让双像重现', test: () => !state.axisAligned && state.completed.has('3-axis') },
  ],
  [
    { id: 'rot-bright', text: '将检偏器对准钠黄光最亮方位', test: () => state.sugarConcentration > 0 && rotationModel().transmission(589) > .995 },
    { id: 'rot-band', text: '旋转起偏器，观察液管色带推移', test: () => state.rotPolarizer !== 0 },
    { id: 'rot-dose', text: '改变糖液浓度或管长并比较旋光角', test: () => state.sugarConcentration !== .6 || state.tubeLength !== 5 },
  ],
];
const $ = id => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const requestedChapter = Number(new URLSearchParams(location.search).get('chapter'));
const initialPage = Number.isInteger(requestedChapter) && requestedChapter >= 0 && requestedChapter < lessons.length ? requestedChapter : 0;
const state = {
  open: false, page: initialPage, crystal: 0, analyzer: false, angle: 0,
  source: 'natural', sourceAngle: 45, wavelength: 589, thickness: 8,
  axisAligned: false, showRays: true, showAxis: true,
  paused: reducedMotion.matches, completed: new Set(),
  waveLength: 550, waveAmplitude: 50, showB: true,
  phaseDiff: 0, ampX: 1, ampY: 1,
  brewsterAngle: 45, brewsterMedium: 'glass',
  rotPolarizer: 0, rotAnalyzer: 90, sugarConcentration: .6, tubeLength: 5,
};
let scene, camera, renderer, book, cover, leftHalf, crystal, analyzer, pageLeft, pageRight, turnLeaf;
let wordTexture, wordCanvas, wordPlane, beamO, beamE, photons, axisGuide, oLabel, eLabel;
let foundation, waveScene, polarizationScene, brewsterScene, waveBLayer, polarizationReceiver, polarizationStateLabel;
let waveE, waveB, waveERibbon, waveBRibbon, waveDimension, waveDimensionLabel;
let polarizationE, polarizationEx, polarizationEy, polarizationEllipse, polarizationRibbon, polarizationVector, polarizationEndpoint;
let brewsterIncidentRay, brewsterReflectedRay, brewsterRefractedRay, brewsterIncidentArc, brewsterRefractedArc, brewsterRightAngle;
let brewsterIncidentLabel, brewsterReflectedLabel, brewsterRefractedLabel, brewsterAngleLabel, brewsterRefractionAngleLabel;
let brewsterMediumLabel, brewsterStateLabel, brewsterIncidentS, brewsterIncidentP, brewsterReflectedS, brewsterReflectedP;
let brewsterFlow = [];
let rotationScene, rotationPolarizerAxis, rotationAnalyzerAxis, rotationTubeCanvas, rotationTubeMap, rotationTubeKey = '';
let rotationFan = [], rotationRays = [], rotationFlow = [], rotationInputPolarization, rotationOutputPolarization;
let rotationScreenSpot, rotationScreenGlow, rotationTubeLabel, rotationScreenLabel;
let waveDimensionArrowA, waveDimensionArrowB;
let waveEVectors = [], waveBVectors = [], waveFlow = [], polarizationFlow = [];
let opening = 0, targetOpening = 0, turn = 0, frame = 0, lastTime = 0, mobile = innerWidth <= 700;
let waveClock = 0;
let foundationReveal = 0, foundationDirty = true, lastFoundationUpdate = 0;
let polarizationDragging = false;
let motionPreference = reducedMotion.matches;
let photonPaths = { o: [], e: [] };
const ink = '#28303a', red = '#913e2c', paper = '#faf4e5';
const serif = 'BookSerif, "Noto Serif CJK SC", Georgia, serif';
const DEG = Math.PI / 180;
const AXIS_TILT = 38;
const FOUNDATION_Y = .9;
const POLARIZATION_RECEIVER_X = 1.35;
const POLARIZATION_DEFAULT_Y = -.62;
const BREWSTER_DEFAULT_Y = -.22;
const BREWSTER_SURFACE_Y = .58;
// The saccharimeter runs along +z, toward the reader, so its filters face the camera.
const ROTATION_Y = .62;
const ROTATION_DEFAULT_Y = 0;
const ROTATION_FILTER_RADIUS = .5;
const ROTATION_TUBE_RADIUS = .36;
const ROTATION_SCALE = .8;
const ROTATION_LAYOUT = { lamp: -2.0, polarizer: -1.68, tubeStart: -1.3, tubeEnd: .72, analyzer: 1.18, screen: 1.7 };
// Tag sprites keep the 4:1 aspect of their 512×128 canvas so the lettering is not stretched.
const ROTATION_TAG_WIDTH = 1.76, ROTATION_TAG_X = 1.58;
const ROTATION_POLARIZER_COLOR = '#327f91', ROTATION_ANALYZER_COLOR = '#7a4f8c', ROTATION_SUGAR_COLOR = '#8a6420';
const foundationColors = { e: '#a3472e', b: '#327f91', x: '#327f91', y: '#75814c', axis: '#5f645b', gold: '#bd9134' };

function nearAngle(value, target) {
  return Math.min(Math.abs(value - target), Math.abs(value - target - 180)) <= 2;
}

function lessonKind() {
  return lessons[state.page].kind || 'calcite';
}

function polarizationInfo() {
  const delta = state.phaseDiff * DEG;
  const normalized = ((state.phaseDiff % 360) + 360) % 360;
  const hasX = state.ampX >= .05, hasY = state.ampY >= .05;
  const isZero = !hasX && !hasY;
  const isLinear = !isZero && (!hasX || !hasY || Math.abs(Math.sin(delta)) < .08);
  const isCircular = hasX && hasY && Math.abs(state.ampX - state.ampY) < .051 &&
    (Math.abs(normalized - 90) <= 2 || Math.abs(normalized - 270) <= 2);
  const isElliptical = !isZero && !isLinear && !isCircular;
  let type = '椭圆偏振';
  if (isZero) type = '零振幅 · 无偏振态';
  else if (isCircular) type = `${Math.abs(normalized - 90) <= 2 ? '右旋' : '左旋'}圆偏振`;
  else if (isLinear) {
    if (!hasX) type = '竖直线偏振';
    else if (!hasY) type = '水平线偏振';
    else {
      const rawAngle = Math.round(Math.atan2(state.ampY * Math.cos(delta), state.ampX) / DEG);
      const angle = (rawAngle + 180) % 180;
      type = `${angle}° 线偏振`;
    }
  }
  const denominator = state.ampX ** 2 + state.ampY ** 2;
  const psi = denominator < .0001 ? 0 : .5 * Math.atan2(2 * state.ampX * state.ampY * Math.cos(delta), state.ampX ** 2 - state.ampY ** 2) / DEG;
  const chi = denominator < .0001 ? 0 : .5 * Math.asin(Math.max(-1, Math.min(1, 2 * state.ampX * state.ampY * Math.sin(delta) / denominator))) / DEG;
  return { type, psi, chi, isLinear, isCircular, isElliptical };
}

function brewsterModel() {
  const n1 = 1, n2 = brewsterMedia[state.brewsterMedium].n;
  const theta1 = state.brewsterAngle * DEG;
  const theta2 = Math.asin(Math.max(-1,Math.min(1,n1 / n2 * Math.sin(theta1))));
  const cos1 = Math.cos(theta1), cos2 = Math.cos(theta2);
  const rs = ((n1 * cos1 - n2 * cos2) / (n1 * cos1 + n2 * cos2)) ** 2;
  const rp = ((n2 * cos1 - n1 * cos2) / (n2 * cos1 + n1 * cos2)) ** 2;
  const thetaB = Math.atan(n2 / n1);
  return {
    n1, n2, name: brewsterMedia[state.brewsterMedium].name,
    theta1, theta2, thetaB, rs, rp,
    atBrewster: Math.abs(theta1 - thetaB) < .0009 && rp < 1e-6,
  };
}

// Bruton's visible-spectrum approximation, with the usual intensity roll-off at both ends.
function wavelengthToComponents(wl) {
  let r = 0, g = 0, b = 0;
  if (wl >= 380 && wl < 440) { r = -(wl - 440) / 60; b = 1; }
  else if (wl >= 440 && wl < 490) { g = (wl - 440) / 50; b = 1; }
  else if (wl >= 490 && wl < 510) { g = 1; b = -(wl - 510) / 20; }
  else if (wl >= 510 && wl < 580) { r = (wl - 510) / 70; g = 1; }
  else if (wl >= 580 && wl < 645) { r = 1; g = -(wl - 645) / 65; }
  else if (wl >= 645 && wl <= 700) r = 1;
  let alpha = 1;
  if (wl >= 380 && wl < 420) alpha = .3 + .7 * (wl - 380) / 40;
  else if (wl >= 645 && wl <= 700) alpha = .3 + .7 * (700 - wl) / 55;
  return [r * alpha, g * alpha, b * alpha];
}

function spectrumStyle(wl) {
  const rgb = wavelengthToComponents(wl), peak = Math.max(...rgb) || 1;
  return `rgb(${rgb.map(value => Math.round(value / peak * 255)).join(',')})`;
}

function specificRotation(wl) {
  for (let i = 0; i < sucroseRotation.length - 1; i++) {
    const [w0,a0] = sucroseRotation[i], [w1,a1] = sucroseRotation[i + 1];
    if (wl >= w0 && wl <= w1) return a0 + (a1 - a0) * (wl - w0) / (w1 - w0);
  }
  return wl < 400 ? sucroseRotation[0][1] : sucroseRotation[sucroseRotation.length - 1][1];
}

function sameAxis(a, b) {
  const difference = ((a - b) % 180 + 180) % 180;
  return difference < .5 || difference > 179.5;
}

// Polarizer, analyzer and every exit direction share one convention: θ from vertical,
// positive clockwise for an observer looking back toward the lamp (dextrorotatory sucrose).
function rotationModel() {
  const turn = wl => specificRotation(wl) * state.sugarConcentration * state.tubeLength;
  const transmission = wl => Math.cos((state.rotPolarizer + turn(wl) - state.rotAnalyzer) * DEG) ** 2;
  let r = 0, g = 0, b = 0, sum = 0;
  for (const sample of ROTATION_SAMPLES) {
    const t = transmission(sample.wl);
    r += sample.rgb[0] * t; g += sample.rgb[1] * t; b += sample.rgb[2] * t;
    sum += t;
  }
  const norm = 255 / (ROTATION_SAMPLES.length * .5);
  const color = [r,g,b].map(value => Math.min(255,Math.round(value * norm)));
  const sodium = turn(589), violet = turn(400), red = turn(700);
  return {
    turn, transmission, sodium, violet, red, spread: violet - red,
    brightness: sum / ROTATION_SAMPLES.length,
    color, colorStyle: `rgb(${color.join(',')})`,
    brightAngle: Math.round(((state.rotPolarizer + sodium) % 180 + 180) % 180),
    darkAngle: Math.round(((state.rotPolarizer + sodium + 90) % 180 + 180) % 180),
  };
}

function walkoffAngle(nO, nE, tilt) {
  const beta = tilt * DEG;
  const b = 1 / (nO * nO) - 1 / (nE * nE);
  const horizontal = Math.sin(beta) * Math.cos(beta) * b;
  const vertical = 1 / (nE * nE) + Math.cos(beta) ** 2 * b;
  return Math.atan2(Math.abs(horizontal), vertical);
}

const BASE_SEPARATION = 8 * Math.tan(walkoffAngle(1.658, 1.486, AXIS_TILT));

function opticsModel() {
  const { nO, nE, name } = wavelengths[state.wavelength];
  const beta = (state.axisAligned ? 0 : AXIS_TILT) * DEG;
  const phi = state.crystal * DEG;
  const axis = new THREE.Vector3(Math.sin(beta) * Math.cos(phi), Math.cos(beta), Math.sin(beta) * Math.sin(phi));
  const b = 1 / (nO * nO) - 1 / (nE * nE);
  const kd = Math.cos(beta);
  const sx = axis.x * kd * b;
  const sy = 1 / (nE * nE) + axis.y * kd * b;
  const sz = axis.z * kd * b;
  const walkoff = Math.atan2(Math.hypot(sx, sz), sy);
  const separation = state.thickness * Math.tan(walkoff);
  const sourcePhi = state.sourceAngle * DEG;
  const inputO = state.source === 'natural' ? .5 : Math.cos(sourcePhi) ** 2;
  const inputE = state.source === 'natural' ? .5 : Math.sin(sourcePhi) ** 2;
  const theta = state.angle * DEG;
  const o = state.analyzer ? inputO * Math.cos(theta) ** 2 : inputO;
  const e = state.analyzer ? inputE * Math.sin(theta) ** 2 : inputE;
  const gamma = Math.PI / 2 - beta;
  const effectiveE = 1 / Math.sqrt(Math.sin(beta) ** 2 / (nE * nE) + Math.cos(beta) ** 2 / (nO * nO));
  return { nO, nE, name, axis, sx, sy, sz, walkoff, separation, inputO, inputE, o, e, effectiveE, gamma };
}

function intensities() {
  const model = opticsModel();
  return [model.o, model.e];
}

function canvas(width, height) {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return element;
}

function texture(element) {
  const map = new THREE.CanvasTexture(element);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return map;
}

// Seeded paper, wood, and cloth surfaces are generated locally, with no image requests.
function materialTexture(kind) {
  const c = canvas(1024, 1024), ctx = c.getContext('2d');
  let seed = 731;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  ctx.fillStyle = kind === 'wood' ? '#cec3af' : kind === 'cloth' ? '#94a59c' : '#d5a427';
  ctx.fillRect(0, 0, 1024, 1024);
  if (kind === 'wood') {
    for (let i = 0; i < 2600; i++) {
      const y = random() * 1024, length = 80 + random() * 900, x = random() * 1024;
      ctx.strokeStyle = `rgba(${random() > .5 ? '83,65,40' : '255,250,230'},${.025 + random() * .13})`;
      ctx.lineWidth = .4 + random() * 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + length * .3, y - 2, x + length * .6, y + 2, x + length, y + random() * 4);
      ctx.stroke();
    }
    ctx.strokeStyle = '#65564025';
    ctx.lineWidth = 2;
    [12, 340, 682].forEach(y => { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y + 1); ctx.stroke(); });
  } else {
    for (let i = 0; i < 1024; i += 2) {
      ctx.strokeStyle = i % 4 ? '#fff1' : '#24322713';
      ctx.lineWidth = .6;
      ctx.beginPath();
      ctx.moveTo(i, 0); ctx.lineTo(i, 1024);
      ctx.moveTo(0, i); ctx.lineTo(1024, i);
      ctx.stroke();
    }
    for (let i = 0; i < 40000; i++) {
      ctx.fillStyle = random() > .5 ? '#fff2' : '#171b1715';
      ctx.fillRect(random() * 1024, random() * 1024, 1, 1);
    }
  }
  const map = texture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

function box(w, h, d, material, x, y, z, parent = book) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function plane(w, d, map, x, y, z, parent = book) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map, roughness: .94, side: THREE.DoubleSide }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function printedSurface(mesh) {
  const map = mesh.material.map;
  mesh.material.dispose();
  mesh.material = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, toneMapped: false });
  return mesh;
}

function line(points, color, parent, opacity = 1) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(...p)));
  const mesh = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
  parent.add(mesh);
  return mesh;
}

function drawText(ctx, text, x, y, size = 34, color = ink, weight = 400) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${serif}`;
  ctx.fillText(text, x, y);
}

function paragraph(ctx, text, x, y, maxWidth, size = 34, lineHeight = 58) {
  ctx.font = `400 ${size}px ${serif}`;
  ctx.fillStyle = ink;
  let row = '';
  // Keep decimal values and Latin units intact when wrapping Chinese printed copy.
  for (const ch of text.match(/\n|[A-Za-z0-9]+(?:\.[0-9]+)?|\s+|./gu)) {
    if (ch === '\n' || ctx.measureText(row + ch).width > maxWidth) {
      ctx.fillText(row, x, y);
      y += lineHeight;
      row = ch === '\n' ? '' : ch;
    } else row += ch;
  }
  if (row) ctx.fillText(row, x, y);
  return y + lineHeight;
}

function drawCrystalDiagram(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const a = [[-130,-35],[45,-75],[145,-5],[115,90],[-60,125],[-130,-35]];
  ctx.fillStyle = '#e4ece54a';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  a.forEach(([px,py],i) => i ? ctx.lineTo(px,py) : ctx.moveTo(px,py));
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-130,-35); ctx.lineTo(-30,35); ctx.lineTo(145,-5);
  ctx.moveTo(-30,35); ctx.lineTo(-60,125); ctx.stroke();
  ctx.setLineDash([4,5]);
  ctx.beginPath(); ctx.moveTo(45,-75); ctx.lineTo(15,18); ctx.lineTo(115,90); ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.moveTo(120-i*4,20+i*5); ctx.lineTo(112-i*4,65+i*5);
    ctx.strokeStyle = '#28303a30'; ctx.stroke();
  }
  ctx.restore();
}

function paperCanvas(side) {
  const c = canvas(1000, 1400), ctx = c.getContext('2d'), lesson = lessons[state.page];
  ctx.fillStyle = paper;
  ctx.fillRect(0,0,1000,1400);
  const gradient = ctx.createLinearGradient(0,0,1000,0);
  if (side === 'left') {
    gradient.addColorStop(0,'#b9a2780d'); gradient.addColorStop(.84,'#fff0'); gradient.addColorStop(1,'#4e3b204a');
  } else {
    gradient.addColorStop(0,'#4e3b2045'); gradient.addColorStop(.12,'#fff0'); gradient.addColorStop(1,'#b9a2780c');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,1000,1400);
  ctx.strokeStyle = '#96897470'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(80,94); ctx.lineTo(920,94); ctx.stroke();
  drawText(ctx,side === 'left' ? '光的实验手记' : lessonKind() === 'rotation' ? '偏振光学 · 旋光与色散' : lessonKind() === 'calcite' ? '偏振光学 · 晶体双折射' : '偏振光学 · 电磁波与偏振',80,70,23,'#69604f');
  ctx.textAlign = 'right';
  drawText(ctx,side === 'left' ? 'POLARCRAFT' : `CHAPTER / ${String(state.page+1).padStart(2,'0')}`,920,70,23,'#69604f');
  ctx.textAlign = 'left';
  if (side === 'left') {
    drawText(ctx,`第 ${String(state.page+1).padStart(2,'0')} 讲   /   ${String(lessons.length).padStart(2,'0')}`,115,170,26,red);
    drawText(ctx,lesson.title,115,281,75,ink,600);
    drawText(ctx,lesson.english,119,333,22,'#736653');
    paragraph(ctx,lesson.intro,120,430,770,38,66);
    ctx.strokeStyle = '#a8997b80'; ctx.beginPath(); ctx.moveTo(120,643); ctx.lineTo(260,643); ctx.stroke();
    drawText(ctx,lesson.heading,120,712,34,ink,600);
    paragraph(ctx,lesson.body,120,778,750,31,53);
    drawText(ctx,'动手探索',120,1040,30,red,600);
    paragraph(ctx,lesson.task,120,1098,750,30,53);
    drawText(ctx,lesson.note,120,1270,31,red);
  } else {
    const kind = lessonKind();
    drawText(ctx,kind === 'calcite' || kind === 'rotation' ? '实验装置与现象' : '物理图像与几何关系',100,177,26,red);
    drawText(ctx,lesson.figure,100,245,42,ink,600);
    drawText(ctx,lesson.instruction,100,299,25,'#706651');
    if (kind === 'calcite') {
      drawText(ctx,'o',135,1060,34,'#3c7186'); drawText(ctx,'寻常光',182,1060,28,ink);
      drawText(ctx,'e',560,1060,34,red); drawText(ctx,'非常光',607,1060,28,ink);
    } else if (kind === 'wave') {
      drawText(ctx,'E',135,1060,34,red); drawText(ctx,'电场矢量',182,1060,28,ink);
      drawText(ctx,'B',560,1060,34,'#3c7186'); drawText(ctx,'磁场矢量',607,1060,28,ink);
    } else if (kind === 'polarization') {
      drawText(ctx,'Eₓ',135,1060,34,'#3c7186'); drawText(ctx,'水平分量',205,1060,28,ink);
      drawText(ctx,'Eᵧ',560,1060,34,'#75814c'); drawText(ctx,'竖直分量',630,1060,28,ink);
    } else if (kind === 'rotation') {
      drawText(ctx,'θ₀',135,1060,34,ROTATION_POLARIZER_COLOR); drawText(ctx,'起偏透振方向',195,1060,28,ink);
      drawText(ctx,'θₐ',560,1060,34,ROTATION_ANALYZER_COLOR); drawText(ctx,'检偏透振方向',620,1060,28,ink);
    } else {
      drawText(ctx,'s',135,1060,34,'#3c7186'); drawText(ctx,'垂直入射面分量',182,1060,28,ink);
      drawText(ctx,'p',560,1060,34,red); drawText(ctx,'平行入射面分量',607,1060,28,ink);
    }
    paragraph(ctx,lesson.caption,100,1130,800,29,48);
    if (kind === 'wave') drawText(ctx,'c = λf = 2.998 × 10⁸ m/s',100,1235,31,red);
    else if (kind === 'polarization') drawText(ctx,'Eₓ = Aₓ cosτ     Eᵧ = Aᵧ cos(τ + δ)',100,1235,31,red);
    else if (kind === 'brewster') drawText(ctx,'tan θB = n₂ / n₁     θB + θ₂ = 90°',100,1235,31,red);
    else if (kind === 'rotation') drawText(ctx,'Φλ = [α]λ·c·L     I = I₀cos²(θ₀+Φλ−θₐ)',100,1235,31,red);
    else if (state.page === 5) drawText(ctx,'Iₒ = Iₒ,入 cos²θ     Iₑ = Iₑ,入 sin²θ',100,1235,31,red);
    else if (state.page === 6) drawText(ctx,'沿光轴传播：nₒ = nₑ(0°)，双像重合。',100,1235,29,red);
    else if (state.page === 4) drawText(ctx,'Δx = t · tan δ',100,1235,34,red);
    else drawText(ctx,'一块冰洲石，映出光的两条旅程。',100,1235,29,red);
  }
  ctx.textAlign = side === 'left' ? 'left' : 'right';
  drawText(ctx,String(state.page*2+(side === 'left' ? 4 : 5)),side === 'left' ? 80 : 920,1348,27,'#69604f');
  return c;
}

function coverCanvas() {
  const c = canvas(1000,1400), ctx = c.getContext('2d');
  ctx.fillStyle = '#d5a427'; ctx.fillRect(0,0,1000,1400);
  for (let i = 0; i < 1000; i += 3) {
    ctx.strokeStyle = '#66490b12'; ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,1400); ctx.stroke();
  }
  for (let i = 0; i < 1400; i += 3) {
    ctx.strokeStyle = '#ffec9917'; ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(1000,i); ctx.stroke();
  }
  ctx.strokeStyle = '#88641e'; ctx.lineWidth = 2; ctx.strokeRect(43,43,914,1314);
  ctx.strokeStyle = '#f8d875'; ctx.strokeRect(49,49,902,1302); ctx.strokeRect(59,59,882,1282);
  ctx.textAlign = 'center';
  drawText(ctx,'光 的 实 验 手 记',500,180,27,'#6d501e');
  drawText(ctx,'一束光的',500,325,90,'#74532a',600);
  drawText(ctx,'两种旅程',500,445,90,'#74532a',600);
  drawText(ctx,'A Little Book of Polarized Light',500,511,32,'#765929');
  ctx.fillStyle = '#f8f1dd'; ctx.fillRect(175,608,650,450);
  ctx.strokeStyle = '#8e6d2b'; ctx.strokeRect(165,598,670,470);
  ctx.strokeStyle = '#cbbd9f'; ctx.strokeRect(193,626,614,414);
  ctx.save(); ctx.translate(500,810); ctx.strokeStyle = '#a3472e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-245,55); ctx.lineTo(-75,20); ctx.lineTo(235,-25); ctx.moveTo(-75,20); ctx.lineTo(235,115); ctx.stroke(); ctx.restore();
  drawCrystalDiagram(ctx,500,800,1.35);
  drawText(ctx,'偏振 · 双折射 · 旋光色散',500,1172,36,'#74532a');
  drawText(ctx,'POLARCRAFT',500,1245,24,'#74532a');
  return c;
}

function makeCrystal() {
  const group = new THREE.Group();
  // Parallel top/bottom rhombic faces with a sheared side, closer to calcite cleavage than a cube.
  const vertices = new Float32Array([
    -1.50,0,-1.10, 1.20,0,-1.10, 1.95,0,.95, -.75,0,.95,
    -1.05,1.35,-.85, 1.65,1.35,-.85, 2.40,1.35,1.20, -.30,1.35,1.20,
  ]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(vertices,3));
  geometry.setIndex([
    0,2,1, 0,3,2, 4,5,6, 4,6,7,
    0,1,5, 0,5,4, 1,2,6, 1,6,5,
    2,3,7, 2,7,6, 3,0,4, 3,4,7,
  ]);
  geometry.computeVertexNormals();
  const body = new THREE.Mesh(geometry,new THREE.MeshPhysicalMaterial({
    color: '#d8e8e2', transparent: true, opacity: .27, roughness: .12,
    metalness: .03, clearcoat: 1, clearcoatRoughness: .16,
    ior: 1.658, side: THREE.DoubleSide, depthWrite: false,
  }));
  body.castShadow = false;
  group.add(body);
  group.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry),new THREE.LineBasicMaterial({ color: ink, transparent: true, opacity: .84 })));
  for (let i = 0; i < 13; i++) {
    const z = -.95 + i * .15;
    line([[1.65,.55,z],[1.46,.12,z+.12]],'#64736c',group,.23);
  }
  group.position.set(2.7,.34,.2);
  book.add(group);
  return group;
}

function makeAnalyzer() {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5,.035,8,80),new THREE.MeshStandardMaterial({ color: '#343b3a', roughness: .7, metalness: .2 }));
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.47,64),new THREE.MeshBasicMaterial({ color: '#657b7b', transparent: true, opacity: .15, side: THREE.DoubleSide, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2;
  group.add(disc);
  for (let x = -1.3; x <= 1.3; x += .17) {
    const z = Math.sqrt(1.42 ** 2 - x * x);
    line([[x,.01,-z],[x,.01,z]],'#51686b',group,.24);
  }
  for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18, inner = i % 9 === 0 ? 1.34 : 1.40;
    line([[Math.cos(a)*inner,.025,Math.sin(a)*inner],[Math.cos(a)*1.47,.025,Math.sin(a)*1.47]],'#333b3b',group,.7);
  }
  line([[-1.34,.035,0],[1.34,.035,0]],'#913e2c',group,.9);
  box(.09,.07,.85,new THREE.MeshStandardMaterial({ color: '#494b42', roughness: .8 }),0,0,1.85,group);
  group.position.set(2.7,2.25,.2);
  group.visible = false;
  book.add(group);
  return group;
}

function makeLabel(text, color) {
  const c = canvas(256,96), ctx = c.getContext('2d');
  ctx.font = `44px ${serif}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#faf5e9dc';
  ctx.fillRect(32,14,192,64);
  ctx.fillStyle = color;
  ctx.fillText(text,128,61);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture(c), transparent: true, depthTest: false, toneMapped: false }));
  sprite.scale.set(1.15,.43,1);
  sprite.renderOrder = 10;
  book.add(sprite);
  return sprite;
}

function makeAxisGuide() {
  const group = new THREE.Group();
  const axisLine = new THREE.Line(new THREE.BufferGeometry(),new THREE.LineDashedMaterial({ color: '#6d4935', dashSize: .12, gapSize: .09, transparent: true, opacity: .9 }));
  axisLine.name = 'axis-line';
  group.add(axisLine);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(.09,.28,12),new THREE.MeshBasicMaterial({ color: '#6d4935' }));
  arrow.name = 'axis-arrow';
  group.add(arrow);
  const label = makeLabel('光轴','#6d4935');
  book.remove(label);
  group.add(label);
  label.name = 'axis-label';
  book.add(group);
  return group;
}

function updateAxisGuide(model) {
  const center = new THREE.Vector3(2.7,.34 + .675 * state.thickness / 8,.2);
  const start = center.clone().addScaledVector(model.axis,-1.75);
  const end = center.clone().addScaledVector(model.axis,1.75);
  const axisLine = axisGuide.getObjectByName('axis-line');
  axisLine.geometry.dispose();
  axisLine.geometry = new THREE.BufferGeometry().setFromPoints([start,end]);
  axisLine.computeLineDistances();
  const arrow = axisGuide.getObjectByName('axis-arrow');
  arrow.position.copy(end);
  arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),model.axis);
  const label = axisGuide.getObjectByName('axis-label');
  label.position.copy(end).addScaledVector(model.axis,.3);
}

function dynamicDiagramLine(count, color, parent, opacity = 1) {
  const geometry = new THREE.BufferGeometry();
  const attribute = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  attribute.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', attribute);
  const mesh = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity, toneMapped: false }));
  mesh.frustumCulled = false;
  parent.add(mesh);
  return mesh;
}

function setDiagramPoints(mesh, count, pointAt) {
  const positions = mesh.geometry.attributes.position;
  for (let i = 0; i < count; i++) {
    const [x,y,z] = pointAt(i / (count - 1), i);
    positions.setXYZ(i,x,y,z);
  }
  positions.needsUpdate = true;
}

function foundationMaterial(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({
    color, transparent: opacity < 1, opacity, toneMapped: false,
    side: THREE.DoubleSide, depthWrite: opacity >= 1,
  });
}

// A real mesh stroke keeps the diagram legible at book scale; WebGL lines alone
// remain one pixel wide and made the old foundation scenes disappear into the paper.
function dynamicStroke(count, color, parent, radius = .02, opacity = 1) {
  const sides = 6;
  const geometry = new THREE.BufferGeometry();
  const attribute = new THREE.BufferAttribute(new Float32Array(count * sides * 3), 3);
  attribute.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', attribute);
  const indices = [];
  for (let i = 0; i < count - 1; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j, b = i * sides + (j + 1) % sides;
      const c = (i + 1) * sides + j, d = (i + 1) * sides + (j + 1) % sides;
      indices.push(a,c,b,b,c,d);
    }
  }
  geometry.setIndex(indices);
  const mesh = new THREE.Mesh(geometry,foundationMaterial(color,opacity));
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  mesh.userData.stroke = {
    count, sides, radius,
    points: Array.from({ length: count },() => new THREE.Vector3()),
  };
  parent.add(mesh);
  return mesh;
}

function setStrokePoints(mesh, pointAt) {
  const { count, sides, radius, points } = mesh.userData.stroke;
  for (let i = 0; i < count; i++) points[i].set(...pointAt(i / (count - 1)));
  const tangent = new THREE.Vector3(), normal = new THREE.Vector3(), binormal = new THREE.Vector3();
  const reference = new THREE.Vector3();
  const positions = mesh.geometry.attributes.position;
  for (let i = 0; i < count; i++) {
    tangent.subVectors(points[Math.min(i + 1,count - 1)],points[Math.max(0,i - 1)]);
    if (tangent.lengthSq() < 1e-8) tangent.set(1,0,0);
    else tangent.normalize();
    reference.set(0,0,Math.abs(tangent.z) < .9 ? 1 : 0);
    if (reference.lengthSq() === 0) reference.set(0,1,0);
    normal.crossVectors(tangent,reference).normalize();
    binormal.crossVectors(tangent,normal).normalize();
    for (let j = 0; j < sides; j++) {
      const angle = j / sides * Math.PI * 2;
      const nx = normal.x * Math.cos(angle) + binormal.x * Math.sin(angle);
      const ny = normal.y * Math.cos(angle) + binormal.y * Math.sin(angle);
      const nz = normal.z * Math.cos(angle) + binormal.z * Math.sin(angle);
      positions.setXYZ(i * sides + j,points[i].x + nx * radius,points[i].y + ny * radius,points[i].z + nz * radius);
    }
  }
  positions.needsUpdate = true;
}

function dynamicRibbon(count, color, parent, opacity) {
  const geometry = new THREE.BufferGeometry();
  const attribute = new THREE.BufferAttribute(new Float32Array(count * 2 * 3), 3);
  attribute.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', attribute);
  const indices = [];
  for (let i = 0; i < count - 1; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    indices.push(a,c,b,b,c,d);
  }
  geometry.setIndex(indices);
  const material = foundationMaterial(color,opacity);
  material.depthWrite = false;
  const mesh = new THREE.Mesh(geometry,material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  parent.add(mesh);
  return mesh;
}

function setRibbonPoints(mesh, count, edgeAt, baseAt) {
  const positions = mesh.geometry.attributes.position;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    positions.setXYZ(i * 2,...baseAt(u));
    positions.setXYZ(i * 2 + 1,...edgeAt(u));
  }
  positions.needsUpdate = true;
}

function dashedLine(points, color, parent, opacity = .5) {
  const mesh = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points.map(point => new THREE.Vector3(...point))),
    new THREE.LineDashedMaterial({ color, dashSize: .09, gapSize: .065, transparent: true, opacity, toneMapped: false }),
  );
  mesh.computeLineDistances();
  parent.add(mesh);
  return mesh;
}

function makeFoundationTag(text, color, parent, x, y, z, width = 1.25) {
  const c = canvas(512,128), ctx = c.getContext('2d');
  const map = texture(c);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, toneMapped: false }));
  sprite.position.set(x,y,z);
  sprite.scale.set(width,.32,1);
  sprite.renderOrder = 12;
  sprite.userData.setText = nextText => {
    if (sprite.userData.text === nextText) return;
    sprite.userData.text = nextText;
    ctx.clearRect(0,0,512,128);
    ctx.font = `500 58px ${serif}`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#faf5e9e8';
    ctx.strokeText(nextText,256,82,440);
    ctx.fillStyle = color;
    ctx.fillText(nextText,256,82,440);
    map.needsUpdate = true;
  };
  sprite.userData.setText(text);
  parent.add(sprite);
  return sprite;
}

function makeArrow(color, parent, opacity = .9) {
  const arrow = new THREE.ArrowHelper(new THREE.Vector3(0,1,0),new THREE.Vector3(),1,color,.1,.055);
  for (const material of [arrow.line.material,arrow.cone.material]) {
    material.transparent = true;
    material.opacity = opacity;
    material.toneMapped = false;
  }
  parent.add(arrow);
  return arrow;
}

function setArrow(arrow, origin, direction, length) {
  arrow.position.copy(origin);
  arrow.visible = length > .025;
  if (!arrow.visible) return;
  arrow.setDirection(direction);
  arrow.setLength(length,Math.min(.12,length * .38),Math.min(.065,length * .22));
}

function makeVectorSet(count, color, parent) {
  return Array.from({ length: count },() => makeArrow(color,parent,.76));
}

function makeFlowDots(parent, count = 5) {
  const coreGeometry = new THREE.SphereGeometry(.038,10,8);
  const haloGeometry = new THREE.SphereGeometry(.105,10,8);
  const coreMaterial = foundationMaterial(foundationColors.gold);
  const haloMaterial = foundationMaterial(foundationColors.gold,.12);
  haloMaterial.blending = THREE.AdditiveBlending;
  haloMaterial.depthWrite = false;
  return Array.from({ length: count },(_,i) => {
    const dot = new THREE.Group();
    dot.add(new THREE.Mesh(coreGeometry,coreMaterial),new THREE.Mesh(haloGeometry,haloMaterial));
    dot.userData.offset = i / count;
    parent.add(dot);
    return dot;
  });
}

function updateFlowDots(dots, startX, endX, y) {
  dots.forEach(dot => {
    const progress = (dot.userData.offset + waveClock * .17) % 1;
    dot.position.set(startX + (endX - startX) * progress,y,0);
  });
}

function makeOpticalRay(color, parent) {
  const group = new THREE.Group();
  const material = foundationMaterial(color,.92);
  const glowMaterial = foundationMaterial(color,.12);
  glowMaterial.blending = THREE.AdditiveBlending;
  glowMaterial.depthWrite = false;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,10),material);
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,10),glowMaterial);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(.065,.2,12),material);
  group.add(glow,core,arrow);
  parent.add(group);
  return { group, core, glow, arrow, material, glowMaterial };
}

function setOpticalRay(ray, start, end, intensity = 1) {
  setCylinder(ray.core,start,end,.018);
  setCylinder(ray.glow,start,end,.048);
  const direction = end.clone().sub(start).normalize();
  ray.arrow.position.copy(end);
  ray.arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);
  ray.material.opacity = .28 + .67 * intensity;
  ray.glowMaterial.opacity = .035 + .11 * intensity;
}

function makeDoubleArrow(color, parent) {
  const group = new THREE.Group();
  group.userData.forward = makeArrow(color,group,.95);
  group.userData.backward = makeArrow(color,group,.95);
  parent.add(group);
  return group;
}

function setDoubleArrow(group, center, direction, length = .19) {
  setArrow(group.userData.forward,center,direction,length);
  setArrow(group.userData.backward,center,direction.clone().negate(),length);
}

function makePropagationAxis(parent, endX) {
  dashedLine([[-2.18,FOUNDATION_Y,0],[endX,FOUNDATION_Y,0]],foundationColors.axis,parent,.62);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(.065,.22,12),foundationMaterial(foundationColors.axis));
  arrow.rotation.z = -Math.PI / 2;
  arrow.position.set(endX + .04,FOUNDATION_Y,0);
  parent.add(arrow);
}

function makeFoundation() {
  const group = new THREE.Group();
  group.position.set(2.7,.38,.12);
  book.add(group);

  waveScene = new THREE.Group();
  waveBLayer = new THREE.Group();
  polarizationScene = new THREE.Group();
  brewsterScene = new THREE.Group();
  rotationScene = new THREE.Group();
  waveScene.add(waveBLayer);
  group.add(waveScene,polarizationScene,brewsterScene,rotationScene);

  // Lesson 1: two translucent field curtains share one propagation axis.
  makePropagationAxis(waveScene,2.18);
  waveE = dynamicStroke(180,foundationColors.e,waveScene,.022);
  waveERibbon = dynamicRibbon(180,foundationColors.e,waveScene,.22);
  waveB = dynamicStroke(180,foundationColors.b,waveBLayer,.019);
  waveBRibbon = dynamicRibbon(180,foundationColors.b,waveBLayer,.19);
  waveEVectors = makeVectorSet(7,foundationColors.e,waveScene);
  waveBVectors = makeVectorSet(6,foundationColors.b,waveBLayer);
  waveFlow = makeFlowDots(waveScene,5);
  waveDimension = dynamicDiagramLine(2,foundationColors.axis,waveScene,.7);
  waveDimensionArrowA = new THREE.Mesh(new THREE.ConeGeometry(.035,.12,8),foundationMaterial(foundationColors.axis));
  waveDimensionArrowB = waveDimensionArrowA.clone();
  waveDimensionArrowA.rotation.z = Math.PI / 2;
  waveDimensionArrowB.rotation.z = -Math.PI / 2;
  waveScene.add(waveDimensionArrowA,waveDimensionArrowB);
  waveDimensionLabel = makeFoundationTag('λ',foundationColors.axis,waveScene,0,2.22,0,.72);
  makeFoundationTag('E  电场',foundationColors.e,waveScene,-1.7,1.88,0,1.18);
  makeFoundationTag('B  磁场',foundationColors.b,waveScene,-.95,1.0,1.0,1.18);
  makeFoundationTag('传播方向  k',foundationColors.axis,waveScene,1.46,.53,.12,1.5);
  line([[-2.05,FOUNDATION_Y,-.78],[-2.05,FOUNDATION_Y,.78]],foundationColors.b,waveBLayer,.25);
  line([[-2.05,.12,0],[-2.05,1.68,0]],foundationColors.e,waveScene,.25);

  // Lesson 2: rotate the whole optical diagram, not just the receiver, so the
  // receiving plane remains perpendicular to propagation and readable in 3D.
  polarizationScene.rotation.order = 'YXZ';
  polarizationScene.rotation.y = POLARIZATION_DEFAULT_Y;
  polarizationScene.scale.setScalar(.9);
  makePropagationAxis(polarizationScene,2.12);
  polarizationE = dynamicStroke(180,foundationColors.e,polarizationScene,.025);
  polarizationRibbon = dynamicRibbon(180,foundationColors.e,polarizationScene,.17);
  polarizationEx = dynamicStroke(180,foundationColors.x,polarizationScene,.012,.62);
  polarizationEy = dynamicStroke(180,foundationColors.y,polarizationScene,.012,.62);
  polarizationFlow = makeFlowDots(polarizationScene,4);
  makeFoundationTag('E',foundationColors.e,polarizationScene,-1.72,1.72,.1,.64);
  makeFoundationTag('Eₓ',foundationColors.x,polarizationScene,-1.7,.43,.98,.7);
  makeFoundationTag('Eᵧ',foundationColors.y,polarizationScene,-.82,1.7,.12,.7);

  polarizationReceiver = new THREE.Group();
  polarizationReceiver.position.set(POLARIZATION_RECEIVER_X,FOUNDATION_Y,0);
  polarizationScene.add(polarizationReceiver);
  const receiverDisc = new THREE.Mesh(new THREE.CircleGeometry(.98,72),foundationMaterial('#fffaf0',.16));
  receiverDisc.rotation.y = Math.PI / 2;
  receiverDisc.position.x = .035;
  receiverDisc.material.depthWrite = false;
  polarizationReceiver.add(receiverDisc);
  const receiverRing = new THREE.Mesh(new THREE.TorusGeometry(.98,.016,8,96),foundationMaterial(foundationColors.axis,.72));
  receiverRing.rotation.y = Math.PI / 2;
  polarizationReceiver.add(receiverRing);
  dashedLine([[0,-.84,0],[0,.84,0]],foundationColors.y,polarizationReceiver,.36);
  dashedLine([[0,0,-.84],[0,0,.84]],foundationColors.x,polarizationReceiver,.36);
  for (let i = 0; i < 24; i++) {
    const angle = i / 24 * Math.PI * 2;
    const inner = i % 6 === 0 ? .88 : .925;
    line([
      [0,Math.sin(angle) * inner,Math.cos(angle) * inner],
      [0,Math.sin(angle) * .98,Math.cos(angle) * .98],
    ],foundationColors.axis,polarizationReceiver,i % 6 === 0 ? .65 : .3);
  }
  line([[0,-.73,-.62],[0,-1.01,-.76]],foundationColors.axis,polarizationReceiver,.45);
  line([[0,-.73,.62],[0,-1.01,.76]],foundationColors.axis,polarizationReceiver,.45);
  polarizationEllipse = dynamicStroke(129,foundationColors.e,polarizationReceiver,.019);
  polarizationVector = makeArrow(foundationColors.e,polarizationReceiver,1);
  polarizationEndpoint = new THREE.Mesh(new THREE.SphereGeometry(.052,12,10),foundationMaterial(foundationColors.e));
  polarizationReceiver.add(polarizationEndpoint);
  polarizationStateLabel = makeFoundationTag('45° 线偏振',foundationColors.e,polarizationReceiver,0,1.28,0,1.62);

  // Lesson 3: a dielectric surface with three live ray paths and Fresnel markers.
  brewsterScene.rotation.order = 'YXZ';
  brewsterScene.rotation.y = BREWSTER_DEFAULT_Y;
  brewsterScene.scale.setScalar(.88);
  const slab = box(4.45,.6,2.15,new THREE.MeshPhysicalMaterial({
    color: '#8dbbc0', transparent: true, opacity: .2, roughness: .18,
    side: THREE.DoubleSide, depthWrite: false,
  }),0,BREWSTER_SURFACE_Y - .3,0,brewsterScene);
  const slabEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(slab.geometry),
    new THREE.LineBasicMaterial({ color: foundationColors.b, transparent: true, opacity: .42, toneMapped: false }),
  );
  slabEdges.position.copy(slab.position);
  brewsterScene.add(slabEdges);
  dashedLine([[0,-.05,0],[0,2.35,0]],foundationColors.axis,brewsterScene,.6);
  makeFoundationTag('法线',foundationColors.axis,brewsterScene,.16,2.24,0,.78);
  makeFoundationTag('空气  n₁ = 1',foundationColors.axis,brewsterScene,-1.35,1.03,.94,1.42);
  brewsterMediumLabel = makeFoundationTag('玻璃  n₂ = 1.50',foundationColors.b,brewsterScene,-.82,.12,1.13,1.65);
  brewsterStateLabel = makeFoundationTag('反射光包含 s 与 p 分量',foundationColors.e,brewsterScene,0,2.42,0,2.15);
  brewsterIncidentRay = makeOpticalRay(foundationColors.gold,brewsterScene);
  brewsterReflectedRay = makeOpticalRay(foundationColors.e,brewsterScene);
  brewsterRefractedRay = makeOpticalRay(foundationColors.b,brewsterScene);
  brewsterIncidentArc = dynamicDiagramLine(49,foundationColors.gold,brewsterScene,.9);
  brewsterRefractedArc = dynamicDiagramLine(49,foundationColors.b,brewsterScene,.9);
  brewsterRightAngle = dynamicDiagramLine(3,foundationColors.e,brewsterScene,1);
  brewsterIncidentLabel = makeFoundationTag('入射光',foundationColors.gold,brewsterScene,0,0,0,1.0);
  brewsterReflectedLabel = makeFoundationTag('反射光',foundationColors.e,brewsterScene,0,0,0,1.0);
  brewsterRefractedLabel = makeFoundationTag('折射光',foundationColors.b,brewsterScene,0,0,0,1.0);
  brewsterAngleLabel = makeFoundationTag('θ₁',foundationColors.axis,brewsterScene,0,0,0,.64);
  brewsterRefractionAngleLabel = makeFoundationTag('θ₂',foundationColors.axis,brewsterScene,0,0,0,.64);
  brewsterIncidentS = makeDoubleArrow(foundationColors.b,brewsterScene);
  brewsterIncidentP = makeDoubleArrow(foundationColors.e,brewsterScene);
  brewsterReflectedS = makeDoubleArrow(foundationColors.b,brewsterScene);
  brewsterReflectedP = makeDoubleArrow(foundationColors.e,brewsterScene);
  brewsterFlow = makeFlowDots(brewsterScene,9);
  brewsterFlow.forEach((dot,i) => {
    dot.userData.ray = ['incident','reflected','refracted'][i % 3];
    dot.userData.offset = Math.floor(i / 3) / 3;
  });
  makeRotationScene();
  return group;
}

function makeRotationTag(text, color, parent, x, y, z) {
  const tag = makeFoundationTag(text,color,parent,x,y,z,ROTATION_TAG_WIDTH);
  tag.scale.y = ROTATION_TAG_WIDTH / 4;
  return tag;
}

function makeRotationFilter(z, color, label) {
  const group = new THREE.Group();
  group.position.set(0,ROTATION_Y,z);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(ROTATION_FILTER_RADIUS,64),foundationMaterial('#fffaf0',.3));
  disc.material.depthWrite = false;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(ROTATION_FILTER_RADIUS,.02,8,96),foundationMaterial(color,.9));
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6, inner = i % 3 === 0 ? .41 : .45;
    line([
      [Math.sin(angle) * inner,Math.cos(angle) * inner,.004],
      [Math.sin(angle) * ROTATION_FILTER_RADIUS,Math.cos(angle) * ROTATION_FILTER_RADIUS,.004],
    ],foundationColors.axis,group,i % 3 === 0 ? .7 : .4);
  }
  const axis = new THREE.Group();
  axis.add(new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,ROTATION_FILTER_RADIUS * 1.8,10),foundationMaterial(color)));
  for (const sign of [-1,1]) {
    const tip = new THREE.Mesh(new THREE.SphereGeometry(.048,12,10),foundationMaterial(color));
    tip.position.y = sign * ROTATION_FILTER_RADIUS * .9;
    axis.add(tip);
  }
  axis.position.z = .01;
  group.add(disc,ring,axis);
  makeRotationTag(label,color,group,ROTATION_TAG_X,0,0);
  rotationScene.add(group);
  return axis;
}

function makeRotationScene() {
  const L = ROTATION_LAYOUT, R = ROTATION_TUBE_RADIUS;
  rotationScene.rotation.order = 'YXZ';
  rotationScene.rotation.y = ROTATION_DEFAULT_Y;
  rotationScene.scale.setScalar(ROTATION_SCALE);
  rotationScene.position.z = .08;
  dashedLine([[0,ROTATION_Y,L.lamp],[0,ROTATION_Y,L.screen + .35]],foundationColors.axis,rotationScene,.5);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.14,20,14),foundationMaterial('#f2cf6f'));
  const lampGlow = new THREE.Mesh(new THREE.SphereGeometry(.3,20,14),foundationMaterial(foundationColors.gold,.2));
  lampGlow.material.blending = THREE.AdditiveBlending;
  lampGlow.material.depthWrite = false;
  lamp.position.set(0,ROTATION_Y,L.lamp);
  lampGlow.position.copy(lamp.position);
  rotationScene.add(lampGlow,lamp);
  makeRotationTag('白光源',foundationColors.gold,rotationScene,-ROTATION_TAG_X,ROTATION_Y,L.lamp);

  rotationPolarizerAxis = makeRotationFilter(L.polarizer,ROTATION_POLARIZER_COLOR,'起偏器 θ₀');
  rotationAnalyzerAxis = makeRotationFilter(L.analyzer,ROTATION_ANALYZER_COLOR,'检偏器 θₐ');

  rotationTubeCanvas = canvas(64,256);
  rotationTubeMap = texture(rotationTubeCanvas);
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(R,R,L.tubeEnd - L.tubeStart,48,1,true),
    new THREE.MeshBasicMaterial({ map: rotationTubeMap, side: THREE.DoubleSide, toneMapped: false }),
  );
  tube.rotation.x = Math.PI / 2;
  tube.position.set(0,ROTATION_Y,(L.tubeStart + L.tubeEnd) / 2);
  rotationScene.add(tube);
  for (const z of [L.tubeStart,L.tubeEnd]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R,.016,8,72),foundationMaterial(ink,.75));
    rim.position.set(0,ROTATION_Y,z);
    rotationScene.add(rim);
  }
  const entrance = new THREE.Mesh(new THREE.CircleGeometry(R,48),foundationMaterial('#e8eee4',.45));
  entrance.position.set(0,ROTATION_Y,L.tubeStart);
  entrance.material.depthWrite = false;
  const exitFace = new THREE.Mesh(new THREE.CircleGeometry(R * .96,48),foundationMaterial('#20262d',.94));
  exitFace.position.set(0,ROTATION_Y,L.tubeEnd + .006);
  rotationScene.add(entrance,exitFace);
  rotationFan = ROTATION_WAVELENGTHS.map(wl => dynamicStroke(2,spectrumStyle(wl),rotationScene,.017));
  rotationTubeLabel = makeRotationTag('糖溶液',ROTATION_SUGAR_COLOR,rotationScene,-ROTATION_TAG_X,ROTATION_Y,(L.tubeStart + L.tubeEnd) / 2);
  makeRotationTag('出射偏振',foundationColors.axis,rotationScene,-ROTATION_TAG_X,ROTATION_Y,L.tubeEnd);

  rotationRays = ['white','polarized','rotated','output'].map(() => makeOpticalRay(foundationColors.gold,rotationScene));
  rotationInputPolarization = makeDoubleArrow(ROTATION_POLARIZER_COLOR,rotationScene);
  rotationOutputPolarization = makeDoubleArrow(ROTATION_ANALYZER_COLOR,rotationScene);

  const screen = new THREE.Group();
  screen.position.set(0,ROTATION_Y,L.screen);
  const backing = new THREE.Mesh(new THREE.CircleGeometry(.44,64),foundationMaterial('#20262d',.95));
  const frame = new THREE.Mesh(new THREE.TorusGeometry(.44,.02,8,96),foundationMaterial(ink,.85));
  rotationScreenGlow = new THREE.Mesh(new THREE.CircleGeometry(.4,64),foundationMaterial('#ffffff',.35));
  rotationScreenGlow.material.blending = THREE.AdditiveBlending;
  rotationScreenGlow.material.depthWrite = false;
  rotationScreenGlow.position.z = .008;
  rotationScreenSpot = new THREE.Mesh(new THREE.CircleGeometry(.29,64),foundationMaterial('#ffffff'));
  rotationScreenSpot.position.z = .014;
  screen.add(backing,frame,rotationScreenGlow,rotationScreenSpot);
  rotationScene.add(screen);
  rotationScreenLabel = makeRotationTag('观察屏',foundationColors.axis,rotationScene,-ROTATION_TAG_X,ROTATION_Y,L.screen);

  rotationFlow = makeFlowDots(rotationScene,7);
}

// The tube shows light scattered up toward a viewer directly above it: a dipole
// oscillating vertically sends nothing upward, so brightness ∝ sin²θ per wavelength.
function paintRotationTube(model) {
  const { width, height } = rotationTubeCanvas;
  const ctx = rotationTubeCanvas.getContext('2d');
  const image = ctx.createImageData(width,height);
  const norm = 1 / (ROTATION_SAMPLES.length * .55);
  const shades = Array.from({ length: width },(_,col) => {
    const u = (col + .5) / width;
    const facing = Math.sqrt(Math.max(0,-Math.cos(u * Math.PI * 2)));
    return { shade: .36 + .64 * facing, gloss: .3 * Math.exp(-(((u - .43) / .03) ** 2)) };
  });
  for (let row = 0; row < height; row++) {
    const frac = 1 - (row + .5) / height;
    let r = 0, g = 0, b = 0;
    for (const sample of ROTATION_SAMPLES) {
      const seen = Math.sin((state.rotPolarizer + model.turn(sample.wl) * frac) * DEG) ** 2;
      r += sample.rgb[0] * seen; g += sample.rgb[1] * seen; b += sample.rgb[2] * seen;
    }
    const base = [r,g,b].map(value => Math.min(1,value * norm));
    for (let col = 0; col < width; col++) {
      const { shade, gloss } = shades[col], i = (row * width + col) * 4;
      image.data[i] = Math.min(255,255 * (base[0] * shade + gloss));
      image.data[i + 1] = Math.min(255,255 * (base[1] * shade + gloss));
      image.data[i + 2] = Math.min(255,255 * (base[2] * shade + gloss));
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image,0,0);
  rotationTubeMap.needsUpdate = true;
}

function polarizationDirection(angle) {
  return new THREE.Vector3(Math.sin(angle * DEG),Math.cos(angle * DEG),0);
}

function updateRotationGeometry() {
  const model = rotationModel(), L = ROTATION_LAYOUT;
  const tubeKey = `${state.rotPolarizer}|${state.sugarConcentration}|${state.tubeLength}`;
  if (rotationTubeKey !== tubeKey) {
    paintRotationTube(model);
    rotationTubeKey = tubeKey;
  }
  rotationPolarizerAxis.rotation.z = -state.rotPolarizer * DEG;
  rotationAnalyzerAxis.rotation.z = -state.rotAnalyzer * DEG;
  const fanRadius = ROTATION_TUBE_RADIUS * .8;
  ROTATION_WAVELENGTHS.forEach((wl,i) => {
    const direction = polarizationDirection(state.rotPolarizer + model.turn(wl));
    setStrokePoints(rotationFan[i],u => {
      const s = (u * 2 - 1) * fanRadius;
      return [direction.x * s,ROTATION_Y + direction.y * s,L.tubeEnd + .02 + i * .002];
    });
  });
  const at = z => new THREE.Vector3(0,ROTATION_Y,z);
  const [white,polarized,rotated,output] = rotationRays;
  setOpticalRay(white,at(L.lamp + .18),at(L.polarizer - .04),1);
  setOpticalRay(polarized,at(L.polarizer + .04),at(L.tubeStart - .03),.5);
  setOpticalRay(rotated,at(L.tubeEnd + .04),at(L.analyzer - .04),.5);
  setOpticalRay(output,at(L.analyzer + .04),at(L.screen - .05),model.brightness);
  const rayColor = `rgb(${model.color.map(value => Math.round(value * .78)).join(',')})`;
  output.material.color.setStyle(rayColor);
  output.glowMaterial.color.setStyle(rayColor);
  output.group.visible = model.brightness > .01;
  setDoubleArrow(rotationInputPolarization,at((L.polarizer + L.tubeStart) / 2),polarizationDirection(state.rotPolarizer),.2);
  setDoubleArrow(rotationOutputPolarization,at((L.analyzer + L.screen) / 2),polarizationDirection(state.rotAnalyzer),.2);
  rotationOutputPolarization.visible = model.brightness > .01;
  rotationScreenSpot.material.color.setStyle(model.colorStyle);
  rotationScreenGlow.material.color.setStyle(model.colorStyle);
  rotationScreenGlow.material.opacity = .45 * model.brightness;
  rotationTubeLabel.userData.setText(`糖溶液 L = ${state.tubeLength.toFixed(1)} dm`);
  rotationScreenLabel.userData.setText(`屏上亮度 ${Math.round(model.brightness * 100)}%`);
  rotationFlow.forEach(dot => {
    const progress = (dot.userData.offset + waveClock * .14) % 1;
    const z = L.lamp + (L.screen - L.lamp) * progress;
    dot.position.set(0,ROTATION_Y,z);
    dot.visible = z < L.analyzer || model.brightness > .02;
  });
}
function updateFoundationGeometry() {
  if (!foundation || lessonKind() === 'calcite') return;
  if (lessonKind() === 'wave') {
    const amplitude = state.waveAmplitude / 50 * .64;
    const cycles = 2.35 * 550 / state.waveLength;
    const phase = waveClock * 1.45;
    const startX = -2.05, length = 4.1;
    const pointAt = (u, magnetic = false) => {
      const angle = Math.PI * 2 * cycles * u - phase;
      const displacement = amplitude * Math.sin(angle) * (magnetic ? .78 : 1);
      return magnetic
        ? [startX + length * u,FOUNDATION_Y,displacement]
        : [startX + length * u,FOUNDATION_Y + displacement,0];
    };
    const baseAt = u => [startX + length * u,FOUNDATION_Y,0];
    setStrokePoints(waveE,u => pointAt(u));
    setRibbonPoints(waveERibbon,180,u => pointAt(u),baseAt);
    setStrokePoints(waveB,u => pointAt(u,true));
    setRibbonPoints(waveBRibbon,180,u => pointAt(u,true),baseAt);
    waveEVectors.forEach((arrow,i) => {
      const u = (i + 1) / (waveEVectors.length + 1);
      const point = pointAt(u);
      const displacement = point[1] - FOUNDATION_Y;
      setArrow(arrow,new THREE.Vector3(point[0],FOUNDATION_Y,0),new THREE.Vector3(0,Math.sign(displacement) || 1,0),Math.abs(displacement));
    });
    waveBVectors.forEach((arrow,i) => {
      const u = (i + .65) / (waveBVectors.length + .3);
      const point = pointAt(u,true);
      setArrow(arrow,new THREE.Vector3(point[0],FOUNDATION_Y,0),new THREE.Vector3(0,0,Math.sign(point[2]) || 1),Math.abs(point[2]));
    });
    const span = length / cycles, center = -.12;
    setDiagramPoints(waveDimension,2,u => [center + (u - .5) * span,2.04,0]);
    waveDimensionArrowA.position.set(center - span / 2,2.04,0);
    waveDimensionArrowB.position.set(center + span / 2,2.04,0);
    waveDimensionLabel.position.x = center;
    waveBLayer.visible = state.showB;
    waveB.visible = state.showB;
    updateFlowDots(waveFlow,-2.12,2.12,FOUNDATION_Y);
    waveScene.userData.wavelengthSpan = span;
    return;
  }
  if (lessonKind() === 'brewster') {
    updateBrewsterGeometry();
    return;
  }
  if (lessonKind() === 'rotation') {
    updateRotationGeometry();
    return;
  }
  const delta = state.phaseDiff * DEG;
  const phase = waveClock * 1.75;
  const exAt = tau => state.ampX * .76 * Math.cos(tau);
  const eyAt = tau => state.ampY * .76 * Math.cos(tau + delta);
  const startX = -2.05, endX = POLARIZATION_RECEIVER_X;
  const mainAt = u => {
    const tau = Math.PI * 4 * u - phase;
    return [startX + (endX - startX) * u,FOUNDATION_Y + eyAt(tau),exAt(tau)];
  };
  const baseAt = u => [startX + (endX - startX) * u,FOUNDATION_Y,0];
  setStrokePoints(polarizationE,mainAt);
  setRibbonPoints(polarizationRibbon,180,mainAt,baseAt);
  setStrokePoints(polarizationEx,u => {
    const tau = Math.PI * 4 * u - phase;
    return [startX + (endX - startX) * u,FOUNDATION_Y,exAt(tau)];
  });
  setStrokePoints(polarizationEy,u => {
    const tau = Math.PI * 4 * u - phase;
    return [startX + (endX - startX) * u,FOUNDATION_Y + eyAt(tau),0];
  });
  setStrokePoints(polarizationEllipse,u => {
    const tau = Math.PI * 2 * u;
    return [-.025,eyAt(tau),exAt(tau)];
  });
  const receiverTau = Math.PI * 4 - phase;
  const x = exAt(receiverTau), y = eyAt(receiverTau);
  const length = Math.hypot(x,y);
  const hasField = state.ampX >= .05 || state.ampY >= .05;
  polarizationE.visible = hasField;
  polarizationRibbon.visible = hasField;
  polarizationEx.visible = state.ampX >= .05;
  polarizationEy.visible = state.ampY >= .05;
  polarizationEllipse.visible = hasField;
  polarizationEndpoint.visible = hasField;
  polarizationFlow.forEach(dot => { dot.visible = hasField; });
  setArrow(polarizationVector,new THREE.Vector3(-.065,0,0),new THREE.Vector3(0,y,x).normalize(),length);
  polarizationEndpoint.position.set(-.065,y,x);
  updateFlowDots(polarizationFlow,startX,endX,FOUNDATION_Y);
}

function updateBrewsterGeometry() {
  const model = brewsterModel();
  const origin = new THREE.Vector3(0,BREWSTER_SURFACE_Y,0);
  const rayLength = 1.65, refractedLength = .58;
  const sin1 = Math.sin(model.theta1), cos1 = Math.cos(model.theta1);
  const sin2 = Math.sin(model.theta2), cos2 = Math.cos(model.theta2);
  const incidentStart = new THREE.Vector3(-rayLength * sin1,BREWSTER_SURFACE_Y + rayLength * cos1,0);
  const reflectedEnd = new THREE.Vector3(rayLength * sin1,BREWSTER_SURFACE_Y + rayLength * cos1,0);
  const refractedEnd = new THREE.Vector3(refractedLength * sin2,BREWSTER_SURFACE_Y - refractedLength * cos2,0);
  const naturalReflection = (model.rs + model.rp) / 2;
  setOpticalRay(brewsterIncidentRay,incidentStart,origin,1);
  setOpticalRay(brewsterReflectedRay,origin,reflectedEnd,Math.sqrt(naturalReflection));
  setOpticalRay(brewsterRefractedRay,origin,refractedEnd,Math.sqrt(1 - naturalReflection));
  const hasTransmission = 1 - naturalReflection > 1e-10;
  brewsterRefractedRay.group.visible = hasTransmission;
  brewsterRefractedLabel.visible = hasTransmission;

  brewsterIncidentLabel.position.copy(incidentStart).add(new THREE.Vector3(-.18,.17,0));
  brewsterReflectedLabel.position.copy(reflectedEnd).add(new THREE.Vector3(.18,.17,0));
  brewsterRefractedLabel.position.copy(refractedEnd).add(new THREE.Vector3(.32,-.04,0));
  setDiagramPoints(brewsterIncidentArc,49,u => {
    const angle = model.theta1 * u;
    return [-Math.sin(angle) * .44,BREWSTER_SURFACE_Y + Math.cos(angle) * .44,0];
  });
  setDiagramPoints(brewsterRefractedArc,49,u => {
    const angle = model.theta2 * u;
    return [Math.sin(angle) * .36,BREWSTER_SURFACE_Y - Math.cos(angle) * .36,0];
  });
  brewsterIncidentArc.visible = model.theta1 > .02;
  brewsterRefractedArc.visible = model.theta2 > .02;
  brewsterAngleLabel.visible = model.theta1 > .02;
  brewsterRefractionAngleLabel.visible = model.theta2 > .02;
  brewsterAngleLabel.position.set(-Math.sin(model.theta1 / 2) * .66,BREWSTER_SURFACE_Y + Math.cos(model.theta1 / 2) * .66,0);
  brewsterRefractionAngleLabel.position.set(Math.sin(model.theta2 / 2) * .56,BREWSTER_SURFACE_Y - Math.cos(model.theta2 / 2) * .56,0);

  const reflectedDirection = reflectedEnd.clone().sub(origin).normalize();
  const refractedDirection = refractedEnd.clone().sub(origin).normalize();
  const rightA = origin.clone().addScaledVector(reflectedDirection,.22);
  const rightB = rightA.clone().addScaledVector(refractedDirection,.22);
  const rightC = origin.clone().addScaledVector(refractedDirection,.22);
  setDiagramPoints(brewsterRightAngle,3,u => {
    const point = u === 0 ? rightA : u === .5 ? rightB : rightC;
    return point.toArray();
  });
  brewsterRightAngle.visible = model.atBrewster;

  const zAxis = new THREE.Vector3(0,0,1);
  const incidentCenter = new THREE.Vector3().lerpVectors(incidentStart,origin,.52);
  const reflectedCenter = new THREE.Vector3().lerpVectors(origin,reflectedEnd,.56);
  const incidentDirection = origin.clone().sub(incidentStart).normalize();
  const incidentP = new THREE.Vector3(-incidentDirection.y,incidentDirection.x,0).normalize();
  const reflectedP = new THREE.Vector3(-reflectedDirection.y,reflectedDirection.x,0).normalize();
  setDoubleArrow(brewsterIncidentS,incidentCenter,zAxis,.18);
  setDoubleArrow(brewsterIncidentP,incidentCenter,incidentP,.2);
  setDoubleArrow(brewsterReflectedS,reflectedCenter,zAxis,.18);
  setDoubleArrow(brewsterReflectedP,reflectedCenter,reflectedP,.2);
  brewsterReflectedS.visible = model.rs > .00001;
  brewsterReflectedP.visible = !model.atBrewster;
  brewsterStateLabel.userData.setText(model.atBrewster ? 'θ₁ = θB，p 分量不反射' : '反射光包含 s 与 p 分量');
  brewsterMediumLabel.userData.setText(`${model.name}  n₂ = ${model.n2.toFixed(2)}`);

  const paths = {
    incident: [incidentStart,origin],
    reflected: [origin,reflectedEnd],
    refracted: [origin,refractedEnd],
  };
  brewsterFlow.forEach(dot => {
    const path = paths[dot.userData.ray];
    const progress = (dot.userData.offset + waveClock * .2) % 1;
    dot.position.lerpVectors(path[0],path[1],progress);
    dot.visible = dot.userData.ray === 'refracted' ? hasTransmission : dot.userData.ray !== 'reflected' || naturalReflection > .00001;
  });
  brewsterScene.userData.perpendicular = Math.abs(reflectedDirection.dot(refractedDirection)) < 1e-6;
}

function makeBeam(color) {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .85, depthWrite: false, toneMapped: false });
  const glowMaterial = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .12, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const geometry = new THREE.CylinderGeometry(1,1,1,8);
  for (let i = 0; i < 2; i++) {
    const glow = new THREE.Mesh(geometry,glowMaterial);
    glow.name = `glow-${i}`;
    group.add(glow);
    const core = new THREE.Mesh(geometry,material);
    core.name = `core-${i}`;
    group.add(core);
  }
  group.userData.material = material;
  group.userData.glowMaterial = glowMaterial;
  book.add(group);
  return group;
}

function setCylinder(mesh, a, b, radius) {
  const direction = b.clone().sub(a);
  mesh.position.copy(a).add(b).multiplyScalar(.5);
  mesh.scale.set(radius,direction.length(),radius);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
}

function updateBeam(group, points, intensity) {
  const opacity = Math.min(1,intensity * 2);
  group.userData.material.opacity = .18 + .74 * opacity;
  group.userData.glowMaterial.opacity = .04 + .14 * opacity;
  for (let i = 0; i < 2; i++) {
    setCylinder(group.getObjectByName(`core-${i}`),points[i],points[i+1],.014);
    setCylinder(group.getObjectByName(`glow-${i}`),points[i],points[i+1],.047);
  }
}

function drawWord(model) {
  const ctx = wordCanvas.getContext('2d');
  ctx.fillStyle = paper; ctx.fillRect(0,0,1000,800);
  ctx.fillStyle = '#fff9eb'; ctx.fillRect(60,95,880,650);
  ctx.strokeStyle = '#a8997a'; ctx.lineWidth = 2; ctx.strokeRect(75,110,850,620);
  ctx.textAlign = 'center';
  const a = state.crystal * DEG;
  const offset = Math.min(220,145 * model.separation / BASE_SEPARATION);
  const ex = 430 + offset * Math.cos(a), ey = 430 + offset * Math.sin(a);
  ctx.font = `140px ${serif}`;
  if (offset < .5) {
    ctx.globalAlpha = Math.min(1,2 * (model.o + model.e));
    ctx.fillStyle = ink;
    ctx.fillText('光',430,430);
  } else {
    if (model.o > .001) {
      ctx.globalAlpha = Math.min(1,model.o * 2);
      ctx.fillStyle = '#304653'; ctx.fillText('光',430,430);
    }
    if (model.e > .001) {
      ctx.globalAlpha = Math.min(1,model.e * 2);
      ctx.fillStyle = '#55463b'; ctx.fillText('光',ex,ey);
    }
  }
  ctx.globalAlpha = 1;
  ctx.font = `25px ${serif}`;
  ctx.fillStyle = '#326f86'; ctx.fillText('o',375,495);
  if (offset >= .5) { ctx.fillStyle = '#a3442e'; ctx.fillText('e',ex + 48,ey + 65); }
  if (offset > 35) {
    ctx.strokeStyle = '#8e816b88'; ctx.lineWidth = 1.5; ctx.setLineDash([5,6]);
    ctx.beginPath(); ctx.moveTo(430,555); ctx.lineTo(430 + (ex - 430),555 + (ey - 430)); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.font = `22px ${serif}`;
  ctx.fillStyle = '#6e624f';
  const caption = offset < .5 ? '沿光轴传播 · 双像重合' : `平行晶面近轴模型 · Δx ≈ ${model.separation.toFixed(2)} mm`;
  ctx.fillText(caption,500,665);
  wordTexture.needsUpdate = true;
}

function updateTasks(model) {
  if (state.open) {
    for (const task of tasks[state.page]) {
      if (task.test(model)) state.completed.add(task.id);
    }
  }
  const current = tasks[state.page];
  $('tasks').innerHTML = current.map(task => `<li class="${state.completed.has(task.id) ? 'done' : ''}">${task.text}</li>`).join('');
  const complete = current.filter(task => state.completed.has(task.id)).length;
  $('task-progress').textContent = `${complete} / ${current.length}`;
}

function updateFoundationControls() {
  const kind = lessonKind();
  if (kind === 'wave') {
    $('wave-length').value = state.waveLength;
    $('wave-amplitude').value = state.waveAmplitude;
    $('wave-length-value').textContent = `${state.waveLength} nm`;
    $('wave-amplitude-value').textContent = state.waveAmplitude;
    $('show-b').checked = state.showB;
    $('wave-frequency').textContent = `${(2.998e8 / (state.waveLength * 1e-9) / 1e14).toFixed(2)} × 10¹⁴ Hz`;
    updateTasks(null);
    $('observation').textContent = observationText(null);
    updateTranscript(null);
    return;
  }
  if (kind === 'brewster') {
    const model = brewsterModel();
    $('brewster-medium').value = state.brewsterMedium;
    $('brewster-angle').value = state.brewsterAngle;
    $('brewster-angle-value').textContent = `${state.brewsterAngle.toFixed(1)}°`;
    $('brewster-theta-b').textContent = `${(model.thetaB / DEG).toFixed(1)}°`;
    $('brewster-theta-2').textContent = `${(model.theta2 / DEG).toFixed(1)}°`;
    $('brewster-rp').textContent = `${(model.rp * 100).toFixed(2)}%`;
    $('brewster-rs').textContent = `${(model.rs * 100).toFixed(2)}%`;
    $('brewster-set').setAttribute('aria-pressed',String(model.atBrewster));
    document.querySelectorAll('[data-brewster-angle]').forEach(button => {
      button.setAttribute('aria-pressed',String(Number(button.dataset.brewsterAngle) === state.brewsterAngle));
    });
    updateTasks(null);
    $('observation').textContent = observationText(null);
    updateTranscript(null);
    return;
  }
  if (kind === 'rotation') {
    updateRotationControls();
    updateTasks(null);
    $('observation').textContent = observationText(null);
    updateTranscript(null);
    return;
  }
  const info = polarizationInfo();
  if (polarizationStateLabel) polarizationStateLabel.userData.setText(info.type);
  $('phase-diff').value = state.phaseDiff;
  $('amp-x').value = state.ampX;
  $('amp-y').value = state.ampY;
  $('phase-diff-value').textContent = `${state.phaseDiff}°`;
  $('amp-x-value').textContent = state.ampX.toFixed(1);
  $('amp-y-value').textContent = state.ampY.toFixed(1);
  $('polarization-state').textContent = info.type;
  $('ellipse-psi').textContent = `${info.psi.toFixed(1)}°`;
  $('ellipse-chi').textContent = `${info.chi.toFixed(1)}°`;
  document.querySelectorAll('[data-polarization]').forEach(button => {
    const preset = polarizationPresets[button.dataset.polarization];
    const active = preset.phase === state.phaseDiff && Math.abs(preset.x - state.ampX) < .001 && Math.abs(preset.y - state.ampY) < .001;
    button.setAttribute('aria-pressed',String(active));
  });
  updateTasks(null);
  $('observation').textContent = observationText(null);
  updateTranscript(null);
}

function updateRotationControls() {
  const model = rotationModel();
  $('rot-polarizer').value = state.rotPolarizer;
  $('rot-analyzer').value = state.rotAnalyzer;
  $('sugar-concentration').value = state.sugarConcentration;
  $('tube-length').value = state.tubeLength;
  $('rot-polarizer-value').textContent = `${state.rotPolarizer}°`;
  $('rot-analyzer-value').textContent = `${state.rotAnalyzer}°`;
  $('sugar-concentration-value').textContent = `${state.sugarConcentration.toFixed(2)} g/mL`;
  $('tube-length-value').textContent = `${state.tubeLength.toFixed(1)} dm`;
  $('rot-sodium').textContent = `${model.sodium.toFixed(1)}°`;
  $('rot-violet').textContent = `${model.violet.toFixed(1)}°`;
  $('rot-spread').textContent = `${model.spread.toFixed(1)}°`;
  $('rot-brightness').textContent = `${Math.round(model.brightness * 100)}%`;
  const chart = $('rotation-spectrum');
  if (!chart.children.length) {
    chart.innerHTML = ROTATION_WAVELENGTHS.map(wl =>
      `<div class="spectrum-bar"><i><span style="background:${spectrumStyle(wl)}"></span></i><small>${wl}</small></div>`).join('');
  }
  const readings = ROTATION_WAVELENGTHS.map((wl,i) => {
    const t = model.transmission(wl);
    chart.children[i].querySelector('span').style.transform = `scaleY(${t})`;
    return `${wl} nm ${Math.round(t * 100)}%`;
  });
  chart.setAttribute('aria-label',`各波长透过率：${readings.join('，')}`);
  document.querySelectorAll('[data-rotation-preset]').forEach(button => {
    const target = button.dataset.rotationPreset === 'bright' ? model.brightAngle : model.darkAngle;
    button.setAttribute('aria-pressed',String(sameAxis(state.rotAnalyzer,target)));
  });
}

function observationText(model) {
  if (lessonKind() === 'wave') {
    if (!state.showB) return '当前仅显示电场 E；重新勾选磁场 B，可观察它与电场和传播方向的正交关系。';
    return `当前 λ = ${state.waveLength} nm，f = ${(2.998e8 / (state.waveLength * 1e-9) / 1e14).toFixed(2)} × 10¹⁴ Hz；电场 E 与磁场 B 同相传播。`;
  }
  if (lessonKind() === 'polarization') {
    const info = polarizationInfo();
    return `当前合成态为${info.type}：δ = ${state.phaseDiff}°，Aₓ = ${state.ampX.toFixed(1)}，Aᵧ = ${state.ampY.toFixed(1)}。`;
  }
  if (lessonKind() === 'rotation') {
    const model = rotationModel(), sodium = model.transmission(589);
    if (state.sugarConcentration === 0) return '糖液浓度为零：偏振面不发生旋转，各波长光均按 cos²(θ₀ − θₐ) 同步透射。';
    if (sodium > .995) return `检偏器已对准钠黄光出射方向（θₐ = ${state.rotAnalyzer}°），589 nm 完全透射，其余波长因转角不同仅部分通过。`;
    if (sodium < .005) return `钠黄光（589 nm）已被正交消光；但紫光比红光多转 ${model.spread.toFixed(1)}°，其余波长仍能透射并在屏上显色。`;
    return `钠黄光旋过 ${model.sodium.toFixed(1)}°，紫光比红光多转 ${model.spread.toFixed(1)}°；观察屏总亮度约为 ${Math.round(model.brightness * 100)}%。`;
  }
  if (lessonKind() === 'brewster') {
    const model = brewsterModel();
    if (model.atBrewster) return `θ₁ = θB = ${(model.thetaB / DEG).toFixed(1)}°：反射光与折射光恰好垂直，Rₚ = 0，反射光为纯 s 线偏振光。`;
    return `当前 Rₚ = ${(model.rp * 100).toFixed(2)}%，Rₛ = ${(model.rs * 100).toFixed(2)}%；当前介质的布儒斯特角 θB = ${(model.thetaB / DEG).toFixed(1)}°。`;
  }
  if (state.axisAligned) return '沿晶体光轴传播：o 光与 e 光波速相等（δ = 0°），双像完全重合。';
  if (state.analyzer && model.e < .005 && model.o > .005) return '检偏片与 e 光偏振方向正交：e 像被消去，屏上只留 o 像。';
  if (state.analyzer && model.o < .005 && model.e > .005) return '检偏片与 o 光偏振方向正交：o 像被消去，屏上只留 e 像。';
  if (state.analyzer && Math.abs(model.o - model.e) < .006) return `两像当前亮度相等，各占总入射光强的 ${Math.round(model.o * 100)}%。`;
  if (state.source === 'linear' && !state.analyzer) return `线偏振光入射：穿出晶体后 o 光占 ${Math.round(model.inputO * 100)}%，e 光占 ${Math.round(model.inputE * 100)}%。`;
  return `e 像随晶体旋转绕 o 像移动；当前厚度下，双像间距 Δx ≈ ${model.separation.toFixed(2)} mm。`;
}

function updateExperiment() {
  const kind = lessonKind();
  if (kind !== 'calcite') foundationDirty = true;
  $('calcite-controls').hidden = kind !== 'calcite';
  $('wave-controls').hidden = kind !== 'wave';
  $('polarization-controls').hidden = kind !== 'polarization';
  $('brewster-controls').hidden = kind !== 'brewster';
  $('rotation-controls').hidden = kind !== 'rotation';
  $('experiment-title').textContent = kind === 'wave' ? '观察电磁波' : kind === 'polarization' ? '合成偏振态' : kind === 'brewster' ? '探索布儒斯特角' : kind === 'rotation' ? '量糖计与旋光实验' : '双折射交互实验';
  if (kind !== 'calcite') {
    updateFoundationControls();
    return;
  }
  updateCalciteExperiment();
}

function updateCalciteExperiment() {
  const model = opticsModel();
  $('crystal-value').textContent = `${state.crystal}°`;
  $('analyzer-value').textContent = `${state.angle}°`;
  $('source-value').textContent = `${state.sourceAngle}°`;
  $('thickness-value').textContent = `${state.thickness} mm`;
  $('o-value').textContent = `${Math.round(model.o * 100)}%`;
  $('e-value').textContent = `${Math.round(model.e * 100)}%`;
  $('o-bar').style.transform = `scaleX(${model.o})`;
  $('e-bar').style.transform = `scaleX(${model.e})`;
  $('analyzer-control').hidden = !state.analyzer;
  $('source-control').hidden = state.source !== 'linear';
  $('crystal-angle').value = state.crystal;
  $('analyzer-angle').value = state.angle;
  $('source-angle').value = state.sourceAngle;
  $('thickness').value = state.thickness;
  $('wavelength').value = state.wavelength;
  $('source').value = state.source;
  $('analyzer').checked = state.analyzer;
  $('show-rays').checked = state.showRays;
  $('show-axis').checked = state.showAxis;
  $('axis-mode').setAttribute('aria-pressed',String(state.axisAligned));
  $('axis-mode').innerHTML = state.axisAligned ? '恢复普通方向 <span>重新产生双像</span>' : '沿光轴观察 <span>双像重合</span>';
  document.querySelectorAll('[data-angle]').forEach(button => button.setAttribute('aria-pressed',String(Number(button.dataset.angle) === state.angle)));
  $('dial-axes').setAttribute('transform',`rotate(${-state.crystal} 50 50)`);
  $('dial-analyzer').setAttribute('transform',`rotate(${-(state.crystal + state.angle)} 50 50)`);
  $('dial-analyzer').style.display = state.analyzer ? '' : 'none';
  $('index-value').textContent = `${model.nO.toFixed(3)} / ${model.nE.toFixed(3)}`;
  $('walkoff-value').textContent = `${(model.walkoff / DEG).toFixed(2)}°`;
  $('separation-value').textContent = `${model.separation.toFixed(2)} mm`;
  $('observation').textContent = observationText(model);
  updateTasks(model);
  updateTranscript(model);
  if (!crystal) return;

  crystal.rotation.y = -state.crystal * DEG;
  crystal.scale.y = state.thickness / 8;
  analyzer.rotation.y = -(state.crystal + state.angle) * DEG;
  updateAxisGuide(model);
  drawWord(model);

  const bottom = new THREE.Vector3(2.7,.36,.2);
  const height = 1.35 * state.thickness / 8;
  const topY = .34 + height;
  const oTop = new THREE.Vector3(2.7,topY,.2);
  const eTop = new THREE.Vector3(2.7 + model.sx / model.sy * height,topY,.2 + model.sz / model.sy * height);
  const analyzerY = topY + .62;
  analyzer.position.set(2.7,analyzerY,.2);
  const oEnd = new THREE.Vector3(2.7,analyzerY + .85,.2);
  const eEnd = new THREE.Vector3(eTop.x,analyzerY + .85,eTop.z);
  photonPaths = { o: [bottom,oTop,oEnd], e: [bottom,eTop,eEnd] };
  updateBeam(beamO,photonPaths.o,state.axisAligned ? model.o + model.e : model.o);
  updateBeam(beamE,photonPaths.e,model.e);
  oLabel.position.copy(oEnd).add(new THREE.Vector3(-.72,.18,0));
  eLabel.position.copy(eEnd).add(new THREE.Vector3(.78,.18,0));
}

function updateTranscript(model = opticsModel()) {
  const lesson = lessons[state.page];
  if (lessonKind() === 'wave') {
    const frequency = 2.998e8 / (state.waveLength * 1e-9) / 1e14;
    $('transcript-content').innerHTML = `
      <h2>${lesson.title}</h2>
      <p>${lesson.intro.replaceAll('\n','<br>')}</p>
      <h3>${lesson.heading}</h3>
      <p>${lesson.body}</p>
      <h3>动手探索</h3>
      <p>${lesson.task.replaceAll('\n','<br>')}</p>
      <p>${lesson.caption}</p>
      <h3>${lesson.extraTitle}</h3>
      <p>${lesson.extra}</p>
      <h3>波动关系与模型说明</h3>
      <p class="formula">c = λf；真空中 c = 2.998 × 10⁸ m/s。E ⊥ B ⊥ k，且 E 与 B 始终同相。</p>
      <p>图示采用真空中的理想单色平面电磁波模型。画面中的振幅、空间尺度与播放速度仅用于直观呈现波形，不代表真实光速或绝对场强大小。</p>
      <p class="current-reading"><strong>当前读数</strong><br>波长 λ = ${state.waveLength} nm；频率 f = ${frequency.toFixed(2)} × 10¹⁴ Hz；示意电场振幅 = ${state.waveAmplitude}；磁场 B ${state.showB ? '已显示' : '已隐藏'}。</p>`;
    return;
  }
  if (lessonKind() === 'brewster') {
    const model = brewsterModel();
    $('transcript-content').innerHTML = `
      <h2>${lesson.title}</h2>
      <p>${lesson.intro.replaceAll('\n','<br>')}</p>
      <h3>${lesson.heading}</h3>
      <p>${lesson.body}</p>
      <h3>动手探索</h3>
      <p>${lesson.task.replaceAll('\n','<br>')}</p>
      <p>${lesson.caption}</p>
      <h3>${lesson.extraTitle}</h3>
      <p>${lesson.extra}</p>
      <h3>角度与反射率关系</h3>
      <p class="formula">tan θB = n₂ / n₁；n₁ sinθ₁ = n₂ sinθ₂。<br>当 θ₁ = θB 时，θ₁ + θ₂ = 90°，Rₚ = 0。</p>
      <p>本页基于菲涅耳公式计算非吸收、各向同性介质界面的反射率（空气取 n₁ = 1），折射率采用可见光波段典型近似值，忽略吸收与色散；入射角和折射角均自界面法线量起。</p>
      <p class="current-reading"><strong>当前读数</strong><br>${model.name}（n₂ = ${model.n2.toFixed(2)}）；入射角 θ₁ = ${(model.theta1 / DEG).toFixed(1)}°；折射角 θ₂ = ${(model.theta2 / DEG).toFixed(1)}°；布儒斯特角 θB = ${(model.thetaB / DEG).toFixed(1)}°。<br>Rₚ = ${(model.rp * 100).toFixed(3)}%；Rₛ = ${(model.rs * 100).toFixed(3)}%。${model.atBrewster ? '当前处于布儒斯特角，反射光为纯 s 线偏振光。' : '当前尚未到达布儒斯特角。'}</p>`;
    return;
  }
  if (lessonKind() === 'rotation') {
    const model = rotationModel();
    const rows = ROTATION_WAVELENGTHS.concat(589).sort((a,b) => a - b).map(wl =>
      `<li>${wl} nm：[α] = ${specificRotation(wl).toFixed(1)}°，Φ = ${model.turn(wl).toFixed(1)}°，透过率 ${Math.round(model.transmission(wl) * 100)}%</li>`).join('');
    $('transcript-content').innerHTML = `
      <h2>${lesson.title}</h2>
      <p>${lesson.intro.replaceAll('\n','<br>')}</p>
      <h3>${lesson.heading}</h3>
      <p>${lesson.body}</p>
      <h3>动手探索</h3>
      <p>${lesson.task.replaceAll('\n','<br>')}</p>
      <p>${lesson.caption}</p>
      <h3>${lesson.extraTitle}</h3>
      <p>${lesson.extra}</p>
      <h3>旋光角与马吕斯透射定律</h3>
      <p class="formula">Φλ = [α]λ · c · L；I / I₀ = cos²(θ₀ + Φλ − θₐ)。<br>[α]λ 单位为 °·mL/(g·dm)，浓度 c 单位为 g/mL，管长 L 单位为 dm。</p>
      <p>本页采用 20 °C 蔗糖水溶液的比旋光度实验数据并对波长作线性插值。角度自竖直方向量起，迎着光传播方向观察时顺时针为正（右旋）。观察屏色彩由 400–700 nm 每隔 15 nm 的透射光谱等权合成为近似 RGB，忽略溶液吸收与界面反射损耗。</p>
      <p class="current-reading"><strong>当前读数</strong><br>起偏器角 θ₀ = ${state.rotPolarizer}°；检偏器角 θₐ = ${state.rotAnalyzer}°；糖液浓度 c = ${state.sugarConcentration.toFixed(2)} g/mL；液管长度 L = ${state.tubeLength.toFixed(1)} dm。<br>钠黄光转角 Φ₅₈₉ = ${model.sodium.toFixed(1)}°；色散角差 Φ₄₀₀ − Φ₇₀₀ = ${model.spread.toFixed(1)}°；观察屏总亮度 ${Math.round(model.brightness * 100)}%。</p>
      <ul>${rows}</ul>`;
    return;
  }
  if (lessonKind() === 'polarization') {
    const info = polarizationInfo();
    $('transcript-content').innerHTML = `
      <h2>${lesson.title}</h2>
      <p>${lesson.intro.replaceAll('\n','<br>')}</p>
      <h3>${lesson.heading}</h3>
      <p>${lesson.body}</p>
      <h3>动手探索</h3>
      <p>${lesson.task.replaceAll('\n','<br>')}</p>
      <p>${lesson.caption}</p>
      <h3>${lesson.extraTitle}</h3>
      <p>${lesson.extra}</p>
      <h3>正交分量的矢量合成</h3>
      <p class="formula">Eₓ = Aₓ cosτ；Eᵧ = Aᵧ cos(τ + δ)。<br>δ = 0° 或 180° 时合成线偏振；Aₓ = Aᵧ 且 δ = 90° 或 270° 时合成圆偏振。</p>
      <p>左侧三维空间波形与右端截面轨迹实时联动。暂停动画后椭圆轨迹依然保留，便于比对；方位角 ψ 描述椭圆长轴取向，椭圆率角 χ 描述椭圆扁平程度与旋向。</p>
      <p class="current-reading"><strong>当前状态</strong><br>${info.type}；相位差 δ = ${state.phaseDiff}°；振幅 Aₓ = ${state.ampX.toFixed(1)}，Aᵧ = ${state.ampY.toFixed(1)}；方位角 ψ = ${info.psi.toFixed(1)}°；椭圆率角 χ = ${info.chi.toFixed(1)}°。<br>旋向判定采用迎着光传播方向的接收端视角。</p>`;
    return;
  }
  const sourceFormula = state.source === 'natural'
    ? '自然光入射：进入晶体后 Iₒ,入 = Iₑ,入 = ½I入。'
    : `线偏振光入射：进入晶体后 Iₒ,入 = I入 cos²φ，Iₑ,入 = I入 sin²φ（当前 φ = ${state.sourceAngle}°）。`;
  const analyzerFormula = state.analyzer
    ? '置入检偏片后：Iₒ = Iₒ,入 cos²θ，Iₑ = Iₑ,入 sin²θ。'
    : '当前未置入检偏片：出射光强等于晶体内部分裂后的两束光强。';
  $('transcript-content').innerHTML = `
    <h2>${lesson.title}</h2>
    <p>${lesson.intro.replaceAll('\n','<br>')}</p>
    <h3>${lesson.heading}</h3>
    <p>${lesson.body}</p>
    <h3>动手探索</h3>
    <p>${lesson.task.replaceAll('\n','<br>')}</p>
    <p>${lesson.caption}</p>
    <h3>${lesson.extraTitle}</h3>
    <p>${lesson.extra}</p>
    <h3>双折射光强与偏移关系</h3>
    <p class="formula">${sourceFormula}<br>${analyzerFormula}<br>检偏角 θ 与入射偏振角 φ 均以 o 光偏振方向为 0° 基准。</p>
    <p>双像横向偏移采用平行晶面、近轴正入射近似模型：Δx = t · tan δ。e 光离散角 δ 由单轴晶体折射率椭球严格求得；穿出平行上表面后两束光恢复平行。</p>
    <p class="current-reading"><strong>当前读数</strong><br>
      ${model.name}；主折射率 nₒ = ${model.nO.toFixed(3)}，nₑ = ${model.nE.toFixed(3)}；e 光有效折射率约 ${model.effectiveE.toFixed(3)}。<br>
      晶体转角 ${state.crystal}°；晶体厚度 ${state.thickness} mm；离散角 δ = ${(model.walkoff / DEG).toFixed(2)}°；双像间距 Δx ≈ ${model.separation.toFixed(2)} mm。<br>
      ${state.axisAligned ? '当前沿光轴方向观察，双像重合。' : '当前沿普通方向观察，呈现双折射双像。'}检偏片${state.analyzer ? `已放入（θ = ${state.angle}°）` : '未放入'}。<br>
      观察屏光强：o 像 ${Math.round(model.o * 100)}%，e 像 ${Math.round(model.e * 100)}%（均相对于总入射光强）。
    </p>`;
}

function updatePages() {
  for (const [mesh,side] of [[pageLeft,'left'],[pageRight,'right']]) {
    mesh.material.map.dispose();
    mesh.material.map = texture(paperCanvas(side));
    mesh.material.needsUpdate = true;
  }
}

function syncUI() {
  $('open-book').hidden = state.open;
  $('experiment').hidden = !state.open;
  $('previous').disabled = !state.open || state.page === 0;
  $('next').disabled = state.open && state.page === lessons.length - 1;
  $('next').setAttribute('aria-label',state.open ? '下一页' : '打开实验书');
  $('close-book').disabled = !state.open;
  $('page-title').textContent = state.open ? lessons[state.page].title : '一束光的两种旅程';
  $('page-count').textContent = state.open ? `${String(state.page+1).padStart(2,'0')} / ${String(lessons.length).padStart(2,'0')} · ${lessonKind() === 'calcite' ? '冰洲石双折射' : lessonKind() === 'rotation' ? '旋光与色散' : '偏振光学基础'}` : '从电磁波、双折射到旋光色散';
  $('text-toggle').textContent = state.open ? '阅读本页' : '文字版';
  $('motion').setAttribute('aria-pressed',String(state.paused));
  $('motion').setAttribute('aria-label',state.paused ? '播放动画' : '暂停动画');
  $('motion-symbol').setAttribute('d',state.paused ? 'm8 5 11 7-11 7Z' : 'M9 6v12M15 6v12');
  document.querySelectorAll('[data-page]').forEach(button => {
    if (state.open && Number(button.dataset.page) === state.page) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  $('announcement').textContent = state.open ? `第 ${state.page + 1} 页：${lessons[state.page].title}` : '实验书已合上';
  updateExperiment();
}

function orbitScene() {
  const kind = lessonKind();
  if (kind === 'polarization') return polarizationScene;
  if (kind === 'brewster') return brewsterScene;
  if (kind === 'rotation') return rotationScene;
  return null;
}

function resetLesson() {
  for (const [orbit,defaultY] of [[polarizationScene,POLARIZATION_DEFAULT_Y],[brewsterScene,BREWSTER_DEFAULT_Y],[rotationScene,ROTATION_DEFAULT_Y]]) {
    if (!orbit) continue;
    orbit.rotation.x = 0;
    orbit.rotation.y = defaultY;
  }
  state.waveLength = 550;
  state.waveAmplitude = 50;
  state.showB = true;
  state.phaseDiff = 0;
  state.ampX = 1;
  state.ampY = 1;
  state.brewsterAngle = 45;
  state.brewsterMedium = 'glass';
  state.rotPolarizer = 0;
  state.rotAnalyzer = 90;
  state.sugarConcentration = .6;
  state.tubeLength = 5;
  state.analyzer = state.page === 5;
  state.crystal = 0;
  state.angle = 0;
  state.source = 'natural';
  state.sourceAngle = 45;
  state.wavelength = 589;
  state.thickness = 8;
  state.axisAligned = false;
  state.showRays = true;
  state.showAxis = true;
}

function openBook(page = initialPage) {
  state.open = true;
  state.page = page;
  foundationReveal = reducedMotion.matches ? 1 : 0;
  targetOpening = 1;
  resetLesson();
  $('advanced').open = page === 6;
  updatePages();
  syncUI();
  hideContents();
}

function goPage(page) {
  if (page < 0 || page >= lessons.length) return;
  if (!state.open) { openBook(page); return; }
  if (turnLeaf.children.length) {
    const old = turnLeaf.children[0];
    old.material.map.dispose(); old.material.dispose(); old.geometry.dispose();
    turnLeaf.remove(old);
  }
  printedSurface(plane(5.38,7.35,texture(paperCanvas('right')),2.73,0,0,turnLeaf));
  state.page = page;
  foundationReveal = reducedMotion.matches ? 1 : 0;
  resetLesson();
  $('advanced').open = page === 6;
  turn = reducedMotion.matches ? 0 : 1;
  updatePages();
  syncUI();
  hideContents();
}

function hideContents() {
  $('contents').hidden = true;
  $('contents-toggle').setAttribute('aria-expanded','false');
}

function setupScene() {
  renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#cfc5b3');
  camera = new THREE.OrthographicCamera(-8,8,6,-6,.1,100);
  scene.add(new THREE.HemisphereLight('#fff8e5','#9e9f8e',1.6));
  const sun = new THREE.DirectionalLight('#fff6df',2.2);
  sun.position.set(-5,12,-5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.camera.left = -13; sun.shadow.camera.right = 13; sun.shadow.camera.top = 13; sun.shadow.camera.bottom = -13;
  sun.shadow.normalBias = .025; sun.shadow.bias = -.0003; sun.shadow.radius = 6;
  scene.add(sun);
  const wood = materialTexture('wood'); wood.repeat.set(3,3);
  plane(65,55,wood,0,-.25,0,scene);
  const mat = materialTexture('cloth'); mat.repeat.set(4,3);
  const pad = box(17,.06,12,new THREE.MeshStandardMaterial({ map: mat, roughness: 1 }),0,-.17,0,scene);
  pad.rotation.y = -.12;
  book = new THREE.Group();
  scene.add(book);
  const cloth = new THREE.MeshStandardMaterial({ map: materialTexture('cover'), roughness: .87 });
  const pages = new THREE.MeshStandardMaterial({ color: '#e5ddc9', roughness: 1 });
  box(5.65,.13,7.7,cloth,2.8,-.06,0);
  box(5.38,.27,7.35,pages,2.73,.12,0);
  leftHalf = new THREE.Group(); book.add(leftHalf);
  box(5.65,.13,7.7,cloth,-2.8,-.06,0,leftHalf);
  box(5.38,.27,7.35,pages,-2.73,.12,0,leftHalf);
  pageLeft = printedSurface(plane(5.38,7.35,texture(paperCanvas('left')),-2.73,.28,0,leftHalf));
  pageRight = printedSurface(plane(5.38,7.35,texture(paperCanvas('right')),2.73,.28,0));
  turnLeaf = new THREE.Group(); turnLeaf.position.y = .28; book.add(turnLeaf); turnLeaf.visible = false;
  for (let i = 0; i < 6; i++) {
    const y = .005 + i * .042;
    line([[.07,y,3.68],[5.42,y,3.68]],'#998b72',book,.3);
    line([[-5.42,y,3.68],[-.07,y,3.68]],'#998b72',leftHalf,.3);
  }
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,7.6,20),cloth);
  spine.rotation.x = Math.PI / 2; spine.position.y = .02; book.add(spine);
  cover = new THREE.Group(); cover.position.set(0,.34,0); book.add(cover);
  box(5.65,.13,7.7,cloth,2.8,.02,0,cover);
  printedSurface(plane(5.57,7.6,texture(coverCanvas()),2.8,.09,0,cover));
  const bookmark = new THREE.Mesh(new THREE.PlaneGeometry(.26,1.2),new THREE.MeshStandardMaterial({ color: '#903c2b', side: THREE.DoubleSide, roughness: 1 }));
  bookmark.rotation.x = -Math.PI / 2; bookmark.position.set(.18,.02,3.95); book.add(bookmark);
  wordCanvas = canvas(1000,800);
  wordTexture = texture(wordCanvas);
  wordPlane = printedSurface(plane(4.35,2.8,wordTexture,2.72,.30,.2));
  crystal = makeCrystal();
  analyzer = makeAnalyzer();
  foundation = makeFoundation();
  beamO = makeBeam('#3c91aa');
  beamE = makeBeam('#c15b37');
  axisGuide = makeAxisGuide();
  oLabel = makeLabel('o 光','#326f86');
  eLabel = makeLabel('e 光','#a3442e');
  photons = new THREE.Group();
  book.add(photons);
  for (let i = 0; i < 12; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),new THREE.MeshBasicMaterial({ color: i % 2 ? '#d77847' : '#7bc0d0', transparent: true, opacity: .95, depthWrite: false, toneMapped: false }));
    dot.userData.progress = i / 12;
    photons.add(dot);
  }
  updateExperiment();
  resize();
}

function resize() {
  if (!renderer) return;
  mobile = innerWidth <= 700;
  renderer.setSize(innerWidth,innerHeight);
  const aspect = innerWidth / innerHeight;
  const width = mobile ? 7.3 : innerWidth < 1100 ? 16.8 : 16;
  camera.left = -width / 2; camera.right = width / 2;
  camera.top = width / aspect / 2; camera.bottom = -width / aspect / 2;
  camera.updateProjectionMatrix();
}

function pointOnPath(points, progress) {
  const split = .46;
  if (progress < split) return new THREE.Vector3().lerpVectors(points[0],points[1],progress / split);
  return new THREE.Vector3().lerpVectors(points[1],points[2],(progress - split) / (1 - split));
}

function render(time) {
  frame = requestAnimationFrame(render);
  const dt = Math.min((time-lastTime)/1000,.05);
  lastTime = time;
  if (document.hidden) return;
  if (motionPreference !== reducedMotion.matches) {
    motionPreference = reducedMotion.matches;
    state.paused = motionPreference;
    syncUI();
  }
  if (reducedMotion.matches) opening = targetOpening;
  else opening += (targetOpening-opening) * Math.min(dt*4.5,1);
  if (Math.abs(targetOpening-opening) < .001) opening = targetOpening;
  cover.rotation.z = opening * Math.PI;
  cover.position.y = .34 - .5 * opening;
  leftHalf.visible = opening > .02;
  const show = opening > .94;
  const model = opticsModel();
  const kind = lessonKind();
  const calciteShow = show && kind === 'calcite';
  foundation.visible = show && kind !== 'calcite';
  waveScene.visible = kind === 'wave';
  polarizationScene.visible = kind === 'polarization';
  brewsterScene.visible = kind === 'brewster';
  rotationScene.visible = kind === 'rotation';
  wordPlane.visible = calciteShow;
  crystal.visible = calciteShow;
  analyzer.visible = calciteShow && state.analyzer;
  axisGuide.visible = calciteShow && state.showAxis;
  beamO.visible = calciteShow && state.showRays && (state.axisAligned ? model.o + model.e : model.o) > .002;
  beamE.visible = calciteShow && state.showRays && !state.axisAligned && model.e > .002;
  photons.visible = calciteShow && state.showRays;
  oLabel.visible = calciteShow && state.showRays;
  eLabel.visible = calciteShow && state.showRays && !state.axisAligned;
  if (!state.paused && kind !== 'calcite') waveClock += dt;
  if (foundation.visible) {
    foundationReveal = reducedMotion.matches ? 1 : Math.min(1,foundationReveal + dt * 1.65);
    const lift = 1 - (1 - foundationReveal) ** 3;
    foundation.scale.y = Math.max(.001,lift);
    if (foundationDirty || (!state.paused && time - lastFoundationUpdate >= 32)) {
      updateFoundationGeometry();
      foundationDirty = false;
      lastFoundationUpdate = time;
    }
  }
  const sceneCursor = show && orbitScene() ? (polarizationDragging ? 'grabbing' : 'grab') : 'default';
  if ($('scene').style.cursor !== sceneCursor) $('scene').style.cursor = sceneCursor;
  turn = Math.max(0,turn-dt*2);
  turnLeaf.visible = turn > 0 && show;
  turnLeaf.rotation.z = (1-turn) * Math.PI;
  const targetX = mobile ? 2.7 : 2.7 * (1-opening) + .65 * opening;
  const targetZ = mobile ? (state.open ? 1.1 : -.25) : 0;
  camera.position.set(targetX + (1-opening)*7 + .6*opening,14 + opening*3,10.8 - opening*2);
  camera.lookAt(targetX,0,targetZ);
  book.rotation.y = -.12 * (1-opening);
  if (!state.paused && photonPaths.o.length) {
    photons.children.forEach((dot,i) => {
      dot.userData.progress = (dot.userData.progress + dt * .18) % 1;
      const ordinary = i % 2 === 0;
      const intensity = ordinary ? model.o : model.e;
      dot.visible = intensity > .01 && (ordinary || !state.axisAligned);
      dot.material.opacity = Math.min(1,intensity * 2);
      dot.position.copy(pointOnPath(ordinary ? photonPaths.o : photonPaths.e,dot.userData.progress));
    });
  }
  renderer.render(scene,camera);
}

function bindEvents() {
  $('open-book').onclick = () => openBook();
  $('next').onclick = () => state.open ? goPage(state.page+1) : openBook();
  $('previous').onclick = () => goPage(state.page-1);
  $('close-book').onclick = () => { state.open = false; targetOpening = 0; syncUI(); hideContents(); };
  $('contents-toggle').onclick = () => {
    const hidden = !$('contents').hidden;
    $('contents').hidden = hidden;
    $('contents-toggle').setAttribute('aria-expanded',String(!hidden));
  };
  document.querySelectorAll('[data-page]').forEach(button => button.onclick = () => goPage(Number(button.dataset.page)));
  $('wave-length').oninput = event => { state.waveLength = Number(event.target.value); updateExperiment(); };
  $('wave-amplitude').oninput = event => { state.waveAmplitude = Number(event.target.value); updateExperiment(); };
  $('show-b').onchange = event => { state.showB = event.target.checked; updateExperiment(); };
  $('phase-diff').oninput = event => { state.phaseDiff = Number(event.target.value); updateExperiment(); };
  $('amp-x').oninput = event => { state.ampX = Number(event.target.value); updateExperiment(); };
  $('amp-y').oninput = event => { state.ampY = Number(event.target.value); updateExperiment(); };
  document.querySelectorAll('[data-polarization]').forEach(button => button.onclick = () => {
    const preset = polarizationPresets[button.dataset.polarization];
    state.phaseDiff = preset.phase;
    state.ampX = preset.x;
    state.ampY = preset.y;
    updateExperiment();
  });
  $('brewster-angle').oninput = event => { state.brewsterAngle = Number(event.target.value); updateExperiment(); };
  $('brewster-medium').onchange = event => { state.brewsterMedium = event.target.value; updateExperiment(); };
  $('brewster-set').onclick = () => { state.brewsterAngle = brewsterModel().thetaB / DEG; updateExperiment(); };
  document.querySelectorAll('[data-brewster-angle]').forEach(button => button.onclick = () => {
    state.brewsterAngle = Number(button.dataset.brewsterAngle);
    updateExperiment();
  });
  $('rot-polarizer').oninput = event => { state.rotPolarizer = Number(event.target.value); updateExperiment(); };
  $('rot-analyzer').oninput = event => { state.rotAnalyzer = Number(event.target.value); updateExperiment(); };
  $('sugar-concentration').oninput = event => { state.sugarConcentration = Number(event.target.value); updateExperiment(); };
  $('tube-length').oninput = event => { state.tubeLength = Number(event.target.value); updateExperiment(); };
  document.querySelectorAll('[data-rotation-preset]').forEach(button => button.onclick = () => {
    const model = rotationModel();
    state.rotAnalyzer = button.dataset.rotationPreset === 'bright' ? model.brightAngle : model.darkAngle;
    updateExperiment();
  });
  $('crystal-angle').oninput = event => { state.crystal = Number(event.target.value); updateExperiment(); };
  $('analyzer-angle').oninput = event => { state.angle = Number(event.target.value); updateExperiment(); };
  $('source-angle').oninput = event => { state.sourceAngle = Number(event.target.value); updateExperiment(); };
  $('thickness').oninput = event => { state.thickness = Number(event.target.value); updateExperiment(); };
  $('analyzer').onchange = event => { state.analyzer = event.target.checked; updateExperiment(); };
  $('wavelength').onchange = event => { state.wavelength = Number(event.target.value); updateExperiment(); };
  $('source').onchange = event => { state.source = event.target.value; updateExperiment(); };
  $('show-rays').onchange = event => { state.showRays = event.target.checked; updateExperiment(); };
  $('show-axis').onchange = event => { state.showAxis = event.target.checked; updateExperiment(); };
  $('axis-mode').onclick = () => { state.axisAligned = !state.axisAligned; updateExperiment(); };
  document.querySelectorAll('[data-angle]').forEach(button => button.onclick = () => { state.angle = Number(button.dataset.angle); updateExperiment(); });
  $('reset').onclick = () => { resetLesson(); syncUI(); };
  $('panel-toggle').onclick = () => {
    const collapsed = $('experiment').classList.toggle('is-collapsed');
    $('panel-toggle').textContent = collapsed ? '展开' : '收起';
    $('panel-toggle').setAttribute('aria-expanded',String(!collapsed));
    $('panel-toggle').setAttribute('aria-label',collapsed ? '展开实验控制' : '收起实验控制');
  };
  $('motion').onclick = () => { state.paused = !state.paused; syncUI(); };
  function showText(show) {
    $('transcript').hidden = !show;
    $('text-toggle').setAttribute('aria-expanded',String(show));
    if (show) $('text-close').focus();
    else $('text-toggle').focus();
  }
  $('text-toggle').onclick = () => showText($('transcript').hidden);
  $('text-close').onclick = () => showText(false);
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape') {
      if (!$('transcript').hidden) showText(false);
      hideContents();
      return;
    }
    if (event.target.matches('input,button,select,summary') || !$('transcript').hidden) return;
    if (event.key === 'ArrowRight') { event.preventDefault(); state.open ? goPage(state.page+1) : openBook(); }
    if (event.key === 'ArrowLeft' && state.open) { event.preventDefault(); goPage(state.page-1); }
  });
  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
  let drag = null;
  $('scene').addEventListener('pointerdown',event => {
    if (!state.open || opening < .94) return;
    const orbit = orbitScene();
    if (orbit) {
      drag = {
        type: 'polarization', scene: orbit, x: event.clientX, y: event.clientY,
        rotationX: orbit.rotation.x, rotationY: orbit.rotation.y,
      };
      polarizationDragging = true;
      $('scene').setPointerCapture(event.pointerId);
      return;
    }
    if (lessonKind() !== 'calcite') return;
    pointer.set(event.clientX/innerWidth*2-1,-event.clientY/innerHeight*2+1);
    raycaster.setFromCamera(pointer,camera);
    if (!raycaster.intersectObject(crystal,true).length) return;
    drag = { type: 'crystal', x: event.clientX, angle: state.crystal };
    $('scene').setPointerCapture(event.pointerId);
  });
  $('scene').addEventListener('pointermove',event => {
    if (!drag) return;
    if (drag.type === 'polarization') {
      drag.scene.rotation.y = drag.rotationY + (event.clientX - drag.x) * .006;
      drag.scene.rotation.x = Math.max(-.42,Math.min(.42,drag.rotationX + (event.clientY - drag.y) * .004));
      return;
    }
    state.crystal = Math.round(((drag.angle + (event.clientX-drag.x)*.6) % 180 + 180) % 180);
    updateExperiment();
  });
  const endDrag = () => { drag = null; polarizationDragging = false; };
  $('scene').addEventListener('pointerup',endDrag);
  $('scene').addEventListener('pointercancel',endDrag);
  $('scene').addEventListener('lostpointercapture',endDrag);
  window.addEventListener('resize',resize);
  $('scene').addEventListener('webglcontextlost',event => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    $('loading').hidden = false;
    $('loading').textContent = '3D 显示已中断，可点击右上角阅读文字版。';
  });
  window.addEventListener('pagehide',() => { cancelAnimationFrame(frame); frame = 0; });
  window.addEventListener('pageshow',() => { if (!frame) { lastTime = performance.now(); frame = requestAnimationFrame(render); } });
}

async function init() {
  try {
    await document.fonts.load('32px BookSerif');
    setupScene();
    bindEvents();
    syncUI();
    $('loading').hidden = true;
    requestAnimationFrame(render);
  } catch (error) {
    $('loading').textContent = '浏览器未能启动 3D 显示，仍可阅读实验文字版。';
    $('open-book').hidden = true;
    $('next').disabled = true;
    $('motion').disabled = true;
    $('contents-toggle').disabled = true;
    updateTranscript();
    $('transcript').hidden = false;
    $('text-toggle').setAttribute('aria-expanded','true');
    $('text-close').onclick = () => { $('transcript').hidden = true; $('text-toggle').setAttribute('aria-expanded','false'); };
    $('text-toggle').onclick = () => {
      $('transcript').hidden = !$('transcript').hidden;
      $('text-toggle').setAttribute('aria-expanded',String(!$('transcript').hidden));
    };
    console.error('Calcite preview initialization failed:',error);
  }
}

init();
