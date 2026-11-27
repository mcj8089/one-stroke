/* ============================================================
 * 节点：每个谜题点是一枚发光宝石精灵（宝石为原创位图，非几何拼接）。
 * 起点用皇冠宝石（金色），普通点用紫水晶；背后叠加柔光提升质感。
 * ============================================================ */
import * as THREE from 'three';
import { GAME } from '@config/game.config.js';
import { makeGlowTexture, loadTexture } from './assets.js';

export class Nodes {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.glowTex = makeGlowTexture(128);
    this.nodes = [];
    this.t = 0;
  }

  async build(level, layout) {
    this.clear();
    const orb = await loadTexture('node-orb', 'assets/images/node-orb.png');
    const crown = await loadTexture('node-start', 'assets/images/node-start.png');
    level.nodes.forEach((n, i) => {
      const p = layout[i];
      const isStart = i === level.start;
      const tex = isStart ? crown : orb;
      const r = isStart ? GAME.node.startRadius : GAME.node.baseRadius;

      // 背后柔光
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.glowTex, color: isStart ? 0xffd166 : 0x9b6bff,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      glow.scale.set(r * 3.2, r * 3.2, 1);
      glow.position.set(p.x, p.y, -5);
      this.group.add(glow);

      // 宝石本体
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
      if (!isStart) mat.color = new THREE.Color(GAME.palette.node);
      const spr = new THREE.Sprite(mat);
      spr.scale.set(r * 2.0, r * 2.0, 1);
      spr.position.set(p.x, p.y, 0);
      this.group.add(spr);

      this.nodes.push({ sprite: spr, glow, x: p.x, y: p.y, r, isStart, visited: false, idx: i });
    });
  }

  reset() {
    this.nodes.forEach((nd) => {
      nd.visited = false;
      nd.sprite.material.opacity = 1;
      nd.glow.material.opacity = 1;
    });
  }

  markVisited(i) {
    const nd = this.nodes[i];
    if (nd) nd.visited = true;
  }

  markHead(i) {
    this._head = i;
  }

  clear() {
    this.group.clear();
    this.nodes = [];
  }

  update(dt) {
    this.t += dt;
    const pulse = 1 + Math.sin(this.t * 3) * 0.06;
    this.nodes.forEach((nd) => {
      const s = (nd.isStart && !nd.visited) ? pulse : 1;
      nd.glow.scale.set(nd.r * 3.2 * s, nd.r * 3.2 * s, 1);
    });
  }
}
