import { systems, organs } from './lessons.js';
import { icon } from './icons.js';

const tool = (id, glyph, text) => '<button id="' + id + '" class="control-btn" title="' + text + '" aria-label="' + text + '">' + icon(glyph, 18) + '</button>';

export function layout() {
  return `
    <header class="site-header">
      <div class="header-inner">
        <a class="brand" href="./" aria-label="人體探索實驗室首頁">
          <span class="mark">${icon('pulse', 26)}</span><strong>ANATOMY<span>LAB</span><small>人體探索實驗室</small></strong>
        </a>
        <div class="head-actions">
          <button id="install-app" class="quiet-btn" title="安裝應用程式" hidden>${icon('install', 18)}<span>安裝應用程式</span></button>
          <button id="sound" class="quiet-btn" aria-pressed="false">${icon('mute', 18)}<span>音效關閉</span></button>
          <button id="help" class="quiet-btn">${icon('help', 18)}<span>操作指南</span></button>
        </div>
      </div>
    </header>
    <main class="page">
      <section class="intro" aria-labelledby="page-title">
        <div>
          <p class="kicker"><span></span> 3D ANATOMY EXPLORER</p>
          <h1 id="page-title">人體探索實驗室</h1>
          <p class="intro-copy">從全身到器官，親手探索人體如何運作。</p>
        </div>
        <div class="intro-stat">${icon('cube', 20)}<span><b>${organs.length} 個器官</b><small>互動解剖模型</small></span></div>
      </section>
      <div class="workspace">
        <aside class="systems panel" aria-labelledby="system-heading">
          <div class="side-heading"><h2 id="system-heading">人體系統</h2><span>BODY SYSTEMS</span></div>
          <nav id="system-menu" aria-label="人體系統">
            ${systems.map((system) => `<button type="button" class="system-button" data-system="${system.id}" aria-pressed="${system.id === 'all'}" style="--system-color:${system.color}">
              <span class="system-icon">${icon(system.icon, 20)}</span><span class="system-name"><b>${system.name}</b><small>${system.en}</small></span><span class="system-arrow">${icon('chevron', 14)}</span>
            </button>`).join('')}
          </nav>
          <button class="guide-button" id="guide">
            <span class="guide-icon">${icon('guide', 19)}</span><span><b>實驗室導覽</b><small>和導覽員開始探索</small></span>${icon('chevron', 14)}
          </button>
        </aside>
        <section class="viewport panel" id="viewport" aria-label="可操作的 3D 人體模型">
          <div id="scene" class="scene"></div>
          <div class="viewport-top">
            <div class="viewport-tag">${icon('cube', 16)}<span>3D 解剖視窗</span></div>
            <div class="live-tag"><span></span> 即時模擬</div>
          </div>
          <div id="markers" class="markers"></div>
          <div class="orientation" id="orientation" aria-hidden="true">
            <i class="axis-y"></i><i class="axis-x"></i><i class="axis-z"></i>
            <span class="label-y">Y</span><span class="label-x">X</span><span class="label-z">Z</span>
          </div>
          <div class="model-controls" aria-label="視角工具">
            ${tool('zoom-in','plus','放大')}
            ${tool('zoom-out','minus','縮小')}
            ${tool('reset','rotate','回到全景')}
            ${tool('skin','layers','顯示或隱藏皮膚')}
            ${tool('expand','expand','展開視窗')}
          </div>
          <div class="viewport-bottom">
            <div class="camera-hint"><span class="desktop-hint">${icon('mouse', 15)} 拖曳旋轉 · 滾輪縮放</span><span class="touch-hint">${icon('touch', 15)} 單指旋轉 · 雙指縮放</span></div>
            <button id="labels" class="label-toggle" aria-pressed="true"><span class="switch"></span>器官標記</button>
          </div>
          <div id="activity-hint" class="activity-hint" hidden></div>
          <div id="scene-loading" class="scene-loading" role="status">載入 3D 人體模型…</div>
          <div id="scene-error" class="scene-error" hidden role="status">無法載入 3D 人體。可重新整理或改在支援 WebGL 2 的瀏覽器開啟，器官課程仍可使用。</div>
        </section>
        <aside class="details panel" aria-labelledby="organ-heading">
          <div class="side-heading details-heading"><h2 id="organ-heading">器官檔案</h2><span>ORGAN PROFILE</span></div>
          <div class="organ-select">
            <label class="sr-only" for="organ-picker">選擇器官</label>
            <select id="organ-picker"></select>${icon('chevronDown', 15)}
          </div>
          <div id="organ-card"></div>
        </aside>
      </div>
      <section class="monitor panel" aria-labelledby="monitor-heading">
        <div class="monitor-header">
          <div class="monitor-title"><span class="monitor-icon">${icon('pulse', 20)}</span><div><h2 id="monitor-heading">生理監測</h2><p>教學模擬數值</p></div></div>
          <div class="monitor-actions">
            <div class="segments" role="group" aria-label="模擬狀態"><button data-mode="rest" aria-pressed="true">靜息</button><button data-mode="exercise" aria-pressed="false">運動</button></div>
            <button id="pause" class="quiet-btn" aria-pressed="false" aria-label="暫停模擬" title="暫停模擬">${icon('pause', 18)}</button>
          </div>
        </div>
        <div id="readouts" class="readouts"></div>
      </section>
      <section class="further" aria-labelledby="lesson-heading">
        <div class="further-title"><h2 id="lesson-heading">進一步探索</h2><span>選擇一個觀察主題</span></div>
        <div id="lessons" class="lesson-grid"></div>
      </section>
      <footer class="site-footer">
        <span>Anatomy Lab · 人體解剖教學</span>
        <div class="footer-links"><span id="offline-status" role="status" hidden></span><button id="credits">模型與教材來源 ${icon('arrow', 14)}</button></div>
      </footer>
    </main>
    <dialog id="modal" class="modal"><div id="modal-content"></div></dialog>
  `;
}
