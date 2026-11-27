/* ============================================================
 * 输入：统一鼠标 / 触控 / 笔压为指针事件，转换为世界坐标。
 * 仅负责采集与坐标映射，具体玩法逻辑在 game/world.js 中处理。
 * ============================================================ */
export class Input {
  /**
   * @param {object} opts
   *  - canvas: 渲染画布
   *  - toWorld: (clientX, clientY) => {x, y}  屏幕→世界
   *  - onDown(world), onMove(world), onUp(world)
   */
  constructor({ canvas, toWorld, onDown, onMove, onUp } = {}) {
    this.canvas = canvas;
    this.toWorld = toWorld;
    this.onDown = onDown || (() => {});
    this.onMove = onMove || (() => {});
    this.onUp = onUp || (() => {});
    this.active = false;
    this._bind();
  }

  _pos(e) {
    const cx = e.clientX != null ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
    const cy = e.clientY != null ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
    return this.toWorld(cx, cy);
  }

  _bind() {
    const c = this.canvas;
    const down = (e) => {
      if (e.button != null && e.button !== 0) return;
      this.active = true;
      this.onDown(this._pos(e));
      e.preventDefault();
    };
    const move = (e) => {
      if (!this.active) return;
      this.onMove(this._pos(e));
      e.preventDefault();
    };
    const up = (e) => {
      if (!this.active) return;
      this.active = false;
      this.onUp(this._pos(e));
      e.preventDefault();
    };
    // 指针事件覆盖鼠标 + 触控 + 笔
    c.addEventListener('pointerdown', down, { passive: false });
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up, { passive: false });
    window.addEventListener('pointercancel', up, { passive: false });
    // 兜底：部分旧浏览器无 pointer 事件
    c.addEventListener('mousedown', (e) => { if (!window.PointerEvent) down(e); });
    c.addEventListener('touchstart', (e) => { if (!window.PointerEvent) down(e); }, { passive: false });
    c.addEventListener('touchmove', (e) => { if (!window.PointerEvent) move(e); }, { passive: false });
    c.addEventListener('touchend', (e) => { if (!window.PointerEvent) up(e); }, { passive: false });
  }
}
