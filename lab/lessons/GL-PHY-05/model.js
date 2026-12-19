/* GL-PHY-05 纯物理模型：不依赖 DOM / Three.js，可在 Node 中单独测试。 */
export const G = 9.8;
export const H = 0.8;          // 发射点到地面高度（m）
export const V0_TRIAL = 1.6;   // 调平试跑固定初速度（m/s）
export const RAMP_LEN = 0.46;  // 斜槽可视长度（m）
export const SPEED_PREDICT = 0.34;
export const SPEED_TRIAL = 0.40;
export const SPEED_STROBE = 0.34;

export function timeToGround(vy = 0, h = H) {
  return (vy + Math.sqrt(vy * vy + 4 * 0.5 * G * h)) / G;
}

export function launchVelocity(v0, angleDeg) {
  const rad = angleDeg * Math.PI / 180;
  return { vx: v0 * Math.cos(rad), vy: v0 * Math.sin(rad) };
}

export function strobeTimes(dt) {
  const T = timeToGround(0);
  const out = [];
  for (let k = 1; k * dt < T - 1e-9; k++) out.push(Number((k * dt).toFixed(6)));
  return out;
}

export function strobePoints(v0, dt) {
  return strobeTimes(dt).map(t => ({
    t,
    x: v0 * t,
    y: H - 0.5 * G * t * t,          // 世界坐标：距地面高度
    dropY: 0.5 * G * t * t            // 下落高度（用于数据分析）
  }));
}

export function analyzeRecord(rec) {
  const pts = rec.points || [];
  if (pts.length < 2) return null;
  const dxList = [];
  for (let i = 1; i < pts.length; i++) {
    dxList.push((pts[i].x - pts[i - 1].x) / (pts[i].t - pts[i - 1].t));
  }
  const dxDt = dxList.reduce((a, b) => a + b, 0) / dxList.length;
  const drops = pts.map(p => typeof p.dropY === 'number' ? p.dropY : (H - p.y));
  const kList = drops.map((d, i) => d / (pts[i].t * pts[i].t));
  const yOverT2 = kList.reduce((a, b) => a + b, 0) / kList.length;
  const ratio = drops.map(d => d / drops[0]);
  return { dxDt, yOverT2, ratio };
}

function sampleTrajectory(vx, vy, tMax, z = 0, steps = 64) {
  if (!(tMax > 0)) return [];
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = tMax * i / steps;
    out.push({ x: vx * t, y: H + vy * t - 0.5 * G * t * t, z });
  }
  return out;
}

function baseFrame() {
  return {
    angleDeg: 0,
    projBall: { x: 0, y: H, z: 0, visible: false },
    dropBall: { x: 0.10, y: H, z: 0.16, visible: false },
    trail: [],
    dropTrail: [],
    markers: [],
    markerDrops: false
  };
}

/** 把状态（及可选的进行中动画）转换为纯渲染帧，交给 scene.js。 */
export function buildFrame(state, anim) {
  const f = baseFrame();
  const phase = state.phase;
  const angle = state.angleDeg || 0;

  if (anim && anim.kind === 'predict') {
    f.angleDeg = angle;
    const T = timeToGround(0);
    const pT = Math.min(anim.elapsed * SPEED_PREDICT, T);
    const y = H - 0.5 * G * pT * pT;
    const v0 = V0_TRIAL;
    f.projBall = { x: v0 * pT, y, z: 0, visible: true };
    f.dropBall = { x: 0.10, y, z: 0.16, visible: true };
    f.trail = sampleTrajectory(v0, 0, pT);
    if (pT > 0) f.dropTrail = [{ x: 0.10, y: H, z: 0.16 }, { x: 0.10, y, z: 0.16 }];
    return f;
  }

  if (anim && anim.kind === 'trial') {
    const a = anim.angleDeg;
    f.angleDeg = a;
    const rad = a * Math.PI / 180;
    const slideDur = 0.35;
    const { vx, vy } = launchVelocity(V0_TRIAL, a);
    const T = timeToGround(vy);
    if (anim.elapsed < slideDur) {
      const u = anim.elapsed / slideDur;
      const s = RAMP_LEN * (1 - u);
      f.projBall = { x: -s * Math.cos(rad), y: H - s * Math.sin(rad), z: 0, visible: true };
      return f;
    }
    const pT = Math.min((anim.elapsed - slideDur) * SPEED_TRIAL, T);
    f.projBall = {
      x: vx * pT,
      y: H + vy * pT - 0.5 * G * pT * pT,
      z: 0,
      visible: true
    };
    f.trail = sampleTrajectory(vx, vy, pT);
    return f;
  }

  if (anim && anim.kind === 'strobe') {
    f.angleDeg = 0;
    const v0 = anim.v0, dt = anim.dt;
    const T = timeToGround(0);
    const pT = Math.min(anim.elapsed * SPEED_STROBE, T);
    f.projBall = { x: v0 * pT, y: H - 0.5 * G * pT * pT, z: 0, visible: true };
    f.trail = sampleTrajectory(v0, 0, pT);
    f.markers = strobePoints(v0, dt).filter(p => p.t <= pT + 1e-6);
    f.markerDrops = false;
    return f;
  }

  /* ---- 静态帧（按阶段呈现已完成的实验状态） ---- */
  f.angleDeg = angle;

  if (phase === 0) {
    f.projBall = { x: 0, y: H, z: 0, visible: true };
    f.dropBall = { x: 0.10, y: H, z: 0.16, visible: true };
  } else if (phase === 1) {
    f.projBall = { x: 0, y: H, z: 0, visible: true };
    if (state.passed && state.passed[1]) {
      f.angleDeg = 0;
      f.projBall = { x: 0, y: H, z: 0, visible: false };
      f.trail = sampleTrajectory(V0_TRIAL, 0, timeToGround(0));
    }
  } else if (phase === 2 || phase === 3) {
    f.angleDeg = 0;
    const cap = state.captured || (state.records && state.records.length ? state.records[state.records.length - 1] : null);
    if (cap && cap.points && cap.points.length) {
      f.trail = sampleTrajectory(cap.v0, 0, timeToGround(0));
      f.markers = cap.points.slice();
      f.markerDrops = true;
    }
  }

  return f;
}