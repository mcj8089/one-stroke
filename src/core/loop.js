/* ============================================================
 * 主循环：固定步长更新 + 渲染
 * 提供 start/stop，每帧回调 onUpdate(dt) 与 onRender(alpha)。
 * ============================================================ */
export class Loop {
  constructor({ update, render, step = 1 / 60 } = {}) {
    this.update = update;
    this.render = render;
    this.step = step;
    this.acc = 0;
    this.last = 0;
    this.running = false;
    this._raf = this._raf.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this._raf);
  }

  stop() {
    this.running = false;
  }

  _raf(now) {
    if (!this.running) return;
    requestAnimationFrame(this._raf);
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (dt > 0.1) dt = 0.1; // 防止后台切回后大跳
    this.acc += dt;
    let steps = 0;
    while (this.acc >= this.step && steps < 5) {
      this.update(this.step);
      this.acc -= this.step;
      steps++;
    }
    this.render(dt);
  }
}
