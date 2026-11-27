/* ============================================================
 * 多语言配置（中英双语，同一页面只渲染单一语言）
 * DEFAULT_LANG: 'en' | 'zh'，语言由本文件控制，游戏内不显示切换按钮。
 * ============================================================ */

export const DEFAULT_LANG = 'en';

export const LOCALES = {
  en: {
    // 开屏
    bootBrand: 'pipygames.com',
    bootLoading: 'LOADING',
    // 主菜单
    tagline: 'One continuous stroke. Every line, exactly once.',
    play: 'PLAY',
    levels: 'LEVELS',
    howToPlay: 'How to play',
    soundOn: 'Sound: ON',
    soundOff: 'Sound: OFF',
    shareOpen: 'Share',
    shareHint: 'Challenge your friends to beat your score!',
    // 关卡选择
    selectLevel: 'Select a puzzle',
    lockedLevel: 'Locked',
    // 引导
    tutorialTitle: 'Draw one unbroken line',
    tutorialBody: 'Press a glowing node and drag to the next one. Cover every line exactly once — without lifting your finger. A light spirit chases your trail, so keep moving!',
    tutorialGotIt: 'Got it',
    // HUD
    level: 'LEVEL',
    edgesLeft: 'LINES LEFT',
    time: 'TIME',
    best: 'BEST',
    // 结算
    winTitle: 'PATH COMPLETE',
    loseTitle: 'CAUGHT!',
    score: 'SCORE',
    stars: 'STARS',
    newRecord: 'NEW RECORD!',
    nextLevel: 'Next puzzle',
    retry: 'Retry',
    menu: 'Menu',
    // 域名锁
    domainLockedTitle: 'This game lives at pipygames.com',
    domainLockedBody: 'You are being redirected to the official home of this game.',
    // 分享
    shareTitle: 'One Stroke',
    shareText: 'I cleared the {level} puzzle in One Stroke with {stars} stars! Can you beat it?',
    shareInvite: '@{name} invites you to play One Stroke',
    shareCardTag: 'ONE STROKE',
    shareCardUrl: 'pipygames.com',
    shareNickname: 'Your nickname (optional)',
    shareNicknamePlaceholder: 'e.g. Drawer42',
    shareCopyLink: 'Copy link',
    shareCopied: 'Link copied!',
    shareGenerateCard: 'Save share card',
    shareCardSaved: 'Card ready — long-press or save the image',
    shareWebApiFail: 'Sharing is not available here — use the links below',
    shareOpened: 'Opening share…',
    // 广告占位
    adLoading: 'Ad loading…',
  },
  zh: {
    bootBrand: 'pipygames.com',
    bootLoading: '加载中',
    tagline: '一笔不断，每一条线，恰好走一次。',
    play: '开始游戏',
    levels: '关卡',
    howToPlay: '玩法说明',
    soundOn: '声音：开',
    soundOff: '声音：关',
    shareOpen: '分享',
    shareHint: '向好友发起挑战，看看谁能超越你的分数！',
    selectLevel: '选择谜题',
    lockedLevel: '未解锁',
    tutorialTitle: '画一条不断开的线',
    tutorialBody: '按住发光的节点，拖向下一个节点。把每一条线恰好走一次——中途不能松手。一缕光灵会沿着你的轨迹追赶，所以别停下！',
    tutorialGotIt: '知道了',
    level: '关卡',
    edgesLeft: '剩余线',
    time: '时间',
    best: '最佳',
    winTitle: '连线完成',
    loseTitle: '被追上了！',
    score: '得分',
    stars: '星级',
    newRecord: '新纪录！',
    nextLevel: '下一关',
    retry: '再来一次',
    menu: '返回菜单',
    domainLockedTitle: '本游戏仅在 pipygames.com 提供',
    domainLockedBody: '正在为你跳转到游戏官网…',
    shareTitle: '一笔画',
    shareText: '我用《一笔画》通关了第 {level} 关，拿到了 {stars} 颗星！你能超过我吗？',
    shareInvite: '@{name} 邀请你来玩《一笔画》',
    shareCardTag: '一笔画',
    shareCardUrl: 'pipygames.com',
    shareNickname: '你的昵称（可选）',
    shareNicknamePlaceholder: '例如：画师42',
    shareCopyLink: '复制链接',
    shareCopied: '链接已复制！',
    shareGenerateCard: '保存分享卡片',
    shareCardSaved: '卡片已生成 —— 长按或保存图片',
    shareWebApiFail: '当前环境不支持系统分享，请使用下方链接',
    shareOpened: '正在打开分享…',
    adLoading: '广告加载中…',
  },
};

export function t(lang, key, vars) {
  const table = LOCALES[lang] || LOCALES.en;
  let s = table[key];
  if (s === undefined) s = LOCALES.en[key];
  if (s === undefined) return key;
  if (vars) {
    for (const k of Object.keys(vars)) {
      s = s.replace('{' + k + '}', String(vars[k]));
    }
  }
  return s;
}

/** 从 URL ?lang= 或默认配置解析语言；非法值回落默认。 */
export function resolveLang() {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'zh' || q === 'en') return q;
  } catch (_) { /* ignore */ }
  return DEFAULT_LANG;
}
