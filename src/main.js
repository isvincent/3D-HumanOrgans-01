import './styles.css';
import { icon } from './icons.js';
import { layout } from './layout.js';
import { organs, systems, modes, textbook } from './lessons.js';
import { createScene } from './scene.js';
import { setupPwa } from './pwa.js';

const byId = (id) => document.getElementById(id);
const organById = new Map(organs.map((organ) => [organ.id, organ]));
byId('app').innerHTML = layout();
setupPwa();

const overviewLabels = new Set(['brain', 'lung', 'heart', 'liver', 'intestine']);
const leftLabels = new Set(['lung', 'liver', 'intestine', 'kidney', 'bladder']);
const observations = {
  heart: '觀察心肌收縮與血液流動。',
  lung: '觀察吸氣時肺臟擴張、呼氣時回縮。',
  brain: '沿發光路徑觀察神經訊號傳往脊髓。',
  liver: '沿發光路徑觀察膽汁流向膽道。',
  stomach: '觀察胃壁收縮，將食糜推向小腸。',
  intestine: '跟著粒子觀察食糜在小腸中的移動。',
  colon: '跟著粒子觀察食物殘渣通過結腸。',
  pancreas: '沿發光路徑觀察胰液流向十二指腸。',
  kidney: '沿輸尿管追蹤尿液進入膀胱。',
  bladder: '觀察膀胱收縮和尿液排出方向。',
  spleen: '沿發光路徑觀察血液流經脾臟。',
};
const markerHost = byId('markers');
const picker = byId('organ-picker');
const viewport = byId('viewport');
const modal = byId('modal');
const markerNodes = new Map();
let system = 'all';
let selected = 'heart';
let focused = false;
let labels = true;
let skin = true;
let mode = 'rest';
let paused = false;
let scene;
let wantsGuide = false;
let sounding = false;
let pendingSound = false;
let synthesis;
let lastBeat = -1;
let lastChartTime = -1;

for (const organ of organs) {
  const marker = document.createElement('div');
  marker.className = 'marker' + (leftLabels.has(organ.id) ? ' left' : '');
  marker.dataset.organ = organ.id;
  marker.hidden = true;
  marker.innerHTML = `<button type="button" aria-label="探索${organ.name}">${organ.name}<small>${organ.en}</small></button>`;
  marker.firstElementChild.addEventListener('click', () => chooseOrgan(organ.id));
  markerNodes.set(organ.id, marker);
  markerHost.append(marker);
}

const metrics = [
  { name:'心率', unit:'bpm', id:'bpm', icon:'heart', color:'#f28eaa' },
  { name:'呼吸頻率', unit:'次/分', id:'rpm', icon:'lungs', color:'#b4a1fa' },
  { name:'心輸出量', unit:'L/min', id:'flow', icon:'drop', color:'#ccf483' },
];
byId('readouts').innerHTML = metrics.map((metric) => `
  <article class="metric" style="--metric:${metric.color}">
    ${icon(metric.icon, 19)}
    <div><h3>${metric.name}</h3><b class="metric-value"><span id="readout-${metric.id}"></span><small>${metric.unit}</small></b></div>
    <canvas class="waveform" id="wave-${metric.id}" aria-hidden="true"></canvas>
  </article>`).join('');

const sensors = metrics.map((metric) => {
  const canvas = byId('wave-' + metric.id);
  return { ...metric, canvas, context: canvas.getContext('2d') };
});
new ResizeObserver(() => drawCharts(Math.max(0, lastChartTime), true)).observe(byId('readouts'));

const lessons = [
  { id: 'heart', title: '心臟如何讓血液循環', subtitle: '心室收縮與血液流向' },
  { id: 'lung', title: '肺臟如何交換氣體', subtitle: '肺部擴張與氣流' },
  { id: 'intestine', title: '養分如何進入身體', subtitle: '小腸蠕動與養分吸收' },
];
byId('lessons').innerHTML = lessons.map((lesson) => {
  const organ = organById.get(lesson.id);
  const { color } = systems.find((item) => item.id === organ.system);
  return `<button type="button" class="lesson-tile" data-lesson="${lesson.id}">
    <span class="system-icon" style="--system-color:${color}">${icon(organ.icon, 18)}</span>
    <span><b>${lesson.title}</b><small>${lesson.subtitle}</small></span>${icon('arrow', 17)}
  </button>`;
}).join('');

