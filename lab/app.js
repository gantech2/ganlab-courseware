/* 甘的实验室 · 3D 探究工作台 —— 路由 / 大厅 / 通用探究工作台模板 */
import { icon, brandMark } from './assets/icons.js';
import { loadThree } from './core/three-loader.js';

const app = document.getElementById('gx-app');
const toastEl = document.getElementById('gx-toast');
let catalog = [];
let viewCleanup = null;
let routeToken = 0;

const SUBJECT_LABEL = { phys: '物理', chem: '化学', geo: '地理', bio: '生物' };
const ARCH_LABEL = {
  measure: '测量探究', factor: '变量控制', process: '流程调控',
  observe: '观察识别', simulate: '过程推演'
};
const SUBJECT_COLOR = { phys: '#FFB454', chem: '#B99CFF', geo: '#4FD8C4', bio: '#FF8FB1' };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

let toastTimer = 0;
function toast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2300);
}

/* ============================================================
   Hub
   ============================================================ */
function badgeSvg(lesson) {
  const color = SUBJECT_COLOR[lesson.subject] || '#C6F24E';
  return `<svg class="gx-badge-svg" viewBox="0 0 96 64" role="img" aria-label="${esc(lesson.code)} 实验徽章">
    <rect x="0" y="0" width="96" height="64" fill="#091118"/>
    <g stroke="#223544" stroke-width="1">
      <path d="M0 16H96M0 32H96M0 48H96M24 0V64M48 0V64M72 0V64" opacity=".55"/>
    </g>
    <path d="M22 44 C38 44 62 20 78 14" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/>
    <circle cx="22" cy="44" r="3" fill="${color}"/>
    <circle cx="40" cy="33" r="2.2" fill="${color}"/>
    <circle cx="56" cy="24" r="2.2" fill="${color}"/>
    <circle cx="78" cy="14" r="2.8" fill="#F4EFE3"/>
    <path d="M14 48H64" stroke="#44586A" stroke-width="1"/>
    <text x="12" y="57" fill="#7B8E9E" font-size="7" font-family="monospace">${esc(lesson.code)}</text>
  </svg>`;
}

function heroSvg(lesson) {
  const color = SUBJECT_COLOR[lesson.subject] || '#C6F24E';
  return `<svg class="gx-hero-svg" viewBox="0 0 560 380" role="img" aria-label="平抛运动频闪轨迹示意图">
    <rect width="560" height="380" fill="#091118"/>
    <g stroke="#1c2f3d" stroke-width="1">
      ${Array.from({ length: 13 }, (_, i) => `<path d="M${40 + i * 40} 40V330"/>`).join('')}
      ${Array.from({ length: 8 }, (_, i) => `<path d="M40 ${40 + i * 40}H520"/>`).join('')}
    </g>
    <g stroke="#2f4658" stroke-width="1.2" opacity=".8">
      <path d="M64 44V330H508"/>
    </g>
    <g fill="#7B8E9E" font-family="monospace" font-size="10">
      <text x="24" y="50">y</text><text x="514" y="334">x</text>
      <text x="72" y="352">O</text>
    </g>
    <g stroke="#44586A" stroke-width="1" opacity=".7">
      <path d="M92 110v220M92 146v184M92 186v144M92 232v98"/>
    </g>
    <circle cx="92" cy="110" r="5" fill="${color}"/>
    <path d="M92 110 C 210 110, 360 180, 458 318" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>
    <g fill="#091118" stroke="${color}" stroke-width="2">
      <circle cx="196" cy="122" r="5"/>
      <circle cx="288" cy="164" r="5"/>
      <circle cx="370" cy="226" r="5"/>
      <circle cx="441" cy="294" r="5"/>
    </g>
    <g fill="${color}" opacity=".65">
      <circle cx="196" cy="122" r="1.8"/><circle cx="288" cy="164" r="1.8"/>
      <circle cx="370" cy="226" r="1.8"/><circle cx="441" cy="294" r="1.8"/>
    </g>
    <path d="M92 110 H 178" stroke="#FFC24B" stroke-width="1.4" stroke-dasharray="4 4"/>
    <path d="M180 110 l -9 -4.5 v 9 z" fill="#FFC24B"/>
    <text x="190" y="104" fill="#FFC24B" font-family="monospace" font-size="11">v₀</text>
    <g transform="translate(360 38)">
      <rect width="166" height="54" rx="3" fill="rgba(11,17,23,.86)" stroke="#2b3d4c"/>
      <text x="14" y="22" fill="#C6F24E" font-family="monospace" font-size="10" letter-spacing="1.4">${esc(lesson.code)}</text>
      <text x="14" y="40" fill="#B4C4D0" font-family="monospace" font-size="10">${esc(lesson.archetypeLabel || '测量探究')} · ${lesson.minutes || 14} MIN</text>
    </g>
    <g transform="translate(40 38)">
      <text x="0" y="14" fill="#7B8E9E" font-family="monospace" font-size="10" letter-spacing="1.6">STROBE TRACE / 4 PHASES</text>
    </g>
  </svg>`;
}

function readSaved(code) {
  try {
    const raw = localStorage.getItem(`gx:v1:${code}`);
    return raw ? JSON.parse(raw) : null;
  } catch (_) { return null; }
}

function savedPassCount(code) {
  const s = readSaved(code);
  if (!s || !Array.isArray(s.passed)) return 0;
  return s.passed.filter(Boolean).length;
}

