// 「我和我的车」合照生成器 —— 后端服务。
// 提供静态网页 + /api/generate 生图接口。生图实现可插拔（见 providers/）。

import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { getProvider } from './providers/index.js';

// 轻量加载 .env（不引第三方依赖）
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
try {
  const env = readFileSync(path.join(root, '.env'), 'utf-8');
  for (const line of env.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
} catch {
  /* 没有 .env 也没关系，默认走 mock */
}

const app = express();
app.use(express.json({ limit: '25mb' }));
app.use(express.static(path.join(root, 'public')));

// 当前生效的生图服务（给前端显示用）
app.get('/api/provider', (_req, res) => {
  try {
    const { name } = getProvider();
    res.json({ provider: name });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 核心：上传人物图 + 车图 → 返回合照
app.post('/api/generate', async (req, res) => {
  try {
    const { person, car, prompt, scene } = req.body || {};
    if (!person?.base64 || !car?.base64) {
      return res.status(400).json({ error: '请同时上传人物照片和车辆照片' });
    }
    const { name, generate } = getProvider();
    const result = await generate({ person, car, prompt, scene });
    res.json({
      provider: name,
      image: `data:${result.mimeType};base64,${result.base64}`,
    });
  } catch (e) {
    console.error('[generate] 失败:', e);
    res.status(500).json({ error: e.message || '生成失败' });
  }
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  const { name } = getProvider();
  console.log(`✅ 服务已启动: http://localhost:${port}  (生图服务: ${name})`);
});
