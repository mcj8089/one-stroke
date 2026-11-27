/* ============================================================
 * 追逐者（光灵）：沿玩家已画路径从起点持续逼近。
 * 起笔后延迟出发；若追上当前笔头 → 判负。玩家不断延伸路径即可拉开距离。
 * 视觉：红色发光精灵 + 拖尾，由 world 提供 sprite 引用。
 * ============================================================ */
import * as THREE from 'three';
import { GAME } from '@config/game.config.js';
import { makeGlowTexture } from '@art/assets.js';

export class Chaser {
  constructor(scene) {
    this.scene = scene;
    this.tex = makeGlowTexture(128);
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.tex, color: new THREE.Color(GAME.palette.chaser),
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.sprite.scale.set(70, 70, 1);
    this.sprite.visible = false;
    scene.add(this.sprite);
    this.active = false;
    this.dist = 0;
    this.delay = 0;
    this.speed = 0;
    this.caught = false;
  }

  start(speed) {
    this.active = true;
    this.caught = false;
    this.dist = 0;
    this.delay = GAME.chaser.startDelay;
    this.speed = speed;
    this.sprite.visible = true;
  }

  stop() {
    this.active = false;
    this.sprite.visible = false;
  }

  /** 返回 true 表示已追上笔头 */
  update(dt, puzzle) {
    if (!this.active || !puzzle.path || puzzle.path.length === 0) return false;
    if (this.delay > 0) { this.delay -= dt; return false; }
    this.dist += this.speed * dt;
    const p = puzzle.pointAt(this.dist);
    if (p) this.sprite.position.set(p.x, p.y, 2);
    // 闪烁表现
    const k = 0.85 + Math.sin(performance.now() / 80) * 0.15;
    this.sprite.scale.set(70 * k, 70 * k, 1);
    if (this.dist >= puzzle.pathLength()) {
      this.caught = true;
      return true;
    }
    return false;
  }

  /** 与笔头距离（用于逼近警告） */
  distanceToHead(puzzle) {
    if (!puzzle.path.length) return 1e9;
    const head = puzzle.path[puzzle.path.length - 1];
    const cp = puzzle.pointAt(this.dist);
    if (!cp) return 1e9;
    return Math.hypot(head.x - cp.x, head.y - cp.y);
  }
}
