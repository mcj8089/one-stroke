/* ============================================================
 * UI —— DOM 层（开屏/菜单/关卡选择/引导/HUD/结算/域名锁）
 * 所有面板统一风格：深色宇宙 + 霓虹紫青；带展开收起动画，非纯文字列表。
 * 游戏世界全部在 WebGL canvas，此处只叠加 DOM 面板与按钮。
 * ============================================================ */
import { t, resolveLang } from '@config/locales.js';
import { LEVELS } from '@config/levels.js';
import { Storage } from '@core/storage.js';

const STAR_FULL = '★';
const STAR_EMPTY = '☆';

function stars(n) {
  n = Math.max(0, Math.min(3, n | 0));
  return STAR_FULL.repeat(n) + STAR_EMPTY.repeat(3 - n);
}

function fmtTime(sec) {
  sec = Math.max(0, sec);
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const cs = Math.floor((sec * 100) % 100);
  return (m > 0 ? m + ':' + String(s).padStart(2, '0') : s + '.' + String(cs).padStart(2, '0')) + (m > 0 ? '' : 's');
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

export class UI {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.events = opts.events || {};
    this.lang = resolveLang();
    this.soundOn = true;
    this.root = document.getElementById('ui-root');
    this._build();
  }

  _build() {
    this.root.insertAdjacentHTML('beforeend', `
      <!-- 菜单 -->
      <div id="menu-screen" class="screen">
        <div class="logo-mark" aria-hidden="true">
          <span class="logo-ring"></span><span class="logo-dot"></span>
        </div>
        <h1 class="brand">ONE&nbsp;STROKE</h1>
        <p class="menu-tagline">${esc(t(this.lang, 'tagline'))}</p>
        <div class="menu-actions main-actions">
          <button class="btn-primary" data-act="play">${esc(t(this.lang, 'play'))}</button>
          <button class="btn-ghost" data-act="levels">${esc(t(this.lang, 'levels'))}</button>
        </div>
        <div class="menu-actions sub-actions">
          <button class="plain-btn" data-act="howto">${esc(t(this.lang, 'howToPlay'))}</button>
          <button class="plain-btn" data-act="sound">${esc(t(this.lang, 'soundOn'))}</button>
          <button class="plain-btn" data-act="share">${esc(t(this.lang, 'shareOpen'))}</button>
        </div>
      </div>

      <!-- 关卡选择 -->
      <div id="level-screen" class="screen">
        <div class="panel level-panel">
          <div class="level-head">
            <h2>${esc(t(this.lang, 'selectLevel'))}</h2>
            <button class="share-close" data-act="level-close" aria-label="back">×</button>
          </div>
          <div class="level-scroll"><div class="level-grid" id="level-grid"></div></div>
        </div>
      </div>

      <!-- 引导 -->
      <div id="tutorial-screen" class="screen">
        <div class="panel tutorial-panel">
          <div class="tutorial-hand"></div>
          <h2>${esc(t(this.lang, 'tutorialTitle'))}</h2>
          <p>${esc(t(this.lang, 'tutorialBody'))}</p>
          <button class="btn-primary" data-act="tut-ok">${esc(t(this.lang, 'tutorialGotIt'))}</button>
        </div>
      </div>

      <!-- HUD -->
      <div id="hud" class="screen hud">
        <div class="hud-pill"><span class="hud-label">${esc(t(this.lang, 'level'))}</span><span id="hud-level">1</span></div>
        <div class="hud-pill hud-lines"><span class="hud-label">${esc(t(this.lang, 'edgesLeft'))}</span><span id="hud-lines">0</span></div>
        <div class="hud-pill hud-time"><span class="hud-label">${esc(t(this.lang, 'time'))}</span><span id="hud-time">0.0s</span></div>
        <div class="hud-pill hud-best"><span class="hud-label">${esc(t(this.lang, 'best'))}</span><span id="hud-best">—</span></div>
        <div class="hud-right">
          <button class="hud-icon" data-act="hud-sound" aria-label="sound">♪</button>
          <button class="hud-icon" data-act="hud-menu" aria-label="menu">☰</button>
        </div>
      </div>

      <!-- 结算 -->
      <div id="gameover-screen" class="screen">
        <div class="panel gameover-panel">
          <div class="go-title" id="go-title">PATH COMPLETE</div>
          <div class="go-stars" id="go-stars">★★★</div>
          <div class="go-hero">
            <div class="go-hero-num" id="go-score">0</div>
            <div class="go-hero-label">${esc(t(this.lang, 'score'))}</div>
          </div>
          <div class="go-stats">
            <div class="go-stat"><span class="hud-label">${esc(t(this.lang, 'time'))}</span><span id="go-time">0.0s</span></div>
            <div class="go-stat"><span class="hud-label">${esc(t(this.lang, 'best'))}</span><span id="go-best">—</span></div>
          </div>
          <div class="go-record" id="go-record"></div>
          <div class="go-share-prompt" id="go-share-prompt"></div>
          <div class="go-actions" id="go-actions"></div>
        </div>
      </div>

      <!-- 域名锁 -->
      <div id="domain-screen" class="screen">
        <div class="panel domain-lock-panel">
          <div class="domain-lock-logo">P</div>
          <h2 id="domain-title">${esc(t(this.lang, 'domainLockedTitle'))}</h2>
          <p id="domain-body">${esc(t(this.lang, 'domainLockedBody'))}</p>
          <div class="domain-lock-count" id="domain-count"></div>
        </div>
      </div>

      <!-- 手势引导（仅第 1 关；跟随手势起笔后自动关闭） -->
      <div id="gesture-hint"></div>

      <div id="toast" class="toast"></div>
    `);

    // 引用
    this.elMenu = this.root.querySelector('#menu-screen');
    this.elLevel = this.root.querySelector('#level-screen');
    this.elTut = this.root.querySelector('#tutorial-screen');
    this.elHud = this.root.querySelector('#hud');
    this.elOver = this.root.querySelector('#gameover-screen');
    this.elDomain = this.root.querySelector('#domain-screen');
    this.elToast = this.root.querySelector('#toast');
    this.elLevelGrid = this.root.querySelector('#level-grid');

    this._wire();
  }

  _wire() {
    this.root.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]');
      if (!act) return;
      const a = act.dataset.act;
      switch (a) {
        case 'play': this.events.onPlay && this.events.onPlay(); break;
        case 'levels': this._openLevels(); break;
        case 'level-close': this._closeLevels(); break;
        case 'howto': this.events.onOpenHowTo && this.events.onOpenHowTo(); break;
        case 'sound': this._toggleSound(); break;
        case 'share': this.events.onShare && this.events.onShare(); break;
        case 'tut-ok': this.events.onTutorialDone && this.events.onTutorialDone(); this.hideTutorial(); break;
        case 'hud-sound': this._toggleSound(); break;
        case 'hud-menu': this.events.onBackMenu && this.events.onBackMenu(); break;
      }
    });
  }

  _toggleSound() {
    this.soundOn = !this.soundOn;
    const label = this.root.querySelector('[data-act="sound"]');
    if (label) label.textContent = this.soundOn ? t(this.lang, 'soundOn') : t(this.lang, 'soundOff');
    const hi = this.root.querySelector('[data-act="hud-sound"]');
    if (hi) hi.classList.toggle('off', !this.soundOn);
    this.events.onToggleSound && this.events.onToggleSound(this.soundOn);
  }

  _openLevels() {
    this._renderLevelGrid();
    this.elLevel.classList.add('show');
  }
  _closeLevels() {
    this.elLevel.classList.remove('show');
  }
  _renderLevelGrid() {
    const cells = [];
    for (let i = 0; i < LEVELS.length; i++) {
      const lv = LEVELS[i];
      const id = lv.id;
      const cleared = Storage.get('cleared:' + id, false);
      const best = Storage.get('best:' + id, null);
      const st = Storage.get('stars:' + id, 0);
      const unlocked = id === 1 || Storage.get('cleared:' + (id - 1), false);
      cells.push(`
        <button class="level-cell ${unlocked ? '' : 'locked'}" data-level="${id}" ${unlocked ? '' : 'disabled'}>
          <span class="lc-num">${id}</span>
          <span class="lc-title">${esc(lv.title[this.lang] || lv.title.en)}</span>
          <span class="lc-stars">${unlocked ? stars(st) : '🔒'}</span>
          <span class="lc-best">${best != null ? best : ''}</span>
        </button>`);
    }
    this.elLevelGrid.innerHTML = cells.join('');
    this.elLevelGrid.querySelectorAll('.level-cell').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.dataset.level, 10);
        if (btn.classList.contains('locked')) return;
        this._closeLevels();
        this.events.onSelectLevel && this.events.onSelectLevel(id);
      });
    });
  }

  /* ---------------- 屏幕切换 ---------------- */
  _show(el) { el.classList.add('show'); }
  _hide(el) { el.classList.remove('show'); }

  showMenu() {
    this._show(this.elMenu);
  }
  hideMenu() { this._hide(this.elMenu); }

  showHUD(best) {
    this.root.querySelector('#hud-best').textContent = best != null ? best : '—';
    this._show(this.elHud);
  }
  hideHUD() { this._hide(this.elHud); }

  updateHUD({ level, edgesLeft, timeSec, best }) {
    if (level != null) this.root.querySelector('#hud-level').textContent = level;
    if (edgesLeft != null) this.root.querySelector('#hud-lines').textContent = edgesLeft;
    if (timeSec != null) this.root.querySelector('#hud-time').textContent = fmtTime(timeSec);
    if (best != null) this.root.querySelector('#hud-best').textContent = best != null ? best : '—';
  }

  showTutorial() { this._show(this.elTut); }
  hideTutorial() { this._hide(this.elTut); }

  showGameOver(data) {
    const { win, level, score, stars: st, best, isRecord, timeSec, hasNext } = data;
    this.root.querySelector('#go-title').textContent = win ? t(this.lang, 'winTitle') : t(this.lang, 'loseTitle');
    this.root.querySelector('#go-title').className = 'go-title ' + (win ? 'win' : 'lose');
    this.root.querySelector('#go-stars').textContent = win ? stars(st) : '';
    this.root.querySelector('#go-time').textContent = fmtTime(timeSec);
    this.root.querySelector('#go-score').textContent = score;
    this.root.querySelector('#go-best').textContent = best != null ? best : '—';
    this.root.querySelector('#go-record').textContent = isRecord ? t(this.lang, 'newRecord') : '';

    const prompt = this.root.querySelector('#go-share-prompt');
    prompt.textContent = win ? t(this.lang, 'shareHint') : '';

    const actions = this.root.querySelector('#go-actions');
    actions.innerHTML = '';
    const mk = (label, cls, fn) => {
      const b = document.createElement('button');
      b.className = cls; b.textContent = label;
      b.addEventListener('click', fn);
      actions.appendChild(b);
    };
    if (win && hasNext) mk(t(this.lang, 'nextLevel'), 'btn-primary', () => this.events.onNextLevel && this.events.onNextLevel());
    mk(t(this.lang, 'retry'), win ? 'btn-ghost' : 'btn-primary', () => this.events.onPlayAgain && this.events.onPlayAgain());
    mk(t(this.lang, 'menu'), 'btn-ghost', () => this.events.onBackMenu && this.events.onBackMenu());
    mk(t(this.lang, 'shareOpen'), 'plain-btn', () => this.events.onShare && this.events.onShare());

    this._show(this.elOver);
  }
  hideGameOver() { this._hide(this.elOver); }

  showDomainLock() {
    window.__OSD_DOMAIN_LOCK = (left) => {
      const c = this.root.querySelector('#domain-count');
      if (c) c.textContent = '↻ ' + left + 's';
    };
    window.__OSD_DOMAIN_TICK = (left) => {
      const c = this.root.querySelector('#domain-count');
      if (c) c.textContent = '↻ ' + left + 's';
    };
    this._show(this.elDomain);
  }

  /* ---------------- 开屏进度 ---------------- */
  bootProgress(p) {
    const fill = document.querySelector('.boot-bar-fill');
    if (fill) fill.style.width = Math.round(p * 100) + '%';
  }
  hideBoot() {
    const splash = document.getElementById('boot-splash');
    if (splash) {
      splash.classList.add('hide');
      setTimeout(() => { splash.style.display = 'none'; }, 600);
    }
  }

  toast(msg) {
    this.elToast.textContent = msg;
    this.elToast.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.elToast.classList.remove('show'), 2600);
  }

  /* ---------------- 手势引导（第 1 关） ----------------
   * pts: 屏幕坐标点序列（world.gesturePath() 产出）。
   * 展示：金色起点脉冲环 + 青色虚线轨迹 + 沿路径循环滑动的发光指尖。
   * 玩家在起点起笔（world.events.onStart）后由 main 调 hideGesture() 关闭。
   */
  showGesture(pts) {
    const el = this.root.querySelector('#gesture-hint');
    if (!el || !pts || pts.length < 2) return;
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p.x + ' ' + p.y).join(' ');
    el.innerHTML = `
      <svg width="100%" height="100%" viewBox="0 0 ${window.innerWidth} ${window.innerHeight}"
           preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
        <path class="gh-line" d="${d}"/>
        <circle class="gh-start" cx="${pts[0].x}" cy="${pts[0].y}" r="24"/>
        <g class="gh-finger">
          <circle r="20"/>
          <circle class="gh-finger-core" r="9"/>
          <animateMotion dur="2.8s" repeatCount="indefinite" path="${d}"/>
        </g>
      </svg>`;
    el.classList.add('show');
  }

  hideGesture() {
    const el = this.root.querySelector('#gesture-hint');
    if (!el) return;
    el.classList.remove('show');
    el.innerHTML = '';
  }
}