function renderHub() {
  document.title = '3D 探究工作台 · 甘的实验室';
  const ready = catalog.filter((c) => c.ready);
  const first = ready[0] || catalog[0];
  const filters = { subject: 'all', arch: 'all', q: '' };

  const subjectCounts = { all: ready.length };
  const archCounts = { all: ready.length };
  for (const c of ready) {
    subjectCounts[c.subject] = (subjectCounts[c.subject] || 0) + 1;
    archCounts[c.archetype] = (archCounts[c.archetype] || 0) + 1;
  }
  const subjects = [['all', '全部学科'], ['phys', '物理'], ['chem', '化学'], ['geo', '地理'], ['bio', '生物']];
  const archs = [['all', '全部类型'], ['measure', '测量探究'], ['factor', '变量控制'], ['process', '流程调控'], ['observe', '观察识别'], ['simulate', '过程推演']];

  const filterGroup = (title, key, items, counts) => `
    <div class="gx-filter-group">
      <div class="gx-filter-title">${title}</div>
      <div class="gx-filter-list" data-filter-group="${key}">
        ${items.map(([id, label]) => `<button type="button" class="gx-filter-btn ${id === 'all' ? 'is-active' : ''}" data-action="filter" data-key="${key}" data-value="${id}">
          <span>${label}</span><span class="gx-filter-count">${counts[id] || 0}</span>
        </button>`).join('')}
      </div>
    </div>`;

  const hero = first ? `
    <section class="gx-hero" aria-labelledby="gx-hero-title">
      <div class="gx-hero-copy">
        <span class="gx-eyebrow">本周实验台 · WEEKLY BENCH</span>
        <h1 id="gx-hero-title">${esc(first.title)}</h1>
        <p class="gx-hero-hook">${esc(first.hook)}</p>
        <div class="gx-hero-meta">
          <span class="gx-chip">${esc(first.code)}</span>
          <span class="gx-chip">${esc(first.archetypeLabel)}</span>
          <span class="gx-chip">约 ${first.minutes || 14} 分钟</span>
          <span class="gx-chip">四幕探究</span>
          <span class="gx-chip">${esc(first.textbook?.edition || '')} · ${esc(first.textbook?.volume || '')}</span>
        </div>
        <div class="gx-hero-actions">
          <a class="gx-btn gx-btn-primary" href="#/e/${esc(first.code)}">进入工作台 ${icon('arrow-right', 16)}</a>
          <button type="button" class="gx-btn gx-btn-ghost gx-btn-sm" data-action="about">${icon('info', 16)} 授权与说明</button>
        </div>
      </div>
      <div class="gx-hero-visual">${heroSvg(first)}</div>
    </section>` : `
    <section class="gx-hero"><div class="gx-hero-copy"><span class="gx-eyebrow">本周实验台</span><h1 id="gx-hero-title">实验正在进场</h1><p class="gx-hero-hook">首批原创实验正在整理中，稍后再来看看。</p></div></section>`;

  const totalStamps = savedPassCount('GL-PHY-05');

  app.innerHTML = `
    <div class="gx-hub">
      <header class="gx-commandbar">
        <a class="gx-brand" href="#/" aria-label="甘的实验室 · 3D 探究工作台 首页">
          ${brandMark(34)}
          <span class="gx-brand-text"><strong>甘的实验室</strong><span>3D 探究工作台 · BENCH &amp; LEDGER</span></span>
        </a>
        <label class="gx-cmd-search">
          ${icon('search', 18)}
          <input id="gx-search" type="search" placeholder="搜索实验、知识点、教材章节…" autocomplete="off" aria-label="搜索实验">
          <kbd>Ctrl K</kbd>
        </label>
        <div class="gx-cmd-actions">
          <span class="gx-stamp-pill" title="已完成环节获得的印章">${icon('stamp', 15)} 印章 ${totalStamps}/4</span>
          <button type="button" class="gx-btn gx-btn-ghost gx-btn-sm" data-action="about">授权说明</button>
        </div>
      </header>

      <div class="gx-hub-grid">
        <aside class="gx-filter-rail" aria-label="筛选实验">
          ${filterGroup('学科', 'subject', subjects, subjectCounts)}
          ${filterGroup('探究类型', 'arch', archs, archCounts)}
          <p class="gx-filter-note">当前为「首批试点」：只陈列已按新规范重写、并通过原创与许可检查的实验；其余课程分批开放。</p>
        </aside>

        <main class="gx-hub-main">
          ${hero}
          <div class="gx-section-head">
            <h2>按册次陈列</h2>
            <span class="gx-section-count" id="gx-count"></span>
          </div>
          <div id="gx-shelf"></div>
          <div class="gx-pending-row">
            ${icon('layers', 16)}
            <span>其余 53 门实验正在按新模板逐门重写（新编号、新文案、新题库、新场景），完成后会出现在这排书架上；未完成的不会用占位内容充数。</span>
          </div>
        </main>
      </div>

      <footer class="gx-footer">
        <span>© 2026 甘的实验室 · 3D 探究工作台（首批试点 v1）</span>
        <span>全部实验文字、模型、图标与界面为原创 · 渲染引擎 three.js（MIT）</span>
      </footer>
    </div>`;

  const shelf = document.getElementById('gx-shelf');
  const countEl = document.getElementById('gx-count');
  const searchEl = document.getElementById('gx-search');

  function currentList() {
    const kw = filters.q.trim().toLowerCase();
    return ready.filter((c) => {
      if (filters.subject !== 'all' && c.subject !== filters.subject) return false;
      if (filters.arch !== 'all' && c.archetype !== filters.arch) return false;
      if (kw) {
        const hay = [c.code, c.title, c.shortTitle, c.hook, c.subjectLabel, c.archetypeLabel,
          ...(c.tags || []), c.textbook?.volume, c.textbook?.chapter].join(' ').toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }

  function renderShelf() {
    const list = currentList();
    countEl.textContent = `${list.length} 门可做`;
    if (!list.length) {
      shelf.innerHTML = `<div class="gx-empty">当前筛选条件下暂无已开放实验。清除筛选或换个关键词试试。</div>`;
      return;
    }
    const groups = new Map();
    for (const c of list) {
      const key = `${c.textbook?.edition || ''} · ${c.textbook?.volume || ''}|${c.textbook?.chapter || ''}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(c);
    }
    shelf.innerHTML = [...groups.entries()].map(([key, items]) => {
      const [book, chapter] = key.split('|');
      return `
        <section class="gx-book-group">
          <div class="gx-book-head"><span>${esc(book)}</span><span class="gx-mono">${esc(chapter)}</span></div>
          ${items.map((c) => {
            const p = savedPassCount(c.code);
            return `<a class="gx-lesson-row" href="#/e/${esc(c.code)}">
              ${badgeSvg(c)}
              <div class="gx-row-body">
                <div class="gx-row-kicker">${esc(c.code)} · ${esc(c.archetypeLabel)} · ${esc(c.subjectLabel)}${p >= 4 ? ' · 已完成' : p > 0 ? ` · 已获 ${p}/4 印章` : ''}</div>
                <div class="gx-row-title">${esc(c.title)}</div>
                <div class="gx-row-hook">${esc(c.hook)}</div>
                <div class="gx-row-meta">
                  <span>${esc(c.textbook?.volume || '')}</span><span>${esc(c.textbook?.chapter || '')}</span>
                  <span>约 ${c.minutes || 14} 分钟</span><span>${(c.tags || []).slice(0, 2).map(esc).join(' · ')}</span>
                </div>
              </div>
              <span class="gx-row-go">进入工作台 ${icon('arrow-right', 16)}</span>
            </a>`;
          }).join('')}
        </section>`;
    }).join('');
  }

  function onClick(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'filter') {
      const key = btn.dataset.key;
      filters[key] = btn.dataset.value;
      document.querySelectorAll(`[data-filter-group="${key}"] .gx-filter-btn`).forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      renderShelf();
    } else if (action === 'about') {
      openAboutDialog();
    }
  }
  function onInput(e) {
    if (e.target === searchEl) {
      filters.q = searchEl.value;
      renderShelf();
    }
  }
  function onKey(e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      searchEl.focus();
      searchEl.select();
    }
  }

  app.onclick = onClick;
  app.oninput = onInput;
  window.addEventListener('keydown', onKey);
  viewCleanup = () => {
    app.onclick = null;
    app.oninput = null;
    window.removeEventListener('keydown', onKey);
  };
  renderShelf();
}

function openAboutDialog() {
  const prev = document.getElementById('gx-modal-scrim');
  if (prev) prev.remove();
  const wrap = document.createElement('div');
  wrap.id = 'gx-modal-scrim';
  wrap.className = 'gx-modal-scrim';
  wrap.innerHTML = `
    <div class="gx-modal" role="dialog" aria-modal="true" aria-labelledby="gx-about-title">
      <h2 id="gx-about-title">关于原创与第三方许可</h2>
      <p>本工作台的实验选题依据国家课程标准中的知识点重新编写，所有界面文案、任务卡、过关题、3D 模型与场景代码均为「甘的实验室」原创，不包含任何第三方站点的图片、图标、字体、文案或题库。</p>
      <ul>
        <li><b>three.js</b>（r158，MIT License）：用于 3D 场景渲染，版权归 Three.js Authors，许可文本见仓库 <span class="gx-mono">lab/vendor/LICENSE-three.txt</span>。</li>
        <li><b>界面图标</b>：自绘 GX Icons，版权归甘的实验室。</li>
        <li><b>字体</b>：界面优先使用本机已安装的开源字体（得意黑、Noto Sans SC、JetBrains Mono），均为 SIL OFL 1.1 许可；未随包分发字体文件。</li>
        <li><b>实验内容</b>：© 2026 甘的实验室，原创内容；引用课标专名不主张版权。</li>
      </ul>
      <p>当前为首批试点，仅 <span class="gx-mono">GL-PHY-05</span> 已开放；其余实验仍在逐门重写。</p>
      <div class="gx-modal-foot"><button type="button" class="gx-btn gx-btn-primary gx-btn-sm" id="gx-about-close">知道了</button></div>
    </div>`;
  document.body.appendChild(wrap);
  const close = () => {
    wrap.remove();
    window.removeEventListener('keydown', onKey, true);
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  wrap.querySelector('#gx-about-close').addEventListener('click', close);
  window.addEventListener('keydown', onKey, true);
  wrap.querySelector('#gx-about-close').focus();
}

/* ============================================================
   Player：四幕测量探究模板
   ============================================================ */
const LESSON_LOADERS = {
  'GL-PHY-05': () => import('./lessons/GL-PHY-05/lesson.js')
};

function fmtAngle(deg) {
  const n = Number(deg) || 0;
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(1)}°`;
}

function freshState(manifest) {
  return {
    phase: 0,
    passed: manifest.phases.map(() => false),
    prediction: null,
    predictionDone: false,
    predicted: null,
    angleDeg: 8,
    trialAngle: null,
    v0: 1.6,
    dt: 0.1,
    captureDone: false,
    captured: null,
    records: [],
    evidence: [],
    evidenceChecked: false,
    evidenceOk: false,
    quizAnswers: manifest.quiz.map(() => -1),
    quizSubmitted: false,
    quizPassed: false,
    feedback: '',
    feedbackType: ''
  };
}

function loadState(manifest, code) {
  const fresh = freshState(manifest);
  const saved = readSaved(code);
  if (!saved || typeof saved !== 'object') return fresh;
  const st = { ...fresh, ...saved };
  st.passed = manifest.phases.map((_, i) => !!saved.passed?.[i]);
  st.phase = Math.max(0, Math.min(manifest.phases.length - 1, Number.isFinite(saved.phase) ? saved.phase : 0));
  st.quizAnswers = manifest.quiz.map((_, i) => Number.isInteger(saved.quizAnswers?.[i]) ? saved.quizAnswers[i] : -1);
  st.evidence = Array.isArray(saved.evidence) ? saved.evidence.slice(0, 3) : [];
  st.records = Array.isArray(saved.records) ? saved.records : [];
  st.feedback = '';
  st.feedbackType = '';
  return st;
}

async function renderPlayer(code) {
  const myToken = routeToken;
  document.title = '3D 探究工作台 · 甘的实验室';
  const lessonEntry = catalog.find((c) => c.code === code && c.ready);
  const loader = LESSON_LOADERS[code];
  if (!lessonEntry || !loader) {
    app.innerHTML = `<div class="gx-hub"><div class="gx-hub-grid" style="grid-template-columns:1fr"><main class="gx-hub-main">
      <section class="gx-hero"><div class="gx-hero-copy"><span class="gx-eyebrow">NO SUCH BENCH</span>
      <h1>这张实验台还没开放</h1><p class="gx-hero-hook">编码需要形如 GL-PHY-05，且必须是已完成重写的实验。</p>
      <div class="gx-hero-actions" style="margin-top:18px"><a class="gx-btn gx-btn-primary" href="#/">${icon('arrow-left', 16)} 回到实验大厅</a></div></div></section>
    </main></div></div>`;
    viewCleanup = null;
    return;
  }

  let lesson;
  try {
    lesson = (await loader()).default;
  } catch (err) {
    if (myToken !== routeToken) return;
    app.innerHTML = `<div class="gx-hub"><div class="gx-empty" style="margin:40px">实验加载失败：${esc(err.message)}</div></div>`;
    return;
  }
  if (myToken !== routeToken) return;
  const { manifest, model, createScene } = lesson;
  document.title = `${manifest.shortTitle} · 3D 探究工作台`;

  let state = loadState(manifest, code);
  const KEY = `gx:v1:${code}`;
  let scene = null;
  let anim = null;
  let rafId = 0;
  let lastTs = 0;
  let disposed = false;

  const playerHTML = `
    <div class="gx-player" id="gx-player">
      <header class="gx-title-rail">
        <a class="gx-icon-btn" href="#/" aria-label="回到实验大厅" title="回到实验大厅">${icon('arrow-left', 20)}</a>
        <span class="gx-title-code">NO. ${esc(manifest.code)}</span>
        <span class="gx-title-text">${esc(manifest.title)}</span>
        <div class="gx-title-right">
          <span class="gx-phase-count" id="gx-phase-count"></span>
          <button type="button" class="gx-icon-btn" id="gx-ledger-toggle" data-action="toggle-ledger" aria-label="打开实验手账" aria-expanded="false">${icon('note', 19)}</button>
          <button type="button" class="gx-btn gx-btn-ghost gx-btn-sm" data-action="fullscreen">${icon('expand', 15)} <span id="gx-full-label">沉浸模式</span></button>
        </div>
      </header>
      <div class="gx-player-grid">
        <nav class="gx-phase-rail" id="gx-phase-rail" aria-label="探究环节"></nav>
        <section class="gx-stage-col">
          <div class="gx-stage-viewport" id="gx-stage-viewport">
            <canvas id="gx-stage-canvas" aria-label="3D 实验舞台：拖动旋转，滚轮缩放，双击复位"></canvas>
            <div class="gx-hud" aria-live="off">
              <div class="gx-hud-ticket">
                <div class="gx-hud-kicker" id="gx-hud-kicker"></div>
                <div class="gx-hud-main" id="gx-hud-main"></div>
                <div class="gx-hud-readout gx-mono" id="gx-hud-readout"></div>
              </div>
            </div>
            <div class="gx-stage-hint">拖动旋转 · 滚轮缩放 · 双击复位</div>
            <div class="gx-webgl-fallback" id="gx-webgl-fallback" hidden>当前浏览器无法启动 WebGL 3D 舞台。<br>你仍然可以在下方操作并查看手账中的数据与图线；建议换用开启硬件加速的 Chrome / Edge。</div>
          </div>
          <section class="gx-tool-dock" id="gx-tool-dock" aria-label="仪器坞">
            <div class="gx-dock-head">
              <div class="gx-dock-kicker" id="gx-dock-kicker"></div>
              <h2 id="gx-dock-title"></h2>
              <p class="gx-dock-prompt" id="gx-dock-prompt"></p>
            </div>
            <div class="gx-dock-controls" id="gx-dock-controls"></div>
          </section>
        </section>
        <aside class="gx-ledger" id="gx-ledger" aria-label="实验手账">
          <div class="gx-ledger-head">
            <span class="gx-ledger-kicker">实验手账 / LEDGER</span>
            <span class="gx-ledger-code">${esc(manifest.code)}</span>
          </div>
          <div class="gx-ledger-body" id="gx-ledger-body"></div>
        </aside>
      </div>
      <div class="gx-drawer-scrim" data-action="close-ledger"></div>
    </div>`;
  app.innerHTML = playerHTML;

  const $ = (id) => document.getElementById(id);
  const playerEl = $('gx-player');
  const canvas = $('gx-stage-canvas');
  const stageEl = $('gx-stage-viewport');
  const fallbackEl = $('gx-webgl-fallback');
  const railEl = $('gx-phase-rail');
  const dockKicker = $('gx-dock-kicker');
  const dockTitle = $('gx-dock-title');
  const dockPrompt = $('gx-dock-prompt');
  const dockControls = $('gx-dock-controls');
  const ledgerBody = $('gx-ledger-body');
  const ledgerToggle = $('gx-ledger-toggle');
  const phaseCount = $('gx-phase-count');
  const hudKicker = $('gx-hud-kicker');
  const hudMain = $('gx-hud-main');
  const hudReadout = $('gx-hud-readout');
  const fullLabel = $('gx-full-label');
  const stateSnapshot = () => ({ ...state, animating: false, feedback: '', feedbackType: '' });

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(stateSnapshot())); } catch (_) { /* ignore */ }
  }

  function currentPhase() { return manifest.phases[state.phase]; }

  /* ---------- rendering ---------- */
  function renderRail() {
    phaseCount.textContent = `阶段 ${state.phase + 1} / ${manifest.phases.length}`;
    railEl.innerHTML = manifest.phases.map((p, i) => {
      const cls = ['gx-phase-item'];
      if (i === state.phase) cls.push('is-current');
      else if (state.passed[i]) cls.push('is-done');
      return `<button type="button" class="${cls.join(' ')}" data-action="go-phase" data-phase="${i}" aria-current="${i === state.phase ? 'step' : 'false'}" title="${esc(p.name)}">
        <span class="gx-phase-num">${esc(p.num)}</span>
        <span class="gx-phase-name">${esc(p.name)}</span>
        <span class="gx-phase-mark" aria-hidden="true"></span>
      </button>`;
    }).join('');
    railEl.querySelectorAll('.gx-phase-item').forEach((btn) => {
      const i = Number(btn.dataset.phase);
      if (state.passed[i] && i !== state.phase) btn.setAttribute('aria-label', `${manifest.phases[i].name}（已完成）`);
    });
  }

  function feedbackHtml() {
    if (!state.feedback) return '';
    const cls = state.feedbackType === 'warn' ? ' is-warn' : state.feedbackType === 'ok' ? ' is-ok' : '';
    return `<div class="gx-feedback${cls}" role="status">${esc(state.feedback)}</div>`;
  }

  function nextButton() {
    const passed = !!state.passed[state.phase];
    const last = state.phase === manifest.phases.length - 1;
    const label = last ? '完成实验，放回实验台' : '进入下一环节';
    return `<button type="button" class="gx-btn gx-btn-soft" data-action="next-phase" ${passed && !state.animating ? '' : 'disabled'}>${label} ${icon('arrow-right', 16)}</button>`;
  }

  function resetButton(label = '重置本环节') {
    return `<button type="button" class="gx-btn gx-btn-ghost gx-btn-sm" data-action="reset-phase" ${state.animating ? 'disabled' : ''}>${label}</button>`;
  }

  function renderDock() {
    const p = currentPhase();
    dockKicker.textContent = p.kicker;
    dockTitle.textContent = p.dockTitle;
    dockPrompt.textContent = p.prompt;
    const dis = state.animating ? 'disabled' : '';
    let html = '';

    if (state.phase === 0) {
      html = `
        <div class="gx-choice-grid" role="group" aria-label="预测谁先落地">
          ${manifest.predictions.map((pr, i) => `
            <button type="button" class="gx-choice ${state.prediction === pr.id ? 'is-selected' : ''}" data-action="predict" data-predict="${pr.id}" ${dis} aria-pressed="${state.prediction === pr.id}">
              <span class="gx-choice-idx">${'ABC'[i]}</span>
              <span><span>${esc(pr.label)}</span><small>${esc(pr.hint)}</small></span>
            </button>`).join('')}
        </div>
        <div class="gx-dock-actions">
          ${resetButton('重新预测')}
          <button type="button" class="gx-btn gx-btn-primary" data-action="run-predict" ${(!state.prediction || state.animating) ? 'disabled' : ''}>${state.predictionDone ? '再验证一次' : '验证预测'} ${icon('play', 16)}</button>
          ${nextButton()}
        </div>
        ${feedbackHtml()}`;
    } else if (state.phase === 1) {
      const level = Math.abs(state.angleDeg) < 1e-6;
      const fill = ((state.angleDeg + 12) / 24) * 100;
      html = `
        <div class="gx-ruler-wrap">
          <label class="gx-ruler-label" for="gx-angle-range">出口倾角</label>
          <span class="gx-ruler-value" id="gx-angle-val">${fmtAngle(state.angleDeg)}</span>
          <input id="gx-angle-range" class="gx-range" type="range" data-range="angle" min="-12" max="12" step="0.5" value="${state.angleDeg}" style="--gx-fill:${fill}%" aria-label="出口倾角，单位度" ${dis}>
          <span class="gx-badge-status ${level ? 'is-ok' : 'is-warn'}" id="gx-angle-badge">${level ? '✓ 水平' : '需调平'}</span>
        </div>
        <div class="gx-dock-actions">
          ${resetButton()}
          <button type="button" class="gx-btn gx-btn-ghost gx-btn-sm" data-action="snap-zero" ${dis}>回到 0°</button>
          <button type="button" class="gx-btn gx-btn-primary" data-action="run-trial" ${dis}>试跑一次 ${icon('play', 16)}</button>
          ${nextButton()}
        </div>
        ${feedbackHtml()}`;
    } else if (state.phase === 2) {
      const fillV = ((state.v0 - 1.0) / 1.4) * 100;
      const pts = model.strobeTimes(state.dt).length;
      const primaryLabel = state.captureDone ? '记入实验手账' : '频闪拍摄';
      const primaryIcon = state.captureDone ? 'note' : 'play';
      const action = state.captureDone ? 'record-capture' : 'capture';
      html = `
        <div class="gx-ruler-wrap">
          <label class="gx-ruler-label" for="gx-v0-range">初速度 v₀</label>
          <span class="gx-ruler-value" id="gx-v0-val">${state.v0.toFixed(1)} m/s</span>
          <input id="gx-v0-range" class="gx-range" type="range" data-range="v0" min="1.0" max="2.4" step="0.1" value="${state.v0}" style="--gx-fill:${fillV}%" aria-label="平抛初速度，单位米每秒" ${dis}>
        </div>
        <span class="gx-inline-label">闪光间隔</span>
        <div class="gx-seg" role="group" aria-label="闪光间隔">
          <button type="button" class="${state.dt === 0.05 ? 'is-active' : ''}" data-action="set-dt" data-dt="0.05" ${dis}>0.05 s</button>
          <button type="button" class="${state.dt === 0.1 ? 'is-active' : ''}" data-action="set-dt" data-dt="0.1" ${dis}>0.10 s</button>
        </div>
        <span class="gx-chip" id="gx-point-count">频闪点 ${pts} 个</span>
        <div class="gx-dock-actions">
          ${resetButton()}
          <button type="button" class="gx-btn gx-btn-primary" data-action="${action}" ${dis}>${primaryLabel} ${icon(primaryIcon, 16)}</button>
          ${nextButton()}
        </div>
        ${feedbackHtml()}`;
    } else {
      const checked = state.evidenceChecked;
      const htmlEv = manifest.evidence.map((ev) => {
        const sel = state.evidence.includes(ev.id);
        const cls = ['gx-evidence'];
        if (sel) cls.push('is-selected');
        if (checked) {
          if (ev.correct && sel) cls.push('is-right');
          else if (!ev.correct && sel) cls.push('is-wrong');
          else if (state.evidenceOk && ev.correct && !sel) cls.push('is-wrong');
        }
        return `<button type="button" class="${cls.join(' ')}" data-action="toggle-evidence" data-ev="${ev.id}" aria-pressed="${sel}" ${state.animating || state.evidenceOk ? 'disabled' : ''}>
          <span class="gx-checkbox" aria-hidden="true">${sel ? '✓' : ''}</span>
          <span>${esc(ev.text)}</span>
        </button>`;
      }).join('');
      html = `
        <div class="gx-evidence-grid" role="group" aria-label="选择三条证据">${htmlEv}</div>
        <div class="gx-dock-actions">
          ${resetButton()}
          <button type="button" class="gx-btn gx-btn-primary" data-action="check-evidence" ${(state.evidence.length !== 3 || state.animating || state.evidenceOk) ? 'disabled' : ''}>核对证据 ${icon('check', 16)}</button>
          ${nextButton()}
        </div>
        ${feedbackHtml()}`;
    }
    dockControls.innerHTML = html;
  }

  function renderHud() {
    const p = currentPhase();
    hudKicker.textContent = p.kicker;
    if (state.phase === 0) {
      if (state.animating) {
        hudMain.textContent = '两球同时释放，观察下落…';
      } else if (state.predictionDone) {
        hudMain.textContent = '观察结果：两球同时落地';
        hudReadout.textContent = '竖直方向都是自由落体 · 水平速度不改变落地时间';
      } else {
        hudMain.textContent = p.dockTitle;
        hudReadout.textContent = '先选预测 · 再按「验证预测」';
      }
    } else if (state.phase === 1) {
      const level = Math.abs(state.angleDeg) < 1e-6;
      if (state.animating) {
        hudMain.textContent = '试跑中…';
      } else {
        hudMain.textContent = level ? '出口水平：初速度只有水平分量' : '末端未调平：初速度带竖直分量';
        hudReadout.textContent = `θ = ${fmtAngle(state.angleDeg)} · v₀ = 1.6 m/s`;
      }
    } else if (state.phase === 2) {
      if (state.animating) {
        hudMain.textContent = '频闪拍摄中…';
      } else if (state.captureDone && state.captured) {
        hudMain.textContent = `频闪照片就绪：${state.captured.points.length} 个点`;
        hudReadout.textContent = `v₀ = ${state.captured.v0.toFixed(1)} m/s · Δt = ${state.captured.dt.toFixed(2)} s · 待记入手账`;
      } else if (state.records.length) {
        const last = state.records[state.records.length - 1];
        hudMain.textContent = `已记录 ${state.records.length} 组数据`;
        hudReadout.textContent = `最后一组：v₀ = ${last.v0.toFixed(1)} m/s · Δt = ${last.dt.toFixed(2)} s`;
      } else {
        hudMain.textContent = '等一张频闪照片';
        hudReadout.textContent = `v₀ = ${state.v0.toFixed(1)} m/s · Δt = ${state.dt.toFixed(2)} s`;
      }
    } else {
      if (state.quizPassed) {
        hudMain.textContent = '四幕完成 · 探究通关';
        hudReadout.textContent = '证据链成立 · 过关题全对';
      } else if (state.evidenceOk) {
        hudMain.textContent = '证据链成立，到实验手账过四关';
        hudReadout.textContent = `已勾选 ${state.evidence.length} / 3 条证据`;
      } else {
        hudMain.textContent = '选出三条站得住脚的证据';
        hudReadout.textContent = `已勾选 ${state.evidence.length} / 3`;
      }
    }
  }

  function recordTitle(n) { return `第 ${n} 组 · v₀=${n > 0 ? '' : ''}`; }

  function renderLedger() {
    const p0Label = manifest.predictions.find((x) => x.id === state.prediction)?.label || '';
    const allPassed = state.passed.every(Boolean);
    const parts = [];

    parts.push(`<div class="gx-paper-sec">
      <div class="gx-paper-h"><span>① 预测票</span><span class="gx-paper-stamp ${state.passed[0] ? 'is-ok' : 'is-wait'}">${state.passed[0] ? '已核对' : '待验证'}</span></div>
      ${state.prediction ? `<div class="gx-paper-kv"><span>我的预测</span><b>${esc(p0Label)}</b></div>` : '<p class="gx-paper-muted">还没有选择预测。回到「先猜一步」选一个吧。</p>'}
      ${state.predictionDone ? `<div class="gx-paper-kv"><span>观察结果</span><b>两球同时落地</b></div>
        <p class="gx-paper-muted">竖直方向都从静止开始做自由落体；水平方向的速度不影响下落时间。</p>` : ''}
    </div>`);

    parts.push(`<div class="gx-paper-sec">
      <div class="gx-paper-h"><span>② 调平记录</span><span class="gx-paper-stamp ${state.passed[1] ? 'is-ok' : 'is-wait'}">${state.passed[1] ? '已调平' : '待调平'}</span></div>
      <div class="gx-paper-kv"><span>当前末端倾角</span><span class="gx-mono">${fmtAngle(state.angleDeg)}</span></div>
      <p class="gx-paper-muted">${state.passed[1] ? '末端水平：小球离开轨道时只有水平初速度，竖直分速度为 0。' : '目标：把出口倾角调到 0.0°，再按「试跑一次」。'}</p>
    </div>`);

    let dataHtml = '';
    if (!state.records.length) {
      dataHtml = `<p class="gx-paper-muted">还没有数据。到「描迹取证」里调好初速度，拍一张频闪照片，再点「记入实验手账」。</p>`;
    } else {
      state.records.forEach((rec, idx) => {
        const ana = model.analyzeRecord(rec);
        const rows = rec.points.map((pt, i) => {
          const drop = typeof pt.dropY === 'number' ? pt.dropY : (model.H - pt.y);
          return `<tr><td>${i + 1}</td><td>${pt.t.toFixed(2)}</td><td>${pt.x.toFixed(3)}</td><td>${drop.toFixed(3)}</td></tr>`;
        }).join('');
        const ratioTxt = ana.ratio.map((r) => r.toFixed(r < 10 ? 2 : 1)).join(' : ');
        dataHtml += `
          <div class="gx-group-label">第 ${idx + 1} 组 · v₀ = ${rec.v0.toFixed(1)} m/s · Δt = ${rec.dt.toFixed(2)} s</div>
          <table class="gx-data-table">
            <thead><tr><th>闪光</th><th>t / s</th><th>x / m</th><th>下落 y / m</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
          ${ana ? `<p class="gx-data-note">相邻水平位移 ÷ 时间 ≈ <b>${ana.dxDt.toFixed(2)} m/s</b>（等于 v₀）<br>
            y ÷ t² ≈ <b>${ana.yOverT2.toFixed(2)} m/s²</b>（接近 g/2 = 4.90）<br>
            下落高度之比 ≈ <b>${ratioTxt}</b></p>` : ''}`;
      });
      dataHtml += `<p class="gx-data-note">读法：x 每过 Δt 增加相同的量 → 水平匀速；y 与 t² 的比值几乎不变 → 竖直自由落体。</p>`;
    }
    parts.push(`<div class="gx-paper-sec">
      <div class="gx-paper-h"><span>③ 频闪数据表</span><span class="gx-paper-stamp ${state.records.length ? 'is-ok' : 'is-wait'}">${state.records.length ? `已记 ${state.records.length} 组` : '待记录'}</span></div>
      ${dataHtml}
    </div>`);

    if (state.phase === 3) {
      let quizHtml = '';
      if (!state.evidenceOk) {
        quizHtml = `<div class="gx-quiz-lock">先在下方「拼出规律」里勾选 3 条证据并点「核对证据」。核对通过后，四道过关题会自动出现在这里。</div>`;
      } else {
        quizHtml = manifest.quiz.map((q, qi) => {
          const picked = state.quizAnswers[qi];
          const opts = q.options.map((opt, oi) => {
            const cls = ['gx-quiz-opt'];
            if (picked === oi) cls.push('is-selected');
            if (state.quizSubmitted) {
              if (oi === q.answer) cls.push('is-right');
              else if (picked === oi) cls.push('is-wrong');
            }
            const disabled = state.quizPassed ? 'disabled' : '';
            return `<label class="${cls.join(' ')}">
              <input type="radio" name="gx-q-${q.id}" value="${oi}" data-quiz-q="${qi}" ${picked === oi ? 'checked' : ''} ${disabled}>
              <span><b>${'ABCD'[oi]}.</b> ${esc(opt)}</span>
            </label>`;
          }).join('');
          let explain = '';
          if (state.quizSubmitted) {
            const bad = picked !== q.answer;
            explain = `<div class="gx-quiz-explain${bad ? ' is-bad' : ''}">${bad ? '你的选择不对。' : '答对了。'}${esc(q.explain)}</div>`;
          }
          return `<div class="gx-quiz-q">
            <div class="gx-quiz-stem">${qi + 1}. ${esc(q.stem)}</div>
            <div class="gx-quiz-opts">${opts}</div>
            ${explain}
          </div>`;
        }).join('');
        const answeredAll = state.quizAnswers.every((a) => a >= 0);
        let actions = '';
        if (!state.quizSubmitted) {
          actions = `<button type="button" class="gx-btn gx-btn-primary gx-btn-sm" data-action="quiz-submit" ${answeredAll ? '' : 'disabled'}>${answeredAll ? '提交过关题' : `还有 ${state.quizAnswers.filter((a) => a < 0).length} 题未答`}</button>`;
        } else if (!state.quizPassed) {
          const right = state.quizAnswers.filter((a, i) => a === manifest.quiz[i].answer).length;
          actions = `<span class="gx-paper-muted">答对 ${right} / ${manifest.quiz.length} 题</span><button type="button" class="gx-btn gx-btn-primary gx-btn-sm" data-action="quiz-retry">再试一次</button>`;
        } else {
          actions = `<span class="gx-paper-stamp is-ok">全对通过</span>`;
        }
        quizHtml = `<div class="gx-quiz-list">${quizHtml}</div>
          <div class="gx-quiz-actions">${actions}</div>`;
      }
      parts.push(`<div class="gx-paper-sec">
        <div class="gx-paper-h"><span>④ 过关题</span><span class="gx-paper-stamp ${state.quizPassed ? 'is-ok' : state.evidenceOk ? 'is-warn' : 'is-wait'}">${state.quizPassed ? '已通过' : state.evidenceOk ? '待作答' : '待解锁'}</span></div>
        ${quizHtml}
      </div>`);
    }

    parts.push(`<div class="gx-paper-sec">
      <div class="gx-paper-h"><span>通关印章</span><span class="gx-paper-stamp ${allPassed ? 'is-ok' : 'is-wait'}">${state.passed.filter(Boolean).length} / ${state.passed.length}</span></div>
      <div class="gx-stamp-grid">
        ${manifest.phases.map((p, i) => `<div class="gx-stamp-cell ${state.passed[i] ? 'is-done' : ''}"><div class="gx-mono">${esc(p.num)}</div><div>${esc(p.name)}</div></div>`).join('')}
      </div>
      ${allPassed ? `<div class="gx-final-stamp">探究通关<small>${esc(manifest.code)} · 甘的实验室</small></div>` : ''}
    </div>`);

    ledgerBody.innerHTML = parts.join('');
  }

  function renderCanvasStatic() {
    if (!scene) return;
    scene.renderFrame(model.buildFrame(state, null));
  }

  function renderAll() {
    renderRail();
    renderDock();
    renderLedger();
    renderHud();
    renderCanvasStatic();
  }

  /* ---------- state helpers ---------- */
  function setFeedback(text, type = '') {
    state.feedback = text;
    state.feedbackType = type;
  }

  function openLedger() {
    playerEl.classList.add('is-ledger-open');
    ledgerToggle.setAttribute('aria-expanded', 'true');
  }
  function closeLedger() {
    playerEl.classList.remove('is-ledger-open');
    ledgerToggle.setAttribute('aria-expanded', 'false');
  }
  function toggleLedger() {
    if (playerEl.classList.contains('is-ledger-open')) closeLedger(); else openLedger();
  }

  function goPhase(i) {
    if (state.animating) return;
    if (i < 0 || i >= manifest.phases.length) return;
    state.phase = i;
    setFeedback('');
    closeLedger();
    renderAll();
    save();
  }

  function cancelAnim() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    anim = null;
    state.animating = false;
  }

  function startAnim(kind, opts) {
    if (!scene) { /* 没有 WebGL 也照常推进流程与手账 */ }
    state.animating = true;
    setFeedback('');
    anim = { kind, elapsed: 0, ...opts };
    lastTs = 0;
    renderDock();
    renderHud();
    const tick = (ts) => {
      if (disposed || !anim) return;
      if (!lastTs) lastTs = ts;
      const dtMs = Math.min(64, ts - lastTs);
      lastTs = ts;
      anim.elapsed += dtMs / 1000;
      const frame = model.buildFrame(state, anim);
      if (scene) scene.renderFrame(frame);
      updateLiveHud(anim);
      if (anim.elapsed >= anim.duration) {
        const finished = { ...anim };
        anim = null;
        state.animating = false;
        rafId = 0;
        handleAnimEnd(finished);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function updateLiveHud(a) {
    const T = model.timeToGround(a.kind === 'trial' ? model.launchVelocity(1.6, a.angleDeg).vy : 0);
    if (a.kind === 'predict') {
      const pT = Math.min(a.elapsed * model.SPEED_PREDICT, T);
      hudReadout.textContent = `t = ${pT.toFixed(2)} s`;
    } else if (a.kind === 'trial') {
      if (a.elapsed < 0.35) {
        hudMain.textContent = `小球沿斜槽下滑 · θ = ${fmtAngle(a.angleDeg)}`;
        hudReadout.textContent = '准备离开轨道…';
      } else {
        const pT = Math.min((a.elapsed - 0.35) * model.SPEED_TRIAL, T);
        hudMain.textContent = '小球已离开轨道，观察轨迹';
        hudReadout.textContent = `θ = ${fmtAngle(a.angleDeg)} · t = ${pT.toFixed(2)} s`;
      }
    } else if (a.kind === 'strobe') {
      const pT = Math.min(a.elapsed * model.SPEED_STROBE, T);
      const n = model.strobePoints(a.v0, a.dt).filter((p) => p.t <= pT + 1e-6).length;
      hudMain.textContent = '频闪拍摄中…';
      hudReadout.textContent = `v₀ = ${a.v0.toFixed(1)} m/s · t = ${pT.toFixed(2)} s · 闪光点 ${n}`;
    }
  }

  function handleAnimEnd(a) {
    if (a.kind === 'predict') {
      state.predictionDone = true;
      state.passed[0] = true;
      setFeedback('两球同时落地。竖直方向都只受重力、从静止下落；水平方向的速度不会改变下落时间。', 'ok');
    } else if (a.kind === 'trial') {
      state.trialAngle = a.angleDeg;
      if (Math.abs(a.angleDeg) < 1e-6) {
        state.passed[1] = true;
        state.angleDeg = 0;
        setFeedback('出口水平，小球只带水平初速度离开轨道——平抛的起点就位了。', 'ok');
      } else {
        setFeedback(`末端倾角 ${fmtAngle(a.angleDeg)}：初速度带有竖直分量，轨迹不再是平抛。把刻度杆拖回 0° 再试。`, 'warn');
      }
    } else if (a.kind === 'strobe') {
      state.captured = { v0: a.v0, dt: a.dt, points: model.strobePoints(a.v0, a.dt) };
      state.captureDone = true;
      setFeedback(`频闪照片拍好了：记录了 ${state.captured.points.length} 个闪光点。按「记入实验手账」收下这组数据。`, 'ok');
    }
    save();
    renderAll();
  }

  function resetCurrentPhase() {
    if (state.animating) return;
    cancelAnim();
    const i = state.phase;
    if (i === 0) {
      state.prediction = null; state.predictionDone = false; state.predicted = null; state.passed[0] = false;
    } else if (i === 1) {
      state.angleDeg = 8; state.trialAngle = null; state.passed[1] = false;
    } else if (i === 2) {
      state.v0 = 1.6; state.dt = 0.1; state.captured = null; state.captureDone = false; state.records = []; state.passed[2] = false;
    } else {
      state.evidence = []; state.evidenceChecked = false; state.evidenceOk = false;
      state.quizAnswers = manifest.quiz.map(() => -1); state.quizSubmitted = false; state.quizPassed = false; state.passed[3] = false;
    }
    setFeedback('');
    save();
    renderAll();
  }

  /* ---------- actions ---------- */
  function onRootClick(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;

    if (action === 'go-phase') { goPhase(Number(btn.dataset.phase)); return; }
    if (action === 'toggle-ledger') { toggleLedger(); return; }
    if (action === 'close-ledger') { closeLedger(); return; }
    if (action === 'fullscreen') { toggleFullscreen(); return; }
    if (state.animating && !['toggle-ledger', 'close-ledger', 'fullscreen'].includes(action)) return;

    if (action === 'predict') {
      state.prediction = btn.dataset.predict;
      if (!state.predictionDone) { state.passed[0] = false; setFeedback(''); }
      renderDock();
      renderHud();
      save();
    } else if (action === 'run-predict') {
      if (!state.prediction) return;
      const T = model.timeToGround(0);
      startAnim('predict', { duration: T / model.SPEED_PREDICT + 0.55 });
    } else if (action === 'run-trial') {
      const { vy } = model.launchVelocity(1.6, state.angleDeg);
      const T = model.timeToGround(vy);
      startAnim('trial', { angleDeg: state.angleDeg, duration: 0.35 + T / model.SPEED_TRIAL + 0.5 });
    } else if (action === 'snap-zero') {
      state.angleDeg = 0;
      setFeedback('');
      renderDock(); renderHud(); renderCanvasStatic(); save();
    } else if (action === 'set-dt') {
      const val = Number(btn.dataset.dt);
      if (val === state.dt) return;
      state.dt = val;
      state.captureDone = false; state.captured = null;
      setFeedback('');
      renderDock(); renderHud(); renderCanvasStatic(); save();
    } else if (action === 'capture') {
      const T = model.timeToGround(0);
      startAnim('strobe', { v0: state.v0, dt: state.dt, duration: T / model.SPEED_STROBE + 0.5 });
    } else if (action === 'record-capture') {
      if (!state.captured) return;
      const rec = { v0: state.captured.v0, dt: state.captured.dt, points: state.captured.points.map((p) => ({ ...p })) };
      state.records.push(rec);
      if (state.records.length > 4) state.records.shift();
      state.captureDone = false;
      state.passed[2] = true;
      const ana = model.analyzeRecord(rec);
      const ratioTxt = ana.ratio.map((r) => r.toFixed(r < 10 ? 2 : 1)).join(' : ');
      setFeedback(`已记入手账：水平方向速度 ${ana.dxDt.toFixed(2)} m/s 保持不变；y/t² ≈ ${ana.yOverT2.toFixed(2)} m/s²；高度比约 ${ratioTxt}。`, 'ok');
      save();
      renderAll();
    } else if (action === 'toggle-evidence') {
      if (state.evidenceOk) return;
      const id = btn.dataset.ev;
      const idx = state.evidence.indexOf(id);
      if (idx >= 0) state.evidence.splice(idx, 1);
      else if (state.evidence.length >= 3) { toast('最多勾选 3 条证据，先取消一条再选。'); return; }
      else state.evidence.push(id);
      state.evidenceChecked = false;
      state.evidenceOk = false;
      setFeedback('');
      save();
      renderDock(); renderLedger(); renderHud();
    } else if (action === 'check-evidence') {
      if (state.evidence.length !== 3) return;
      state.evidenceChecked = true;
      const correctIds = manifest.evidence.filter((x) => x.correct).map((x) => x.id);
      const ok = state.evidence.every((id) => correctIds.includes(id));
      state.evidenceOk = ok;
      if (ok) {
        setFeedback('证据链成立：水平方向匀速 + 竖直方向自由落体。现在到实验手账里完成 4 道过关题。', 'ok');
        if (window.innerWidth < 1180) openLedger();
      } else {
        const wrong = state.evidence.filter((id) => !correctIds.includes(id)).length;
        setFeedback(`还不对：你选的 3 条里有 ${wrong} 条缺少数据支持，或漏掉了关键证据。改一改再核对。`, 'warn');
      }
      save();
      renderAll();
    } else if (action === 'quiz-submit') {
      if (!state.evidenceOk || state.quizAnswers.some((a) => a < 0)) return;
      state.quizSubmitted = true;
      const right = state.quizAnswers.filter((a, i) => a === manifest.quiz[i].answer).length;
      if (right === manifest.quiz.length) {
        state.quizPassed = true;
        state.passed[3] = true;
        setFeedback('四道过关题全部答对——平抛运动实验室通关，印章已盖进手账。', 'ok');
      } else {
        setFeedback(`答对 ${right} / ${manifest.quiz.length} 题。错题解析已写进手账，读一读再试一次。`, 'warn');
      }
      save();
      renderAll();
    } else if (action === 'quiz-retry') {
      state.quizSubmitted = false;
      state.quizPassed = false;
      state.passed[3] = false;
      state.quizAnswers = manifest.quiz.map(() => -1);
      setFeedback('');
      save();
      renderAll();
    } else if (action === 'reset-phase') {
      resetCurrentPhase();
    } else if (action === 'next-phase') {
      if (!state.passed[state.phase]) return;
      const last = state.phase === manifest.phases.length - 1;
      if (last) {
        save();
        location.hash = '#/';
      } else {
        goPhase(state.phase + 1);
      }
    }
  }

  function onRangeInput(e) {
    const el = e.target;
    if (!el.dataset || !el.dataset.range) return;
    if (state.animating) return;
    const val = Number(el.value);
    if (el.dataset.range === 'angle') {
      state.angleDeg = val;
      const level = Math.abs(val) < 1e-6;
      const valEl = $('gx-angle-val');
      if (valEl) valEl.textContent = fmtAngle(val);
      const badge = $('gx-angle-badge');
      if (badge) {
        badge.textContent = level ? '✓ 水平' : '需调平';
        badge.classList.toggle('is-ok', level);
        badge.classList.toggle('is-warn', !level);
      }
      el.style.setProperty('--gx-fill', `${((val + 12) / 24) * 100}%`);
      renderHud();
      renderCanvasStatic();
      renderLedger();
      save();
    } else if (el.dataset.range === 'v0') {
      state.v0 = val;
      state.captureDone = false; state.captured = null;
      const valEl = $('gx-v0-val');
      if (valEl) valEl.textContent = `${val.toFixed(1)} m/s`;
      el.style.setProperty('--gx-fill', `${((val - 1.0) / 1.4) * 100}%`);
      const cnt = $('gx-point-count');
      if (cnt) cnt.textContent = `频闪点 ${model.strobeTimes(state.dt).length} 个`;
      renderHud();
      renderCanvasStatic();
      save();
    }
  }

  function onChange(e) {
    const el = e.target;
    if (el && el.dataset && el.dataset.quizQ != null && el.type === 'radio') {
      if (state.quizSubmitted && !state.quizPassed) return;
      const qi = Number(el.dataset.quizQ);
      state.quizAnswers[qi] = Number(el.value);
      save();
      renderLedger();
    }
  }

  function toggleFullscreen() {
    const el = document.documentElement;
    if (!document.fullscreenElement) {
      if (el.requestFullscreen) el.requestFullscreen().catch(() => toast('当前环境不允许全屏，请用新窗口打开。'));
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }
  function onFullscreenChange() {
    if (fullLabel) fullLabel.textContent = document.fullscreenElement ? '退出沉浸' : '沉浸模式';
  }

  function onKeyDown(e) {
    const tag = (e.target && e.target.tagName || '').toLowerCase();
    const typing = tag === 'input' && e.target.type !== 'range' || tag === 'textarea' || tag === 'select';
    if (e.key === 'Escape') {
      if (playerEl.classList.contains('is-ledger-open')) closeLedger();
      return;
    }
    if (typing) return;
    if (e.code === 'Space') {
      if (e.target.closest && e.target.closest('button, a, input')) return;
      const primary = dockControls.querySelector('.gx-btn-primary');
      if (primary && !primary.disabled) { e.preventDefault(); primary.click(); }
    } else if (e.key.toLowerCase() === 'r') {
      if (e.target.closest && e.target.closest('input, textarea')) return;
      if (state.phase > 0 || state.phase === 0) resetCurrentPhase();
    }
  }

  app.onclick = onRootClick;
  app.oninput = onRangeInput;
  app.onchange = onChange;
  window.addEventListener('keydown', onKeyDown);
  document.addEventListener('fullscreenchange', onFullscreenChange);

  /* ---------- boot ---------- */
  viewCleanup = () => {
    disposed = true;
    cancelAnim();
    if (scene) { try { scene.dispose(); } catch (_) { /* ignore */ } }
    app.onclick = null;
    app.oninput = null;
    app.onchange = null;
    window.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('fullscreenchange', onFullscreenChange);
  };
  renderAll();

  try {
    const THREE = await loadThree();
    if (disposed || myToken !== routeToken) return;
    try {
      scene = createScene({ THREE, canvas, container: stageEl });
      renderCanvasStatic();
    } catch (err) {
      console.warn('WebGL 初始化失败：', err);
      fallbackEl.hidden = false;
      canvas.style.display = 'none';
    }
  } catch (err) {
    console.warn('three.js 加载失败：', err);
    fallbackEl.hidden = false;
    canvas.style.display = 'none';
  }
}

/* ============================================================
   Router
   ============================================================ */
function cleanupView() {
  routeToken++;
  if (typeof viewCleanup === 'function') {
    try { viewCleanup(); } catch (_) { /* ignore */ }
  }
  viewCleanup = null;
  app.onclick = null;
  app.oninput = null;
  app.onchange = null;
}

function parseRoute() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const parts = raw.split('/').filter(Boolean);
  if (parts[0] === 'e' && parts[1]) return { name: 'lesson', code: parts[1] };
  return { name: 'hub' };
}

function route() {
  cleanupView();
  const r = parseRoute();
  if (r.name === 'lesson') renderPlayer(r.code);
  else renderHub();
}

async function boot() {
  try {
    const res = await fetch('./catalog.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`catalog.json ${res.status}`);
    const data = await res.json();
    catalog = Array.isArray(data.lessons) ? data.lessons : (Array.isArray(data) ? data : []);
  } catch (err) {
    app.innerHTML = `<div class="gx-hub"><div class="gx-empty" style="margin:40px">无法载入实验目录：${esc(err.message)}。请通过本地服务器或 GitHub Pages 打开本页，而不是直接双击本地文件。</div></div>`;
    return;
  }
  window.addEventListener('hashchange', route);
  route();
}

boot();