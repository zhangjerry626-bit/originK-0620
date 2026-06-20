// 前端逻辑：处理两张图上传、调用 /api/generate、展示结果。

const state = { person: null, car: null };

const els = {
  personInput: document.getElementById('personInput'),
  carInput: document.getElementById('carInput'),
  dropPerson: document.getElementById('dropPerson'),
  dropCar: document.getElementById('dropCar'),
  personInner: document.getElementById('personInner'),
  carInner: document.getElementById('carInner'),
  prompt: document.getElementById('prompt'),
  presets: document.getElementById('presets'),
  generateBtn: document.getElementById('generateBtn'),
  result: document.getElementById('result'),
  resultImg: document.getElementById('resultImg'),
  downloadBtn: document.getElementById('downloadBtn'),
  toast: document.getElementById('toast'),
  providerBadge: document.getElementById('providerBadge'),
};

// 读文件为 { mimeType, base64 }
function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const [, mimeType, base64] = reader.result.match(/^data:(.*?);base64,(.*)$/) || [];
      if (!base64) return reject(new Error('文件读取失败'));
      resolve({ mimeType, base64 });
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function handleFile(which, file) {
  if (!file || !file.type.startsWith('image/')) return showToast('请选择图片文件');
  const img = await readFile(file);
  state[which] = img;
  const inner = which === 'person' ? els.personInner : els.carInner;
  const drop = which === 'person' ? els.dropPerson : els.dropCar;
  inner.classList.add('preview');
  inner.innerHTML = `<img src="data:${img.mimeType};base64,${img.base64}" alt="" />`;
  drop.classList.add('has-img');
  refreshButton();
}

function refreshButton() {
  els.generateBtn.disabled = !(state.person && state.car);
}

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => (els.toast.hidden = true), 3500);
}

// 文件选择
els.personInput.addEventListener('change', (e) => handleFile('person', e.target.files[0]));
els.carInput.addEventListener('change', (e) => handleFile('car', e.target.files[0]));

// 拖拽
for (const [drop, input, which] of [
  [els.dropPerson, els.personInput, 'person'],
  [els.dropCar, els.carInput, 'car'],
]) {
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('dragover'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('dragover'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('dragover');
    handleFile(which, e.dataTransfer.files[0]);
  });
}

// 预设场景
els.presets.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-p]');
  if (btn) els.prompt.value = btn.dataset.p;
});

// 生成
els.generateBtn.addEventListener('click', async () => {
  if (!state.person || !state.car) return;
  const btn = els.generateBtn;
  btn.classList.add('loading');
  btn.disabled = true;
  btn.textContent = '生成中…（可能需要十几秒）';
  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        person: state.person,
        car: state.car,
        prompt: els.prompt.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '生成失败');
    els.resultImg.innerHTML = `<img src="${data.image}" alt="合照结果" />`;
    els.downloadBtn.href = data.image;
    els.result.hidden = false;
    els.result.scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    showToast(err.message);
  } finally {
    btn.classList.remove('loading');
    btn.disabled = false;
    btn.textContent = '生成合照';
    refreshButton();
  }
});

// 显示当前生效的生图服务
fetch('/api/provider')
  .then((r) => r.json())
  .then((d) => { if (d.provider) els.providerBadge.textContent = `生图服务: ${d.provider}`; })
  .catch(() => {});
