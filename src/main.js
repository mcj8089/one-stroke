/* ============================================================
 * main.js —— 启动引导与主装配
 * 流程：语言解析 → 域名锁（Pipy）→ 音频预加载（带进度）→ 开屏
 *       → 菜单（自动演示）→ 开局（引导）→ 结算（埋点/广告/分享）
 * 渲染：Three.js 正交相机（设计 1280×720）。DOM 叠加 UI。
 * 单一语言渲染：语言由 config/locales.js 的 DEFAULT_LANG 控制（无切换按钮）。
 * ============================================================ */
import { resolveLang, t } from '@config/locales.js';
import { LEVELS } from '@config/levels.js';
import { Loop } from '@core/loop.js';
import { Input } from '@core/input.js';
import { AudioEngine } from '@core/audio.js';
import { Storage } from '@core/storage.js';
import { World } from '@game/world.js';
import { UI } from '@ui/ui.js';
import { SharePanel } from '@ui/share.js';
import { Pipy } from '@sdk/pipy.js';

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

function firstUnclearedLevel() {
  for (const lv of LEVELS) {
    if (!Storage.get('cleared:' + lv.id, false)) return lv.id - 1;
  }
  return 0; // 全清则回到第 1 关
}

async function bootstrap() {
  window.__osdBooted = true;

  const lang = resolveLang();
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = lang === 'zh'
    ? '一笔画 — 一笔不断，连通所有光线 | 免费网页游戏'
    : 'One Stroke — One Unbroken Line, Every Beam Connected | Free Browser Game';

  const canvas = document.getElementById('stage');
  const audio = new AudioEngine();

  let currentLevel = firstUnclearedLevel();
  let lastWin = { level: 1, stars: 0 };

  const ui = new UI(canvas, {
    events: {
      onPlay: () => startRun(firstUnclearedLevel()),
      onSelectLevel: (id) => startRun(id - 1),
      onPlayAgain: () => startRun(currentLevel),
      onNextLevel: () => { if (currentLevel < LEVELS.length - 1) startRun(currentLevel + 1); },
      onBackMenu: backToMenu,
      onShare: openShare,
      onToggleSound: (on) => { audio.setMuted(!on); audio.play('click', 0.5); },
      onTutorialDone: () => {
        Storage.set('tutorialSeen', true);
        // 第 1 关：引导关闭后展示手势提示（跟随起笔后由 onStart 关闭）
        scheduleGesture(350);
      },
      onOpenHowTo: () => { ui.showTutorial(); audio.play('click', 0.5); },
    },
  });

  const share = new SharePanel({
    canvas,
    events: {
      onShare: (platform, payload) => Pipy.trackCustom('share', { platform, ...payload }),
      onCopyLink: () => Pipy.trackCustom('share_copy', {}),
    },
  });

  const world = new World({
    canvas, audio,
    events: {
      onStart: (d) => { Pipy.trackStart(d); ui.hideGesture(); },
      onHud: (snap) => ui.updateHUD(snap),
      onWin: (d) => {
        lastWin = { level: d.level, stars: d.stars };
        Pipy.trackWin({ level: d.level, score: d.score, timeMs: Math.floor(d.timeSec * 1000) });
        if (d.isRecord) { Pipy.trackCustom('record', { level: d.level }); }
        ui.showGameOver({
          win: true, level: d.level, score: d.score, stars: d.stars,
          best: Storage.get('best:' + d.level, null), isRecord: d.isRecord,
          timeSec: d.timeSec, hasNext: d.hasNext,
        });
        Pipy.maybeInterstitial();
      },
      onLose: (d) => {
        Pipy.trackFail({ level: d.level, timeMs: Math.floor(d.timeSec * 1000) });
        ui.showGameOver({
          win: false, level: d.level, score: 0, stars: 0,
          best: Storage.get('best:' + d.level, null), isRecord: false,
          timeSec: d.timeSec, hasNext: false,
        });
        Pipy.maybeInterstitial();
      },
    },
  });

  // ---- 输入：指针 → 设计坐标 ----
  const input = new Input({
    canvas,
    toWorld: (x, y) => world.toWorld(x, y),
    onDown: (p) => { audio.unlock(); world.onDown(p); },
    onMove: (p) => world.onMove(p),
    onUp: (p) => world.onUp(p),
  });

  // ---- 主循环（固定步长更新 + 每帧渲染）----
  const loop = new Loop({
    update: (dt) => world.update(dt),
    render: () => world.render(),
    step: 1 / 60,
  });

  // ---- 状态切换 ----
  // 手势提示（仅第 1 关）：delay 后仍在第 1 关且未起笔才展示
  function scheduleGesture(delayMs) {
    setTimeout(() => {
      if (currentLevel !== 0 || world.state !== 'playing' || world.started) return;
      ui.showGesture(world.gesturePath());
    }, delayMs);
  }

  function startRun(index) {
    audio.unlock();
    ui.hideGesture();
    ui.hideMenu();
    ui.hideGameOver();
    ui.hideTutorial();
    ui._closeLevels();
    currentLevel = Math.max(0, Math.min(LEVELS.length - 1, index));
    const id = LEVELS[currentLevel].id;
    world.levelIndex = currentLevel;
    world.start();
    ui.showHUD(Storage.get('best:' + id, null));
    Pipy.trackCustom('run_start', { level: id });
    if (!Storage.get('tutorialSeen', false)) {
      setTimeout(() => ui.showTutorial(), 420);
    } else if (LEVELS[currentLevel].id === 1) {
      scheduleGesture(900); // 已看过引导：直接展示手势
    }
  }

  function backToMenu() {
    ui.hideGesture();
    ui.hideGameOver();
    ui.hideHUD();
    ui.hideTutorial();
    ui._closeLevels();
    world.enterMenu();
    ui.showMenu();
    Pipy.trackLoad({ lang });
  }

  function openShare() {
    if (!share.isOpen()) share.open({ level: lastWin.level, stars: lastWin.stars });
  }

  // ---- resize ----
  window.addEventListener('resize', () => world.resize());

  // ---- 启动：音频预加载（带进度）----
  const audioDone = audio.init((p) => ui.bootProgress(Math.min(0.9, 0.06 + p * 0.84)))
    .catch(() => { /* ignore */ });

  // 域名锁（SDK 优先 + 本地兜底）
  const authorized = await Pipy.init();
  if (!authorized) {
    ui.showDomainLock();
    return;
  }

  await Promise.race([audioDone, delay(2600)]);
  ui.bootProgress(1);
  await delay(280);
  ui.hideBoot();

  // ---- 菜单 ----
  world.enterMenu();
  ui.showMenu();
  Pipy.trackLoad({ lang });

  // 调试句柄
  window.__OSD = {
    world, start: (i) => startRun(i || 0), menu: backToMenu,
    info: () => ({ state: world.state, level: world.levelIndex + 1, started: world.started, elapsed: world.elapsed }),
  };

  // ---- 渲染循环（由 Loop 统一驱动 update + render）----
  loop.start();
}

bootstrap().catch((err) => {
  console.error('[One Stroke] boot failed:', err);
  const splash = document.getElementById('boot-splash');
  if (splash) {
    const bar = splash.querySelector('.boot-bar');
    if (bar) bar.style.display = 'none';
    const hint = splash.querySelector('.boot-hint');
    if (hint) hint.textContent = 'Load failed: ' + (err && err.message ? err.message : err);
  }
});
