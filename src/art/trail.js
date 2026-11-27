/* ============================================================
 * 能量拖尾：玩家走过的连线渲染为发光「光管」，而非几何直线。
 * 由路径点构建样条，生成外发光 + 内核两层管体（加色混合），呈现能量质感。
 * ============================================================ */
import * as THREE from 'three';
import { GAME } from '@config/game.config.js';

export class Trail {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.glow = null;
    this.core = null;
  }

  setPath(points) {
    this._dispose();
    if (!points || points.length < 2) return;
    const pts3 = points.map((p) => new THREE.Vector3(p.x, p.y, 0));
    const curve = new THREE.CatmullRomCurve3(pts3, false, 'catmullrom', 0.4);
    const seg = Math.max(16, points.length * 6);
    const glowGeo = new THREE.TubeGeometry(curve, seg, GAME.trail.glowWidth * 0.5, 10, false);
    const coreGeo = new THREE.TubeGeometry(curve, seg, GAME.trail.coreWidth * 0.5, 8, false);

    this.glow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({
      color: new THREE.Color(GAME.palette.trail),
      transparent: true, opacity: 0.55, depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    this.glow.position.z = -2;
    this.core = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({
      color: new THREE.Color(GAME.palette.trailCore),
      transparent: true, opacity: 0.95, depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    this.core.position.z = -1;
    this.group.add(this.glow);
    this.group.add(this.core);
  }

  _dispose() {
    if (this.glow) { this.glow.geometry.dispose(); this.glow.material.dispose(); this.group.remove(this.glow); this.glow = null; }
    if (this.core) { this.core.geometry.dispose(); this.core.material.dispose(); this.group.remove(this.core); this.core = null; }
  }

  clear() { this._dispose(); }
}
