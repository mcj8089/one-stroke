/* ============================================================
 * 背景：谜题场景底图（程序化 cosmic 美术），带极缓慢视差漂移与暗角。
 * 不依赖任何几何占位图形，全部为位图纹理。
 * ============================================================ */
import * as THREE from 'three';

export class Background {
  constructor(scene, tex, W, H) {
    this.W = W; this.H = H;
    const grp = new THREE.Group();
    this.group = grp;
    scene.add(grp);

    // 主底图
    const mat = new THREE.MeshBasicMaterial({ map: tex || null, color: tex ? 0xffffff : 0x0b0a1f, depthWrite: false });
    const geo = new THREE.PlaneGeometry(W, H);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(W / 2, H / 2, -30);
    grp.add(mesh);
    this.mesh = mesh;

    // 暗角（上下渐变压暗，保证 UI/节点可读）
    const vig = this._vignette(W, H);
    vig.position.set(W / 2, H / 2, -20);
    grp.add(vig);

    // 缓慢漂浮光斑（氛围）
    this.t = 0;
  }

  _vignette(W, H) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const top = g.createLinearGradient(0, 0, 0, H * 0.32);
    top.addColorStop(0, 'rgba(6,5,20,0.85)');
    top.addColorStop(1, 'rgba(6,5,20,0)');
    g.fillStyle = top; g.fillRect(0, 0, W, H * 0.32);
    const bot = g.createLinearGradient(0, H * 0.68, 0, H);
    bot.addColorStop(0, 'rgba(6,5,20,0)');
    bot.addColorStop(1, 'rgba(6,5,20,0.9)');
    g.fillStyle = bot; g.fillRect(0, H * 0.68, W, H * 0.32);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(
      new THREE.PlaneGeometry(W, H),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
  }

  update(dt) {
    this.t += dt;
    // 纹理缓慢漂移（视差）
    if (this.mesh.material.map) {
      const m = this.mesh.material.map;
      m.offset.x = Math.sin(this.t * 0.05) * 0.01;
      m.offset.y = Math.cos(this.t * 0.04) * 0.01;
      m.needsUpdate = false;
    }
  }
}