function renderOrgan() {
  const organ = organById.get(selected);
  const category = systems.find((item) => item.id === organ.system);
  const available = organs.filter((item) => system === 'all' || item.system === system);
  picker.replaceChildren(...available.map((item) => new Option(item.name + ' · ' + item.en, item.id, false, item.id === selected)));
  byId('organ-card').innerHTML = `
    <div class="organ-preview" role="img" aria-label="${organ.name}的 3D 模型">
      <div class="preview-fallback">${icon(organ.icon, 44)}</div>
    </div>
    <div class="organ-caption"><h3>${organ.name}<span class="english">${organ.en}</span></h3>
      <span class="organ-system" style="--organ-color:${category.color}">${icon(category.icon, 13)} ${category.name}</span>
    </div>
    <p class="organ-description">${organ.description}</p>
    <dl class="facts">${organ.facts.map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl>
    <button type="button" class="primary-btn" id="activity">${icon(focused ? 'book' : 'play', 15)} ${focused ? '知識小測' : organ.activity}</button>
  `;
  byId('activity').addEventListener('click', () => {
    if (focused || !scene) showQuiz(organ);
    else chooseOrgan(organ.id, true);
  });
}

function refreshSelection() {
  for (const button of document.querySelectorAll('[data-system]')) {
    button.setAttribute('aria-pressed', String(button.dataset.system === system));
  }
  for (const [id, marker] of markerNodes) marker.classList.toggle('selected', id === selected);
  const hint = byId('activity-hint');
  hint.hidden = !focused;
  hint.textContent = focused ? observations[selected] : '';
  renderOrgan();
  scene?.select(selected, system, focused);
}

function chooseOrgan(id, reveal = false) {
  if (!organById.has(id)) return;
  if (system !== 'all') system = organById.get(id).system;
  selected = id;
  focused = true;
  refreshSelection();
  if (reveal) moveToViewport();
}

function moveToViewport() {
  const bounds = viewport.getBoundingClientRect();
  if (bounds.top < 0 || bounds.bottom > innerHeight) {
    viewport.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'nearest' });
  }
}

function fullBody() {
  focused = false;
  system = 'all';
  refreshSelection();
}

