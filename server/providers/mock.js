// Mock 生图 Provider —— 零依赖、离线可用，作为默认实现。
//
// 它不调用任何外部 AI 服务，而是把两张输入图拼进一张 SVG 画布里，
// 叠上场景描述文字，返回一张「合成预览图」。
// 目的：在没有任何 API key 的情况下也能跑通「上传 → 生成 → 展示」整条链路，
// 方便先验证产品形态。接入真实生图服务后，把 IMAGE_PROVIDER 换成 gemini/openai/tongyi 即可。

function escapeXml(s = '') {
  return String(s).replace(/[<>&'"]/g, (c) =>
    ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c])
  );
}

export async function generate({ person, car, prompt }) {
  const W = 1024;
  const H = 768;
  const personHref = `data:${person.mimeType};base64,${person.base64}`;
  const carHref = `data:${car.mimeType};base64,${car.base64}`;
  const caption = escapeXml(prompt?.trim() || '人与爱车的合照');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
     width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <clipPath id="left"><rect x="32" y="32" width="448" height="600" rx="16"/></clipPath>
    <clipPath id="right"><rect x="544" y="32" width="448" height="600" rx="16"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1e293b"/>
      <stop offset="1" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <image xlink:href="${personHref}" x="32" y="32" width="448" height="600"
         clip-path="url(#left)" preserveAspectRatio="xMidYMid slice"/>
  <image xlink:href="${carHref}" x="544" y="32" width="448" height="600"
         clip-path="url(#right)" preserveAspectRatio="xMidYMid slice"/>
  <text x="${W / 2}" y="688" fill="#e2e8f0" font-size="30" font-family="sans-serif"
        text-anchor="middle" font-weight="600">${caption}</text>
  <text x="${W / 2}" y="730" fill="#94a3b8" font-size="20" font-family="sans-serif"
        text-anchor="middle">MOCK 预览 · 接入真实生图服务后此处为 AI 合成的合照</text>
</svg>`;

  return {
    mimeType: 'image/svg+xml',
    base64: Buffer.from(svg, 'utf-8').toString('base64'),
  };
}
