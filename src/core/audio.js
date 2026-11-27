/* ============================================================
 * 音频：原创音效 / BGM（由 tools/gen_audio.py 生成 assets/audio/*.wav）
 * 优先读取 window.__ONE_AUDIO（单文件版内联 base64）；否则 fetch 文件。
 * ============================================================ */

export const AUDIO_MANIFEST = {
  bgm:     { file: 'assets/audio/bgm.wav',     loop: true },
  click:   { file: 'assets/audio/click.wav',   loop: false },
  start:   { file: 'assets/audio/start.wav',   loop: false },
  connect: { file: 'assets/audio/connect.wav', loop: false },
  star:    { file: 'assets/audio/star.wav',    loop: false },
  win:     { file: 'assets/audio/win.wav',     loop: false },
  lose:    { file: 'assets/audio/lose.wav',    loop: false },
  warn:    { file: 'assets/audio/warn.wav',    loop: false },
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.loaded = false;
    this.muted = false;
    this._loading = Promise.resolve();
    this._bgmSrc = null;
  }

  async init(onProgress) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    if (window.__ONE_AUDIO) {
      this._loading = this._loadFromBase64(onProgress);
    } else {
      this._loading = this._loadFromFiles(onProgress);
    }
    await this._loading;
    this.loaded = this.ctx !== null;
    return this.loaded;
  }

  async _loadFromFiles(onProgress) {
    const names = Object.keys(AUDIO_MANIFEST);
    let done = 0;
    const decodes = names.map(async (name) => {
      try {
        const res = await fetch(AUDIO_MANIFEST[name].file);
        const arr = await res.arrayBuffer();
        this.buffers[name] = await this.ctx.decodeAudioData(arr);
      } catch (_) { /* ignore missing */ }
      done++;
      if (onProgress) onProgress(done / names.length);
    });
    await Promise.all(decodes);
  }

  async _loadFromBase64(onProgress) {
    const names = Object.keys(AUDIO_MANIFEST);
    let done = 0;
    const decodes = names.map(async (name) => {
      try {
        const b64 = window.__ONE_AUDIO[name];
        if (!b64) return;
        const bytes = this._b64ToBytes(b64);
        const arr = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
        this.buffers[name] = await this.ctx.decodeAudioData(arr);
      } catch (_) { /* ignore */ }
      done++;
      if (onProgress) onProgress(done / names.length);
    });
    await Promise.all(decodes);
  }

  _b64ToBytes(b64) {
    const bin = atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  /** 必须在用户手势后调用一次以恢复音频上下文 */
  unlock() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setMuted(m) {
    this.muted = m;
    if (m && this._bgmSrc) this._bgmSrc.gain.value = 0;
    else if (!m && this._bgmSrc) this._bgmSrc.gain.value = this._bgmVol || 0.5;
  }

  play(name, volume = 1) {
    if (!this.ctx || this.muted) return;
    const buf = this.buffers[name];
    if (!buf) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const g = this.ctx.createGain();
      g.gain.value = volume;
      src.connect(g).connect(this.ctx.destination);
      if (AUDIO_MANIFEST[name].loop) { src.loop = true; this._bgmSrc = g; this._bgmVol = volume; }
      src.start(0);
      return src;
    } catch (_) { /* ignore */ }
  }

  /** 循环 BGM 专用（带音量控制） */
  playBgm(volume = 0.5) {
    if (!this.ctx || this.muted) return;
    if (this._bgmSrc) return;
    this.play('bgm', volume);
  }

  stopBgm() {
    if (this._bgmSrc) { try { this._bgmSrc.disconnect(); } catch (_) {} this._bgmSrc = null; }
  }
}
