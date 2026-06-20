// Google Gemini 生图 Provider（Gemini 2.5 Flash Image，俗称 "Nano Banana"）。
// 原生支持多张参考图输入 + 人物/物体一致性，最适合「人 + 车合照」场景。
//
// 需要：环境变量 GEMINI_API_KEY（https://aistudio.google.com/apikey 申请）
//      网络需可访问 generativelanguage.googleapis.com（国内通常需代理）。

import { buildCompositePrompt } from './prompt.js';

export async function generate({ person, car, prompt }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('未配置 GEMINI_API_KEY');
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash-image';

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const body = {
    contents: [
      {
        role: 'user',
        parts: [
          { text: buildCompositePrompt(prompt) },
          { inline_data: { mime_type: person.mimeType, data: person.base64 } },
          { inline_data: { mime_type: car.mimeType, data: car.base64 } },
        ],
      },
    ],
    generationConfig: { responseModalities: ['IMAGE'] },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`Gemini 请求失败 ${res.status}: ${await res.text()}`);
  }
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const img = parts.find((p) => p.inlineData || p.inline_data);
  const inline = img?.inlineData || img?.inline_data;
  if (!inline?.data) {
    throw new Error('Gemini 未返回图片，原始响应：' + JSON.stringify(data).slice(0, 500));
  }
  return {
    mimeType: inline.mimeType || inline.mime_type || 'image/png',
    base64: inline.data,
  };
}
