/* ============================================================
 * Share —— 社媒分享（One Stroke）
 * 平台：Facebook / X / Reddit / WhatsApp / Telegram / LinkedIn /
 *       YouTube / TikTok / Instagram
 * 机制：
 *   ① 移动端优先 navigator.share（Web Share API）
 *   ② 桌面端点击平台打开官方分享 URL（带游戏链接与文案）
 *   ③ TikTok / Instagram / YouTube：Canvas 生成 PNG 分享卡片
 * 分享前弹出可选昵称，生成 @{昵称} 邀请文案；触发分享回调埋点。
 * ============================================================ */
import { t, resolveLang } from '@config/locales.js';

const GAME_URL = 'https://pipygames.com/games/one-stroke/';
const GAME_SHORT = 'https://pipygames.com/games/one-stroke';
const MAX_NICK = 18;

const PLATFORMS = [
  { id: 'facebook',   name: 'Facebook',  color: '#1877F2',
    make: (u, txt) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}&quote=${encodeURIComponent(txt)}` },
  { id: 'x',          name: 'X',         color: '#000000',
    make: (u, txt) => `https://twitter.com/intent/tweet?text=${encodeURIComponent(txt)}&url=${encodeURIComponent(u)}` },
  { id: 'reddit',     name: 'Reddit',    color: '#FF4500',
    make: (u, txt) => `https://www.reddit.com/submit?url=${encodeURIComponent(u)}&title=${encodeURIComponent(txt)}` },
  { id: 'whatsapp',   name: 'WhatsApp',  color: '#25D366',
    make: (u, txt) => `https://wa.me/?text=${encodeURIComponent(txt + ' ' + u)}` },
  { id: 'telegram',   name: 'Telegram',  color: '#229ED9',
    make: (u, txt) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(txt)}` },
  { id: 'linkedin',   name: 'LinkedIn',  color: '#0A66C2',
    make: (u, txt) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}` },
  { id: 'youtube',    name: 'YouTube',   color: '#FF0000', kind: 'card' },
  { id: 'tiktok',     name: 'TikTok',    color: '#000000', kind: 'card' },
  { id: 'instagram',  name: 'Instagram', color: '#E1306C', kind: 'card' },
];

export class SharePanel {
  constructor(opts = {}) {
    this.canvas = opts.canvas || null;
    this.events = opts.events || {};
    this.lang = resolveLang();
    this.el = null;
    this.sheet = null;
    this.state = { level: 1, stars: 0 };
    this._build();
  }

