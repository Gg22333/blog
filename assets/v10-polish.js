/* ==========================================================================
   zezeze · 夜航祈愿画廊 v10.0 — 体验增强包 (assets/v10-polish.js)
   --------------------------------------------------------------------------
   1. 导出分享图自动盖章站内二维码 (assets/site-qr.png -> https://zezeze.bbroot.com/)
   2. 首页「🔗 分享我的本命展柜」URL 参数 (?showcase=id1,id2,id3) 一键互访
   3. 全图鉴「按色系找画」主色调圆点筛选条
   4. 移动端「⚡ 省电流畅模式」开关（关闭背景星空粒子与重度动效）
   5. 新访客首次进站 3 步轻引导气泡（不遮挡、可一键关闭、永不重复打扰）
   ========================================================================== */
(function () {
  'use strict';

  var ROOT = (document.body && document.body.dataset && document.body.dataset.root) || '';
  var SITE_URL = 'https://zezeze.bbroot.com/';
  var ECO_KEY = 'zezeze_v10_eco_mode';
  var ONBOARD_KEY = 'zezeze_v10_onboarded';
  var SHOWCASE_KEY = 'zezeze_showcase_ids';

  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'l2d-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 20);
    setTimeout(function () {
      t.classList.remove('show');
      setTimeout(function () { t.remove(); }, 300);
    }, 3000);
  }

  /* ========================================================================
     1. 预加载官方二维码，并在导出战报图 / 每日一签 PNG 时自动叠加右下角扫码区
     ======================================================================== */
  var qrImg = new Image();
  qrImg.src = ROOT + 'assets/site-qr.png';

  function patchCanvasExportWithQR() {
    var origToDataURL = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = function (type, quality) {
      // Only stamp large share export canvases (wish report >= 900w, daily fortune >= 700w, wallpaper >= 1000w)
      // Exclude small thumbnails or live rendering canvases (like #l2d-canvas / #cosmos-canvas)
      var isExport = !this.id && this.width >= 720 && this.height >= 500 && qrImg.complete && qrImg.naturalWidth > 0;
      if (isExport && !this.dataset.qrStamped) {
        try {
          var ctx = this.getContext('2d');
          if (ctx) {
            var qSize = Math.round(Math.min(this.width, this.height) * 0.115);
            qSize = Math.max(82, Math.min(132, qSize));
            var pad = 10;
            var boxW = qSize + pad * 2;
            var boxH = qSize + pad * 2 + 18;
            var x = this.width - boxW - 22;
            var y = this.height - boxH - 22;

            ctx.save();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(x, y, boxW, boxH, 12);
            else ctx.rect(x, y, boxW, boxH);
            ctx.fill();

            ctx.drawImage(qrImg, x + pad, y + pad, qSize, qSize);
            ctx.fillStyle = '#0f172a';
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('zezeze.bbroot.com', x + boxW / 2, y + boxH - 7);
            ctx.restore();
            this.dataset.qrStamped = '1';
          }
        } catch (e) {}
      }
      return origToDataURL.apply(this, arguments);
    };
  }

  /* ========================================================================
     2. 首页本命展柜 URL 分享 (?showcase=id1,id2,id3)
     ======================================================================== */
  function initShowcaseShare() {
    // A. Read incoming ?showcase= parameter BEFORE or AFTER gacha.js renders
    try {
      var params = new URLSearchParams(window.location.search);
      var shared = params.get('showcase');
      if (shared && document.getElementById('pedestal-grid')) {
        var ids = shared.split(',').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 3);
        var validIds = (window.ZEZEZE_DATA && window.ZEZEZE_DATA.artworks)
          ? window.ZEZEZE_DATA.artworks.map(function (a) { return a.id; })
          : [];
        ids = ids.filter(function (id) { return validIds.indexOf(id) !== -1; });
        if (ids.length === 3) {
          var backup = localStorage.getItem(SHOWCASE_KEY);
          if (backup && !sessionStorage.getItem('zezeze_showcase_backup')) {
            sessionStorage.setItem('zezeze_showcase_backup', backup);
          }
          localStorage.setItem(SHOWCASE_KEY, JSON.stringify(ids));
          var bar = document.createElement('div');
          bar.className = 'v10-shared-banner';
          bar.innerHTML =
            '<span>✦ 正在参观好友分享的本命三卡展柜</span>' +
            '<button type="button" id="v10-restore-showcase">恢复我的展柜</button>';
          var sec = document.getElementById('pedestal-grid').parentElement;
          sec.insertBefore(bar, sec.firstChild);
          bar.querySelector('#v10-restore-showcase').addEventListener('click', function () {
            var old = sessionStorage.getItem('zezeze_showcase_backup');
            if (old) localStorage.setItem(SHOWCASE_KEY, old);
            else localStorage.removeItem(SHOWCASE_KEY);
            sessionStorage.removeItem('zezeze_showcase_backup');
            var url = new URL(window.location.href);
            url.searchParams.delete('showcase');
            window.location.href = url.toString();
          });
        }
      }
    } catch (e) {}

    // B. Mount "🔗 分享我的本命展柜" button into #pedestal-wallpaper-bar
    function mountShareBtn() {
      var wpBar = document.getElementById('pedestal-wallpaper-bar');
      if (!wpBar || document.getElementById('btn-share-showcase')) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'btn-share-showcase';
      btn.className = 'pill-btn';
      btn.textContent = '🔗 分享展柜链接';
      btn.addEventListener('click', function () {
        var ids = ['yao-long', 'maojin-heifa', 'ai-juankuan-manhua'];
        try {
          var saved = JSON.parse(localStorage.getItem(SHOWCASE_KEY) || 'null');
          if (Array.isArray(saved) && saved.length === 3) ids = saved;
        } catch (e) {}
        var shareUrl = SITE_URL + '?showcase=' + encodeURIComponent(ids.join(','));
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareUrl).then(function () {
            toast('🔗 已复制本命展柜分享链接！发给朋友即可直接参观');
          }).catch(function () {
            window.prompt('复制你的本命展柜分享链接：', shareUrl);
          });
        } else {
          window.prompt('复制你的本命展柜分享链接：', shareUrl);
        }
      });
      wpBar.appendChild(btn);
    }
    mountShareBtn();
    setTimeout(mountShareBtn, 600);
  }

  /* ========================================================================
     3. 全图鉴「按色系找画」主色调圆点筛选条
     ======================================================================== */
  var COLOR_MAP = {
    // 绯红 / 红黑
    'hongsan': 'red', 'dongfang-qunxiang': 'red', 'xinnian-heka': 'red', 'hefu-chuidi': 'red',
    'honghei': 'red', 'wutai-qishou': 'red', 'baifa-xizhuang': 'red',
    // 青蓝 / 紫蓝
    'zilan-pintie': 'blue', 'haibian-baiqun': 'blue', 'yuhou-xiaoxiang': 'blue', 'guanghuan-haibao': 'blue',
    'xiangsu-monv': 'blue', 'xiaoyuan-xiangji': 'blue', 'youhua-haibian': 'blue', 'shengri-wutai': 'blue',
    // 粉樱 / 治愈浅色
    'yinghua': 'pink', 'yinghua-ban': 'pink', 'fenfa-texie': 'pink', 'xiaoyan': 'pink',
    'hanbao': 'pink', 'baifa-biaoqing': 'pink', 'ai-juankuan-manhua': 'pink',
    // 暖橘 / 金黄 / 午后
    'zhonghua-shenhua': 'warm', 'senlin-lu': 'warm', 'jiuba-qunxiang': 'warm', 'maojin-chengfa': 'warm',
    'huanghun': 'warm', 'qiuri-changyi': 'warm', 'manwu-hou': 'warm', 'jufa-shuangmawei': 'warm', 'shouhui-shuishou': 'warm',
    // 暗夜 / 水墨 / 黑白极简
    'yao-long': 'ink', 'gufeng': 'ink', 'maojin-heifa': 'ink', 'jietou-tuya': 'ink'
  };

  function initGalleryColorFilter() {
    var dexGrid = document.querySelector('.dex-grid');
    if (!dexGrid || document.getElementById('v10-color-bar')) return;

    var swatches = [
      { id: 'all',  label: '全部色系', color: 'conic-gradient(#f43f5e,#facc15,#38bdf8,#f472b6,#1e293b)' },
      { id: 'red',  label: '绯红',     color: '#f43f5e' },
      { id: 'blue', label: '青蓝',     color: '#38bdf8' },
      { id: 'pink', label: '粉樱',     color: '#f472b6' },
      { id: 'warm', label: '暖橘',     color: '#f59e0b' },
      { id: 'ink',  label: '水墨暗调', color: '#334155' }
    ];

    var bar = document.createElement('div');
    bar.id = 'v10-color-bar';
    bar.className = 'v10-color-bar';
    bar.innerHTML =
      '<span class="v10-color-title">🎨 按色系找画：</span>' +
      swatches.map(function (s, idx) {
        return '<button type="button" class="v10-swatch-btn' + (idx === 0 ? ' active' : '') + '" data-color="' + s.id + '">' +
          '<i style="background:' + s.color + '"></i>' + s.label +
        '</button>';
      }).join('');

    dexGrid.parentElement.insertBefore(bar, dexGrid);

    bar.querySelectorAll('.v10-swatch-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        bar.querySelectorAll('.v10-swatch-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        var pick = btn.dataset.color;
        dexGrid.querySelectorAll('.dex-card-wrap').forEach(function (card) {
          var id = card.getAttribute('data-id');
          var match = pick === 'all' || COLOR_MAP[id] === pick;
          card.classList.toggle('v10-color-hidden', !match);
        });
      });
    });
  }

  /* ========================================================================
     4. 移动端「⚡ 省电流畅模式」开关
     ======================================================================== */
  function applyEcoMode(on, notify) {
    document.documentElement.dataset.ecoMode = on ? '1' : '0';
    try { localStorage.setItem(ECO_KEY, on ? '1' : '0'); } catch (e) {}
    var btn = document.getElementById('dock-eco-btn');
    if (btn) {
      btn.classList.toggle('active', on);
      btn.textContent = on ? '⚡ 省电：开' : '⚡ 省电';
    }
    if (notify) toast(on ? '⚡ 已开启省电流畅模式（关闭背景星空粒子动效）' : '✨ 已恢复完整星轨特效');
  }

  function mountEcoButton() {
    var dock = document.querySelector('.v7-dock');
    if (!dock || document.getElementById('dock-eco-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'dock-eco-btn';
    btn.className = 'dock-btn';
    btn.title = '低功耗设备可关闭背景星空动画以提升流畅度';
    btn.addEventListener('click', function () {
      var next = document.documentElement.dataset.ecoMode !== '1';
      applyEcoMode(next, true);
    });
    dock.appendChild(btn);
    var saved = false;
    try { saved = localStorage.getItem(ECO_KEY) === '1'; } catch (e) {}
    applyEcoMode(saved, false);
  }

  /* ========================================================================
     5. 首次进站 3 步轻引导气泡（仅展示一次，绝不遮挡操作）
     ======================================================================== */
  function initFirstVisitGuide() {
    try {
      if (localStorage.getItem(ONBOARD_KEY) === '1') return;
    } catch (e) { return; }
    if (!document.getElementById('banner-tabs')) return; // Only on homepage

    var tip = document.createElement('div');
    tip.className = 'v10-onboard-pill';
    tip.innerHTML =
      '<div class="v10-ob-head"><strong>✦ 欢迎来到夜航祈愿画廊</strong><button type="button" id="v10-ob-close" aria-label="关闭引导">知道了 ×</button></div>' +
      '<div class="v10-ob-steps">① 点十连抽卡（概率触发隐藏动态觉醒） · ② 点开画作可一键以画换肤 · ③ 去「随笔」测 2026 AI 玩家成分</div>';
    document.body.appendChild(tip);
    setTimeout(function () { tip.classList.add('show'); }, 800);

    tip.querySelector('#v10-ob-close').addEventListener('click', function () {
      try { localStorage.setItem(ONBOARD_KEY, '1'); } catch (e) {}
      tip.classList.remove('show');
      setTimeout(function () { tip.remove(); }, 280);
    });
  }

  function boot() {
    patchCanvasExportWithQR();
    initShowcaseShare();
    initGalleryColorFilter();
    mountEcoButton();
    initFirstVisitGuide();
    setTimeout(function () {
      mountEcoButton();
      initGalleryColorFilter();
    }, 700);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
