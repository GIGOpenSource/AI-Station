/**
 *  canonical、OG、sitemap 声明用的公网站点根（无尾部斜杠）。
 * 生产环境在 .env 设置 VITE_PUBLIC_SITE_URL=https://your-domain.com
 */
export function getPublicSiteOrigin(): string {
  const raw = import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined; // 构建期注入的公开站点根
  if (raw && String(raw).trim()) {
    return String(raw).replace(/\/$/, ""); // 去掉末尾 /
  }
  if (typeof window !== "undefined") {
    return window.location.origin; // 浏览器内退回当前源
  }
  return ""; // SSR/预渲染未配置时留空，由调用方判断
}
