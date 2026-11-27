/* ============================================================
 * 谜题图：节点 + 连线 + 一笔走线判定
 * 规则：从起点起笔，沿「未走过的连线」逐节点延伸；覆盖全部连线即通关。
 * 允许中途松手（停在最后一个节点），再次按住该节点即可续画——不改变解法。
 * ============================================================ */
export class Puzzle {
  constructor(level, layout) {
    this.level = level;
    this.nodes = level.nodes.map((n, i) => ({ i, gx: n.gx, gy: n.gy, pos: layout[i] }));
    this.edges = level.edges.map(([a, b], i) => ({ a, b, i, drawn: false }));
    this.adj = this.nodes.map(() => []);
    this.edges.forEach((e) => {
      this.adj[e.a].push({ edge: e.i, to: e.b });
      this.adj[e.b].push({ edge: e.i, to: e.a });
    });
    this.drawnCount = 0;
    this.head = null;
    this.active = false;
    this.path = [];          // 已提交的世界坐标点（供拖尾/追逐者使用）
    this._cum = [];          // 路径累计长度
    this._len = 0;
  }

  totalEdges() { return this.edges.length; }
  leftEdges() { return this.edges.length - this.drawnCount; }

  /** 起笔：必须从起点节点（保证欧拉路径可解） */
  startAt(i) {
    if (this.active) return false;
    if (i !== this.level.start) return false;
    this.active = true;
    this.head = i;
    this.path = [{ x: this.nodes[i].pos.x, y: this.nodes[i].pos.y }];
    this._recalc();
    return true;
  }

  /** 尝试从当前 head 提交到相邻节点 j（须存在未走过的连线） */
  tryCommit(j) {
    if (!this.active || j === this.head) return -1;
    const link = this.adj[this.head].find((l) => l.to === j && !this.edges[l.edge].drawn);
    if (!link) return -1;
    this.edges[link.edge].drawn = true;
    this.drawnCount++;
    this.head = j;
    this.path.push({ x: this.nodes[j].pos.x, y: this.nodes[j].pos.y });
    this._recalc();
    return link.edge;
  }

  isWin() { return this.drawnCount === this.edges.length; }

  _recalc() {
    this._cum = [0];
    let s = 0;
    for (let i = 1; i < this.path.length; i++) {
      const dx = this.path[i].x - this.path[i - 1].x;
      const dy = this.path[i].y - this.path[i - 1].y;
      s += Math.hypot(dx, dy);
      this._cum.push(s);
    }
    this._len = s;
  }

  /** 沿已画路径取距离 d 处的坐标（供追逐者使用） */
  pointAt(d) {
    if (this.path.length === 0) return null;
    if (d <= 0) return { ...this.path[0] };
    if (d >= this._len) return { ...this.path[this.path.length - 1] };
    let i = 1;
    while (i < this._cum.length && this._cum[i] < d) i++;
    const seg = this._cum[i] - this._cum[i - 1] || 1;
    const t = (d - this._cum[i - 1]) / seg;
    return {
      x: this.path[i - 1].x + (this.path[i].x - this.path[i - 1].x) * t,
      y: this.path[i - 1].y + (this.path[i].y - this.path[i - 1].y) * t,
    };
  }

  pathLength() { return this._len; }
}
