/* ============================================================
 * World —— 主场景装配 + 核心玩法
 * 渲染：Three.js 正交相机（设计分辨率 1280×720，y 轴向下，与屏幕一致）。
 * 玩法：从起点起笔 → 沿未走连线延伸到相邻节点 → 覆盖全部连线即通关；
 *       光灵沿已画路径从起点逼近，追上笔头即失败。
 * 坐标：节点用 gx/gy(0~1) 映射到棋盘区域（四周留白给 UI）。
 * ============================================================ */
import * as THREE from 'three';
import { GAME } from '@config/game.config.js';
import { LEVELS } from '@config/levels.js';
import { Storage } from '@core/storage.js';
import { loadTexture } from '@art/assets.js';
import { Background } from '@art/background.js';
import { Nodes } from '@art/nodes.js';
import { Trail } from '@art/trail.js';
import { FX } from '@art/fx.js';
import { Chaser } from '@game/chaser.js';
import { Puzzle } from '@game/puzzle.js';

const W = GAME.view.designW;
const H = GAME.view.designH;

const C = {
  node: 0xb98bff, nodeStart: 0xffd166,
  trail: 0x7df9ff, trailCore: 0xffffff,
  edge: 0xb4a0ff, edgeDrawn: 0x7df9ff, chaser: 0xff5d73,
};

/** Hierholzer 欧拉路径（从起点出发，用于菜单自动演示 / 引导） */
function eulerTrail(level) {
  const adj = level.nodes.map(() => []);
  level.edges.forEach(([a, b], i) => { adj[a].push({ to: b, e: i }); adj[b].push({ to: a, e: i }); });
  const used = level.edges.map(() => false);
  const stack = [level.start];
  const path = [];
  while (stack.length) {
    const v = stack[stack.length - 1];
    let found = null;
    for (const link of adj[v]) { if (!used[link.e]) { found = link; break; } }
    if (found) { used[found.e] = true; stack.push(found.to); }
    else path.push(stack.pop());
  }
  path.reverse();
  return path;
}

export class World {
  constructor({ canvas, audio, events }) {
    this.canvas = canvas;
    this.audio = audio || null;
    this.events = events || {};

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setClearColor(new THREE.Color(GAME.view.bgColor), 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    // 正交相机：标准 frustum（top=H > bottom=0，世界 y 向上）。
    // 注意：不能用 top<bottom 的倒置 frustum 做 y 向下映射——那会翻转屏幕空间绕序，
    // 导致所有 FrontSide 的面向相机平面（背景 / 暗角 / 精灵）被背面剔除而消失。
    // 设计坐标（y 向下）与 world 坐标（y 向上）的换算集中在 _layout() / toWorld()。
    this.camera = new THREE.OrthographicCamera(0, W, H, 0, 0.1, 100);
    this.camera.position.set(0, 0, 10);
    this.camera.lookAt(0, 0, 0);

    this.fx = new FX(this.scene);
    this.nodes = new Nodes(this.scene);
    this.trail = new Trail(this.scene);
    this.ambientTrail = new Trail(this.scene);
    this.chaser = new Chaser(this.scene);

    this.bg = new Background(this.scene, null, W, H);
    loadTexture('bg-puzzle', 'assets/images/bg-puzzle.png').then((tex) => {
      if (tex) { this.bg.mesh.material.map = tex; this.bg.mesh.material.color.set(0xffffff); this.bg.mesh.material.needsUpdate = true; }
    });

    this.state = 'idle';      // idle | menu | playing | win | lose
    this.drawing = false;
    this.started = false;
    this.levelIndex = 0;
    this.layout = [];
    this.puzzle = null;
    this.pointer = { x: W / 2, y: H / 2 };
    this.elapsed = 0;
    this._lastHud = {};
    this._warnCd = 0;
    this._ambient = null;

    this.edgeGroup = new THREE.Group();
    this.scene.add(this.edgeGroup);
    this.edgeMeshes = [];

    this._fit();
  }

  /* ---------------- 布局 / 尺寸 ---------------- */
  _layout(level) {
    const mx = GAME.playArea.marginX, my = GAME.playArea.marginY;
    const ax0 = W * mx, ay0 = H * my;
    const aw = W * (1 - 2 * mx), ah = H * (1 - 2 * my);
    // 设计坐标 gy 以「屏幕上方」为 0；世界坐标 y 向上，故取 H -
    return level.nodes.map((n) => ({ x: ax0 + n.gx * aw, y: H - (ay0 + n.gy * ah) }));
  }

  _fit() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const scale = Math.min(vw / W, vh / H);
    const dw = Math.round(W * scale), dh = Math.round(H * scale);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(dw, dh, false);
    this.canvas.style.width = dw + 'px';
    this.canvas.style.height = dh + 'px';
    this._display = { w: dw, h: dh };
  }

