/* GL-PHY-05 场景：只读 model 输出的纯渲染帧，不参与物理计算。 */
import { RAMP_LEN } from './model.js';

const V = (x, y, z) => ({ x, y, z });

export function createScene({ THREE, canvas, container }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x0b1117, 1);
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1117);
  scene.fog = new THREE.Fog(0x0b1117, 4.2, 8.5);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 40);
  const target = new THREE.Vector3(0.34, 0.43, 0);
  const orbit = { theta: 0.24, phi: 1.24, radius: 2.85 };

  function applyCamera() {
    const sp = Math.sin(orbit.phi), cp = Math.cos(orbit.phi);
    camera.position.set(
      target.x + orbit.radius * sp * Math.sin(orbit.theta),
      target.y + orbit.radius * cp,
      target.z + orbit.radius * sp * Math.cos(orbit.theta)
    );
    camera.lookAt(target);
  }
  applyCamera();

  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0xdbe9ff, 0x0a1016, 1.45));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(1.5, 2.6, 2.2);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x7cc8ff, 0.9);
  fill.position.set(-1.6, 1.1, 1.4);
  scene.add(fill);
  const rim = new THREE.PointLight(0xc6f24e, 0.9, 3.2, 2);
  rim.position.set(0.2, 1.0, -0.4);
  scene.add(rim);

  /* ---------- floor & grids ---------- */
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x0c141c, roughness: 0.96, metalness: 0.02 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.2), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0.4, -0.012, 0);
  scene.add(floor);

  const grid = new THREE.GridHelper(4.6, 46, 0x30485b, 0x1b2c39);
  grid.position.set(0.4, 0.001, 0);
  grid.material.transparent = true;
  grid.material.opacity = 0.55;
  scene.add(grid);

  /* Back coordinate wall (XY plane, z = -0.62) */
  function makeWallGrid() {
    const minor = [], major = [];
    for (let i = 0; i <= 16; i++) {
      const x = -0.2 + i * 0.1;
      const arr = (i % 5 === 0) ? major : minor;
      arr.push(x, 0, -0.62, x, 1.1, -0.62);
    }
    for (let j = 0; j <= 11; j++) {
      const y = j * 0.1;
      const arr = (j % 5 === 0) ? major : minor;
      arr.push(-0.2, y, -0.62, 1.4, y, -0.62);
    }
    const mk = (arr, color, opacity) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
      return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
    };
    scene.add(mk(minor, 0x1e3040, 0.7));
    scene.add(mk(major, 0x2d4558, 0.9));
  }
  makeWallGrid();

  /* ---------- bench & ramp ---------- */
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x1b2835, roughness: 0.5, metalness: 0.35 });
  const benchDark = new THREE.MeshStandardMaterial({ color: 0x111a23, roughness: 0.7, metalness: 0.2 });
  const bench = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.36), benchMat);
  top.position.set(-0.34, 0.775, 0);
  bench.add(top);
  const topEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(top.geometry),
    new THREE.LineBasicMaterial({ color: 0x3b5367, transparent: true, opacity: 0.65 })
  );
  topEdges.position.copy(top.position);
  bench.add(topEdges);
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.75, 0.22), benchDark);
  leg.position.set(-0.50, 0.375, 0);
  bench.add(leg);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.26), benchDark);
  foot.position.set(-0.50, 0.0125, 0);
  bench.add(foot);
  const edgeStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.008, 0.35),
    new THREE.MeshStandardMaterial({ color: 0xc6f24e, emissive: 0x4b6a10, emissiveIntensity: 0.8, roughness: 0.4 })
  );
  edgeStrip.position.set(-0.004, 0.803, 0);
  bench.add(edgeStrip);
  scene.add(bench);

  const ramp = new THREE.Group();
  ramp.position.set(0, 0.8, 0);
  const trackMat = new THREE.MeshStandardMaterial({ color: 0x253746, roughness: 0.42, metalness: 0.4 });
  const track = new THREE.Mesh(new THREE.BoxGeometry(RAMP_LEN, 0.028, 0.22), trackMat);
  track.position.set(-RAMP_LEN / 2, 0, 0);
  ramp.add(track);
  const trackEdge = new THREE.LineSegments(
    new THREE.EdgesGeometry(track.geometry),
    new THREE.LineBasicMaterial({ color: 0x4a667d, transparent: true, opacity: 0.7 })
  );
  trackEdge.position.copy(track.position);
  ramp.add(trackEdge);
  const railMat = new THREE.MeshStandardMaterial({ color: 0xc6f24e, emissive: 0x4b6a10, emissiveIntensity: 0.55, roughness: 0.5 });
  for (const z of [-0.113, 0.113]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(RAMP_LEN, 0.036, 0.012), railMat);
    rail.position.set(-RAMP_LEN / 2, 0.026, z);
    ramp.add(rail);
  }
  scene.add(ramp);

  /* launch height reference line */
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.04, 0, 0.8, -0.04], 3));
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x476277, transparent: true, opacity: 0.55 }));
    scene.add(l);
  }

  /* ---------- balls ---------- */
  const ballGeo = new THREE.SphereGeometry(0.034, 26, 18);
  const projBall = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({
    color: 0xc6f24e, emissive: 0x55781a, emissiveIntensity: 0.85, roughness: 0.24, metalness: 0.1
  }));
  const dropBall = new THREE.Mesh(ballGeo, new THREE.MeshStandardMaterial({
    color: 0xffc24b, emissive: 0x7a4d08, emissiveIntensity: 0.8, roughness: 0.28, metalness: 0.1
  }));
  scene.add(projBall, dropBall);

  /* ---------- trail line ---------- */
  const MAX_TRAIL = 140;
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_TRAIL * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0xc6f24e, transparent: true, opacity: 0.95 }));
  trail.frustumCulled = false;
  scene.add(trail);

  const dropGeo = new THREE.BufferGeometry();
  dropGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3).setUsage(THREE.DynamicDrawUsage));
  const dropLine = new THREE.Line(dropGeo, new THREE.LineBasicMaterial({ color: 0xffc24b, transparent: true, opacity: 0.45 }));
  dropLine.frustumCulled = false;
  scene.add(dropLine);

  /* ---------- strobe markers ---------- */
  const MAX_MARKERS = 10;
  const markerMat = new THREE.MeshBasicMaterial({ color: 0xc6f24e });
  const markers = [];
  for (let i = 0; i < MAX_MARKERS; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0055, 8, 24), markerMat);
    ring.position.z = 0.025;
    ring.visible = false;
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3).setUsage(THREE.DynamicDrawUsage));
    const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xc6f24e, transparent: true, opacity: 0.34 }));
    line.visible = false;
    line.frustumCulled = false;
    scene.add(ring, line);
    markers.push({ ring, line });
  }

  /* ---------- frame → scene ---------- */
  function setLinePoints(line, pts, maxLen) {
    const attr = line.geometry.getAttribute('position');
    const n = Math.min(pts.length, maxLen);
    for (let i = 0; i < n; i++) attr.setXYZ(i, pts[i].x, pts[i].y, pts[i].z || 0);
    attr.needsUpdate = true;
    line.geometry.setDrawRange(0, n);
    line.visible = n >= 2;
  }

  function renderFrame(frame) {
    ramp.rotation.z = (frame.angleDeg || 0) * Math.PI / 180;

    projBall.visible = !!frame.projBall.visible;
    if (projBall.visible) projBall.position.set(frame.projBall.x, frame.projBall.y, frame.projBall.z || 0);

    dropBall.visible = !!frame.dropBall.visible;
    if (dropBall.visible) dropBall.position.set(frame.dropBall.x, frame.dropBall.y, frame.dropBall.z || 0);

    setLinePoints(trail, frame.trail || [], MAX_TRAIL);
    setLinePoints(dropLine, frame.dropTrail || [], 2);

    const shown = Math.min((frame.markers || []).length, MAX_MARKERS);
    for (let i = 0; i < MAX_MARKERS; i++) {
      const m = markers[i];
      if (i < shown) {
        const p = frame.markers[i];
        m.ring.position.set(p.x, p.y, 0.025);
        m.ring.visible = true;
        const showDrop = !!frame.markerDrops;
        m.line.visible = showDrop;
        if (showDrop) {
          const attr = m.line.geometry.getAttribute('position');
          attr.setXYZ(0, p.x, p.y, 0.02);
          attr.setXYZ(1, p.x, 0, 0.02);
          attr.needsUpdate = true;
        }
      } else {
        m.ring.visible = false;
        m.line.visible = false;
      }
    }
  }

  /* ---------- orbit controls (self-built, no external helper) ---------- */
  let dragging = false, px = 0, py = 0;
  function onPointerDown(e) {
    dragging = true; px = e.clientX; py = e.clientY;
    if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e) {
    if (!dragging) return;
    const dx = e.clientX - px, dy = e.clientY - py;
    px = e.clientX; py = e.clientY;
    orbit.theta -= dx * 0.006;
    orbit.phi = Math.max(0.55, Math.min(1.76, orbit.phi - dy * 0.005));
    applyCamera();
  }
  function onPointerUp(e) {
    dragging = false;
    if (canvas.releasePointerCapture && e.pointerId != null) {
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) { /* noop */ }
    }
  }
  function onWheel(e) {
    e.preventDefault();
    orbit.radius = Math.max(1.9, Math.min(4.8, orbit.radius + e.deltaY * 0.0016));
    applyCamera();
  }
  function resetView() {
    orbit.theta = 0.24; orbit.phi = 1.24; orbit.radius = 2.85;
    applyCamera();
  }
  function onDblClick() { resetView(); }

  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('dblclick', onDblClick);

  /* ---------- resize & loop ---------- */
  function resize() {
    const w = container.clientWidth || 640;
    const h = container.clientHeight || 400;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  let raf = 0, disposed = false;
  function loop() {
    if (disposed) return;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  loop();

  return {
    renderFrame,
    resize,
    resetView,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('dblclick', onDblClick);
      renderer.dispose();
    }
  };
}