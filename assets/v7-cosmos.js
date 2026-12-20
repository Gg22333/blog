/* ==========================================================================
   zezeze · 夜航祈愿画廊 v7.0 — 视觉星穹、氛围取色与声波引擎 (assets/v7-cosmos.js)
   覆盖：#1 动态星穹、#2 动态主色调氛围、#3 陀螺仪反光、#5 骨架屏、
   #16 星空八音盒 BGM、#17 微音效、#37 真实时间天色、#38 离开标题彩蛋、
   #42 静谧模式、#44 音频频谱星环、#46 题材音景、#51 中二翻译腔、#52 PWA
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.ZEZEZE_DATA;
  if (!DATA) return;

  var rootPrefix = document.body.dataset.root || '';
  var PREF_KEY = 'zezeze_v7_prefs';
  var prefs = { bgm: false, reduced: false, chuuni: false, cursorTrail: false, muted: false };
  try {
    Object.assign(prefs, JSON.parse(localStorage.getItem(PREF_KEY) || '{}'));
  } catch (e) {}
  function savePrefs() {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) {}
  }

  /* ---------- #52 PWA Service Worker 注册 ---------- */
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    navigator.serviceWorker.register(rootPrefix + 'sw.js').catch(function () {});
  }

  /* ---------- #37 真实时间同步天色与问候语 ---------- */
  function getTimeContext() {
    var h = new Date().getHours();
    if (h >= 5 && h < 11) return { label: '清晨画室', greet: '早安！晨光正好，抽一张今日灵感卡开启新一天', tint: 'rgba(56, 189, 248, 0.18)', sky: 'rgba(253, 224, 71, 0.14)' };
    if (h >= 11 && h < 17) return { label: '午后星窗', greet: '午安！午后适合配杯茶翻翻 35 张全息图鉴', tint: 'rgba(99, 102, 241, 0.18)', sky: 'rgba(56, 189, 248, 0.15)' };
    if (h >= 17 && h < 20) return { label: '粉橙黄昏', greet: '傍晚好！天空正染上《黄昏》同款粉橙晚霞', tint: 'rgba(244, 114, 182, 0.22)', sky: 'rgba(251, 146, 60, 0.18)' };
    return { label: '深夜夜航', greet: '夜航时间到 ✦ 深夜刷图鉴或抽发十连最解压', tint: 'rgba(129, 140, 248, 0.22)', sky: 'rgba(192, 132, 252, 0.16)' };
  }
  var timeCtx = getTimeContext();
  document.documentElement.style.setProperty('--ambient-tint', timeCtx.tint);
  document.documentElement.style.setProperty('--sky-accent', timeCtx.sky);

  /* ---------- #1 动态星穹 Canvas 背景（昼夜双生态 + 点击涟漪）---------- */
  var canvas = document.createElement('canvas');
  canvas.id = 'cosmos-canvas';
  document.body.prepend(canvas);
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, stars = [], ripples = [];
  var mouse = { x: -999, y: -999 };

  function resizeCanvas() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    var target = Math.min(95, Math.max(40, Math.floor((W * H) / 17000)));
    stars = [];
    for (var i = 0; i < target; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.26,
        vy: (Math.random() - 0.5) * 0.22,
        r: 0.7 + Math.random() * 1.9,
        a: 0.25 + Math.random() * 0.65,
        p: Math.random() * Math.PI * 2
      });
    }
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  window.addEventListener('click', function (e) {
    if (prefs.reduced) return;
    ripples.push({ x: e.clientX, y: e.clientY, r: 4, a: 0.6 });
    if (ripples.length > 8) ripples.shift();
  });

  function drawCosmos() {
    requestAnimationFrame(drawCosmos);
    if (prefs.reduced) return;
    ctx.clearRect(0, 0, W, H);
    var isLight = document.documentElement.dataset.theme === 'light';

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      s.x += s.vx; s.y += s.vy; s.p += 0.025;
      if (s.x < 0) s.x = W; if (s.x > W) s.x = 0;
      if (s.y < 0) s.y = H; if (s.y > H) s.y = 0;
      var alpha = s.a * (0.65 + 0.35 * Math.sin(s.p));
      ctx.fillStyle = isLight
        ? 'rgba(217, 119, 6, ' + (alpha * 0.36).toFixed(2) + ')'
        : 'rgba(226, 232, 240, ' + alpha.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(s.x, s.y, isLight ? s.r * 1.35 : s.r, 0, Math.PI * 2);
      ctx.fill();

      var dx = s.x - mouse.x, dy = s.y - mouse.y;
      var d2 = dx * dx + dy * dy;
      if (d2 < 16500) {
        var lineA = (1 - Math.sqrt(d2) / 128) * (isLight ? 0.16 : 0.32);
        ctx.strokeStyle = isLight ? 'rgba(217, 119, 6, ' + lineA.toFixed(2) + ')' : 'rgba(251, 191, 36, ' + lineA.toFixed(2) + ')';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.stroke();
      }
    }

    for (var r = ripples.length - 1; r >= 0; r--) {
      var rp = ripples[r];
      rp.r += 2.6; rp.a *= 0.94;
      if (rp.a < 0.02) { ripples.splice(r, 1); continue; }
      ctx.strokeStyle = isLight ? 'rgba(244, 114, 182, ' + rp.a.toFixed(2) + ')' : 'rgba(251, 191, 36, ' + rp.a.toFixed(2) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  drawCosmos();

  /* ---------- #2 动态主色调氛围提取 ---------- */
  window.zezezeSyncAmbient = function (imgSrc) {
    if (!imgSrc) return;
    var im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = function () {
      try {
        var c = document.createElement('canvas');
        c.width = 16; c.height = 16;
        var g = c.getContext('2d');
        g.drawImage(im, 0, 0, 16, 16);
        var d = g.getImageData(0, 0, 16, 16).data;
        var r = 0, gr = 0, b = 0, n = 0;
        for (var i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 128) continue;
          r += d[i]; gr += d[i + 1]; b += d[i + 2]; n++;
        }
        if (n) {
          r = Math.round(r / n); gr = Math.round(gr / n); b = Math.round(b / n);
          document.documentElement.style.setProperty('--ambient-tint', 'rgba(' + r + ',' + gr + ',' + b + ',0.28)');
        }
      } catch (e) {}
    };
    im.src = imgSrc;
  };

  /* ---------- #3 手机陀螺仪全息倾角 ---------- */
  if (window.DeviceOrientationEvent) {
    window.addEventListener('deviceorientation', function (e) {
      if (prefs.reduced || e.beta == null || e.gamma == null) return;
      var rx = Math.max(-12, Math.min(12, (e.beta - 45) * 0.25));
      var ry = Math.max(-12, Math.min(12, e.gamma * 0.3));
      document.querySelectorAll('.holo-card').forEach(function (card) {
        card.style.setProperty('--rx', rx.toFixed(1) + 'deg');
        card.style.setProperty('--ry', ry.toFixed(1) + 'deg');
        card.style.setProperty('--gx', (50 + ry * 3).toFixed(1) + '%');
        card.style.setProperty('--gy', (50 + rx * 3).toFixed(1) + '%');
      });
    }, { passive: true });
  }

  /* ---------- #5 骨架屏加载完成监听 ---------- */
  function markLoadedImages() {
    document.querySelectorAll('.dex-front img, .fan-card img, .pedestal-card img').forEach(function (img) {
      if (img.complete) img.classList.add('img-loaded');
      else img.addEventListener('load', function () { img.classList.add('img-loaded'); }, { once: true });
    });
  }
  setTimeout(markLoadedImages, 200);
  setInterval(markLoadedImages, 1500);

  /* ---------- #16 星空八音盒 BGM + #44 音频频谱星环 + #46 题材音景 ---------- */
  var audioCtx = null, analyser = null, bgmTimer = null, bgmPlaying = false;
  var customAudioEl = null, customSource = null;

  function getAC() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playNote(freq, dur, type, vol) {
    if (prefs.muted) return;
    var ac = getAC();
    if (!ac) return;
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    gain.gain.setValueAtTime(0.0001, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(vol || 0.055, ac.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + (dur || 1.2));
    osc.connect(gain);
    gain.connect(analyser || ac.destination);
    osc.start();
    osc.stop(ac.currentTime + (dur || 1.2) + 0.05);
  }

  var musicBoxScale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
  function toggleBGM(force) {
    bgmPlaying = typeof force === 'boolean' ? force : !bgmPlaying;
    prefs.bgm = bgmPlaying;
    savePrefs();
    clearInterval(bgmTimer);
    if (bgmPlaying) {
      getAC();
      var step = 0;
      bgmTimer = setInterval(function () {
        if (!bgmPlaying || prefs.muted) return;
        var f = musicBoxScale[(step * 3 + Math.floor(Math.random() * 2)) % musicBoxScale.length];
        playNote(f, 1.8, 'triangle', 0.045);
        if (step % 4 === 0) playNote(f / 2, 2.4, 'sine', 0.03);
        step++;
      }, 920);
    }
    document.querySelectorAll('[data-toggle-bgm]').forEach(function (b) {
      b.classList.toggle('active', bgmPlaying);
      b.textContent = bgmPlaying ? '♪ 八音盒：开' : '♪ 星空八音盒';
    });
  }
  window.zezezeToggleBGM = toggleBGM;

  // #46 题材音景前奏
  window.zezezePlayCategorySound = function (cat) {
    if (prefs.muted) return;
    if (cat === 'craft') {
      [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { playNote(f, 0.16, 'square', 0.028); }, i * 70); });
    } else if (cat === 'myth') {
      [440, 523, 659, 880].forEach(function (f, i) { setTimeout(function () { playNote(f, 0.75, 'triangle', 0.04); }, i * 110); });
    } else if (cat === 'stage') {
      [330, 440, 554, 659].forEach(function (f, i) { setTimeout(function () { playNote(f, 0.25, 'sawtooth', 0.022); }, i * 80); });
    } else {
      [392, 493, 587].forEach(function (f, i) { setTimeout(function () { playNote(f, 0.9, 'sine', 0.038); }, i * 130); });
    }
  };

  // #44 音频频谱星轨光环（挂载到首页右侧展示卡）
  var showcase = document.querySelector('.banner-showcase');
  if (showcase) {
    var vCan = document.createElement('canvas');
    vCan.className = 'audio-viz-canvas';
    vCan.width = 420; vCan.height = 520;
    showcase.prepend(vCan);
    var vCtx = vCan.getContext('2d');
    var dataArr = new Uint8Array(32);

    function drawRing() {
      requestAnimationFrame(drawRing);
      vCtx.clearRect(0, 0, vCan.width, vCan.height);
      if (prefs.reduced || (!bgmPlaying && !customAudioEl)) return;
      if (analyser) analyser.getByteFrequencyData(dataArr);
      var cx = vCan.width / 2, cy = vCan.height / 2, baseR = 168;
      for (var i = 0; i < 32; i++) {
        var val = (dataArr[i] || 18) / 255;
        var ang = (i / 32) * Math.PI * 2;
        var len = 8 + val * 34;
        vCtx.strokeStyle = i % 2 === 0 ? 'rgba(251, 191, 36, 0.55)' : 'rgba(244, 114, 182, 0.5)';
        vCtx.lineWidth = 3;
        vCtx.beginPath();
        vCtx.moveTo(cx + Math.cos(ang) * baseR, cy + Math.sin(ang) * baseR);
        vCtx.lineTo(cx + Math.cos(ang) * (baseR + len), cy + Math.sin(ang) * (baseR + len));
        vCtx.stroke();
      }
    }
    drawRing();

    // 支持拖入本地 MP3 到首页卡片共振播放
    showcase.addEventListener('dragover', function (e) { e.preventDefault(); });
    showcase.addEventListener('drop', function (e) {
      e.preventDefault();
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!f || !f.type.startsWith('audio/')) return;
      var ac = getAC();
      if (!customAudioEl) {
        customAudioEl = new Audio();
        customSource = ac.createMediaElementSource(customAudioEl);
        customSource.connect(analyser);
      }
      customAudioEl.src = URL.createObjectURL(f);
      customAudioEl.play();
    });
  }

  /* ---------- #38 标签页离开彩蛋 ---------- */
  var origTitle = document.title;
  document.addEventListener('visibilitychange', function () {
    document.title = document.hidden ? '✦ 还有一张金光没翻开… · zezeze' : origTitle;
  });

  /* ---------- #42 省电静谧模式 ---------- */
  function applyReduced() {
    document.body.classList.toggle('reduced-motion', !!prefs.reduced);
    document.querySelectorAll('[data-toggle-reduced]').forEach(function (b) {
      b.classList.toggle('active', !!prefs.reduced);
      b.textContent = prefs.reduced ? '☾ 静谧省电：开' : '☾ 静谧模式';
    });
  }
  applyReduced();
  window.zezezeToggleReduced = function () {
    prefs.reduced = !prefs.reduced;
    savePrefs();
    applyReduced();
  };

  /* ---------- #51 二游中二翻译腔切换 ---------- */
  var chuuniMap = [
    ['.site-nav a[href$="index.html"]', '祈愿大厅', '星穹召唤祭坛'],
    ['.site-nav a[href*="comfyui-gallery"]', '全图鉴', '星海圣遗物录'],
    ['.site-nav a[href*="ai-circle"]', '随笔', '异界观测手记'],
    ['#wish-btn-10', '✦ 十连祈愿（划封拆包）', '✦ 十连·星穹降临仪式'],
    ['#wish-btn-1', '✦ 单抽一次', '✦ 单骑命运启示']
  ];
  function applyChuuni() {
    chuuniMap.forEach(function (pair) {
      document.querySelectorAll(pair[0]).forEach(function (el) {
        el.textContent = prefs.chuuni ? pair[2] : pair[1];
      });
    });
    document.querySelectorAll('[data-toggle-chuuni]').forEach(function (b) {
      b.classList.toggle('active', !!prefs.chuuni);
      b.textContent = prefs.chuuni ? '中二腔：开' : '中二翻译腔';
    });
  }
  applyChuuni();
  window.zezezeToggleChuuni = function () {
    prefs.chuuni = !prefs.chuuni;
    savePrefs();
    applyChuuni();
  };

  /* ---------- 首页时间问候与快捷开关条 ---------- */
  var gachaWrap = document.querySelector('.gacha-stage .wrap');
  if (gachaWrap) {
    var bar = document.createElement('div');
    bar.className = 'sky-greeting-bar';
    bar.innerHTML =
      '<div><strong>✦ ' + timeCtx.label + '</strong> · ' + timeCtx.greet + '</div>' +
      '<div class="sky-quick-pills">' +
        '<button type="button" class="mini-chip-btn" data-toggle-bgm>♪ 星空八音盒</button>' +
        '<button type="button" class="mini-chip-btn" data-open-daily>☀ 今日星象签</button>' +
        '<button type="button" class="mini-chip-btn" data-toggle-chuuni>中二翻译腔</button>' +
        '<button type="button" class="mini-chip-btn" data-toggle-reduced>☾ 静谧模式</button>' +
        '<button type="button" class="mini-chip-btn" data-open-spotlight>⌘K 搜索</button>' +
      '</div>';
    gachaWrap.prepend(bar);
    bar.querySelector('[data-toggle-bgm]').addEventListener('click', function () { toggleBGM(); });
    bar.querySelector('[data-toggle-reduced]').addEventListener('click', window.zezezeToggleReduced);
    bar.querySelector('[data-toggle-chuuni]').addEventListener('click', window.zezezeToggleChuuni);
    applyReduced();
    applyChuuni();
  }
})();