  resize() { this._fit(); }

  toWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width * W;
    // 屏幕 y 向下 → 世界 y 向上
    const y = H - (clientY - rect.top) / rect.height * H;
    return { x, y };
  }

  /**
   * 手势引导路径：返回当前关卡欧拉路径前两段的屏幕 CSS 坐标（y 向下）。
   * 供 UI 层绘制「手指 + 虚线」动画；未开局 / 数据不足时返回 null。
   */
  gesturePath() {
    if (!this.puzzle || !this.layout || this.state !== 'playing') return null;
    const seq = eulerTrail(this.puzzle.level);
    if (seq.length < 3) return null;
    const rect = this.canvas.getBoundingClientRect();
    const toCss = (p) => ({
      x: Math.round(rect.left + p.x / W * rect.width),
      y: Math.round(rect.top + (H - p.y) / H * rect.height),
    });
    return seq.slice(0, 3).map((i) => toCss(this.layout[i]));
  }

  /* ---------------- 关卡装配 ---------------- */
  _clearScene() {
    this.nodes.clear();
    this.trail.clear();
    this.ambientTrail.clear();
    this.chaser.stop();
    this.puzzle = null;
    this.drawing = false;
    this.started = false;
    while (this.edgeGroup.children.length) {
      const m = this.edgeGroup.children.pop();
      if (m.geometry) m.geometry.dispose();
      if (m.material) m.material.dispose();
    }
    this.edgeMeshes = [];
  }

  _buildEdges(level) {
    const layout = this.layout;
    const tubeMat = (color, op) => new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    level.edges.forEach(([a, b]) => {
      const pa = layout[a], pb = layout[b];
      const geo = new THREE.TubeGeometry(
        new THREE.LineCurve3(new THREE.Vector3(pa.x, pa.y, -3), new THREE.Vector3(pb.x, pb.y, -3)),
        1, 4, 8, false
      );
      const mesh = new THREE.Mesh(geo, tubeMat(C.edge, 0.22));
      this.edgeGroup.add(mesh);
      this.edgeMeshes.push(mesh);
    });
  }

  loadLevel(index) {
    this._clearScene();
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    const level = LEVELS[this.levelIndex];
    this.layout = this._layout(level);
    this.puzzle = new Puzzle(level, this.layout);
    this.nodes.build(level, this.layout);
    this._buildEdges(level);
    this.elapsed = 0;
    this._lastHud = {};
    this._emitHud(true);
  }

  /* ---------------- 菜单 / 对局 状态 ---------------- */
  enterMenu() {
    this._clearScene();
    this.levelIndex = 0;
    const level = LEVELS[0];
    this.layout = this._layout(level);
    this.puzzle = new Puzzle(level, this.layout);
    this.nodes.build(level, this.layout);
    this._buildEdges(level);
    this.state = 'menu';
    this._ambient = { seq: eulerTrail(level), i: 0, t: 0, pause: 0, path: [], dir: 1 };
  }

  start() {
    this.loadLevel(this.levelIndex);
    this.state = 'playing';
    this._ambient = null;
    if (this.audio) { this.audio.unlock(); this.audio.playBgm(0.45); }
  }

  /* ---------------- 输入 ---------------- */
  onDown(pt) {
    if (this.state !== 'playing') return;
    this.pointer = pt;
    if (!this.puzzle) return;
    const node = this._nearestNode(pt, GAME.node.snapRadius);
    if (!node) return;

    if (!this.started) {
      if (node.idx === this.puzzle.level.start) {
        this.puzzle.startAt(node.idx);
        this.started = true;
        this.drawing = true;
        this.elapsed = 0;
        this.nodes.markHead(node.idx);
        if (this.audio) this.audio.play('start', 0.7);
        this.chaser.start(this._chaserSpeed());
        this._rebuildTrail();
        this._emitHud(true);
        this.events.onStart && this.events.onStart({ level: this.levelIndex + 1 });
      }
      return;
    }

    // 已起笔：若按在当前笔头 → 续画；若按在相邻未走节点 → 尝试提交
    if (node.idx === this.puzzle.head) { this.drawing = true; return; }
    this._tryCommit(node.idx);
  }

  onMove(pt) {
    if (this.state !== 'playing') { return; }
    this.pointer = pt;
    if (!this.drawing || !this.puzzle || !this.started) return;
    const node = this._nearestNode(pt, GAME.node.commitRadius);
    if (node && node.idx !== this.puzzle.head) {
      this._tryCommit(node.idx);
    }
    // 橡皮筋预览（笔头 → 指针）
    this._rebuildTrail();
  }

  onUp() {
    if (this.state !== 'playing') return;
    this.drawing = false;
    this._rebuildTrail();
  }

  _tryCommit(j) {
    const edge = this.puzzle.tryCommit(j);
    if (edge < 0) return;
    // 点亮该连线
    const mesh = this.edgeMeshes[edge];
    if (mesh) { mesh.material.color.set(C.edgeDrawn); mesh.material.opacity = 0.85; }
    this.nodes.markVisited(j);
    this.nodes.markHead(j);
    this.fx.spark(this.layout[j].x, this.layout[j].y, C.trail);
    if (this.audio) this.audio.play('connect', 0.5);
    this._rebuildTrail();
    this._emitHud(true);

    if (this.puzzle.isWin()) this._win();
  }

  _nearestNode(pt, maxR) {
    if (!this.puzzle) return null;
    let best = null, bd = maxR;
    for (let i = 0; i < this.layout.length; i++) {
      const d = Math.hypot(this.layout[i].x - pt.x, this.layout[i].y - pt.y);
      if (d <= bd) { bd = d; best = { idx: i, d }; }
    }
    return best;
  }

  _rebuildTrail() {
    if (!this.puzzle || !this.started) { this.trail.clear(); return; }
    const pts = this.puzzle.path.slice();
    if (this.drawing && pts.length) {
      const head = pts[pts.length - 1];
      if (Math.hypot(this.pointer.x - head.x, this.pointer.y - head.y) > 3) {
        pts.push({ x: this.pointer.x, y: this.pointer.y });
      }
    }
    this.trail.setPath(pts);
  }

  _chaserSpeed() {
    return GAME.chaser.baseSpeed + this.levelIndex * GAME.chaser.perLevel;
  }

  /* ---------------- 胜负 ---------------- */
  _win() {
    if (this.state !== 'playing') return;
    this.state = 'win';
    this.drawing = false;
    this.chaser.stop();
    if (this.audio) { this.audio.stopBgm(); this.audio.play('win', 0.8); }
    const level = LEVELS[this.levelIndex];
    const score = this._score();
    const st = this._stars();
    // 存档
    const id = level.id;
    const prevBest = Storage.get('best:' + id, null);
    const isRecord = prevBest == null || score > prevBest;
    if (isRecord) Storage.set('best:' + id, score);
    if (st > (Storage.get('stars:' + id, 0))) Storage.set('stars:' + id, st);
    Storage.set('cleared:' + id, true);
    // 通关爆发特效
    const head = this.layout[this.puzzle.head] || this.layout[level.start];
    this.fx.burst(head.x, head.y, C.trail);
    const hasNext = this.levelIndex < LEVELS.length - 1;
    this.events.onWin && this.events.onWin({
      level: id, score, stars: st, timeSec: this.elapsed,
      isRecord, hasNext,
    });
  }

  _lose() {
    if (this.state !== 'playing') return;
    this.state = 'lose';
    this.drawing = false;
    this.chaser.stop();
    if (this.audio) { this.audio.stopBgm(); this.audio.play('lose', 0.8); }
    this.fx.burst(this.chaser.sprite.position.x, this.chaser.sprite.position.y, C.chaser);
    this.events.onLose && this.events.onLose({ level: LEVELS[this.levelIndex].id, timeSec: this.elapsed });
  }

  _score() {
    const drawn = this.puzzle ? this.puzzle.drawnCount : 0;
    const edgeScore = GAME.scoring.edgeScore * drawn;
    const timeBonus = Math.max(0, Math.round(GAME.scoring.timeBonusPerSec * (this._par() - this.elapsed)));
    return edgeScore + timeBonus;
  }

  _par() {
    const edges = this.puzzle ? this.puzzle.totalEdges() : 1;
    return 8 + edges * 2.0;
  }

  _stars() {
    const ratio = this.elapsed / this._par();
    if (ratio <= GAME.scoring.starThresholds[0]) return 3;
    if (ratio <= GAME.scoring.starThresholds[1]) return 2;
    return 1;
  }

  /* ---------------- HUD 数据 ---------------- */
  _emitHud(force) {
    if (!this.puzzle) return;
    const snap = {
      level: this.levelIndex + 1,
      edgesLeft: this.puzzle.leftEdges(),
      timeSec: this.elapsed,
      best: Storage.get('best:' + LEVELS[this.levelIndex].id, null),
    };
    if (!force && this._lastHud.edgesLeft === snap.edgesLeft && Math.floor(this._lastHud.timeSec) === Math.floor(snap.timeSec)) return;
    this._lastHud = snap;
    this.events.onHud && this.events.onHud(snap);
  }

  /* ---------------- 每帧更新 ---------------- */
  update(dt) {
    this.bg && this.bg.update(dt);
    this.nodes.update(dt);
    this.fx.update(dt);

    if (this.state === 'menu') { this._updateAmbient(dt); return; }
    if (this.state !== 'playing') return;

    if (this.started) {
      this.elapsed += dt;
      this._emitHud(false);
    }

    if (this.chaser.active) {
      const caught = this.chaser.update(dt, this.puzzle);
      // 逼近警告
      const d = this.chaser.distanceToHead(this.puzzle);
      if (d < GAME.chaser.warnLead) {
        this._warnCd -= dt;
        if (this._warnCd <= 0) { if (this.audio) this.audio.play('warn', 0.4); this._warnCd = 0.6; }
        // 光灵闪烁红
        this.chaser.sprite.material.color.set(C.chaser);
      }
      if (caught) this._lose();
    }
  }

  _updateAmbient(dt) {
    const a = this._ambient;
    if (!a) return;
    if (a.pause > 0) {
      a.pause -= dt;
      if (a.pause <= 0) { this.ambientTrail.clear(); a.path = []; a.i = 0; }
      return;
    }
    a.t += dt;
    const step = 0.5;
    if (a.t >= step && a.i < a.seq.length - 1) {
      a.t = 0;
      a.i++;
      const ni = a.seq[a.i];
      a.path.push({ x: this.layout[ni].x, y: this.layout[ni].y });
      this.ambientTrail.setPath(a.path.slice());
      const last = a.seq[a.i];
      this.fx.spark(this.layout[last].x, this.layout[last].y, C.edgeDrawn);
    } else if (a.i >= a.seq.length - 1) {
      a.pause = 1.4;
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