  _build() {
    const root = document.getElementById('ui-root');
    const wrap = document.createElement('div');
    wrap.id = 'share-screen';
    wrap.className = 'screen';
    wrap.style.display = 'none';
    wrap.innerHTML = `
      <div class="panel share-sheet hidden">
        <div class="share-header">
          <h3>${esc(t(this.lang, 'shareTitle'))}</h3>
          <button class="share-close" data-act="close" aria-label="close">×</button>
        </div>
        <div class="share-nick-row">
          <input class="share-nick" maxlength="${MAX_NICK}" placeholder="${esc(t(this.lang, 'shareNicknamePlaceholder'))}" />
        </div>
        <div class="share-grid">${PLATFORMS.map((p) => `
          <button class="share-btn" data-p="${p.id}" style="border-color:${p.color}55">
            <span class="sb-icon" style="color:${p.color}">${iconGlyph(p)}</span>
            <span class="sb-name">${esc(p.name)}</span>
          </button>`).join('')}
        </div>
        <div class="share-actions">
          <button class="plain-btn" data-act="copy">${esc(t(this.lang, 'shareCopyLink'))}</button>
          <button class="plain-btn" data-act="card">${esc(t(this.lang, 'shareGenerateCard'))}</button>
        </div>
        <div class="share-copy-tip"></div>
        <canvas class="share-card-preview" width="540" height="960" style="display:none"></canvas>
      </div>`;
    root.appendChild(wrap);

    this.el = wrap;
    this.sheet = wrap.querySelector('.share-sheet');
    this.tip = wrap.querySelector('.share-copy-tip');
    this.nickInput = wrap.querySelector('.share-nick');
    this.cardCanvas = wrap.querySelector('.share-card-preview');

    wrap.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-p]');
      if (btn) return this._onPlatform(btn.dataset.p);
      const act = e.target.closest('[data-act]');
      if (!act) return;
      if (act.dataset.act === 'close') this.close();
      else if (act.dataset.act === 'copy') this._copyLink();
      else if (act.dataset.act === 'card') this._buildCard();
    });
    wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) this.close(); });
    try {
      const saved = localStorage.getItem('osd:nick');
      if (saved) this.nickInput.value = saved;
    } catch (_) { /* ignore */ }
  }

  open({ level = 1, stars = 0 } = {}) {
    this.state.level = level;
    this.state.stars = stars;
    this.tip.textContent = '';
    this.el.style.display = 'flex';
    requestAnimationFrame(() => {
      this.el.classList.add('show');
      this.sheet.classList.remove('hidden');
      this.sheet.classList.add('visible');
    });
    if (navigator.share && navigator.canShare) {
      const data = { title: t(this.lang, 'shareTitle'), text: this._text(), url: GAME_SHORT };
      if (navigator.canShare(data)) this._nativeShare().catch(() => {});
    }
  }

  close() {
    this.sheet.classList.remove('visible');
    this.sheet.classList.add('hidden');
    setTimeout(() => {
      this.el.classList.remove('show');
      this.el.style.display = 'none';
    }, 320);
  }

  isOpen() { return this.el && this.el.style.display !== 'none'; }

  _text() {
    const base = t(this.lang, 'shareText', { level: this.state.level, stars: this.state.stars });
    const nick = this._nick();
    if (!nick) return base;
    return t(this.lang, 'shareInvite', { name: nick }) + ' — ' + base;
  }
  _nick() { return (this.nickInput.value || '').trim().slice(0, MAX_NICK); }

  async _onPlatform(pid) {
    const p = PLATFORMS.find((x) => x.id === pid);
    if (!p) return;
    if (this.events.onShare) this.events.onShare(pid, { url: GAME_SHORT, text: this._text() });
    if (p.kind === 'card') { this.tip.textContent = ''; await this._buildCard(); return; }
    const url = p.make(GAME_URL, this._text());
    window.open(url, '_blank', 'noopener,noreferrer');
    this.tip.textContent = t(this.lang, 'shareOpened');
  }

  async _nativeShare() {
    if (!navigator.share) throw new Error('no-share');
    await navigator.share({ title: t(this.lang, 'shareTitle'), text: this._text(), url: GAME_SHORT });
    this.close();
  }

  async _copyLink() {
    try {
      await navigator.clipboard.writeText(GAME_SHORT);
      this._tip(t(this.lang, 'shareCopied'));
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = GAME_SHORT; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); this._tip(t(this.lang, 'shareCopied')); }
      catch (_2) { this._tip(GAME_SHORT); }
      document.body.removeChild(ta);
    }
    if (this.events.onCopyLink) this.events.onCopyLink();
  }

  async _buildCard() {
    const c = this.cardCanvas;
    const W = c.width, H = c.height;
    const g = c.getContext('2d');
    g.clearRect(0, 0, W, H);
    try {
      if (this.canvas && this.canvas.width > 1 && this.canvas.height > 1) {
        g.drawImage(this.canvas, 0, 0, W, H);
      } else {
        const bg = g.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#1a1338'); bg.addColorStop(0.6, '#120c2e'); bg.addColorStop(1, '#0b0a1f');
        g.fillStyle = bg; g.fillRect(0, 0, W, H);
      }
    } catch (_) { g.fillStyle = '#0b0a1f'; g.fillRect(0, 0, W, H); }

    const topH = 150;
    const tg = g.createLinearGradient(0, 0, 0, topH);
    tg.addColorStop(0, 'rgba(11,10,31,.94)'); tg.addColorStop(1, 'rgba(11,10,31,0)');
    g.fillStyle = tg; g.fillRect(0, 0, W, topH);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 52px "Trebuchet MS","Segoe UI",sans-serif';
    g.shadowColor = 'rgba(125,249,255,.9)'; g.shadowBlur = 26;
    g.fillStyle = '#7df9ff';
    g.fillText(t(this.lang, 'shareCardTag'), W / 2, 56);
    g.shadowBlur = 0;
    g.font = '700 24px "Trebuchet MS","Segoe UI",sans-serif';
    g.fillStyle = '#b98bff';
    g.fillText(t(this.lang, 'shareCardUrl'), W / 2, 104);

    const botH = 240;
    const bg2 = g.createLinearGradient(0, H - botH, 0, H);
    bg2.addColorStop(0, 'rgba(11,10,31,0)'); bg2.addColorStop(1, 'rgba(11,10,31,.95)');
    g.fillStyle = bg2; g.fillRect(0, H - botH, W, botH);

    const nick = this._nick();
    const invite = nick
      ? t(this.lang, 'shareInvite', { name: nick })
      : t(this.lang, 'shareText', { level: this.state.level, stars: this.state.stars });
    g.font = '700 32px "Trebuchet MS","Segoe UI",sans-serif';
    g.fillStyle = '#f4f6ff';
    this._wrapText(g, invite, W / 2, H - 150, W - 60, 42);
    g.font = '600 24px "Trebuchet MS","Segoe UI",sans-serif';
    g.fillStyle = '#7df9ff';
    g.fillText(GAME_SHORT.replace('https://', ''), W / 2, H - 54);

    const url = c.toDataURL('image/png');
    try {
      const aEl = document.createElement('a');
      aEl.href = url; aEl.download = `one-stroke-card-${Date.now()}.png`;
      document.body.appendChild(aEl); aEl.click(); document.body.removeChild(aEl);
    } catch (_) { /* 移动端长按预览保存 */ }
    this._tip(t(this.lang, 'shareCardSaved'));
  }

  _wrapText(ctx, text, cx, cy, maxW, lineH) {
    const words = String(text).split(/\s+/);
    let line = '', y = cy; const lines = [];
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
      else line = test;
    }
    if (line) lines.push(line);
    const start = Math.max(0, lines.length - 3);
    y = cy - ((lines.length - start - 1) * lineH) / 2;
    for (let i = start; i < lines.length; i++) { ctx.fillText(lines[i], cx, y); y += lineH; }
  }

  _tip(msg) {
    this.tip.textContent = msg;
    clearTimeout(this._tipTimer);
    this._tipTimer = setTimeout(() => { this.tip.textContent = ''; }, 3200);
  }
}

