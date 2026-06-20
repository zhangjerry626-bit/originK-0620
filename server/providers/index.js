// 生图 Provider 选择器。
//
// 所有 Provider 都实现同一个接口：
//
//   async function generate({ person, car, prompt, scene }) -> { mimeType, base64 }
//
//   入参：
//     person  { mimeType, base64 }  用户人物照片
//     car     { mimeType, base64 }  车辆照片
//     prompt  string                用户填写的场景/风格描述
//     scene   string                预设场景 id（可选）
//   返回：
//     { mimeType, base64 }          合成后的图片（base64，不含 data: 前缀）
//
// 想新增一家生图服务，只要照此签名加一个文件，再在下面的 map 里注册即可。

import { generate as mock } from './mock.js';
import { generate as gemini } from './gemini.js';
import { generate as openai } from './openai.js';
import { generate as tongyi } from './tongyi.js';

const PROVIDERS = { mock, gemini, openai, tongyi };

export function getProvider() {
  const name = (process.env.IMAGE_PROVIDER || 'mock').toLowerCase();
  const provider = PROVIDERS[name];
  if (!provider) {
    throw new Error(
      `未知的 IMAGE_PROVIDER="${name}"，可选值：${Object.keys(PROVIDERS).join(', ')}`
    );
  }
  return { name, generate: provider };
}