function drawCharts(time, force = false) {
  if (!force && Math.abs(time - lastChartTime) < 0.045) return;
  lastChartTime = time;
  const speed = modes[mode];
  for (const sensor of sensors) {
    const { canvas, context, color, id } = sensor;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) continue;
    const ratio = Math.min(devicePixelRatio, 1.5);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    context.strokeStyle = color;
    context.lineWidth = 1.3;
    context.beginPath();
    for (let x = 0; x < width; x += 1) {
      const cycles = id === 'rpm' ? 1.6 : 2.8;
      const phase = (x / width * cycles - time * (id === 'rpm' ? speed.rpm / 60 : speed.bpm / 60) + 1000) % 1;
      const bump = (center, spread) => Math.exp(-Math.pow((phase - center) / spread, 2));
      let signal;
      if (id === 'bpm') signal = 0.14 * bump(.14,.038) + 0.84 * bump(.29,.024) - .34 * bump(.35,.032) + .21 * bump(.56,.088);
      else if (id === 'rpm') signal = Math.sin(phase * Math.PI * 2) * .41;
      else signal = .59 * bump(.37,.12) + .2 * bump(.6,.08) - .14 * bump(.11,.07);
      const y = height * (.58 - .50 * signal);
      if (x === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
  }
}

function updateMode(nextMode) {
  mode = nextMode;
  for (const button of document.querySelectorAll('[data-mode]')) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  for (const metric of metrics) byId('readout-' + metric.id).textContent = modes[mode][metric.id];
  lastBeat = -1;
  scene?.setMode(modes[mode]);
  drawCharts(Math.max(0, lastChartTime), true);
}

function onFrame(time, positions, azimuth) {
  const orientation = byId('orientation');
  orientation.style.transform = `rotateY(${-azimuth}rad)`;
  for (const [id, node] of markerNodes) {
    const entry = positions.get(id);
    const inSystem = system !== 'all' && organById.get(id).system === system;
    const fitsFilter = focused ? id === selected : system === 'all' ? overviewLabels.has(id) || id === selected : inSystem;
    const show = labels && entry?.visible && fitsFilter;
    node.hidden = !show;
    if (show) node.style.transform = `translate(${Math.round(entry.x)}px, ${Math.round(entry.y)}px) translate(-50%, -50%)`;
  }
  drawCharts(time);
  const beat = Math.floor(time * modes[mode].bpm / 60);
  if (!paused && sounding && synthesis && lastBeat !== beat) {
    if (lastBeat >= 0) {
      const now = synthesis.tone.now();
      synthesis.low.triggerAttackRelease('C2', .074, now, .60);
      synthesis.high.triggerAttackRelease('A1', .052, now + .14, .36);
    }
  }
  lastBeat = beat;
}

function showModal(title, content) {
  byId('modal-content').innerHTML = `<div class="modal-top"><h2 id="modal-title">${title}</h2><form method="dialog"><button autofocus class="control-btn" aria-label="關閉">${icon('x', 18)}</button></form></div>${content}`;
  modal.setAttribute('aria-labelledby', 'modal-title');
  if (!modal.open) modal.showModal();
  else modal.querySelector('form button').focus();
}

function showQuiz(organ) {
  showModal(organ.name + '小測驗', `
    <p>${organ.question}</p>
    <div class="quiz-answers">${organ.choices.map((choice, index) => `<button data-answer="${index}">${choice}</button>`).join('')}</div>
    <p id="quiz-feedback" class="feedback" role="status"></p>
    <p><a href="${textbook + organ.source}" target="_blank" rel="noopener">閱讀 OpenStax 相關章節 ${icon('arrow', 12)}</a></p>`);
  const options = [...modal.querySelectorAll('[data-answer]')];
  for (const option of options) option.addEventListener('click', () => {
    const answer = Number(option.dataset.answer);
    const correct = answer === organ.answer;
    for (const item of options) {
      item.className = Number(item.dataset.answer) === organ.answer && correct ? 'correct' : item === option && !correct ? 'wrong' : '';
    }
    byId('quiz-feedback').textContent = (correct ? '答對了。' : '再想一想。') + (correct ? organ.explanation : '');
  });
}

function openGuide() {
  wantsGuide = true;
  scene?.showGuide();
  showModal('實驗室導覽', `
    <p>我是導覽員。選一個器官，我會帶你移動到模型旁，觀察它如何運作。完成觀察後可以做一題小測驗。</p>
    <div class="guide-actions">${lessons.map((lesson) => {
      const organ = organById.get(lesson.id);
      return `<button data-guide="${lesson.id}">${icon(organ.icon, 17)} ${lesson.title}${icon('chevron', 15)}</button>`;
    }).join('')}</div>
  `);
  for (const button of modal.querySelectorAll('[data-guide]')) button.addEventListener('click', () => {
    modal.close();
    chooseOrgan(button.dataset.guide, true);
  });
}

function showHelp() {
  showModal('操作指南', `
    <ul>
      <li>電腦：拖曳旋轉，滾動滑鼠滾輪縮放。</li>
      <li>手機：單指拖曳旋轉，雙指開合縮放。</li>
      <li>鍵盤：聚焦 3D 視窗後，以方向鍵旋轉、正負號縮放、Home 回到全景。</li>
      <li>點選器官標記或右側選單，近看並閱讀器官檔案。</li>
      <li>切換「靜息／運動」，觀察心跳、呼吸與儀表變化。</li>
    </ul>
    <button id="help-guide" class="primary-btn">${icon('guide', 17)} 開啟實驗室導覽</button>
  `);
  byId('help-guide').addEventListener('click', openGuide);
}

async function toggleAudio() {
  if (pendingSound) return;
  const button = byId('sound');
  if (sounding) {
    sounding = false;
    synthesis?.low.triggerRelease();
    synthesis?.high.triggerRelease();
  } else {
    pendingSound = true;
    try {
      if (!synthesis) {
        const tone = await import('tone');
        await tone.start();
        const settings = { oscillator:{ type:'sine' }, envelope:{ attack:.013, decay:.085, sustain:.12, release:.10 } };
        const low = new tone.Synth(settings).toDestination();
        const high = new tone.Synth(settings).toDestination();
        low.volume.value = -13;
        high.volume.value = -18;
        synthesis = { tone, low, high };
      } else await synthesis.tone.start();
      sounding = true;
      lastBeat = -1;
    } catch {
      button.title = '音效無法播放，請確認瀏覽器的音訊權限。';
    } finally {
      pendingSound = false;
    }
  }
  button.setAttribute('aria-pressed', String(sounding));
  button.innerHTML = icon(sounding ? 'sound' : 'mute', 18) + `<span>音效${sounding ? '開啟' : '關閉'}</span>`;
}

function togglePause() {
  paused = !paused;
  const button = byId('pause');
  const label = paused ? '繼續模擬' : '暫停模擬';
  button.setAttribute('aria-pressed', String(paused));
  button.setAttribute('aria-label', label);
  button.title = label;
  button.innerHTML = icon(paused ? 'play' : 'pause', 18);
  const badge = viewport.querySelector('.live-tag');
  badge.classList.toggle('paused', paused);
  badge.innerHTML = '<span></span>' + (paused ? '模擬已暫停' : '即時模擬');
  if (paused) { synthesis?.low.triggerRelease(); synthesis?.high.triggerRelease(); }
  scene?.setPaused(paused);
}

for (const button of document.querySelectorAll('[data-system]')) button.addEventListener('click', () => {
  if (button.dataset.system === 'all') {
    fullBody();
    return;
  }
  system = button.dataset.system;
  selected = organs.find((organ) => organ.system === system).id;
  focused = false;
  refreshSelection();
});
for (const button of document.querySelectorAll('[data-mode]')) button.addEventListener('click', () => updateMode(button.dataset.mode));
for (const button of document.querySelectorAll('[data-lesson]')) button.addEventListener('click', () => chooseOrgan(button.dataset.lesson, true));
picker.addEventListener('change', () => chooseOrgan(picker.value, true));
byId('zoom-in').addEventListener('click', () => scene?.zoom(.81));
byId('zoom-out').addEventListener('click', () => scene?.zoom(1.23));
byId('reset').addEventListener('click', fullBody);
byId('pause').addEventListener('click', togglePause);
byId('sound').addEventListener('click', toggleAudio);
byId('help').addEventListener('click', showHelp);
byId('guide').addEventListener('click', openGuide);
byId('labels').addEventListener('click', (event) => {
  labels = !labels;
  event.currentTarget.setAttribute('aria-pressed', String(labels));
});
byId('skin').setAttribute('aria-pressed', 'true');
byId('skin').addEventListener('click', (event) => {
  skin = !skin;
  event.currentTarget.setAttribute('aria-pressed', String(skin));
  scene?.setSkin(skin);
});

function markExpanded(expanded) {
  const button = byId('expand');
  const label = expanded ? '還原視窗' : '展開視窗';
  button.setAttribute('aria-pressed', String(expanded));
  button.setAttribute('aria-label', label);
  button.title = label;
}
function maximize() {
  markExpanded(viewport.classList.toggle('maximized'));
}
byId('expand').addEventListener('click', async () => {
  if (document.fullscreenElement === viewport) {
    await document.exitFullscreen();
  } else if (viewport.classList.contains('maximized') || !viewport.requestFullscreen) {
    maximize();
  } else {
    try { await viewport.requestFullscreen(); }
    catch { maximize(); }
  }
});
document.addEventListener('fullscreenchange', () => markExpanded(document.fullscreenElement === viewport));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && viewport.classList.contains('maximized')) maximize();
});

