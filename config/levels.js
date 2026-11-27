/* ============================================================
 * 关卡数据（24 关，全部为可解的一笔画谜题；难度递进）
 * 节点坐标 gx/gy 为占棋盘区域的归一化比例（0~1），运行时映射到设计分辨率。
 * edges 为节点索引对；每个关卡均为欧拉路径/回路（≤2 个奇度节点），保证一笔画可解。
 * start 为起笔节点索引：若存在 2 个奇度节点，start 必须是其中之一。
 * ============================================================ */

// 正多边形顶点坐标（中心 0.5,0.5，半径 r），angle 单位为度（0 指向右，逆时针）
function poly(r, n, offsetDeg = -90) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (offsetDeg + (360 / n) * i) * Math.PI / 180;
    out.push({ gx: +(0.5 + r * Math.cos(a)).toFixed(4), gy: +(0.5 + r * Math.sin(a)).toFixed(4) });
  }
  return out;
}

const PENT = poly(0.30, 5);          // 5 边形
const HEX = poly(0.32, 6);           // 6 边形
const OCT = poly(0.36, 8);           // 8 边形

// 任意中心/半径的正多边形（gx, gy 均为棋盘归一化比例）
function polyC(cx, cy, r, n, offsetDeg = -90) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (offsetDeg + (360 / n) * i) * Math.PI / 180;
    out.push({ gx: +(cx + r * Math.cos(a)).toFixed(4), gy: +(cy + r * Math.sin(a)).toFixed(4) });
  }
  return out;
}

// 行优先网格节点（左上原点）
function grid(cols, rows, x0, y0, x1, y1) {
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    out.push({ gx: +(x0 + (x1 - x0) * c / (cols - 1)).toFixed(4), gy: +(y0 + (y1 - y0) * r / (rows - 1)).toFixed(4) });
  }
  return out;
}

// 螺旋遍历顺序（返回 [row, col] 序列；相邻项均正交相邻）
function spiralOrder(rows, cols) {
  const order = [];
  let top = 0, bottom = rows - 1, left = 0, right = cols - 1;
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) order.push([top, c]);
    top++;
    for (let r = top; r <= bottom; r++) order.push([r, right]);
    right--;
    if (top <= bottom) for (let c = right; c >= left; c--) order.push([bottom, c]);
    bottom--;
    if (left <= right) for (let r = bottom; r >= top; r--) order.push([r, left]);
    left++;
  }
  return order;
}

// 由螺旋顺序生成 关卡数据（节点 = 网格，边 = 相邻螺旋步）
function spiralLevel(cols, rows, x0, y0, x1, y1) {
  const nodes = grid(cols, rows, x0, y0, x1, y1);
  const ord = spiralOrder(rows, cols);
  const idx = ord.map(([r, c]) => r * cols + c);
  const edges = [];
  for (let i = 0; i + 1 < idx.length; i++) edges.push([idx[i], idx[i + 1]]);
  return { nodes, edges, start: idx[0] };
}

// 花形：中心 + N 枚花瓣（每瓣 0→a→b→0 三角），全偶度 → 欧拉回路
function flowerLevel(petals, r, tiltDeg = 14) {
  const nodes = [{ gx: 0.5, gy: 0.5 }];
  const edges = [];
  for (let i = 0; i < petals; i++) {
    const base = -90 + (360 / petals) * i;
    const a = (base - tiltDeg) * Math.PI / 180, b = (base + tiltDeg) * Math.PI / 180;
    const ai = nodes.length, bi = nodes.length + 1;
    nodes.push({ gx: +(0.5 + r * Math.cos(a)).toFixed(4), gy: +(0.5 + r * Math.sin(a)).toFixed(4) });
    nodes.push({ gx: +(0.5 + r * Math.cos(b)).toFixed(4), gy: +(0.5 + r * Math.sin(b)).toFixed(4) });
    edges.push([0, ai], [ai, bi], [bi, 0]);
  }
  return { nodes, edges, start: 0 };
}

// 团（完全子图）的全部边
function clique(ids) {
  const e = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) e.push([ids[i], ids[j]]);
  return e;
}

