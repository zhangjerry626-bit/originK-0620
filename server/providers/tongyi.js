// 阿里云百炼 · 通义万相 生图 Provider（国内直连，无需代理）。
//
// 需要：环境变量 DASHSCOPE_API_KEY（https://bailian.console.aliyun.com/ 申请）。
//
// 注意：通义万相是「异步任务」接口——先提交任务拿 task_id，再轮询结果。
// 不同模型（wanx2.1-imageedit / 多图参考模型等）的入参字段可能略有差异，
// 选定具体模型后，按百炼控制台最新文档微调下面的 input 字段即可。

import { buildCompositePrompt } from './prompt.js';

const BASE = 'https://dashscope.aliyuncs.com/api/v1';

function dataUrl(image) {
  return `data:${image.mimeType};base64,${image.base64}`;
}

export async function generate({ person, car, prompt }) {
  const apiKey = process.env.DASHSCOPE_API_KEY;
  if (!apiKey) throw new Error('未配置 DASHSCOPE_API_KEY');
  const model = process.env.TONGYI_MODEL || 'wanx2.1-imageedit';

  // 1) 提交异步任务
  const submit = await fetch(`${BASE}/services/aigc/image2image/image-synthesis`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'X-DashScope-Async': 'enable',
    },
    body: JSON.stringify({
      model,
      input: {
        prompt: buildCompositePrompt(prompt),
        // 多图参考：把人物图和车图都作为参考传入。
        base_image_url: dataUrl(person),
        ref_image_url: dataUrl(car),
      },
      parameters: { n: 1, size: '1024*1024' },
    }),
  });
  if (!submit.ok) {
    throw new Error(`通义万相提交失败 ${submit.status}: ${await submit.text()}`);
  }
  const submitData = await submit.json();
  const taskId = submitData?.output?.task_id;
  if (!taskId) {
    throw new Error('通义万相未返回 task_id：' + JSON.stringify(submitData).slice(0, 500));
  }

  // 2) 轮询任务结果（最多约 60 秒）
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const poll = await fetch(`${BASE}/tasks/${taskId}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    const pollData = await poll.json();
    const status = pollData?.output?.task_status;
    if (status === 'SUCCEEDED') {
      const imgUrl = pollData?.output?.results?.[0]?.url;
      if (!imgUrl) throw new Error('通义万相任务成功但无图片 URL');
      const imgRes = await fetch(imgUrl);
      const buf = Buffer.from(await imgRes.arrayBuffer());
      return {
        mimeType: imgRes.headers.get('content-type') || 'image/png',
        base64: buf.toString('base64'),
      };
    }
    if (status === 'FAILED') {
      throw new Error('通义万相任务失败：' + JSON.stringify(pollData?.output).slice(0, 500));
    }
  }
  throw new Error('通义万相任务超时');
}
