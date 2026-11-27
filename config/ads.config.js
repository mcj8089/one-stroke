/* ============================================================
 * 广告预设配置（预留 SDK 接入位）
 * provider:
 *   'mock'  -> 无真实广告，SDK 返回的占位实现（默认，避免影响游戏体验）
 *   'pipy'  -> 接入 pipygames SDK 广告位（AppID 审核通过后生效）
 * 接入真实广告时：把 provider 改为 'pipy'，并填写线上 SDK 分配的广告位 ID。
 * ============================================================ */
export const ADS = {
  provider: 'mock',            // 'mock' | 'pipy'
  enabledByDefault: false,     // 总开关（mock 阶段保持 false）
  placements: {
    // 结算页插屏广告
    gameoverInterstitial: {
      id: 'onestroke_gameover_interstitial',   // 线上广告位 ID（接入时替换）
      enabled: true,
      minIntervalMs: 60000,              // 两次展示最小间隔
      everyRuns: 3,                     // 每 N 局展示一次
      firstRunNoAds: true,              // 首局不展示
    },
    // 通关后激励广告（预留，不改变核心玩法，仅占位）
    reward: {
      id: 'onestroke_reward_rewarded',
      enabled: false,
      reward: 'none',                    // 预留：不改变核心玩法，默认关闭
    },
  },
  // 全局频控
  frequency: {
    interstitialEveryRuns: 3,
    minIntervalMs: 60000,
    firstRunNoAds: true,
  },
};

/** 读取配置并暴露给 SDK（window.SDK_CONFIG.ads 合并使用） */
export function applyAdsConfig(sdkConfig) {
  if (sdkConfig && sdkConfig.ads) {
    sdkConfig.ads.provider = sdkConfig.ads.provider || ADS.provider;
    sdkConfig.ads.enabled = sdkConfig.ads.enabled !== undefined
      ? sdkConfig.ads.enabled
      : (ADS.provider === 'pipy' && ADS.enabledByDefault);
  }
  return sdkConfig;
}