byId('credits').addEventListener('click', () => showModal('模型與教材來源', `
  <p><a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/" target="_blank" rel="noopener">BodyParts3D／DBCLS</a> 提供人體外形、器官與相連構造。原始模型為成人男性參考解剖。</p>
  <p><a href="https://anatomytool.org/open3dmodel-create" target="_blank" rel="noopener">Open3Dmodel</a> 提供骨骼。課程依據 <a href="${textbook}1-introduction" target="_blank" rel="noopener">OpenStax《Anatomy and Physiology 2e》</a> 撰寫。</p>
  <p>儀表以示例數值呈現活動變化，流向和運動幅度採教學示意。<a href="${import.meta.env.BASE_URL}models/ATTRIBUTION.txt" target="_blank" rel="noopener">模型授權與調整紀錄</a></p>
`));

refreshSelection();
updateMode(mode);
createScene({
  initialMode: modes[mode],
  onOrgan: chooseOrgan,
  onStation: (station) => station === 'guide' ? openGuide() : updateMode(mode === 'rest' ? 'exercise' : 'rest'),
  onFrame,
}).then((created) => {
  scene = created;
  scene.select(selected, system, focused);
  scene.setSkin(skin);
  scene.setMode(modes[mode]);
  scene.setPaused(paused);
  if (wantsGuide) scene.showGuide();
  viewport.dataset.ready = 'true';
  byId('scene-loading').hidden = true;
}).catch((error) => {
  console.error('Unable to initialize the anatomy scene.', error);
  byId('scene-loading').hidden = true;
  byId('activity-hint').hidden = true;
  byId('scene-error').hidden = false;
});
