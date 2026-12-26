/* ==========================================================================
   zezeze · 个人创作基地 · 宽屏双翼联动与首次访问聚焦引导模块 (home-wings.js · V30.52)
   独立零构建模块：左翼精选画作/作品速览 + 右翼真 AI 常驻面板 + 3 步聚光灯引导
   ========================================================================== */
(function () {
  'use strict';
  var C = window._zezezeHomeCore || {};
  var stageEl = (typeof C.getStageEl === 'function') ? C.getStageEl() : document.getElementById('mascot-stage');

  /* ========================================================================
     V30.13 宽屏双翼联动（左翼随机精选画作 + 右翼真 AI 常驻仪表盘）
     ======================================================================== */
  (function initHeroWings() {
    var artImg = document.getElementById('wing-art-img');
    var artRarity = document.getElementById('wing-art-rarity');
    var artTitle = document.getElementById('wing-art-title');
    var artTag = document.getElementById('wing-art-tag');
    var shuffleBtn = document.getElementById('wing-art-shuffle');
    var artworks = (window.ZEZEZE_DATA && Array.isArray(window.ZEZEZE_DATA.artworks)) ? window.ZEZEZE_DATA.artworks : [];
    var lastIdx = -1;

    function pickWingArt() {
      if (!artworks.length || !artImg) return;
      var idx = Math.floor(Math.random() * artworks.length);
      if (artworks.length > 1 && idx === lastIdx) idx = (idx + 1) % artworks.length;
      lastIdx = idx;
      var a = artworks[idx];
      artImg.src = 'assets/media/gallery/' + a.file;
      artImg.alt = a.title || '精选画作';
      if (artRarity) artRarity.textContent = a.rarity || 'SR';
      if (artTitle) artTitle.textContent = a.title || '精选画作';
      if (artTag) artTag.textContent = a.styleTag || '星穹画廊精选';
    }
    if (artworks.length) pickWingArt();
    if (shuffleBtn) shuffleBtn.addEventListener('click', pickWingArt);

    var wakeBtn = document.getElementById('wing-wake-btn');
    var wingNewChat = document.getElementById('wing-newchat-btn');
    var wingParams = document.getElementById('wing-params-btn');
    var wingStaticBtn = document.getElementById('wing-static-btn');
    var mainToggle = document.getElementById('mascot-local-ai-btn');
    var mainPanel = document.getElementById('local-ai-panel');
    var mainParams = document.getElementById('local-ai-params');

    if (wakeBtn && mainToggle) {
      wakeBtn.addEventListener('click', function () {
        if (mainPanel && mainPanel.hidden) mainToggle.click();
        else if (mainPanel) mainPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
    if (wingNewChat) {
      wingNewChat.addEventListener('click', function () {
        if (window.ZEZEZE_LOCAL_AI && window.ZEZEZE_LOCAL_AI.newChat) window.ZEZEZE_LOCAL_AI.newChat();
      });
    }
    if (wingStaticBtn) {
      wingStaticBtn.addEventListener('click', function () {
        if (window.ZEZEZE_LOCAL_AI && window.ZEZEZE_LOCAL_AI.sleep) window.ZEZEZE_LOCAL_AI.sleep();
      });
    }
    if (wingParams && mainPanel) {
      wingParams.addEventListener('click', function () {
        mainPanel.hidden = false;
        if (mainParams) mainParams.open = true;
        mainPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }

    // 同步右翼真 AI 仪表盘状态（复用本地 AI 控制器的状态与上下文事件）
    var aiCard = document.getElementById('wing-ai-card');
    var aiBadge = document.getElementById('wing-ai-badge');
    var aiLive = document.getElementById('wing-ai-live');
    var wCtxText = document.getElementById('wing-ctx-text');
    var wTempText = document.getElementById('wing-temp-text');
    var wCtxFill = document.getElementById('wing-ctx-fill');
    var wEngine = document.getElementById('wing-engine-val');
    var wGpu = document.getElementById('wing-gpu-val');
    var wCache = document.getElementById('wing-cache-val');
    var wTpsTag = document.getElementById('wing-tps-tag');

    if (wGpu) {
      if (!navigator.gpu || typeof navigator.gpu.requestAdapter !== 'function') {
        hasWebGpuAdapter = false;
        renderModelGuide();
        wGpu.textContent = '⚠️ 无 GPU (可用 CPU)';
      } else {
        wGpu.textContent = '检测适配器…';
        navigator.gpu.requestAdapter().then(function (adp) {
          if (!adp) {
            wGpu.textContent = '⚠️ 未启用 (自动 CPU)';
          } else {
            var f16 = adp.features && adp.features.has && adp.features.has('shader-f16');
            wGpu.textContent = f16 ? '✅ WebGPU (FP16)' : '✅ WebGPU (标准)';
          }
        }).catch(function () { wGpu.textContent = '⚠️ 受限 (自动 CPU)'; });
      }
    }

    var wingDelCache = document.getElementById('wing-del-cache-btn');
    if (wingDelCache) {
      wingDelCache.addEventListener('click', function () {
        if (window.ZEZEZE_LOCAL_AI && window.ZEZEZE_LOCAL_AI.clearCache) window.ZEZEZE_LOCAL_AI.clearCache();
      });
    }
    window._ZEZEZE_SYNC_WING_CACHE = function (cached) {
      if (wCache) wCache.textContent = cached ? '⚡ 已缓存 (~452 MB)' : '未下载 · 0 流量';
      if (wingDelCache) wingDelCache.hidden = !cached;
      if (wakeBtn && (!aiLive || aiLive.hidden)) {
        wakeBtn.textContent = cached ? '⚡ 从缓存秒唤醒真 AI' : '🧠 唤醒电脑本地真 AI';
      }
    };

    if (window.caches && typeof window.caches.has === 'function') {
      window.caches.has('transformers-cache').then(function (exists) {
        if (!exists) { window._ZEZEZE_SYNC_WING_CACHE(false); return; }
        return window.caches.open('transformers-cache').then(function (c) { return c.keys(); }).then(function (keys) {
          window._ZEZEZE_SYNC_WING_CACHE(!!(keys && keys.length > 0));
        });
      }).catch(function () {});
    }

    var wingLastModel = '';
    var wingLastDtype = '';
    window._ZEZEZE_SYNC_WING_AI = function (info) {
      if (!aiCard) return;
      var ready = !!(info && info.ready);
      if (!ready) { wingLastModel = ''; wingLastDtype = ''; }
      if (info && info.modelName) wingLastModel = info.modelName;
      if (info && info.dtype) wingLastDtype = info.dtype;
      if (aiBadge) {
        aiBadge.textContent = ready ? ((info && info.backendLabel) ? info.backendLabel : (aiBadge.textContent || '本地 AI 在线')) : '静态秒开';
        aiBadge.classList.toggle('is-ready', ready);
      }
      if (wEngine) {
        var mDisp = wingLastModel || '本地模型';
        var dDisp = wingLastDtype ? (' · ' + wingLastDtype) : '';
        wEngine.textContent = ready ? (mDisp + dDisp) : '纯静态零算力';
      }
      if (aiLive) aiLive.hidden = !ready;
      if (wakeBtn) wakeBtn.hidden = ready;
      var wakeHint = document.getElementById('wing-wake-hint');
      if (wakeHint) wakeHint.hidden = ready;
      if (wTpsTag) {
        if (!ready) wTpsTag.hidden = true;
        else if (info && info.tps) {
          wTpsTag.textContent = '🚀 ' + info.tps + ' tok/s';
          wTpsTag.hidden = false;
        }
      }
      if (ready && window._ZEZEZE_SYNC_WING_CACHE) window._ZEZEZE_SYNC_WING_CACHE(true);
      if (info && info.ctx) {
        var s = info.ctx;
        var pct = Math.max(0, Math.min(100, s.pct || 0));
        if (wCtxText) wCtxText.textContent = (s.isFull ? '⚠️ 已满 ' : '记忆 ') + s.usedTurns + '/' + s.maxTurns + ' 轮';
        if (wCtxFill) wCtxFill.style.width = pct + '%';
        aiCard.classList.toggle('is-warn', !!s.isNearFull && !s.isFull);
        aiCard.classList.toggle('is-full', !!s.isFull);
      }
      if (info && info.tempLabel && wTempText) {
        wTempText.textContent = 'T=' + info.tempLabel;
      }
    };
  })();



  // ── V30.52: 首次访问聚焦聚光灯引导（修复 DOM 顺序与页脚重看按钮绑定，升级 3 步聚焦全站重点） ──
  (function initFirstVisitSpotlightTour() {
    function runTourInit() {
      var TOUR_KEY = 'zezeze_first_tour_v1';
      var overlay = document.getElementById('ze-spotlight-overlay');
      var guide = document.getElementById('ze-spotlight-guide');
      var badgeEl = document.getElementById('ze-sg-step-badge');
      var titleEl = document.getElementById('ze-sg-title');
      var descEl = document.getElementById('ze-sg-desc');
      var nextBtn = document.getElementById('ze-sg-next-btn');
      var doneBtn = document.getElementById('ze-sg-done-btn');
      var replayBtn = document.getElementById('mascot-tour-btn');
      var footerReplayBtn = document.getElementById('footer-replay-tour-btn');
      var stageEl = document.querySelector('.mascot-stage.mascot-llm');
      var spotlightSec = document.getElementById('ai-spotlight');
      var portalsSec = document.getElementById('portals');
      var wingRightEl = document.getElementById('hero-wing-right');
      var navEl = document.querySelector('.site-nav');

      if (!overlay || !guide || !stageEl) return;

      var curStep = 0;
      var activeTarget = null;

      function clearHighlight() {
        if (activeTarget) {
          activeTarget.classList.remove('is-spotlight-target');
          activeTarget = null;
        }
      }

      function applyStep(step) {
        curStep = step;
        clearHighlight();
        if (step === 1) {
          activeTarget = stageEl;
          stageEl.classList.add('is-spotlight-target');
          if (badgeEl) badgeEl.textContent = '✨ 初次见面 · 核心互动台 (1/3)';
          if (titleEl) titleEl.textContent = '嗨！我是 zezeze 向导娘，就住在这里～';
          if (descEl) descEl.textContent = '中间这块就是首页核心互动台：可直接聊天、点头像摸头调心情，也能点「🧠 本地 AI」启动浏览器 WebGPU 大模型、直连本机免密引擎或切换四位 AI 娘客串。';
          if (nextBtn) {
            nextBtn.hidden = false;
            nextBtn.textContent = '👀 下一步：全站 AI 新玩法';
          }
          try { stageEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
        } else if (step === 2) {
          var target2 = spotlightSec || wingRightEl || stageEl;
          activeTarget = target2;
          target2.classList.add('is-spotlight-target');
          if (badgeEl) badgeEl.textContent = '⚡ 全站高光 · 本地 AI 联动 (2/3)';
          if (titleEl) titleEl.textContent = '四大子页全部接通了本地 AI 联动玩法！';
          if (descEl) descEl.textContent = '演武场赛后毒舌解说、无限 AI 王权模拟器、画廊灯箱 AI 策展与看图锐评、博客四娘圆桌短评全都能直接玩，点「🩺 AI 体检」还能随时查硬件与缓存。';
          if (nextBtn) {
            nextBtn.hidden = false;
            nextBtn.textContent = '🧭 下一步：画廊与传送门';
          }
          try { target2.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
        } else {
          var target3 = portalsSec || navEl || stageEl;
          activeTarget = target3;
          target3.classList.add('is-spotlight-target');
          if (badgeEl) badgeEl.textContent = '🧭 全站传送门 · 一键直达 (3/3)';
          if (titleEl) titleEl.textContent = '画廊、抽卡、演武场与作品，一眼直达不迷路！';
          if (descEl) descEl.textContent = '主推「抽卡祈愿画廊（免费 15 抽 / 10 抽保底）」与「全息图鉴纯享画廊」，随时可点顶栏或向导娘上方「✨ 重看引导」再次回看本引导！';
          if (nextBtn) nextBtn.hidden = true;
          try { target3.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
        }
      }

      function openTour() {
        overlay.hidden = false;
        guide.hidden = false;
        applyStep(1);
      }

      function closeTour(focusInput) {
        clearHighlight();
        overlay.hidden = true;
        guide.hidden = true;
        try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) {}
        if (focusInput) {
          var inp = document.getElementById('mascot-input');
          if (inp) { try { inp.focus(); } catch (e) {} }
        }
      }

      window.ZEZEZE_REPLAY_TOUR = openTour;

      if (nextBtn) nextBtn.addEventListener('click', function () {
        if (curStep < 3) applyStep(curStep + 1);
        else closeTour(true);
      });
      if (doneBtn) doneBtn.addEventListener('click', function () { closeTour(true); });
      overlay.addEventListener('click', function () { closeTour(false); });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && !overlay.hidden) closeTour(false);
      });
      if (replayBtn) {
        replayBtn.addEventListener('click', function (ev) {
          ev.preventDefault();
          openTour();
        });
      }
      if (footerReplayBtn) {
        footerReplayBtn.addEventListener('click', function (ev) {
          ev.preventDefault();
          openTour();
        });
      }

      var tourAllowed = !(window.ZEZEZE_DATA && window.ZEZEZE_DATA.siteConfig && window.ZEZEZE_DATA.siteConfig.localAiConfig && window.ZEZEZE_DATA.siteConfig.localAiConfig.enableFirstTour === false);
      var seen = false;
      try { seen = localStorage.getItem(TOUR_KEY) === '1'; } catch (e) {}
      if (tourAllowed && !seen) {
        setTimeout(openTour, 520);
      }
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', runTourInit);
    } else {
      runTourInit();
    }
  })();


})();