export const LEVELS = [
  { // 1
    id: 1, title: { en: 'First Light', zh: '初光' },
    nodes: [
      { gx: 0.25, gy: 0.32 }, { gx: 0.75, gy: 0.32 },
      { gx: 0.75, gy: 0.68 }, { gx: 0.25, gy: 0.68 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]],
    start: 0,
  },
  { // 2
    id: 2, title: { en: 'Pentagon', zh: '五边形' },
    nodes: PENT,
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]],
    start: 0,
  },
  { // 3
    id: 3, title: { en: 'Hexagon', zh: '六边阵' },
    nodes: HEX,
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]],
    start: 0,
  },
  { // 4
    id: 4, title: { en: 'Bowtie', zh: '蝴蝶结' },
    nodes: [
      { gx: 0.32, gy: 0.30 }, { gx: 0.68, gy: 0.30 }, { gx: 0.50, gy: 0.50 },
      { gx: 0.32, gy: 0.72 }, { gx: 0.68, gy: 0.72 },
    ],
    edges: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 2]],
    start: 0,
  },
  { // 5
    id: 5, title: { en: 'Crossed Pentagon', zh: '交弦五边形' },
    nodes: PENT,
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 2]],
    start: 0,
  },
  { // 6
    id: 6, title: { en: 'U-Loop', zh: 'U 形环' },
    nodes: [
      { gx: 0.20, gy: 0.26 }, { gx: 0.50, gy: 0.26 }, { gx: 0.80, gy: 0.26 },
      { gx: 0.80, gy: 0.74 }, { gx: 0.50, gy: 0.74 }, { gx: 0.20, gy: 0.74 },
    ],
    edges: [[0, 1], [1, 2], [2, 5], [5, 4], [4, 3], [3, 0]],
    start: 0,
  },
  { // 7
    id: 7, title: { en: 'Twin Squares', zh: '双子方' },
    nodes: [
      { gx: 0.20, gy: 0.26 }, { gx: 0.42, gy: 0.26 }, { gx: 0.42, gy: 0.74 },
      { gx: 0.20, gy: 0.74 }, { gx: 0.62, gy: 0.26 }, { gx: 0.62, gy: 0.74 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [1, 4], [4, 5], [5, 2]],
    start: 1,
  },
  { // 8
    id: 8, title: { en: 'Snake 3x3', zh: '蛇形 3×3' },
    nodes: [
      { gx: 0.20, gy: 0.20 }, { gx: 0.50, gy: 0.20 }, { gx: 0.80, gy: 0.20 },
      { gx: 0.80, gy: 0.50 }, { gx: 0.50, gy: 0.50 }, { gx: 0.20, gy: 0.50 },
      { gx: 0.20, gy: 0.80 }, { gx: 0.50, gy: 0.80 }, { gx: 0.80, gy: 0.80 },
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 0]],
    start: 0,
  },
  { // 9
    id: 9, title: { en: 'Octagon', zh: '八边环' },
    nodes: OCT,
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]],
    start: 0,
  },
  { // 10
    id: 10, title: { en: 'Venn', zh: '双生三角' },
    nodes: [
      { gx: 0.34, gy: 0.50 }, { gx: 0.66, gy: 0.50 },
      { gx: 0.34, gy: 0.24 }, { gx: 0.66, gy: 0.76 },
    ],
    edges: [[0, 2], [2, 1], [1, 0], [0, 3], [3, 1]],
    start: 0,
  },
  { // 11
    id: 11, title: { en: 'Snake 4x4', zh: '蛇形 4×4' },
    nodes: [
      { gx: 0.15, gy: 0.15 }, { gx: 0.38, gy: 0.15 }, { gx: 0.62, gy: 0.15 }, { gx: 0.85, gy: 0.15 },
      { gx: 0.85, gy: 0.38 }, { gx: 0.62, gy: 0.38 }, { gx: 0.38, gy: 0.38 }, { gx: 0.15, gy: 0.38 },
      { gx: 0.15, gy: 0.62 }, { gx: 0.38, gy: 0.62 }, { gx: 0.62, gy: 0.62 }, { gx: 0.85, gy: 0.62 },
      { gx: 0.85, gy: 0.85 }, { gx: 0.62, gy: 0.85 }, { gx: 0.38, gy: 0.85 }, { gx: 0.15, gy: 0.85 },
    ],
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8],
      [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 0],
    ],
    start: 0,
  },
  { // 12
    id: 12, title: { en: 'Star', zh: '五芒星' },
    nodes: PENT,
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 0],
      [0, 2], [2, 4], [4, 1], [1, 3], [3, 0],
    ],
    start: 0,
  },

  /* ---------------- 进阶（13-24）：网格 / 花形 / 嵌套 / 双团 ---------------- */
  { // 13
    id: 13, title: { en: 'Broken Grid', zh: '破格' },
    nodes: grid(3, 3, 0.20, 0.20, 0.80, 0.80),
    edges: [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [3, 6], [2, 5], [5, 8]],
    start: 3,
  },
  { // 14
    id: 14, title: { en: 'Windmill', zh: '风车' },
    nodes: grid(3, 3, 0.20, 0.20, 0.80, 0.80),
    edges: [[0, 1], [1, 2], [2, 5], [5, 8], [8, 7], [7, 6], [6, 3], [3, 0], [1, 4], [4, 7]],
    start: 1,
  },
  { // 15
    id: 15, title: { en: 'Ladder X', zh: '交叉天梯' },
    nodes: [
      { gx: 0.18, gy: 0.30 }, { gx: 0.393, gy: 0.30 }, { gx: 0.607, gy: 0.30 }, { gx: 0.82, gy: 0.30 },
      { gx: 0.18, gy: 0.70 }, { gx: 0.393, gy: 0.70 }, { gx: 0.607, gy: 0.70 }, { gx: 0.82, gy: 0.70 },
    ],
    edges: [
      [0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7],
      [0, 4], [1, 5], [2, 6], [3, 7], [1, 6], [2, 5],
    ],
    start: 0,
  },
  { // 16
    id: 16, title: { en: 'Octa Web', zh: '八角双弦' },
    nodes: OCT,
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0],
      [0, 2], [2, 4], [4, 6], [6, 0],
    ],
    start: 0,
  },
  { // 17
    id: 17, title: { en: 'Hexagram', zh: '双三角环' },
    nodes: HEX,
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0],
      [0, 2], [2, 4], [4, 0], [1, 3], [3, 5], [5, 1],
    ],
    start: 0,
  },
  { // 18
    id: 18, title: { en: 'Box in Box', zh: '盒中盒' },
    nodes: [
      { gx: 0.16, gy: 0.22 }, { gx: 0.84, gy: 0.22 }, { gx: 0.84, gy: 0.78 }, { gx: 0.16, gy: 0.78 },
      { gx: 0.50, gy: 0.36 }, { gx: 0.66, gy: 0.50 }, { gx: 0.50, gy: 0.64 }, { gx: 0.34, gy: 0.50 },
    ],
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
      [0, 5], [1, 6], [2, 7], [3, 4],
    ],
    start: 0,
  },
  { // 19
    id: 19, title: { en: 'Six Petals', zh: '六瓣花' },
    ...flowerLevel(6, 0.32),
  },
  { // 20
    id: 20, title: { en: 'Spiral 5x5', zh: '回旋五方' },
    ...spiralLevel(5, 5, 0.12, 0.12, 0.88, 0.88),
  },
  { // 21
    id: 21, title: { en: 'Star Core', zh: '星核' },
    nodes: [...PENT, { gx: 0.5, gy: 0.5 }],
    edges: [
      ...clique([0, 1, 2, 3, 4]),
      [5, 0], [5, 2],
    ],
    start: 2,
  },
  { // 22
    id: 22, title: { en: 'Eight Petals', zh: '八瓣花' },
    ...flowerLevel(8, 0.34, 12),
  },
  { // 23
    id: 23, title: { en: 'Twin Stars', zh: '双星' },
    // 两个 K5 共享顶点 (0.5,0.5)：节点 0 为共享点，1-4 左星，5-8 右星
    nodes: [
      { gx: 0.5, gy: 0.5 },
      ...polyC(0.28, 0.5, 0.22, 5, 0).slice(1),
      ...polyC(0.72, 0.5, 0.22, 5, 180).slice(1),
    ],
    edges: [...clique([0, 1, 2, 3, 4]), ...clique([0, 5, 6, 7, 8])],
    start: 0,
  },
  { // 24
    id: 24, title: { en: 'Grand Bloom', zh: '十瓣花' },
    ...flowerLevel(10, 0.36, 12),
  },
];

