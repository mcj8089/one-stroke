/* ============================================================
 * 域名锁配置
 * 仅允许在「本地 localhost / 127.0.0.1」和「pipygames.com」下正常运行。
 * 其他域名加载完成后等待 redirectDelayMs 毫秒自动跳转 redirectUrl。
 * ============================================================ */
export const DOMAINS = {
  allowedHosts: [
    'localhost',
    '127.0.0.1',
    '::1',
    'pipygames.com',
    'www.pipygames.com',
  ],
  redirectUrl: 'https://pipygames.com',
  redirectDelayMs: 3000,
};

export function isDomainAllowed() {
  try {
    // file:// 直接打开（单文件版离线运行）不做域名拦截
    if (location.protocol === 'file:') return true;
    const host = location.hostname.toLowerCase();
    return DOMAINS.allowedHosts.includes(host);
  } catch (_) {
    return false;
  }
}
