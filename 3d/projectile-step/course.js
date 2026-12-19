/* 甘的实验室 · 3D互动课件
 * 实验：探究平抛运动的特点（原创重写版）
 * 全部几何与动画均由本文件自建，物理结论依据人教版必修第二册 第五章 第三节。
 */
(function () {
  "use strict";
  var T = window.THREE, G = 9.8;
  var MARKS = [{ label: "①", v0: 1.05 }, { label: "②", v0: 1.50 }, { label: "③", v0: 1.90 }];
  var MARK_S = [0.32, 0.60, 0.88];
  var HEIGHTS = [20, 80, 180, 320];          // mm，槽口下方
  var R_BALL = 0.008;                        // 钢球半径（米）
  var PROJ = { mark: 1, hit: new Set(), hitV0: 1.5 };
  var DEFAULT_V0 = 1.5;

  /* ---------- 几何常量 ---------- */
  var A = new T.Vector3(-0.62, 0.332, 0);     // 斜槽顶端
  var B = new T.Vector3(-0.10, -0.008, 0);    // 斜槽拐到水平段的位置
  var RAMP_ANG = Math.atan2(A.y - B.y, B.x - A.x);

  function stMat(color, o) {
    return new T.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.62, metalness: 0.18 }, o || {}));
  }
  function wipe(env) { Lab.disposeObj(env.group); env.group.clear(); }
  function fmt(v, n) { return Number(v).toFixed(n == null ? 1 : n); }

  /* ---------- 白纸纹理 ---------- */
  function makePaperTexture() {
    /* 纸面 x∈[-0.05, 0.52]（570 mm 宽）、y∈[-0.38, 0.06]（440 mm 高），2 px/mm */
    var cv = document.createElement("canvas"); cv.width = 1140; cv.height = 880;
    var c = cv.getContext("2d");
    var PX = function (x) { return (x + 0.05) * 2000; };
    var PY = function (y) { return (0.06 - y) * 2000; };
    c.fillStyle = "#f8f5ea"; c.fillRect(0, 0, 1140, 880);
    /* 20mm 淡网格 */
    c.strokeStyle = "rgba(24,64,96,.08)"; c.lineWidth = 1;
    var mm, px, py;
    for (mm = -40; mm <= 520; mm += 20) { px = PX(mm / 1000); c.beginPath(); c.moveTo(px, 0); c.lineTo(px, 880); c.stroke(); }
    for (mm = -40; mm <= 380; mm += 20) { py = PY(-mm / 1000); c.beginPath(); c.moveTo(0, py); c.lineTo(1140, py); c.stroke(); }
    /* 100mm 主网格 */
    c.strokeStyle = "rgba(24,64,96,.30)"; c.lineWidth = 1.7;
    for (mm = 0; mm <= 500; mm += 100) { px = PX(mm / 1000); c.beginPath(); c.moveTo(px, 0); c.lineTo(px, 880); c.stroke(); }
    for (mm = 0; mm <= 300; mm += 100) { py = PY(-mm / 1000); c.beginPath(); c.moveTo(0, py); c.lineTo(1140, py); c.stroke(); }
    /* 四档高度左侧虚线提示 */
    c.setLineDash([6, 7]); c.strokeStyle = "rgba(214,116,36,.55)"; c.lineWidth = 1.6;
    HEIGHTS.forEach(function (h) {
      var yy = PY(-h / 1000);
      c.beginPath(); c.moveTo(0, yy); c.lineTo(PX(0.035), yy); c.stroke();
    });
    c.setLineDash([]);
    /* 刻度文字 */
    c.fillStyle = "rgba(26,64,94,.9)"; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = "600 22px 'PingFang SC','Microsoft YaHei',sans-serif";
    for (mm = 100; mm <= 500; mm += 100) c.fillText(String(mm), PX(mm / 1000), PY(-345 / 1000));
    for (mm = 100; mm <= 300; mm += 100) { c.textAlign = "right"; c.fillText(String(mm), PX(-0.012), PY(-mm / 1000)); }
    c.textAlign = "center"; c.fillText("x / mm", PX(0.485), PY(-368 / 1000));
    c.textAlign = "left"; c.font = "800 28px 'PingFang SC','Microsoft YaHei',sans-serif";
    c.fillStyle = "rgba(20,60,90,.95)"; c.fillText("O", PX(0) - 28, PY(0) - 20);
    /* 坐标轴 */
    c.strokeStyle = "rgba(18,52,80,.85)"; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(PX(0), PY(0)); c.lineTo(PX(0.505), PY(0)); c.stroke();
    c.beginPath(); c.moveTo(PX(0), PY(0)); c.lineTo(PX(0), PY(-0.37)); c.stroke();
    /* 箭头 */
    function arrow(x, y, dx, dy) {
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - 14 * dx + 7 * dy, y - 14 * dy + 7 * dx); c.lineTo(x - 14 * dx - 7 * dy, y - 14 * dy - 7 * dx); c.closePath(); c.fillStyle = "rgba(18,52,80,.85)"; c.fill();
    }
    arrow(PX(0.505), PY(0), 1, 0); arrow(PX(0), PY(-0.37), 0, -1);
    /* 左上角小标题 */
    c.fillStyle = "rgba(26,64,94,.55)"; c.textAlign = "left"; c.font = "600 20px 'PingFang SC','Microsoft YaHei',sans-serif";
    c.fillText("白纸（描迹）· 小格 20 mm", 26, 30);
    var tex = new T.CanvasTexture(cv); tex.anisotropy = 4; tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  /* ---------- 基础场景：桌、背板、白纸 ---------- */
  function addBoard(env, g) {
    var desk = new T.Mesh(new T.BoxGeometry(1.56, 0.04, 0.6), stMat(0x16232f, { roughness: 0.85, metalness: 0.05 }));
    desk.position.set(0.14, -0.625, 0.02); g.add(desk);
    var board = new T.Mesh(new T.BoxGeometry(0.66, 0.6, 0.02), stMat(0x223648));
    board.position.set(0.235, -0.25, -0.047); g.add(board);
    var paper = new T.Mesh(new T.PlaneGeometry(0.57, 0.44), new T.MeshStandardMaterial({ map: makePaperTexture(), roughness: 0.9, metalness: 0, emissive: 0x333333, emissiveIntensity: 0.25 }));
    paper.position.set(0.235, -0.16, -0.0355); g.add(paper);
    return paper;
  }

  /* ---------- 斜槽（含三条释放刻线） ---------- */
  function addRamp(g, hiMark) {
    var rampMat = stMat(0x536c7e, { metalness: 0.45, roughness: 0.35 });
    var L = A.distanceTo(B);
    var ramp = new T.Mesh(new T.BoxGeometry(L, 0.014, 0.11), rampMat);
    ramp.position.set((A.x + B.x) / 2, (A.y + B.y) / 2 - 0.007, 0);
    ramp.rotation.z = -RAMP_ANG; g.add(ramp);
    var flat = new T.Mesh(new T.BoxGeometry(0.115, 0.014, 0.11), rampMat);
    flat.position.set(-0.0525, -0.015, 0); g.add(flat);
    /* 两条支腿 */
    [[-0.5, 0.75, -0.125], [-0.18, 0.543, -0.2285]].forEach(function (v) {
      var leg = new T.Mesh(new T.BoxGeometry(0.018, v[1], 0.085), stMat(0x2e4356));
      leg.position.set(v[0], v[2], 0); g.add(leg);
    });
    /* 刻线 */
    for (var k = 0; k < 3; k++) {
      var p = B.clone().lerp(A, MARK_S[k]);
      var active = hiMark === k;
      var bar = new T.Mesh(new T.BoxGeometry(0.012, 0.007, 0.116), new T.MeshBasicMaterial({ color: active ? 0x7cff4f : 0xffb347 }));
      bar.position.set(p.x, p.y + 0.004, 0); bar.rotation.z = -RAMP_ANG; g.add(bar);
      var lb = Lab.label(MARKS[k].label + (active ? " 释放刻线" : ""), { fontSize: 30, color: active ? "#b9ffa9" : "#ffd9a3", bg: "rgba(8,14,22,.7)", border: active ? "rgba(124,255,79,.55)" : "rgba(255,179,71,.4)", scale: 0.00085 });
      lb.position.set(p.x + 0.012, p.y + 0.065, 0.03); g.add(lb);
    }
  }

  /* ---------- 钢球 ---------- */
  function makeBall() {
    return new T.Mesh(new T.SphereGeometry(R_BALL, 28, 20),
      new T.MeshStandardMaterial({ color: 0xd9e6f2, metalness: 0.55, roughness: 0.22, emissive: 0x14202b, emissiveIntensity: 0.5 }));
  }
  /* 球在斜槽上（按刻线参数 s 从 B→A 取值）的球心位置 */
  function onRamp(s) {
    var p = B.clone().lerp(A, s);
    return new T.Vector3(p.x, p.y + R_BALL, 0);
  }
  /* 从某条刻线滚到槽口 O 的路径点，u∈[0,1] */
  function pathPoint(markIdx, u) {
    var p1 = onRamp(MARK_S[markIdx]);
    var p2 = new T.Vector3(B.x, 0, 0);
    var p3 = new T.Vector3(0, 0, 0);
    var d1 = p1.distanceTo(p2), d2 = p2.distanceTo(p3), tot = d1 + d2;
    var d = u * tot;
    if (d <= d1) return p1.clone().lerp(p2, d / d1);
    return p2.clone().lerp(p3, (d - d1) / d2);
  }

  /* ---------- 轨迹与线 ---------- */
  function trajPoints(x0, y0, vx, vy0, yMin, xMax) {
    var pts = [], dt = 0.002, t;
    for (t = 0; t < 4; t += dt) {
      var x = x0 + vx * t, y = y0 + vy0 * t - 0.5 * G * t * t;
      pts.push(new T.Vector3(x, y, 0));
      if (y < yMin || x > xMax) break;
    }
    return pts;
  }
  function makeLine(pts, color, opts) {
    opts = opts || {};
    var geo = new T.BufferGeometry().setFromPoints(pts);
    var mat = opts.dash
      ? new T.LineDashedMaterial({ color: color, dashSize: opts.dash[0], gapSize: opts.dash[1], transparent: true, opacity: opts.opacity == null ? 0.9 : opts.opacity })
      : new T.LineBasicMaterial({ color: color, transparent: opts.opacity != null, opacity: opts.opacity == null ? 1 : opts.opacity });
    var line = new T.Line(geo, mat);
    if (opts.dash) line.computeLineDistances();
    return line;
  }

  /* ---------- 纸面上的点标记 ---------- */
  function addPointMarker(env, xmm, ymm, text, color) {
    var x = xmm / 1000, y = -ymm / 1000;
    var col = color || 0xff5a4d;
    var ring = new T.Mesh(new T.RingGeometry(0.0052, 0.0088, 28), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide }));
    ring.position.set(x, y, -0.029); env.add(ring);
    var dot = new T.Mesh(new T.CircleGeometry(0.0034, 16), new T.MeshBasicMaterial({ color: col }));
    dot.position.set(x, y, -0.0288); env.add(dot);
    if (text) {
      var lb = env.label(text, { fontSize: 30, color: "#ffe0d0", bg: "rgba(20,8,6,.55)", scale: 0.00082 });
      lb.position.set(x + 0.026, y + 0.014, -0.026); env.add(lb);
    }
  }

  /* ---------- 挡板 ---------- */
  function addPlate(g, hmm, noLabel) {
    var y = -hmm / 1000;
    var pg = new T.BoxGeometry(0.42, 0.007, 0.10);
    var plate = new T.Mesh(pg, new T.MeshStandardMaterial({ color: 0x4fd8ff, transparent: true, opacity: 0.28, roughness: 0.3, metalness: 0.2, emissive: 0x1a6f8f, emissiveIntensity: 0.5, depthWrite: false }));
    plate.position.set(0.24, y - 0.0035, 0.03); g.add(plate);
    var edges = new T.LineSegments(new T.EdgesGeometry(pg), new T.LineBasicMaterial({ color: 0x4fd8ff, transparent: true, opacity: 0.9 }));
    edges.position.copy(plate.position); g.add(edges);
    if (!noLabel) {
      var lb = Lab.label("挡板 h = " + hmm + " mm", { fontSize: 26, color: "#a8ecff", bg: "rgba(8,20,30,.78)", border: "rgba(79,216,255,.45)", scale: 0.00078 });
      lb.position.set(0.485, y + 0.052, 0.06); g.add(lb);
    }
    return plate;
  }

  /* ---------- 点结果（v0=1.5 时的标准坐标，mm） ---------- */
  function stdPoints(v0) {
    return HEIGHTS.map(function (h) {
      var t = Math.sqrt(2 * (h / 1000) / G);
      return { y: h, t: t, x: v0 * t * 1000 };
    });
  }

  /* =====================================================================
   *  步骤 0：认识器材
   * ===================================================================== */
  var step0 = {
    tag: "认识器材", title: "先认识这套装置",
    q: "桌上这些器材各干什么？<em>为什么这里根本没有秒表？</em>",
    concl: "斜槽让钢球获得水平初速度；挡板和白纸记录小球经过的位置；没有计时器——时间要靠竖直方向的规律自己定。",
    cam: { pos: [0.55, 0.52, 1.95], target: [0.05, -0.08, 0], fov: 42 },
    controls: '<div class="ctl-btns"><button class="ctl-btn primary" id="rollBtn">▶ 让钢球从刻线②滚到槽口</button></div>',
    enter: function (env) {
      addBoard(env, env.group);
      addRamp(env.group, 1);
      /* 铅垂线：从槽口 O 垂下，标出原点 */
      var plumb = new T.Mesh(new T.BoxGeometry(0.0012, 0.10, 0.0012), new T.MeshBasicMaterial({ color: 0xffb347 }));
      plumb.position.set(0, -0.05, 0.0); env.add(plumb);
      var bob = new T.Mesh(new T.ConeGeometry(0.008, 0.022, 16), new T.MeshBasicMaterial({ color: 0xffb347 }));
      bob.rotation.z = Math.PI; bob.position.set(0, -0.112, 0); env.add(bob);
      addPlate(env.group, 80, true);

      var ball = makeBall(); ball.position.copy(onRamp(MARK_S[1])); env.add(ball);

      function lab(text, x, y, z, color) {
        var s = env.label(text, { fontSize: 30, color: color || "#d8ecfb", bg: "rgba(7,14,22,.78)", border: "rgba(120,180,220,.35)", scale: 0.00086 });
        s.position.set(x, y, z); env.add(s); return s;
      }
      lab("斜槽（末端水平）", -0.5, 0.37, 0.08, "#b9ffa9");
      lab("钢球", -0.33, 0.06, 0.05, "#ffe6c2");
      lab("白纸 + 复写纸（描迹）", 0.215, -0.43, 0.05, "#ffe6c2");
      lab("挡板（可升降）", 0.44, -0.185, 0.12, "#a8ecff");
      lab("铅垂线 → 原点 O", -0.14, -0.19, 0.08, "#ffd9a3");

      /* 小球滚到槽口的演示 */
      var rolling = false, u = 0;
      env.on("rollBtn", "click", function () {
        if (rolling) return; rolling = true; u = 0;
      });
      env.onFrame(function (dt) {
        if (!rolling) return;
        u += dt / 0.9; if (u >= 1) { u = 1; rolling = false; }
        ball.position.copy(pathPoint(1, u));
        if (!rolling) env.hud("钢球从刻线②由静止释放，沿斜槽滚到槽口 O —— 离开槽口时的速度沿<em>水平方向</em>");
      });
      env.hud("这台装置里没有打点计时器、也没有秒表。<br>先绕着实验台转一圈，认一认每样器材。");
    }
  };

  /* =====================================================================
   *  步骤 1：先做竖直（A 平抛 vs B 自由落体）
   * ===================================================================== */
  var step1 = {
    tag: "竖直", title: "先做竖直：谁先落地？",
    q: "小锤敲下去，A 球平抛、B 球自由下落——<em>谁先落地？</em>换个落台高度、换个击打力度，答案会变吗？",
    concl: "竖直分运动就是自由落体：初速为零、加速度为 g，与水平初速度无关——两球总是同时落地。",
    cam: { pos: [0.3, 0.42, 1.25], target: [0.1, 0.16, 0], fov: 42 },
    controls:
      '<div class="ctl-row"><div class="ctl-label"><span>落台高度 h</span><b id="v_h">30 cm</b></div><input type="range" id="s_h" min="20" max="45" step="1" value="30"></div>' +
      '<div class="ctl-row"><div class="ctl-label"><span>击打力度（A 球水平初速 vₓ）</span><b id="v_vx">1.8 m/s</b></div><input type="range" id="s_vx" min="0.4" max="2.6" step="0.1" value="1.8"></div>' +
      '<div class="ctl-btns"><button class="ctl-btn primary" id="hitBtn">🔨 敲击释放</button></div>',
    readout: '<div class="grid2" id="ffCards"></div>',
    enter: function (env) {
      var st = { h: 0.30, vx: 1.8, flying: false, t: 0, landed: false };
      var refs = { A: null, B: null, aLab: null, bLab: null, flash: null };
      var tLand = Math.sqrt(2 * st.h / G);
      var AX = 0.055, BX = -0.005;

      function cards() {
        var t = Math.sqrt(2 * st.h / G);
        var xA = st.vx * t;
        env.readout(
          '<div class="card"><div class="k">下落高度 h</div><div class="v">' + (st.h * 100).toFixed(0) + '<small>cm</small></div></div>' +
          '<div class="card"><div class="k">下落时间 t = √(2h/g)</div><div class="v">' + t.toFixed(3) + '<small>s</small></div></div>' +
          '<div class="card"><div class="k">A 球水平初速 vₓ</div><div class="v">' + st.vx.toFixed(1) + '<small>m/s</small></div></div>' +
          '<div class="card"><div class="k">A 落地时水平距离 vₓt</div><div class="v">' + (xA * 100).toFixed(1) + '<small>cm</small></div></div>'
        );
      }

      function build() {
        wipe(env);
        st.flying = false; st.t = 0; st.landed = false;
        /* 地面 */
        var floor = new T.Mesh(new T.BoxGeometry(1.8, 0.02, 0.5), stMat(0x132029, { roughness: 0.9, metalness: 0.05 }));
        floor.position.set(0.25, -0.01, 0); env.add(floor);
        /* 台面 */
        var shelf = new T.Mesh(new T.BoxGeometry(0.42, 0.025, 0.18), stMat(0x3d5468, { metalness: 0.3, roughness: 0.5 }));
        shelf.position.set(-0.11, st.h - 0.0125, 0); env.add(shelf);
        /* 竖直挡板（台边） */
        var wall = new T.Mesh(new T.BoxGeometry(0.012, st.h, 0.16), stMat(0x263a4c));
        wall.position.set(-0.325, st.h / 2, 0); env.add(wall);
        /* 弹性金属片 */
        var strip = new T.Mesh(new T.BoxGeometry(0.006, 0.036, 0.06), new T.MeshBasicMaterial({ color: 0xffb347 }));
        strip.position.set(0.10, st.h + 0.018, 0); env.add(strip);
        /* 两球 */
        var ballA = makeBall(); ballA.position.set(AX, st.h + R_BALL, 0.012); env.add(ballA);
        var ballB = makeBall(); ballB.position.set(BX, st.h + R_BALL, -0.018); env.add(ballB);
        refs.A = ballA; refs.B = ballB;
        /* 竖直参考线 */
        var guide = makeLine([new T.Vector3(BX, st.h + R_BALL, -0.018), new T.Vector3(BX, R_BALL, -0.018)], 0x4fd8ff, { dash: [0.012, 0.01], opacity: 0.45 });
        env.add(guide);
        /* 标签 */
        var la = env.label("A · 平抛", { fontSize: 30, color: "#b9ffa9", bg: "rgba(7,14,22,.75)", scale: 0.00086 }); la.position.set(AX + 0.005, st.h + 0.075, 0.06); env.add(la); refs.aLab = la;
        var lb = env.label("B · 自由下落", { fontSize: 30, color: "#a8ecff", bg: "rgba(7,14,22,.75)", scale: 0.00086 }); lb.position.set(BX - 0.085, st.h + 0.115, -0.05); env.add(lb); refs.bLab = lb;
        var ls = env.label("弹性金属片（小锤击打）", { fontSize: 26, color: "#ffd9a3", bg: "rgba(7,14,22,.7)", scale: 0.0008 }); ls.position.set(0.33, st.h + 0.185, 0.03); env.add(ls);
        cards();
        env.hud("h = " + (st.h * 100).toFixed(0) + " cm　vₓ = " + st.vx.toFixed(1) + " m/s　→　点「敲击释放」");
      }

      env.on("s_h", "input", function (e) { st.h = Number(e.target.value) / 100; env.$("v_h").textContent = (st.h * 100).toFixed(0) + " cm"; build(); });
      env.on("s_vx", "input", function (e) { st.vx = Number(e.target.value); env.$("v_vx").textContent = st.vx.toFixed(1) + " m/s"; build(); });
      env.on("hitBtn", "click", function () { if (st.flying || st.landed) { build(); return; } st.flying = true; st.t = 0; });

      env.onFrame(function (dt) {
        if (!st.flying) return;
        st.t += dt;
        tLand = Math.sqrt(2 * st.h / G);
        var tt = Math.min(st.t, tLand);
        var y = st.h + R_BALL - 0.5 * G * tt * tt;
        refs.A.position.x = AX + st.vx * tt; refs.A.position.y = y;
        refs.B.position.y = y;
        if (st.t >= tLand) {
          st.flying = false; st.landed = true;
          /* 落地闪光圈 */
          [AX + st.vx * tLand, BX].forEach(function (x) {
            var ring = new T.Mesh(new T.RingGeometry(0.022, 0.03, 32), new T.MeshBasicMaterial({ color: 0x7cff4f, side: T.DoubleSide, transparent: true, opacity: 0.85 }));
            ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.012, 0); env.add(ring);
          });
          env.hud("A、B <b>同时落地</b> ✓　用时 t = √(2h/g) = " + tLand.toFixed(3) + " s<br>vₓ 只影响 A 落在哪儿，不影响落地时间");
        }
      });
      build();
    }
  };

  /* =====================================================================
   *  步骤 2：末端要水平
   * ===================================================================== */
  var step2 = {
    tag: "水平", title: "末端为什么必须水平？",
    q: "教材为什么专门写一句「斜槽末端水平」？<em>不水平的话，第一个坏掉的是什么？</em>",
    concl: "只有末端水平，初速度才只有水平分量，竖直方向才是从静止开始的自由落体——后面 1:4:9:16 的等时关系才成立。",
    cam: { pos: [0.02, 0.22, 1.12], target: [0.03, -0.09, 0], fov: 42 },
    controls: '<div class="ctl-row"><div class="ctl-label"><span>末端上翘角 θ（0° 即调平）</span><b id="v_th">0°</b></div><input type="range" id="s_th" min="0" max="20" step="1" value="0"></div>',
    readout: '<div class="grid2" id="thCards"></div>',
    enter: function (env) {
      var st = { th: 0 };
      var ball = null;

      function build() {
        wipe(env);
        addBoard(env, env.group);
        /* 斜槽前段（水平）+ 可转动的出口段 */
        var rampMat = stMat(0x536c7e, { metalness: 0.45, roughness: 0.35 });
        var L = A.distanceTo(B);
        var ramp = new T.Mesh(new T.BoxGeometry(L, 0.014, 0.11), rampMat);
        ramp.position.set((A.x + B.x) / 2, (A.y + B.y) / 2 - 0.007, 0); ramp.rotation.z = -RAMP_ANG; env.add(ramp);
        var pivot = new T.Group(); pivot.position.set(B.x, B.y, 0); env.add(pivot);
        var segLen = 0.108;
        var seg = new T.Mesh(new T.BoxGeometry(segLen, 0.014, 0.11), rampMat);
        seg.position.set(segLen / 2, -0.007, 0); pivot.add(seg);
        /* 球心在出口段末端上方 R_BALL */
        pivot.rotation.z = st.th * Math.PI / 180;
        /* 末端（槽口）位置 */
        var th = st.th * Math.PI / 180;
        var ex = B.x + segLen * Math.cos(th), ey = B.y + segLen * Math.sin(th) + R_BALL;
        var v0 = DEFAULT_V0;
        var vx = v0 * Math.cos(th), vy0 = v0 * Math.sin(th);

        ball = makeBall(); ball.position.set(ex, ey, 0); env.add(ball);
        /* 速度箭头 */
        var arrow = new T.ArrowHelper(new T.Vector3(Math.cos(th), Math.sin(th), 0), new T.Vector3(ex, ey, 0), 0.13, 0x7cff4f, 0.035, 0.02);
        env.add(arrow);
        var vLab = env.label("v₀ = 1.50 m/s", { fontSize: 28, color: "#b9ffa9", bg: "rgba(7,14,22,.75)", scale: 0.00082 });
        vLab.position.set(ex + 0.13 * Math.cos(th) + 0.075, ey + 0.13 * Math.sin(th) + 0.035, 0.03); env.add(vLab);
        /* 轨迹：上翘（橙实线） vs 理想水平（青虚线） */
        /* 水平段（左）轨迹 */
        var pts = trajPoints(ex, ey, vx, vy0, -0.35, 0.51);
        env.add(makeLine(pts, st.th > 0 ? 0xffb347 : 0x7cff4f, { opacity: 0.95 }));
        var ref = trajPoints(0, 0, DEFAULT_V0, 0, -0.35, 0.51);
        env.add(makeLine(ref, 0x4fd8ff, { dash: [0.014, 0.01], opacity: 0.55 }));

        /* 计算：到达 y=80mm 的时间与各高度时间 */
        var t80 = (vy0 + Math.sqrt(vy0 * vy0 + 2 * G * 0.08)) / G;
        var t80ref = Math.sqrt(2 * 0.08 / G);
        var rise = vy0 * vy0 / (2 * G) * 1000;
        env.readout(
          '<div class="card"><div class="k">初速度竖直分量 v₀ sinθ</div><div class="v">' + vy0.toFixed(2) + '<small>m/s</small></div></div>' +
          '<div class="card"><div class="k">离开槽口后还会再升高</div><div class="v">' + rise.toFixed(1) + '<small>mm</small></div></div>' +
          '<div class="card"><div class="k">落到 y = 80 mm 用时</div><div class="v">' + t80.toFixed(4) + '<small>s</small></div></div>' +
          '<div class="card"><div class="k">水平时（θ=0）用时</div><div class="v">' + t80ref.toFixed(4) + '<small>s</small></div></div>'
        );
        if (st.th === 0) {
          env.hud("末端<b>水平</b>：初速度 v₀ 沿水平方向，vy₀ = 0<br>竖直方向是「初速为零、加速度 g」的自由落体 ✓");
        } else {
          env.hud("末端上翘 θ = " + st.th + "°：初速度斜向上，vy₀ ≠ 0<br>小球先上升再下落 —— 竖直方向<em>不再是自由落体</em> ✗");
        }
      }
      env.on("s_th", "input", function (e) {
        st.th = Number(e.target.value); env.$("v_th").textContent = st.th + "°"; build();
      });
      build();
    }
  };

  /* =====================================================================
   *  步骤 3：描四个点
   * ===================================================================== */
  var step3 = {
    tag: "描四点", title: "挡板停在四个高度，描下四个点",
    q: "挡板从 20 mm 升到 320 mm，白纸上会留下四个点。<em>这四个高度为什么正好取这四个数？</em>",
    concl: "挡板依次停在 1:4:9:16 的四个高度（20、80、180、320 mm），让小球在同一初速度下留下四个点——为下一步「定时间」做准备。",
    cam: { pos: [0.22, -0.02, 1.22], target: [0.12, -0.17, 0], fov: 42 },
    controls:
      '<div class="ctl-btns" id="plateBtns">' +
      HEIGHTS.map(function (h, i) { return '<button class="ctl-btn' + (i === 1 ? " active" : "") + '" data-i="' + i + '">' + (i + 1) + '档 ' + h + ' mm</button>'; }).join("") +
      '</div>' +
      '<div class="ctl-btns"><button class="ctl-btn primary" id="dropBtn">▶ 释放钢球</button><button class="ctl-btn warn" id="clrBtn">清空记录</button></div>',
    readout: '<div id="hitTable"></div>',
    enter: function (env) {
      var st = { plate: 1, flying: false, phase: "", t: 0, u: 0, curH: 80 };
      var ball = null, trail = null, trailPts = [], plateMesh = null;

      function hitRows() {
        if (!PROJ.hit.size) return '<div class="card"><div class="k">已描下的点</div><div style="font-size:13px;color:#8ba0b2;margin-top:4px">还没有记录：选一个挡板档位，点「释放钢球」</div></div>';
        var arr = HEIGHTS.map(function (h, i) {
          if (!PROJ.hit.has(i)) return "";
          var t = Math.sqrt(2 * (h / 1000) / G);
          var x = PROJ.hitV0 * t * 1000;
          return '<div class="card"><div class="k">P' + (i + 1) + '　y = ' + h + ' mm</div><div class="v">' + x.toFixed(1) + '<small>mm</small></div></div>';
        }).join("");
        return '<div class="grid2">' + arr + '</div>';
      }

      function build() {
        wipe(env);
        addBoard(env, env.group);
        addRamp(env.group, 1);
        plateMesh = addPlate(env.group, HEIGHTS[st.plate]);
        /* 已记录的描点 */
        HEIGHTS.forEach(function (h, i) {
          if (!PROJ.hit.has(i)) return;
          var t = Math.sqrt(2 * (h / 1000) / G);
          addPointMarker(env, PROJ.hitV0 * t * 1000, h, "P" + (i + 1));
        });
        ball = makeBall(); ball.position.copy(onRamp(MARK_S[1])); env.add(ball);
        trailPts = []; trail = null;
        env.readout(hitRows());
        env.hud("当前挡板：h = " + HEIGHTS[st.plate] + " mm　·　刻线②，v₀ = 1.50 m/s");
      }

      function startDrop() {
        if (st.flying) return;
        st.flying = true; st.phase = "roll"; st.u = 0; st.t = 0;
        if (trail) { env.group.remove(trail); Lab.disposeObj(trail); trail = null; }
        trailPts = [];
      }

      env.on("plateBtns", "click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        st.plate = Number(b.dataset.i);
        Array.prototype.forEach.call(document.querySelectorAll("#plateBtns button"), function (x) { x.classList.toggle("active", x === b); });
        /* 只换挡板位置，不重建整个场景：重搭最简单 */
        build();
      });
      env.on("dropBtn", "click", startDrop);
      env.on("clrBtn", "click", function () { PROJ.hit.clear(); build(); });

      env.onFrame(function (dt) {
        if (!st.flying) return;
        var h = HEIGHTS[st.plate], H = h / 1000;
        if (st.phase === "roll") {
          st.u += dt / 0.55;
          if (st.u >= 1) { st.u = 1; st.phase = "fly"; st.t = 0; }
          ball.position.copy(pathPoint(1, Math.min(1, st.u)));
        }
        if (st.phase === "fly") {
          st.t += dt;
          var x = DEFAULT_V0 * st.t, y = -0.5 * G * st.t * st.t;
          var tHit = Math.sqrt(2 * H / G);
          if (st.t >= tHit) {
            x = DEFAULT_V0 * tHit; y = -H;
            ball.position.set(x, y, 0);
            st.flying = false;
            if (!PROJ.hit.has(st.plate)) { PROJ.hit.add(st.plate); PROJ.hitV0 = DEFAULT_V0; }
            addPointMarker(env, x * 1000, h, "P" + (st.plate + 1));
            env.readout(hitRows());
            env.hud("第 " + (st.plate + 1) + " 个点已描下：<b>y = " + h + " mm，x = " + (x * 1000).toFixed(1) + " mm</b><br>换个档位，再释放一次");
            trailingStop();
            return;
          }
          ball.position.set(x, y, 0);
          trailPts.push(new T.Vector3(x, y, 0));
          if (!trail) {
            trail = makeLine(trailPts, 0xffb347, { opacity: 0.9 });
            env.add(trail);
          } else {
            trail.geometry.dispose();
            trail.geometry = new T.BufferGeometry().setFromPoints(trailPts);
          }
        }
      });
      function trailingStop() { /* 轨迹保留 */ }

      build();
    }
  };

  /* =====================================================================
   *  步骤 4：定时间间隔
   * ===================================================================== */
  var step4 = {
    tag: "定时间", title: "没有计时器，怎么定「相等时间间隔」？",
    q: "桌上没有计时器。怎么知道钢球落到这四个高度<em>分别用了多长时间</em>？",
    concl: "y 的比是 1:4:9:16 ⟹ 时间的比是 1:2:3:4。四个点恰好是等时间间隔：T = 0.0639 s，不需要秒表。",
    cam: { pos: [0.22, -0.04, 1.22], target: [0.12, -0.17, 0], fov: 42 },
    controls: '<div class="ctl-btns"><button class="ctl-btn active" id="tgTime">时间标注：开</button></div>',
    readout: '<div class="grid4" id="tCards"></div><div class="card" style="margin-top:8px"><div class="k">相邻时间间隔 T</div><div class="v">0.0639<small>s · 处处相等</small></div></div>',
    enter: function (env) {
      var show = true;
      function build() {
        wipe(env);
        addBoard(env, env.group);
        var pts = stdPoints(DEFAULT_V0);
        var labels = [];
        pts.forEach(function (p, i) {
          addPointMarker(env, p.x, p.y, "P" + (i + 1));
          /* 从点向 y 轴作水平虚线 */
          env.add(makeLine([new T.Vector3(0, -p.y / 1000, 0), new T.Vector3(p.x / 1000, -p.y / 1000, 0)], 0x4fd8ff, { dash: [0.01, 0.009], opacity: 0.35 }));
          if (show) {
            var t1 = p.t.toFixed(3);
            var s = env.label("t" + (i + 1) + " = " + t1 + " s", { fontSize: 27, color: "#a8ecff", bg: "rgba(7,20,30,.8)", border: "rgba(79,216,255,.4)", scale: 0.00082 });
            s.position.set(p.x / 1000 + 0.07, -p.y / 1000 + 0.024, 0.0); env.add(s);
            var r = env.label("y" + (i + 1) + " = " + p.y + " mm", { fontSize: 24, color: "#ffd9a3", scale: 0.00074 });
            r.position.set(0.045, -p.y / 1000 - 0.018, 0); env.add(r);
          }
        });
        env.readout(
          '<div class="grid4">' + pts.map(function (p, i) {
            return '<div class="card"><div class="k">P' + (i + 1) + '　y=' + p.y + 'mm</div><div class="v">' + p.t.toFixed(3) + '<small>s</small></div></div>';
          }).join("") + '</div>' +
          '<div class="card" style="margin-top:8px"><div class="k">t = √(2y/g)　→　t₁ : t₂ : t₃ : t₄ = 1 : 2 : 3 : 4</div>' +
          '<div class="v">T = 0.0639<small>s · 相邻间隔处处相等</small></div></div>'
        );
        env.hud(show ? "由 y = ½gt² 反推每个点的时间：t 之比 = 1 : 2 : 3 : 4" : "已隐藏时间标注");
      }
      env.on("tgTime", "click", function () {
        show = !show;
        var b = env.$("tgTime"); b.classList.toggle("active", show); b.textContent = "时间标注：" + (show ? "开" : "关");
        build();
      });
      build();
    }
  };

  /* =====================================================================
   *  步骤 5：水平是匀速
   * ===================================================================== */
  var step5 = {
    tag: "水平匀速", title: "相等时间里，水平位移相等吗？",
    q: "时间间隔既然相等了，看水平位移——<em>它每次都一样吗？</em>",
    concl: "相等时间内水平位移相等（Δx = 95.8 mm）⟹ 水平分运动是匀速直线运动，v₀ = Δx / T = 1.50 m/s。",
    cam: { pos: [0.22, -0.02, 1.24], target: [0.15, -0.17, 0], fov: 42 },
    controls: '<div class="ctl-btns"><button class="ctl-btn active" id="tgDx">Δx 标注：开</button></div>',
    readout: '<div class="grid4" id="dxCards"></div><div class="card" style="margin-top:8px"><div class="k">v₀ = Δx / T</div><div class="v">1.50<small>m/s · 水平分运动是匀速直线运动</small></div></div>',
    enter: function (env) {
      var show = true;
      function build() {
        wipe(env);
        addBoard(env, env.group);
        var pts = stdPoints(DEFAULT_V0);
        pts.forEach(function (p, i) { addPointMarker(env, p.x, p.y, "P" + (i + 1)); });
        /* 竖直参考虚线到 x 轴 */
        pts.forEach(function (p) { env.add(makeLine([new T.Vector3(p.x / 1000, 0, 0), new T.Vector3(p.x / 1000, -p.y / 1000, 0)], 0x4fd8ff, { dash: [0.01, 0.009], opacity: 0.32 })); });
        if (show) {
          for (var i = 0; i < 3; i++) {
            var x1 = pts[i].x / 1000, x2 = pts[i + 1].x / 1000;
            var yy = 0.038;
            env.add(makeLine([new T.Vector3(x1, yy, 0.02), new T.Vector3(x2, yy, 0.02)], 0x7cff4f, { opacity: 0.95 }));
            var s = env.label("Δx" + "₁₂₃".charAt(i), { fontSize: 28, color: "#b9ffa9", bg: "rgba(7,20,8,.82)", border: "rgba(124,255,79,.45)", scale: 0.00078 });
            s.position.set((x1 + x2) / 2, yy + 0.034, 0.03); env.add(s);
            /* 端点小竖线 */
            env.add(makeLine([new T.Vector3(x1, yy - 0.014, 0.02), new T.Vector3(x1, yy + 0.014, 0.02)], 0x7cff4f, {}));
            env.add(makeLine([new T.Vector3(x2, yy - 0.014, 0.02), new T.Vector3(x2, yy + 0.014, 0.02)], 0x7cff4f, {}));
          }
          var hl = env.label("三段水平位移完全相等：Δx = 95.8 mm", { fontSize: 30, color: "#b9ffa9", bg: "rgba(7,20,8,.85)", border: "rgba(124,255,79,.45)", scale: 0.00082 });
          hl.position.set(0.24, 0.118, 0.02); env.add(hl);
        }
        var dx = [pts[1].x - pts[0].x, pts[2].x - pts[1].x, pts[3].x - pts[2].x];
        env.readout(
          '<div class="grid4">' +
          '<div class="card"><div class="k">Δx₁</div><div class="v">' + dx[0].toFixed(1) + '<small>mm</small></div></div>' +
          '<div class="card"><div class="k">Δx₂</div><div class="v">' + dx[1].toFixed(1) + '<small>mm</small></div></div>' +
          '<div class="card"><div class="k">Δx₃</div><div class="v">' + dx[2].toFixed(1) + '<small>mm</small></div></div>' +
          '<div class="card"><div class="k">T</div><div class="v">0.0639<small>s</small></div></div>' +
          '</div>' +
          '<div class="card" style="margin-top:8px"><div class="k">v₀ = Δx / T = 95.8 mm ÷ 0.0639 s</div><div class="v">1.50<small>m/s · 水平分运动是匀速直线运动</small></div></div>'
        );
        env.hud(show ? "相邻两点的水平距离：<b>Δx = 95.8 mm</b>，三段完全相等" : "已隐藏 Δx 标注");
      }
      env.on("tgDx", "click", function () {
        show = !show; var b = env.$("tgDx"); b.classList.toggle("active", show); b.textContent = "Δx 标注：" + (show ? "开" : "关"); build();
      });
      build();
    }
  };

  /* =====================================================================
   *  步骤 6：换一条刻线
   * ===================================================================== */
  var step6 = {
    tag: "换刻线", title: "换一条刻线，抛物线会怎样？",
    q: "换一条刻线释放，初速度 v₀ 变了——<em>轨迹的形状还是抛物线吗？怎么从图上读出 v₀？</em>",
    concl: "三条轨迹都满足 y = kx²，只是 k = g / (2v₀²) 不同：v₀ 越大曲线越平；由 k 也能反推 v₀ = √(g / 2k)。",
    cam: { pos: [0.22, -0.03, 1.24], target: [0.15, -0.17, 0], fov: 42 },
    controls: '<div class="ctl-btns" id="markBtns">' + MARKS.map(function (m, i) { return '<button class="ctl-btn' + (i === 1 ? " active" : "") + '" data-i="' + i + '">刻线' + m.label + ' v₀=' + m.v0.toFixed(2) + '</button>'; }).join("") + '</div>',
    readout: '<div class="grid2" id="mkCards"></div>',
    enter: function (env) {
      var sel = 1;
      function build() {
        wipe(env);
        addBoard(env, env.group);
        /* 三条轨迹：未选中的淡显 */
        MARKS.forEach(function (m, i) {
          var pts = trajPoints(0, 0, m.v0, 0, -0.345, 0.51);
          var c = [0xffb347, 0x4fd8ff, 0x7cff4f][i];
          env.add(makeLine(pts, c, { opacity: i === sel ? 0.98 : 0.22, dash: i === sel ? null : [0.012, 0.012] }));
        });
        var v0 = MARKS[sel].v0, k = G / (2 * v0 * v0);
        var pts = stdPoints(v0);
        pts.forEach(function (p, i) { addPointMarker(env, p.x, p.y, "P" + (i + 1), [0xffb347, 0x4fd8ff, 0x7cff4f][sel]); });
        env.readout(
          '<div class="card"><div class="k">刻线' + MARKS[sel].label + ' 的初速度 v₀</div><div class="v">' + v0.toFixed(2) + '<small>m/s</small></div></div>' +
          '<div class="card"><div class="k">k = g / (2v₀²)</div><div class="v">' + k.toFixed(2) + '<small>m⁻¹</small></div></div>' +
          '<div class="card"><div class="k">校核：k · x₄² （x₄=' + (pts[3].x / 1000).toFixed(3) + ' m）</div><div class="v">' + (k * Math.pow(pts[3].x / 1000, 2)).toFixed(3) + '<small>m ≈ 0.320 m ✓</small></div></div>' +
          '<div class="card"><div class="k">由 k 反求 v₀ = √(g / 2k)</div><div class="v">' + Math.sqrt(G / (2 * k)).toFixed(2) + '<small>m/s</small></div></div>'
        );
        env.hud("刻线" + MARKS[sel].label + "：v₀ = " + v0.toFixed(2) + " m/s　→　y = kx²，k = " + k.toFixed(2) + " m⁻¹<br>v₀ 越大，抛物线越「平」");
      }
      env.on("markBtns", "click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        sel = Number(b.dataset.i);
        Array.prototype.forEach.call(document.querySelectorAll("#markBtns button"), function (x) { x.classList.toggle("active", x === b); });
        build();
      });
      build();
    }
  };

  /* =====================================================================
   *  步骤 7：两种偏大（误差）
   * ===================================================================== */
  var step7 = {
    tag: "误差", title: "哪两种毛病会让 v₀ 测偏大？",
    q: "钢球有半径、斜槽末端没调平——<em>它们各会让测量值怎么偏？</em>",
    concl: "两类系统误差都让 v₀ 测偏大，但偏法不同：球半径是越靠上的点偏得越多（√(1+r/y)−1）；末端上翘是每一档都偏，而且 Δx 不再相等。修法：按球心（y 加 r）量、把槽调回水平。",
    cam: { pos: [0.02, 0.2, 1.14], target: [0.03, -0.09, 0], fov: 42 },
    controls:
      '<div class="ctl-row"><div class="ctl-label"><span>钢球半径 r（量到球面而不是球心）</span><b id="v_r">6 mm</b></div><input type="range" id="s_r" min="0" max="8" step="1" value="6"></div>' +
      '<div class="ctl-row"><div class="ctl-label"><span>末端上翘角 θ</span><b id="v_th7">0°</b></div><input type="range" id="s_th7" min="0" max="10" step="1" value="0"></div>',
    readout: '<div id="errCards"></div>',
    enter: function (env) {
      var st = { r: 6, th: 0 };
      function build() {
        wipe(env);
        addBoard(env, env.group);
        var th = st.th * Math.PI / 180;
        var v0 = DEFAULT_V0;
        var vx = v0 * Math.cos(th), vy0 = v0 * Math.sin(th);
        var segLen = 0.10;
        var ex = B.x + segLen * Math.cos(th), ey = B.y + segLen * Math.sin(th) + R_BALL;
        /* 理想轨迹（青虚线） */
        env.add(makeLine(trajPoints(0, 0, v0, 0, -0.345, 0.51), 0x4fd8ff, { dash: [0.012, 0.01], opacity: 0.55 }));
        /* 实际上翘轨迹（橙） */
        env.add(makeLine(trajPoints(ex, ey, vx, vy0, -0.345, 0.51), 0xffb347, { opacity: 0.95 }));
        var ball = makeBall(); ball.position.set(ex, ey, 0); env.add(ball);
        /* 逐点反算 v₀（假设末端上翘 θ） */
        var xs = [], vs = [];
        HEIGHTS.forEach(function (h) {
          var H = h / 1000;
          var t = (vy0 + Math.sqrt(vy0 * vy0 + 2 * G * (H + ey))) / G;
          var x = ex + vx * t;
          xs.push(x * 1000);
          vs.push(x * Math.sqrt(G / (2 * H)));
        });
        var dxs = [xs[1] - xs[0], xs[2] - xs[1], xs[3] - xs[2]];
        var pct = HEIGHTS.map(function (h) { return st.r === 0 ? 0 : (Math.sqrt(1 + st.r / h) - 1) * 100; });

        env.readout(
          '<div class="card"><div class="k">① 球半径 r=' + st.r + ' mm：v₀测/v₀ − 1 = √(1+r/y) − 1</div>' +
          '<div class="v" style="font-size:13.5px;letter-spacing:0">' + pct.map(function (p, i) { return "y=" + HEIGHTS[i] + "mm: +" + p.toFixed(1) + "%"; }).join("　") + '</div>' +
          '<div style="font-size:12px;color:#8ba0b2;margin-top:4px">越靠上的点（y 越小）偏得越多</div></div>' +
          '<div class="card"><div class="k">② 末端上翘 θ=' + st.th + '°：按 v₀=x√(g/2y) 逐点反算</div>' +
          '<div class="v" style="font-size:13.5px">' + vs.map(function (v) { return v.toFixed(2); }).join(" · ") + '</div>' +
          '<div style="font-size:12px;color:#8ba0b2;margin-top:4px">真实 v₀ = 1.50 m/s → ' + (st.th > 0 ? "每一档都偏大" : "未上翘，无偏差") + '</div></div>' +
          '<div class="card"><div class="k">相邻 Δx / mm（上翘后是否仍相等）</div>' +
          '<div class="v" style="font-size:13.5px">' + dxs.map(function (d) { return d.toFixed(1); }).join(" · ") + '</div></div>'
        );
        env.hud(st.th > 0 ? "末端上翘：小球先向上再下落，反算的 v₀ 每档都偏大，Δx 也不再相等" : "拖动滑块改变球半径 / 上翘角，看误差怎么变");
      }
      env.on("s_r", "input", function (e) { st.r = Number(e.target.value); env.$("v_r").textContent = st.r + " mm"; build(); });
      env.on("s_th7", "input", function (e) { st.th = Number(e.target.value); env.$("v_th7").textContent = st.th + "°"; build(); });
      build();
    }
  };

  /* =====================================================================
   *  步骤 8：考核
   * ===================================================================== */
  var QUIZ = [
    {
      q: "本实验为什么不需要秒表也能确定「相等的时间间隔」？",
      opts: ["斜槽上的刻线标着时间，读出来就行", "竖直分运动是自由落体：y 之比 1:4:9:16 ⟹ 时间之比 1:2:3:4", "挡板自带光电计时器", "钢球每次滚下的速度都一样，所以时间一样"],
      ans: 1,
      exp: "由 y = ½gt² 得 t = √(2y/g)，y 取 1:4:9:16 时 t 正好是 1:2:3:4，相邻间隔相等（T = 0.0639 s）。"
    },
    {
      q: "如果斜槽末端向上翘（没有调水平），下列说法正确的是？",
      opts: ["平抛变成了斜向上抛，竖直方向不再是从静止开始的自由落体", "小球离开槽口后仍做平抛运动，只是 v₀ 大一点", "水平方向也不再是匀速运动", "竖直方向照样是自由落体，只是时间变短"],
      ans: 0,
      exp: "末端上翘时初速度有竖直分量 vy₀ > 0，小球先上升再下落；竖直方向不再是「初速为零、加速度 g」的自由落体，等时间间隔关系被破坏。"
    },
    {
      q: "测得四个点 y = 20、80、180、320 mm 对应 x = 95.8、191.7、287.5、383.3 mm，取 g = 9.8 m/s²，则 v₀ 约为？",
      opts: ["1.05 m/s", "1.50 m/s", "1.90 m/s", "0.75 m/s"],
      ans: 1,
      exp: "任取一点：v₀ = x√(g/2y)。用 y = 0.080 m、x = 0.1917 m：v₀ = 0.1917×√(9.8/0.16) ≈ 1.50 m/s；四点算出来都相同，才说明水平是匀速。"
    },
    {
      q: "用同一套装置，换用更高的一条刻线释放小球，下列哪个物理量会变大？",
      opts: ["抛出的高度", "重力加速度 g", "初速度 v₀", "相邻点的时间间隔 T"],
      ans: 2,
      exp: "刻线越高，小球滚到槽口获得的水平初速度 v₀ 越大；四个高度没变，所以时间间隔 T 仍由 y 决定，不变。"
    }
  ];

  var step8 = {
    tag: "考核", title: "过关检测：平抛实验四问",
    q: "把前七步连起来用一遍，选出你认为正确的选项。",
    concl: "回顾主线：竖直定时间（1:4:9:16）→ 水平测速度（Δx 恒定）→ y = kx² 校核 → 排除两类偏大误差。",
    cam: { pos: [0.35, 0.3, 1.6], target: [0.08, -0.08, 0], fov: 42 },
    controls: '<div id="pqWrap"></div>',
    readout: '<div class="card score-card"><div class="k">已答对</div><div class="v" id="pqScore">0 / 4</div></div>',
    enter: function (env) {
      addBoard(env, env.group);
      addRamp(env.group, 1);
      addPlate(env.group, 80);
      var pts = stdPoints(DEFAULT_V0);
      pts.forEach(function (p, i) { addPointMarker(env, p.x, p.y, "P" + (i + 1)); });
      env.hud("过关检测：答完四题，就可以去挑战下一门 3D 实验啦");

      var html = QUIZ.map(function (q, qi) {
        return '<div class="quiz-q">' + (qi + 1) + '. ' + q.q + '</div>' +
          '<div class="opts" data-q="' + qi + '">' + q.opts.map(function (o, oi) {
            return '<button class="opt" data-q="' + qi + '" data-o="' + oi + '">' + String.fromCharCode(65 + oi) + '. ' + o + '</button>';
          }).join("") + '</div>' +
          '<div class="quiz-exp" id="pexp-' + qi + '">' + q.exp + '</div>';
      }).join("");
      env.controls(html);
      var score = 0, answered = 0;
      var wrap = env.$("controls");
      wrap.addEventListener("click", function (e) {
        var b = e.target.closest(".opt"); if (!b) return;
        var qi = Number(b.dataset.q), oi = Number(b.dataset.o);
        var group = wrap.querySelector('.opts[data-q="' + qi + '"]');
        if (group.dataset.done) return;
        group.dataset.done = "1"; answered++;
        var correct = QUIZ[qi].ans;
        Array.prototype.forEach.call(group.children, function (el, k) {
          el.classList.add("disabled");
          if (k === correct) el.classList.add("right");
        });
        if (oi !== correct) b.classList.add("wrong"); else score++;
        var exp = wrap.querySelector("#pexp-" + qi); if (exp) exp.classList.add("show");
        var sc = env.$("pqScore"); if (sc) sc.textContent = score + " / " + QUIZ.length;
        if (answered === QUIZ.length && score === QUIZ.length) {
          sc.innerHTML = score + " / " + QUIZ.length + "　🎉 全对！";
          env.hud("全对！🎉 你已经掌握了平抛实验的全部推理链：分解 → 定时间 → 测速度 → 校核 → 排除误差");
        }
      });
    }
  };

  /* ---------- 启动 ---------- */
  window.Lab.start({
    title: "实验：探究平抛运动的特点",
    steps: [step0, step1, step2, step3, step4, step5, step6, step7, step8]
  });
})();