/* ============================================================
 * 粒子特效：连线闪光、通关爆发、逼近警告。全部为程序化发光精灵。
 * ============================================================ */
import * as THREE from 'three';
import { makeGlowTexture } from './assets.js';

export class FX {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.tex = makeGlowTexture(128);
    this.parts = [];
  }

  _spawn(x, y, color, size, life, vy) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.tex, color, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    spr.position.set(x, y, 1);
    spr.scale.set(size, size, 1);
    this.group.add(spr);
    this.parts.push({ spr, life, max: life, vy, vx: (Math.random() - 0.5) * 40, size });
  }

  spark(x, y, color = 0x7df9ff) {
    for (let i = 0; i < 10; i++) {
      this._spawn(x, y, color, 18 + Math.random() * 16, 0.5 + Math.random() * 0.3, 20 + Math.random() * 40);
    }
  }

  burst(x, y, color = 0xffd166) {
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 120;
      this._spawn(x, y, color, 22 + Math.random() * 26, 0.8 + Math.random() * 0.6, Math.sin(a) * sp);
      this.parts[this.parts.length - 1].vx = Math.cos(a) * sp;
    }
  }

  update(dt) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.group.remove(p.spr);
        p.spr.material.dispose();
        this.parts.splice(i, 1);
        continue;
      }
      p.spr.position.x += p.vx * dt;
      p.spr.position.y += p.vy * dt;
      p.vy += 30 * dt; // 轻微重力
      const k = p.life / p.max;
      p.spr.material.opacity = k;
      const s = p.size * (0.4 + k * 0.8);
      p.spr.scale.set(s, s, 1);
    }
  }
}
