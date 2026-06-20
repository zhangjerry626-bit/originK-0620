// OpenAI gpt-image 生图 Provider，使用 images/edits 接口的多图参考能力。
//
// 需要：环境变量 OPENAI_API_KEY，网络需可访问 api.openai.com（国内通常需代理）。

import { buildCompositePrompt } from './prompt.js';

function toBlob(image) {
  const buf = Buffer.from(image.base64, 'base64');
  return new Blob([buf], { type: image.mimeType });
}

export async function generate({ person, car, prompt }) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('未配置 OPENAI_API_KEY');
  const model = process.env.OPENAI_MODEL || 'gpt-image-1';

  // gpt-image-1 的 edits 接口支持传入多张参考图（image[]）。
  const form = new FormData();
  form.append('model', model);
  form.append('prompt', buildCompositePrompt(prompt));
  form.append('size', '1024x1024');
  form.append('image[]', toBlob(person), 'person.png');
  form.append('image[]', toBlob(car), 'car.png');

  const res = await fetch('https://api.openai.com/v1/images/edits', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });
  if (!res.ok) {
    throw new Error(`OpenAI 请求失败 ${res.status}: ${await res.text()}`);
  }
  const data = await res.json();
  const b64 = data?.data?.[0]?.b64_json;
  if (!b64) {
    throw new Error('OpenAI 未返回图片，原始响应：' + JSON.stringify(data).slice(0, 500));
  }
  return { mimeType: 'image/png', base64: b64 };
}
