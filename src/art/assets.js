/* ============================================================
 * 资源加载：图片纹理
 * 单文件版（dist/index.html）会把关键图片以 base64 内联到 window.__ONE_IMAGES，
 * 离线 file:// 直接可用；开发版 / dist/web 则按路径加载。
 * ============================================================ */
import * as THREE from 'three';

const cache = {};

export function loadTexture(name, url) {
  if (cache[name]) return cache[name];
  const p = new Promise((resolve, reject) => {
    let src = url;
    if (window.__ONE_IMAGES && window.__ONE_IMAGES[name]) {
      src = 'data:image/png;base64,' + window.__ONE_IMAGES[name];
    }
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      src,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        cache[name] = tex;
        resolve(tex);
      },
      undefined,
      (err) => {
        // 退而求其次：忽略单张失败，用纯色占位（不影响流程）
        console.warn('[assets] 加载失败:', name, err);
        resolve(null);
      }
    );
  });
  cache[name] = p;
  return p;
}

/** 程序化生成柔光圆点纹理（能量/粒子用），返回 CanvasTexture */
export function makeGlowTexture(size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0.0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.85)');
  grd.addColorStop(0.55, 'rgba(255,255,255,0.35)');
  grd.addColorStop(1.0, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