function iconGlyph(p) {
  const g = (inner) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">${inner}</svg>`;
  switch (p.id) {
    case 'facebook': return g('<path d="M13.5 22v-8h2.7l.4-3.1h-3.1V8.9c0-.9.25-1.5 1.55-1.5h1.65V4.6c-.3-.04-1.3-.13-2.45-.13-2.4 0-4.05 1.47-4.05 4.17v2.3H7.5V14h2.7v8h3.3z"/>');
    case 'x': return g('<path d="M17.7 3H21l-7.3 8.4L22.2 21h-6.7l-5.3-6.2L4.2 21H1l7.8-9L1.8 3h6.9l4.8 5.7L17.7 3zm-1.2 16h1.9L6.4 4.9H4.4L16.5 19z"/>');
    case 'reddit': return g('<circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="13.6" r="3.4" fill="currentColor" opacity=".85"/><circle cx="8.2" cy="9.6" r="1" fill="currentColor"/><circle cx="15.8" cy="9.6" r="1" fill="currentColor"/>');
    case 'whatsapp': return g('<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.3-.6.8-.8 1-.1.2-.3.2-.5.1-.3-.1-1.1-.4-2-1.2-.7-.7-1.2-1.5-1.4-1.8-.1-.2 0-.4.1-.5l.4-.4c.1-.1.2-.3.2-.4.1-.2 0-.3 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.1s.9 2.4 1 2.6c.1.2 1.8 2.7 4.3 3.8 1.6.7 2.2.8 3 .7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.5-.3z"/>');
    case 'telegram': return g('<path d="M21.9 4.3 19.2 19c-.2 1-.8 1.2-1.6.8l-4.6-3.4-2.2 2.1c-.2.2-.4.4-.9.4l.3-4.6L18.7 6c.4-.3-.1-.5-.6-.2L6.8 12.6l-4.5-1.4c-1-.3-1-1 .2-1.4L20.4 2.9c.8-.3 1.5.2 1.5 1.4z"/>');
    case 'linkedin': return g('<path d="M6.5 9H3.6v11.2h2.9V9zM5 3.6a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zM20.4 13.4c0-3-1.6-4.4-3.8-4.4-1.7 0-2.5 1-2.9 1.7V9H10.8v11.2h2.9v-6c0-1.6.6-2.6 2-2.6 1.3 0 1.8.9 1.8 2.6v6h2.9v-6.8z"/>');
    case 'youtube': return g('<path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15.1V8.9L15.6 12 10 15.1z"/>');
    case 'tiktok': return g('<path d="M16.6 3c.3 1.7 1.4 3 3.4 3.3v3c-1.3 0-2.5-.4-3.5-1.1v5.6a5.9 5.9 0 1 1-5.9-5.9c.3 0 .7 0 1 .1v3.1a2.9 2.9 0 1 0 1.9 2.7V3h3.1z"/>');
    case 'instagram': return g('<rect x="3.4" y="3.4" width="17.2" height="17.2" rx="4.6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.2" cy="6.8" r="1.2" fill="currentColor"/>');
    default: return g('<circle cx="12" cy="12" r="9"/>');
  }
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}
