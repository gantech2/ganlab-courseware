/* 甘的实验室 · 3D互动课件 共享运行引擎（three.js r158 经典构建） */
(function () {
  "use strict";
  var LAB = {};
  window.Lab = LAB;

  var T = window.THREE;
  var state = {
    course: null, idx: 0, scene: null, camera: null, renderer: null,
    stepGroup: null, updaters: [], raf: 0, clock: null, ready: false,
    goal: { theta: 0.6, phi: 1.15, radius: 3.2, target: new T.Vector3(0, 0, 0), fov: 42, hard: true },
    cur: { theta: 0.6, phi: 1.15, radius: 3.2, target: new T.Vector3(0, 0, 0), fov: 42 }
  };

  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  LAB.esc = esc;

  /* ---------- 文字精灵（用 canvas 画字贴到三维空间） ---------- */
  LAB.label = function (text, opts) {
    opts = opts || {};
    var fs = opts.fontSize || 40, pad = 16, weight = opts.weight || "700";
    var cv = document.createElement("canvas"), c = cv.getContext("2d");
    var font = weight + " " + fs + "px 'PingFang SC','Microsoft YaHei','Noto Sans SC',sans-serif";
    c.font = font;
    var tw = Math.ceil(c.measureText(text).width);
    cv.width = tw + pad * 2;
    cv.height = fs + pad * 2;
    c = cv.getContext("2d");
    c.font = font; c.textAlign = "center"; c.textBaseline = "middle";
    if (opts.bg) {
      c.fillStyle = opts.bg;
      var r = 12, w = cv.width, h = cv.height;
      c.beginPath();
      c.moveTo(r, 0); c.lineTo(w - r, 0); c.quadraticCurveTo(w, 0, w, r);
      c.lineTo(w, h - r); c.quadraticCurveTo(w, h, w - r, h); c.lineTo(r, h);
      c.quadraticCurveTo(0, h, 0, h - r); c.lineTo(0, r); c.quadraticCurveTo(0, 0, r, 0);
      c.closePath(); c.fill();
      if (opts.border) { c.strokeStyle = opts.border; c.lineWidth = 3; c.stroke(); }
    }
    c.fillStyle = opts.color || "#e8f1f5";
    c.fillText(text, cv.width / 2, cv.height / 2 + 2);
    var tex = new T.CanvasTexture(cv);
    tex.anisotropy = 4;
    var mat = new T.SpriteMaterial({ map: tex, transparent: true, depthTest: opts.depthTest !== false, depthWrite: false });
    var sp = new T.Sprite(mat);
    var sc = opts.scale || 0.0011;
    sp.scale.set(cv.width * sc, cv.height * sc, 1);
    sp.userData.isLabel = true;
    return sp;
  };

  /* ---------- 离散清理 ---------- */
  function disposeObj(obj) {
    obj.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        var mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(function (m) {
          if (m.map && m.map.dispose) m.map.dispose();
          m.dispose();
        });
      }
    });
  }
  LAB.disposeObj = disposeObj;

  /* ---------- 视角控制（拖拽环绕 + 滚轮缩放） ---------- */
  function bindOrbit(canvas) {
    var drag = false, lx = 0, ly = 0;
    canvas.addEventListener("pointerdown", function (e) {
      drag = true; lx = e.clientX; ly = e.clientY;
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
      state.goal.theta -= dx * 0.0075;
      state.goal.phi = Math.min(Math.PI - 0.12, Math.max(0.12, state.goal.phi - dy * 0.0075));
      state.goal.hard = false;
    });
    var up = function () { drag = false; };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      state.goal.radius = Math.min(14, Math.max(0.6, state.goal.radius * Math.exp(e.deltaY * 0.0009)));
      state.goal.hard = false;
    }, { passive: false });
  }

  function applyCamera(immediate) {
    var c = state.cur, g = state.goal;
    var k = immediate ? 1 : 0.16;
    c.theta += (g.theta - c.theta) * k;
    c.phi += (g.phi - c.phi) * k;
    c.radius += (g.radius - c.radius) * k;
    c.fov += (g.fov - c.fov) * k;
    c.target.lerp(g.target, k);
    var sp = Math.sin(c.phi), cp = Math.cos(c.phi);
    var cam = state.camera;
    cam.position.set(
      c.target.x + c.radius * sp * Math.sin(c.theta),
      c.target.y + c.radius * cp,
      c.target.z + c.radius * sp * Math.cos(c.theta)
    );
    cam.fov = c.fov;
    cam.updateProjectionMatrix();
    cam.lookAt(c.target);
  }

  LAB.setOrbit = function (pos, target, fov, immediate) {
    var t = new T.Vector3(target[0], target[1], target[2]);
    var dx = pos[0] - target[0], dy = pos[1] - target[1], dz = pos[2] - target[2];
    var r = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    state.goal.theta = Math.atan2(dx, dz);
    state.goal.phi = Math.acos(Math.min(1, Math.max(-1, dy / r)));
    state.goal.radius = r;
    state.goal.target.copy(t);
    if (fov) state.goal.fov = fov;
    if (immediate) {
      state.cur.theta = state.goal.theta; state.cur.phi = state.goal.phi;
      state.cur.radius = state.goal.radius; state.cur.target.copy(t);
      state.cur.fov = state.goal.fov;
      applyCamera(true);
    }
  };

  /* ---------- 启动 ---------- */
  LAB.start = function (course) {
    LAB.course = course;
    state.course = course;
    state.idx = 0;

    document.title = course.title + " · 3D互动课件";
    document.body.innerHTML =
      '<header id="labTop">' +
        '<span class="logo">3D 互动</span>' +
        '<span id="labTitle">' + esc(course.title) + '</span>' +
        '<div id="labDots"></div>' +
        '<span id="labPos"></span>' +
      '</header>' +
      '<div id="labMain">' +
        '<div id="stage">' +
          '<canvas id="gl" tabindex="0"></canvas>' +
          '<div id="hud"></div>' +
          '<button id="resetView" title="回到本步的最佳视角">⟲ 视角</button>' +
          '<div class="view-tip">拖动旋转 · 滚轮缩放</div>' +
        '</div>' +
        '<aside id="panel">' +
          '<div id="panelScroll">' +
            '<div><span class="step-tag" id="stepTag"></span><span class="step-no" id="stepNo"></span></div>' +
            '<h2 id="stepTitle"></h2>' +
            '<p id="stepQ"></p>' +
            '<div id="controls"></div>' +
            '<div id="readout"></div>' +
            '<div id="conclBox"></div>' +
          '</div>' +
          '<div class="nav">' +
            '<button id="prevBtn">‹ 上一步</button>' +
            '<button id="nextBtn">下一步 ›</button>' +
          '</div>' +
        '</aside>' +
      '</div>';

    /* WebGL 检测 */
    var canvas = document.getElementById("gl");
    var renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    } catch (err) {
      document.getElementById("stage").innerHTML =
        '<div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:30px;text-align:center;color:#8ba0b2">' +
        '<div style="font-size:40px">🧊</div><div style="font-size:16px;color:#e8f1f5;font-weight:700">当前浏览器未能启用 WebGL，三维画面无法显示</div>' +
        '<div style="font-size:12.5px">请换用 Edge / Chrome 最新版，或在浏览器设置中开启硬件加速后重试。</div></div>';
      return;
    }
    state.renderer = renderer;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = T.SRGBColorSpace;

    var scene = new T.Scene();
    scene.background = new T.Color(0x070b12);
    state.scene = scene;

    var camera = new T.PerspectiveCamera(42, 1, 0.03, 200);
    state.camera = camera;

    var hemi = new T.HemisphereLight(0xcfe6ff, 0x0b1420, 1.05); scene.add(hemi);
    var key = new T.DirectionalLight(0xffffff, 2.1); key.position.set(2.2, 3.6, 2.6); scene.add(key);
    var fill = new T.DirectionalLight(0x6fd8ff, 0.75); fill.position.set(-2.6, 1.4, 1.8); scene.add(fill);
    var rim = new T.DirectionalLight(0x7cff4f, 0.55); rim.position.set(0.4, -1.2, -2.8); scene.add(rim);

    state.stepGroup = new T.Group();
    scene.add(state.stepGroup);

    /* 地面淡淡的水平网格，帮助空间感 */
    var grid = new T.GridHelper(10, 40, 0x1d3346, 0x122130);
    grid.position.y = -1.62;
    grid.material.transparent = true; grid.material.opacity = 0.55;
    scene.add(grid);

    state.clock = new T.Clock();

    /* resize */
    var stage = document.getElementById("stage");
    function resize() {
      var w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
    window.addEventListener("resize", resize);
    resize();

    bindOrbit(canvas);

    /* 顶栏步骤点 */
    var dots = document.getElementById("labDots");
    dots.innerHTML = course.steps.map(function (s, i) {
      return '<button data-i="' + i + '">' + (i + 1) + ' ' + esc(s.tag || s.name || "") + '</button>';
    }).join("");
    dots.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (b) LAB.go(Number(b.dataset.i));
    });

    document.getElementById("prevBtn").onclick = function () { LAB.go(state.idx - 1); };
    document.getElementById("nextBtn").onclick = function () { LAB.go(state.idx + 1); };
    document.getElementById("resetView").onclick = function () {
      if (state.viewInit) { LAB.setOrbit(state.viewInit.pos, state.viewInit.target, state.viewInit.fov, false); }
    };

    state.ready = true;
    state.clock.start();
    LAB.go(0);

    function frame() {
      state.raf = requestAnimationFrame(frame);
      var dt = Math.min(0.05, state.clock.getDelta());
      var t = state.clock.elapsedTime;
      applyCamera(false);
      for (var i = 0; i < state.updaters.length; i++) {
        try { state.updaters[i](dt, t); } catch (e) { /* 单帧异常不拖垮渲染 */ }
      }
      renderer.render(scene, camera);
    }
    frame();
  };

  /* ---------- 切换步骤 ---------- */
  LAB.go = function (i) {
    var c = state.course; if (!c) return;
    i = Math.max(0, Math.min(c.steps.length - 1, i));
    state.idx = i;
    var step = c.steps[i];

    /* 清掉上一步的对象与逐帧回调 */
    disposeObj(state.stepGroup);
    state.stepGroup.clear();
    state.updaters = [];

    document.getElementById("stepTag").textContent = step.tag || "步骤";
    document.getElementById("stepNo").textContent = "第 " + (i + 1) + " / " + c.steps.length + " 步";
    document.getElementById("stepTitle").textContent = step.title || "";
    document.getElementById("stepQ").innerHTML = step.q || "";
    document.getElementById("controls").innerHTML = step.controls || "";
    document.getElementById("readout").innerHTML = step.readout || "";
    document.getElementById("hud").innerHTML = step.hud || "";
    document.getElementById("conclBox").innerHTML = step.concl ? '<div class="ttl">结论</div>' + step.concl : "";
    document.getElementById("prevBtn").disabled = i === 0;
    document.getElementById("nextBtn").disabled = i === c.steps.length - 1;
    document.getElementById("nextBtn").textContent = i === c.steps.length - 1 ? "已是最后一步" : "下一步 ›";
    document.getElementById("panelScroll").scrollTop = 0;

    Array.prototype.forEach.call(document.querySelectorAll("#labDots button"), function (b, k) {
      b.classList.toggle("cur", k === i);
      b.classList.toggle("done", k < i);
    });
    document.getElementById("labPos").textContent = (i + 1) + " / " + c.steps.length;

    /* 每步可以指定初始机位 */
    state.viewInit = { pos: step.cam ? step.cam.pos : [2.4, 1.0, 3.4], target: step.cam ? step.cam.target : [0.12, -0.1, 0], fov: step.cam ? (step.cam.fov || 42) : 42 };
    LAB.setOrbit(state.viewInit.pos, state.viewInit.target, state.viewInit.fov, true);

    /* 交给课程脚本搭建本步内容 */
    var env = LAB.env = {
      THREE: T,
      scene: state.scene, camera: state.camera, renderer: state.renderer, canvas: document.getElementById("gl"),
      group: state.stepGroup,
      add: function (o) { state.stepGroup.add(o); return o; },
      label: LAB.label,
      onFrame: function (fn) { state.updaters.push(fn); },
      setCamera: function (pos, target, fov) {
        state.viewInit = { pos: pos, target: target, fov: fov || 42 };
        LAB.setOrbit(pos, target, fov || 42, false);
      },
      hud: function (html) { document.getElementById("hud").innerHTML = html; },
      readout: function (html) { document.getElementById("readout").innerHTML = html; },
      controls: function (html) { document.getElementById("controls").innerHTML = html; },
      on: function (id, evt, fn) { var el = document.getElementById(id); if (el) el.addEventListener(evt, fn); },
      $: function (id) { return document.getElementById(id); }
    };
    try { if (typeof step.enter === "function") step.enter(env, i); } catch (e) { console.error("step enter error", e); }
  };
})();