/** 校验每关：① 奇度节点数 ≤ 2；② 图连通；③ 有奇度节点时 start 必须是其一 */
export function validateLevels() {
  const bad = [];
  for (const lv of LEVELS) {
    const deg = lv.nodes.map(() => 0);
    for (const [a, b] of lv.edges) { deg[a]++; deg[b]++; }
    const odd = deg.filter((d) => d % 2 === 1).length;
    const problems = [];
    if (odd > 2) problems.push('odd=' + odd);
    // 连通性（忽略孤立点：度全 0 的节点视为未使用）
    const active = deg.map((d, i) => (d > 0 ? i : -1)).filter((i) => i >= 0);
    if (active.length) {
      const seen = new Set([active[0]]);
      const stack = [active[0]];
      const adj = lv.nodes.map(() => []);
      lv.edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
      while (stack.length) {
        const v = stack.pop();
        for (const u of adj[v]) if (!seen.has(u)) { seen.add(u); stack.push(u); }
      }
      if (active.some((i) => !seen.has(i))) problems.push('disconnected');
    }
    if (odd === 2) {
      const oddNodes = deg.map((d, i) => (d % 2 === 1 ? i : -1)).filter((i) => i >= 0);
      if (!oddNodes.includes(lv.start)) problems.push('start not odd');
    }
    if (problems.length) bad.push({ id: lv.id, problems });
  }
  return bad;
}
