/* ============================================================
 * One Stroke —— 核心玩法配置
 * 玩法：在网格节点间用「一笔」连续走线，覆盖全部连线各一次即为通关。
 * 追逐者（光灵）会沿已画出的路径从起点持续逼近，必须在它被追上之前完成。
 * 「原作锁定」参数：影响操作手感 / 判定节奏，仅可在不破坏可解性的前提下微调。
 * ============================================================ */
export const GAME = {
  // ---- 虚拟分辨率（横屏；禁止竖屏 9:16）----
  view: {
    designW: 1280,
    designH: 720,
    bgColor: '#0b0a1f',
  },

  // ---- 棋盘区域（占屏幕比例，四周留白给 UI）----
  playArea: { marginX: 0.09, marginY: 0.17 },

  // ---- 节点（原作锁定：节点尺寸基准）----
  node: {
    baseRadius: 26,      // 普通节点显示半径（设计像素）
    startRadius: 34,     // 起点节点显示半径
    snapRadius: 52,      // 指针吸附到节点的最大距离
    commitRadius: 40,    // 到达相邻节点即判定走过该连线
  },

  // ---- 能量拖尾（原作锁定：视觉表现，不影响判定）----
  trail: {
    coreWidth: 14,
    glowWidth: 30,
    fade: 0.92,
  },

  // ---- 追逐者 / 光灵（原作锁定：节奏）----
  chaser: {
    baseSpeed: 78,       // 基础速度（设计像素/秒）
    perLevel: 7,        // 每关递增
    startDelay: 1.2,     // 起笔后延迟出发（秒）
    catchRadius: 26,     // 追上判定半径
    warnLead: 140,       // 逼近警告距离
  },

  // ---- 计分 / 评级（原作锁定：规则，数值可调）----
  scoring: {
    edgeScore: 120,                 // 每覆盖一条连线
    timeBonusPerSec: 6,             // 剩余时间奖励
    starThresholds: [0.55, 0.75, 0.9], // 时间占比 → 星数
  },

  // ---- 军衔（原作彩蛋，按累计得分授予）----
  ranks: [
    [0, 'Cadet', '新兵'],
    [1200, 'Lieutenant', '中尉'],
    [3000, 'Captain', '上尉'],
    [6000, 'Major', '少校'],
    [10000, 'Colonel', '上校'],
    [16000, 'Brigadier', '准将'],
    [24000, 'General', '将军'],
    [36000, 'Field Marshal', '元帅'],
  ],

  // ---- 关卡配色（每关一个主题色，用于节点染色 / 拖尾辉光）----
  palette: {
    node: '#b98bff',
    nodeStart: '#ffd166',
    trail: '#7df9ff',
    trailCore: '#ffffff',
    edge: 'rgba(180,160,255,0.28)',
    edgeDrawn: 'rgba(125,249,255,0.9)',
    chaser: '#ff5d73',
  },
};

export const STORAGE_KEY = 'onestroke:sdk:';
