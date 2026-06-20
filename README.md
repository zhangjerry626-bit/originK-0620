# 我和我的车 · 合照生成器 🚗

上传你的照片和爱车照片，用图像生成（生图）的方式合成一张专业「车主合照」的网页工具。

生图能力做成**可插拔**：默认 `mock` 离线就能跑通整条链路，确定用哪家服务后填好 key、改一个环境变量即可切换到真实 AI 生图。

## 快速开始

```bash
npm install
npm start
# 打开 http://localhost:3000
```

默认是 `mock` 模式（无需任何 API key），会把两张图拼成一张预览合照，用来验证「上传 → 生成 → 展示」整条流程。

## 切换真实生图服务

复制环境变量模板并填写：

```bash
cp .env.example .env
```

把 `IMAGE_PROVIDER` 改成下面任意一个并填好对应 key：

| Provider | 环境变量 | 说明 |
|---|---|---|
| `gemini` | `GEMINI_API_KEY` | Google Gemini 2.5 Flash Image，多图合成效果最佳，需海外网络 |
| `openai` | `OPENAI_API_KEY` | OpenAI gpt-image-1，需海外网络与合规账号 |
| `tongyi` | `DASHSCOPE_API_KEY` | 阿里云百炼通义万相，国内直连，异步任务 |

改完重启 `npm start` 即可，网页右上角徽标会显示当前生效的服务。

## 项目结构

```
server/
  index.js              Express 服务：静态网页 + /api/generate
  providers/
    index.js            Provider 选择器（统一接口约定）
    prompt.js           公用合照提示词
    mock.js             默认离线实现（拼接预览图）
    gemini.js           Google Gemini 生图
    openai.js           OpenAI gpt-image
    tongyi.js           通义万相（百炼，异步）
public/
  index.html / styles.css / app.js   前端单页
```

## 新增一家生图服务

在 `server/providers/` 下加一个文件，实现：

```js
export async function generate({ person, car, prompt }) {
  // person/car: { mimeType, base64 }
  return { mimeType: 'image/png', base64: '...' }; // 不含 data: 前缀
}
```

再到 `server/providers/index.js` 的 `PROVIDERS` 里注册即可。

## 说明

- 真实 Provider 的接口字段以各家官方最新文档为准，选定后可能需微调（尤其通义万相的异步入参）。
- 图片在前端转 base64 通过 JSON 上传，请求体上限 25MB；如需更大图片可在 `server/index.js` 调整。
