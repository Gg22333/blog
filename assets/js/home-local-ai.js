/* ==========================================================================
   zezeze · 个人创作基地 · 双引擎本地真 AI 与本机 TTS 模块 (home-local-ai.js · V30.62)
   独立零构建模块：浏览器 WebGPU 模型 / 本机免密引擎 / 管理员内存级 API Key & 搭档模式 / 清亮 TTS
   依赖：window._zezezeHomeCore (home.js) + window.ZEZEZE_SITE_KB (home-kb.js)
   ========================================================================== */
(function () {
  'use strict';
  var C = window._zezezeHomeCore || {};
  var isOwnerMode = C.isOwnerMode || function () { return false; };
  var getMoodTier = C.getMoodTier || function () { return 'normal'; };
  var getAffinityLabel = C.getAffinityLabel || function () { return 'Lv.1 初识'; };
  var adjustMood = C.adjustMood || function () { return ''; };
  var spawnSpark = C.spawnSpark || function () {};
  var esc = C.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var chatLogEl = (typeof C.getChatLogEl === 'function') ? C.getChatLogEl() : document.getElementById('mascot-chat-log');

  /* ========================================================================
     V30.12 可选浏览器本地 WebGPU 真 AI 对话控制器（含参数调节 / 上下文感知 / 开新对话）
     ======================================================================== */
  // ── V30.62: 双引擎本地真 AI 模式（浏览器内置多档强模型/自定义 HF 导入 + 本机 Rust/Ollama/OpenAI 兼容接口直连） ──
  (function initLocalWebGPUAI() {
    var toggleBtn = document.getElementById('mascot-local-ai-btn');
    var panel = document.getElementById('local-ai-panel');
    var badge = document.getElementById('local-ai-badge');
    var descEl = document.getElementById('local-ai-desc');
    var noticeBoxEl = document.getElementById('local-ai-notice-box');
    var envAlertEl = document.getElementById('local-ai-env-alert');
    var controls = document.getElementById('local-ai-controls');
    var modeTabsWrap = document.getElementById('local-ai-mode-tabs');
    var browserPane = document.getElementById('local-ai-pane-browser');
    var endpointPane = document.getElementById('local-ai-pane-endpoint');
    var modelSelect = document.getElementById('local-ai-model-select');
    var customRepoRow = document.getElementById('local-ai-custom-repo-row');
    var customRepoInput = document.getElementById('local-ai-custom-repo');
    var mirrorChk = document.getElementById('local-ai-mirror');
    var startBtn = document.getElementById('local-ai-start-btn');
    var cancelBtn = document.getElementById('local-ai-cancel-btn');
    var cancelBtn2 = document.getElementById('local-ai-cancel-btn-2');
    var closePanelBtn = document.getElementById('local-ai-close-btn');
    var progWrap = document.getElementById('local-ai-progress-wrap');
    var progFill = document.getElementById('local-ai-prog-fill');
    var statusText = document.getElementById('local-ai-status-text');
    var pctText = document.getElementById('local-ai-pct');
    var abortLoadBtn = document.getElementById('local-ai-abort-load-btn');
    var loadWatchdog = null;
    var workerBlobUrl = '';
    var activeRow = document.getElementById('local-ai-active-row');
    var liveTip = document.getElementById('local-ai-live-tip');
    var newChatBtn = document.getElementById('local-ai-newchat-btn');
    var resetBtn = document.getElementById('local-ai-reset-btn');
    var stopBtn = document.getElementById('local-ai-stop-btn');
    var clearCacheBtn = document.getElementById('local-ai-clear-cache-btn');
    var clearCacheBtn2 = document.getElementById('local-ai-clear-cache-btn-2');
    var chatLogEl = document.getElementById('mascot-chat-log');
    var stopGenBtn = document.getElementById('mascot-stop-btn');
    var sendBtnEl = document.getElementById('mascot-send-btn');

    // 本机引擎 / OpenAI 兼容接口 DOM
    var apiBaseInput = document.getElementById('local-api-base');
    var apiModelInput = document.getElementById('local-api-model');
    var apiProbeBtn = document.getElementById('local-api-probe-btn');
    var apiConnectBtn = document.getElementById('local-api-connect-btn');
    var apiHintEl = document.getElementById('local-api-hint');

    // 参数与上下文监控 DOM
    var ctxWrap = document.getElementById('local-ai-ctx-wrap');
    var ctxLabel = document.getElementById('local-ai-ctx-label');
    var ctxState = document.getElementById('local-ai-ctx-state');
    var ctxFill = document.getElementById('local-ai-ctx-fill');
    var paramsBox = document.getElementById('local-ai-params');
    var paramsMini = document.getElementById('local-ai-params-mini');
    var tempSlider = document.getElementById('lai-temp');
    var tempValEl = document.getElementById('lai-temp-val');
    var autoTempChk = document.getElementById('lai-auto-temp');
    var siteSyncChk = document.getElementById('lai-site-sync');
    var kbAutoChk = document.getElementById('lai-kb-auto');
    var promptTierSel = document.getElementById('lai-prompt-tier');
    var personaSel = document.getElementById('lai-persona');
    var qbPersonaBtn = document.getElementById('local-ai-qb-persona-btn');
    var qbPersonaMenu = document.getElementById('local-ai-qb-persona-menu');
    var qbTtsBtn = document.getElementById('local-ai-qb-tts');
    var memListEl = document.getElementById('lai-mem-list');
    var memInputEl = document.getElementById('lai-mem-input');
    var memAddBtn = document.getElementById('lai-mem-add-btn');
    var memClearBtn = document.getElementById('lai-mem-clear-btn');
    var ttsAutoChk = document.getElementById('lai-tts-auto');
    var ttsModeSel = document.getElementById('lai-tts-mode');
    var ttsWebBox = document.getElementById('lai-tts-web-box');
    var ttsWebVoiceSel = document.getElementById('lai-tts-web-voice');
    var ttsLocalBox = document.getElementById('lai-tts-local-box');
    var ttsUrlInput = document.getElementById('lai-tts-url');
    var ttsModelInput = document.getElementById('lai-tts-model');
    var ttsVoiceInput = document.getElementById('lai-tts-voice');
    var ttsTestBtn = document.getElementById('lai-tts-test-btn');
    var ttsPerPersonaChk = document.getElementById('lai-tts-per-persona');
    var wingTtsBadge = document.getElementById('wing-tts-badge');
    var wingTtsAutoChk = document.getElementById('wing-tts-auto');
    var wingTtsTestBtn = document.getElementById('wing-tts-test-btn');
    var wingTtsWebBox = document.getElementById('wing-tts-web-box');
    var wingTtsWebVoiceSel = document.getElementById('wing-tts-web-voice');
    var wingTtsLocalBox = document.getElementById('wing-tts-local-box');
    var wingTtsUrlInput = document.getElementById('wing-tts-url');
    var wingTtsVoiceInput = document.getElementById('wing-tts-voice');
    var wingTtsPerPersonaChk = document.getElementById('wing-tts-per-persona');
    var ctxSlider = document.getElementById('lai-ctx');
    var ctxValEl = document.getElementById('lai-ctx-val');
    var maxTokSlider = document.getElementById('lai-maxtok');
    var maxTokValEl = document.getElementById('lai-maxtok-val');
    var topPSlider = document.getElementById('lai-topp');
    var topPValEl = document.getElementById('lai-topp-val');
    var ctxNumInput = document.getElementById('lai-ctx-num');
    var maxTokNumInput = document.getElementById('lai-maxtok-num');
    var budgetSlider = document.getElementById('lai-budget');
    var budgetNumInput = document.getElementById('lai-budget-num');
    var hwPresetsWrap = document.getElementById('lai-hw-presets');
    var resetParamsBtn = document.getElementById('lai-reset-params-btn');
    var quickBar = document.getElementById('local-ai-quickbar');
    var qbCtx = document.getElementById('local-ai-qb-ctx');
    var qbNewChat = document.getElementById('local-ai-qb-newchat');
    var qbParams = document.getElementById('local-ai-qb-params');

    if (!toggleBtn || !panel) return;

    var CFG_KEY = 'zezeze_local_ai_cfg_v4';
    var CUSTOM_REPO_KEY = 'zezeze_local_ai_custom_repo_v1';
    var API_CFG_KEY = 'zezeze_local_api_cfg_v1';
    var DEFAULT_CFG = { autoTemp: true, temperature: 0.55, maxTurns: 12, maxNewTokens: 256, ctxBudget: 4096, topP: 0.85, siteSync: true, kbAuto: true, promptTier: 'auto', persona: 'mascot', ttsAuto: false };
    var cfg = Object.assign({}, DEFAULT_CFG);
    try {
      var savedCfg = JSON.parse(localStorage.getItem(CFG_KEY) || 'null');
      if (savedCfg && typeof savedCfg === 'object') {
        if (typeof savedCfg.autoTemp === 'boolean') cfg.autoTemp = savedCfg.autoTemp;
        if (typeof savedCfg.siteSync === 'boolean') cfg.siteSync = savedCfg.siteSync;
        if (typeof savedCfg.kbAuto === 'boolean') cfg.kbAuto = savedCfg.kbAuto;
        if (savedCfg.promptTier === 'auto' || savedCfg.promptTier === 'compact' || savedCfg.promptTier === 'standard' || savedCfg.promptTier === 'rich') cfg.promptTier = savedCfg.promptTier;
        if (savedCfg.persona === 'mascot' || savedCfg.persona === 'deepseek' || savedCfg.persona === 'claude' || savedCfg.persona === 'gemini') cfg.persona = savedCfg.persona;
        if (typeof savedCfg.ttsAuto === 'boolean') cfg.ttsAuto = savedCfg.ttsAuto;
        if (typeof savedCfg.temperature === 'number') cfg.temperature = Math.max(0.1, Math.min(1.3, savedCfg.temperature));
        if (typeof savedCfg.maxTurns === 'number') cfg.maxTurns = Math.max(1, Math.min(200, Math.round(savedCfg.maxTurns)));
        if (typeof savedCfg.maxNewTokens === 'number') cfg.maxNewTokens = Math.max(32, Math.min(4096, Math.round(savedCfg.maxNewTokens)));
        if (typeof savedCfg.ctxBudget === 'number') cfg.ctxBudget = Math.max(512, Math.min(65536, Math.round(savedCfg.ctxBudget)));
        if (typeof savedCfg.topP === 'number') cfg.topP = Math.max(0.5, Math.min(1.0, savedCfg.topP));
      }
    } catch (e) {}

    var siteAiCfg = (window.ZEZEZE_DATA && window.ZEZEZE_DATA.siteConfig && window.ZEZEZE_DATA.siteConfig.localAiConfig) || {};
    var apiCfg = { baseUrl: siteAiCfg.defaultEndpoint || 'http://127.0.0.1:8080/v1', model: 'local-model', preset: 'rust' };
    try {
      var savedApi = JSON.parse(localStorage.getItem(API_CFG_KEY) || 'null');
      if (savedApi && savedApi.apiKey) { delete savedApi.apiKey; localStorage.setItem(API_CFG_KEY, JSON.stringify(savedApi)); }
      if (savedApi && typeof savedApi === 'object') {
        if (typeof savedApi.baseUrl === 'string' && savedApi.baseUrl.trim()) apiCfg.baseUrl = savedApi.baseUrl.trim();
        if (typeof savedApi.model === 'string') apiCfg.model = savedApi.model.trim();
        if (typeof savedApi.preset === 'string') apiCfg.preset = savedApi.preset;
      }
    } catch (e) {}
    if (apiBaseInput) apiBaseInput.value = apiCfg.baseUrl;
    if (apiModelInput) apiModelInput.value = apiCfg.model;
    try {
      var savedCustomRepo = localStorage.getItem(CUSTOM_REPO_KEY) || '';
      if (customRepoInput && savedCustomRepo) customRepoInput.value = savedCustomRepo;
    } catch (e) {}

    var worker = null;
    var state = 'idle'; // idle | loading | ready
    var engineMode = 'browser'; // browser | endpoint
    var ACTIVE_TAB_KEY = 'zezeze_local_ai_tab_v1';
    var LAST_MODEL_KEY = 'zezeze_last_browser_model';
    var MIRROR_KEY = 'zezeze_local_ai_mirror_v1';
    if (mirrorChk) {
      try {
        var savedMir = localStorage.getItem(MIRROR_KEY);
        if (savedMir === '0' || savedMir === '1') mirrorChk.checked = (savedMir === '1');
      } catch (e) {}
      mirrorChk.addEventListener('change', function () {
        try { localStorage.setItem(MIRROR_KEY, mirrorChk.checked ? '1' : '0'); } catch (e) {}
      });
    }
    var activeTab = 'browser';
    try {
      var savedTab = localStorage.getItem(ACTIVE_TAB_KEY);
      if (savedTab === 'endpoint' || savedTab === 'browser') activeTab = savedTab;
    } catch (e) {}
    var endpointHistory = [];
    var endpointAbortCtrl = null;
    var reqSeq = 0;
    var activeBubbles = {};
    var lastTrimWarnAt = 0;
    var isMobile = /Android|iPhone|iPad|iPod|Mobile|MicroMessenger/i.test(navigator.userAgent || '');

    var AWAKEN_LINES = [
      '叮——！真·本地大模型已就绪！现在由你的本机算力驱动，不花站长一分钱服务器流量，放马过来随便聊吧～',
      '【本地大脑上线】已切换为真实大模型对话模式（严格 0 服务器消耗），有什么想聊的直接发给我！'
    ];
    var SLEEP_LINES = [
      '算力已乖乖归还！我重新切回 0 流量省电静态向导模式啦～',
      '已断开本地大模型，恢复轻量静态模式（浏览器里的已下载缓存还在，下次点我几秒就能重新唤醒）。'
    ];
    var NEWCHAT_LINES = [
      '✨ 新对话已开启！刚才的本地上下文记忆已经彻底清空啦，想聊什么新话题？',
      '🧹 脑子一键格式化完毕！现在是全新 0 负担上下文，放马过来聊点新的吧～'
    ];

    function saveCfg() {
      try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {}
    }
    function saveApiCfg() {
      if (apiBaseInput) apiCfg.baseUrl = apiBaseInput.value.trim();
      if (apiModelInput) apiCfg.model = apiModelInput.value.trim();
      try { localStorage.setItem(API_CFG_KEY, JSON.stringify(apiCfg)); } catch (e) {}
    }

    function switchModeTab(mode) {
      activeTab = (mode === 'endpoint') ? 'endpoint' : 'browser';
      try { localStorage.setItem(ACTIVE_TAB_KEY, activeTab); } catch (e) {}
      if (modeTabsWrap) {
        modeTabsWrap.querySelectorAll('.local-ai-mode-tab').forEach(function (btn) {
          var on = btn.getAttribute('data-ai-mode') === activeTab;
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-selected', on ? 'true' : 'false');
        });
      }
      if (browserPane) browserPane.hidden = (activeTab !== 'browser');
      if (endpointPane) endpointPane.hidden = (activeTab !== 'endpoint');
      if (activeTab === 'endpoint') {
        showEnvAlert('', false);
        if (state === 'idle') setBadge('本机引擎待接入', false);
      } else if (state === 'idle') {
        runEnvCheck();
        refreshCacheStatus();
      }
    }

    if (modeTabsWrap) {
      modeTabsWrap.querySelectorAll('.local-ai-mode-tab').forEach(function (btn) {
        btn.addEventListener('click', function () {
          switchModeTab(btn.getAttribute('data-ai-mode'));
        });
      });
    }
    if (activeTab === 'endpoint') {
      if (modeTabsWrap) {
        modeTabsWrap.querySelectorAll('.local-ai-mode-tab').forEach(function (btn) {
          var on = btn.getAttribute('data-ai-mode') === 'endpoint';
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-selected', on ? 'true' : 'false');
        });
      }
      if (browserPane) browserPane.hidden = true;
      if (endpointPane) endpointPane.hidden = false;
    }

    var modelCardEl = document.getElementById('local-ai-model-card');
    var hasWebGpuAdapter = null; // null=未测, true=有GPU, false=仅CPU
    var MODEL_SPECS = {
      'onnx-community/Qwen3-1.7B-ONNX': {
        size: '约 1.36 GB（WASM 约 1.66 GB）',
        ram: '建议 ≥8 GB 内存 + 独立显卡 / Mac M 芯片',
        mobile: 'no',
        mobileText: '📱 手机不可跑（极易闪退/发热）',
        iq: '🧠 智商最强 · 中文自然、常识稳',
        tip: '适合电脑端主力聊天；若你的电脑没有开启 WebGPU 显卡加速，CPU 模式下出字会偏慢，可改选 Qwen3-0.6B。'
      },
      'onnx-community/Qwen2.5-1.5B-Instruct': {
        size: '约 1.17 GB（WASM 约 1.51 GB）',
        ram: '建议 ≥8 GB 内存 · 电脑核显/独显均可',
        mobile: 'no',
        mobileText: '📱 手机不建议（易内存溢出闪退）',
        iq: '🧠 智商优秀 · 风格稳健不飘',
        tip: '比 1.7B 体积略小、兼容性成熟，适合普通 Windows 笔记本或想要稳定中文对话的电脑端访客。'
      },
      'onnx-community/Qwen3-0.6B-ONNX': {
        size: '约 543 MB（WASM 约 589 MB）',
        ram: '建议 ≥4 GB 空闲内存 · 轻薄本/CPU 友好',
        mobile: 'warn',
        mobileText: '📱 手机仅旗舰机可尝鲜（仍会发热耗流量）',
        iq: '🧠 智商中等 · 轻量新一代、速度快',
        tip: '普通无独显轻薄本或 CPU 模式首选！体积不到 1.7B 的一半，日常闲聊和简单站内问答够用。'
      },
      'onnx-community/Qwen2.5-0.5B-Instruct': {
        size: '约 461 MB（WASM 约 488 MB）',
        ram: '门槛最低 · 老电脑也能跑',
        mobile: 'warn',
        mobileText: '📱 手机仅限 Wi-Fi 尝鲜（不推荐）',
        iq: '🧠 智商较弱 · 仅适合极速测试流程',
        tip: '参数量很小，偶尔会答非所问或略显机械；仅推荐用来快速验证浏览器能否跑通本地模型，正式聊天请选 1.5B / 1.7B。'
      },
      '__custom__': {
        size: '取决于所填仓库的 ONNX 权重体积',
        ram: '请按模型参数量预留约 2 倍内存/显存',
        mobile: 'warn',
        mobileText: '📱 手机请勿导入 >1B 大模型',
        iq: '🎛️ 进阶玩家自定义导入',
        tip: '填写任意包含 onnx/ 权重的 HuggingFace 仓库 ID（例如 onnx-community/Qwen3-4B-ONNX）；模型越大对显卡显存要求越高。'
      }
    };

    function renderModelGuide() {
      if (!modelCardEl || !modelSelect) return;
      var val = modelSelect.value;
      var spec = MODEL_SPECS[val] || MODEL_SPECS['__custom__'];
      var mobileCls = spec.mobile === 'no' ? 'is-no' : (spec.mobile === 'warn' ? 'is-warn' : 'is-ok');
      var warnHtml = '';
      var cardCls = 'local-ai-model-card';
      if (isMobile && (val === 'onnx-community/Qwen3-1.7B-ONNX' || val === 'onnx-community/Qwen2.5-1.5B-Instruct')) {
        cardCls += ' is-danger';
        warnHtml = '<div class="lai-mc-device-warn">🚫 检测到当前为手机/平板：该模型超过 1 GB，强行加载大概率直接闪退或耗尽流量！建议直接关掉此面板使用默认静态向导娘，或改选 Qwen3-0.6B 或在电脑端体验。</div>';
      } else if (hasWebGpuAdapter === false && (val === 'onnx-community/Qwen3-1.7B-ONNX' || val === 'onnx-community/Qwen2.5-1.5B-Instruct')) {
        cardCls += ' is-warn';
        warnHtml = '<div class="lai-mc-device-warn">⚠️ 当前未检测到 WebGPU 显卡加速（将走 CPU 兼容模式）：1.5B/1.7B 模型出字会比较慢（约 2–5 字/秒），追求流畅建议改选 Qwen3-0.6B，或开启 Chrome/Edge 图形加速。</div>';
      }
      modelCardEl.className = cardCls;
      modelCardEl.innerHTML =
        '<div class="lai-mc-head">' +
          '<span class="lai-mc-pill">📦 ' + spec.size + '</span>' +
          '<span class="lai-mc-pill is-ok">' + spec.iq + '</span>' +
          '<span class="lai-mc-pill ' + mobileCls + '">' + spec.mobileText + '</span>' +
        '</div>' +
        '<div><strong>配置要求：</strong>' + spec.ram + '</div>' +
        '<div class="lai-mc-tip"><strong>💡 选型建议：</strong>' + spec.tip + '</div>' +
        warnHtml;
    }

    if (modelSelect) {
      var restoredModel = '';
      try { restoredModel = (localStorage.getItem(LAST_MODEL_KEY) || '').trim(); } catch (e) {}
      var hasRestoredOpt = false;
      if (restoredModel) {
        for (var oi = 0; oi < modelSelect.options.length; oi++) {
          if (modelSelect.options[oi].value === restoredModel) { hasRestoredOpt = true; break; }
        }
      }
      if (hasRestoredOpt) {
        modelSelect.value = restoredModel;
      } else if (restoredModel && restoredModel !== '__custom__') {
        modelSelect.value = '__custom__';
        if (customRepoInput) customRepoInput.value = restoredModel;
      } else if (isMobile) {
        modelSelect.value = 'onnx-community/Qwen3-0.6B-ONNX';
      } else if (siteAiCfg.defaultModel && modelSelect.querySelector('option[value="' + siteAiCfg.defaultModel + '"]')) {
        modelSelect.value = siteAiCfg.defaultModel;
      }
      var persistModelChoice = function () {
        var v = modelSelect.value;
        try {
          if (v === '__custom__') {
            var cid = customRepoInput ? customRepoInput.value.trim() : '';
            if (cid) {
              localStorage.setItem(CUSTOM_REPO_KEY, cid);
              localStorage.setItem(LAST_MODEL_KEY, cid);
            } else {
              localStorage.setItem(LAST_MODEL_KEY, '__custom__');
            }
          } else if (v) {
            localStorage.setItem(LAST_MODEL_KEY, v);
          }
        } catch (e) {}
      };
      var syncCustomRepoVis = function () {
        if (customRepoRow) customRepoRow.hidden = (modelSelect.value !== '__custom__');
        renderModelGuide();
      };
      modelSelect.addEventListener('change', function () {
        persistModelChoice();
        syncCustomRepoVis();
      });
      if (customRepoInput) {
        customRepoInput.addEventListener('change', persistModelChoice);
        customRepoInput.addEventListener('blur', persistModelChoice);
      }
      syncCustomRepoVis();
    }

    if (endpointPane) {
      endpointPane.querySelectorAll('.local-api-preset-btn').forEach(function (btn) {
        if (apiCfg.preset && btn.getAttribute('data-preset') === apiCfg.preset) {
          endpointPane.querySelectorAll('.local-api-preset-btn').forEach(function (b) { b.classList.remove('is-active'); });
          btn.classList.add('is-active');
        }
        btn.addEventListener('click', function () {
          endpointPane.querySelectorAll('.local-api-preset-btn').forEach(function (b) { b.classList.remove('is-active'); });
          btn.classList.add('is-active');
          var u = btn.getAttribute('data-url') || '';
          var m = btn.getAttribute('data-model') || '';
          apiCfg.preset = btn.getAttribute('data-preset') || 'custom';
          if (apiBaseInput && u) apiBaseInput.value = u;
          if (apiModelInput && m) apiModelInput.value = m;
          saveApiCfg();
        });
      });
    }
    if (apiBaseInput) {
      apiBaseInput.addEventListener('change', saveApiCfg);
      apiBaseInput.addEventListener('blur', saveApiCfg);
    }
    if (apiModelInput) {
      apiModelInput.addEventListener('change', saveApiCfg);
      apiModelInput.addEventListener('blur', saveApiCfg);
    }

    function normalizeEndpointBase(raw) {
      var u = String(raw || '').trim().replace(/\/+$/, '');
      if (!u) return '';
      if (!/^https?:\/\//i.test(u)) u = 'http://' + u;
      return u;
    }

    function buildChatCompletionsUrl(baseUrl) {
      var u = normalizeEndpointBase(baseUrl);
      if (/\/chat\/completions$/i.test(u)) return u;
      return u + '/chat/completions';
    }

    function buildModelsUrl(baseUrl) {
      var u = normalizeEndpointBase(baseUrl);
      if (/\/chat\/completions$/i.test(u)) return u.replace(/\/chat\/completions$/i, '/models');
      return u + '/models';
    }

    function sanitizeClientTurns(turns) {
      var out = [];
      (turns || []).forEach(function (t) {
        if (!t || (t.role !== 'user' && t.role !== 'assistant')) return;
        var text = String(t.content || '').trim().slice(0, 320);
        if (!text) return;
        if (out.length === 0 && t.role !== 'user') return;
        var prev = out[out.length - 1];
        if (prev && prev.role === t.role) {
          prev.content = (prev.content + '\n' + text).slice(-320);
        } else {
          out.push({ role: t.role, content: text });
        }
      });
      return out;
    }

    var MEM_KEY = 'zezeze_ai_memory_v1';
    var TTS_CFG_KEY = 'zezeze_local_tts_cfg_v1';
    var ttsCfg = { mode: 'web', webVoice: '', url: 'http://127.0.0.1:5050/v1/audio/speech', model: 'tts-1', voice: 'zh-CN-XiaoyiNeural', perPersona: true };
    var activeAudioEl = null;
    try {
      var savedTts = JSON.parse(localStorage.getItem(TTS_CFG_KEY) || 'null');
      if (savedTts && typeof savedTts === 'object') {
        if (savedTts.mode === 'web' || savedTts.mode === 'local_api') ttsCfg.mode = savedTts.mode;
        else if (savedTts.mode === 'custom') ttsCfg.mode = 'local_api';
        if (typeof savedTts.webVoice === 'string') ttsCfg.webVoice = savedTts.webVoice;
        if (typeof savedTts.url === 'string' && savedTts.url.trim()) ttsCfg.url = savedTts.url.trim();
        if (typeof savedTts.model === 'string') ttsCfg.model = savedTts.model.trim();
        if (typeof savedTts.voice === 'string') ttsCfg.voice = savedTts.voice.trim();
        if (typeof savedTts.perPersona === 'boolean') ttsCfg.perPersona = savedTts.perPersona;
      }
    } catch (e) {}
    function saveTtsCfg() {
      try { localStorage.setItem(TTS_CFG_KEY, JSON.stringify(ttsCfg)); } catch (e) {}
    }
    function resolvePersonaTtsVoice(baseVoice, modelName, personaKey) {
      var bv = String(baseVoice || '').trim();
      var md = String(modelName || '').trim().toLowerCase();
      var pk = personaKey || cfg.persona || 'mascot';
      var edgeMap = {
        mascot: 'zh-CN-XiaoyiNeural',
        claude: 'zh-CN-XiaoxiaoNeural',
        deepseek: 'zh-CN-liaoning-XiaobeiNeural',
        gemini: 'zh-CN-shaanxi-XiaoniNeural'
      };
      var kokoroMap = {
        mascot: 'zf_xiaoyi',
        claude: 'zf_xiaoxiao',
        deepseek: 'zf_xiaobei',
        gemini: 'zf_xiaoni'
      };
      if (/Neural$/i.test(bv)) return edgeMap[pk] || bv;
      if (/^z[fm]_/i.test(bv) || md === 'kokoro') return kokoroMap[pk] || bv || 'zf_xiaoyi';
      return bv || 'zh-CN-XiaoyiNeural';
    }
    function syncTtsUI() {
      if (ttsModeSel) ttsModeSel.value = ttsCfg.mode;
      if (ttsWebBox) ttsWebBox.hidden = ttsCfg.mode !== 'web';
      if (ttsLocalBox) ttsLocalBox.hidden = ttsCfg.mode !== 'local_api';
      if (ttsUrlInput) ttsUrlInput.value = ttsCfg.url;
      if (ttsModelInput) ttsModelInput.value = ttsCfg.model;
      if (ttsVoiceInput) ttsVoiceInput.value = ttsCfg.voice;
      if (ttsPerPersonaChk) ttsPerPersonaChk.checked = ttsCfg.perPersona !== false;
      if (wingTtsBadge) wingTtsBadge.textContent = ttsCfg.mode === 'local_api' ? '本机 TTS' : '浏览器语音';
      if (wingTtsWebBox) wingTtsWebBox.hidden = ttsCfg.mode !== 'web';
      if (wingTtsLocalBox) wingTtsLocalBox.hidden = ttsCfg.mode !== 'local_api';
      if (wingTtsUrlInput) wingTtsUrlInput.value = ttsCfg.url;
      if (wingTtsVoiceInput) wingTtsVoiceInput.value = ttsCfg.voice;
      if (wingTtsPerPersonaChk) wingTtsPerPersonaChk.checked = ttsCfg.perPersona !== false;
      if (wingTtsAutoChk) wingTtsAutoChk.checked = !!cfg.ttsAuto;
      if (wingTtsWebVoiceSel && ttsCfg.webVoice != null) wingTtsWebVoiceSel.value = ttsCfg.webVoice;
      document.querySelectorAll('[data-wing-tts-mode]').forEach(function (tab) {
        tab.classList.toggle('is-active', tab.getAttribute('data-wing-tts-mode') === ttsCfg.mode);
      });
      document.querySelectorAll('.lai-tts-preset').forEach(function (btn) {
        var matched = (btn.getAttribute('data-url') || '') === (ttsCfg.url || '');
        btn.classList.toggle('is-active', matched);
      });
    }
    function populateWebVoices() {
      if ((!ttsWebVoiceSel && !wingTtsWebVoiceSel) || !window.speechSynthesis) return;
      var voices = window.speechSynthesis.getVoices() || [];
      var zh = voices.filter(function (v) { return /^zh/i.test(v.lang || ''); });
      var list = zh.length ? zh : voices.slice(0, 12);
      var cur = ttsCfg.webVoice || '';
      var optsHtml = '<option value="">自动选择系统中文音色</option>' + list.map(function (v) {
        return '<option value="' + esc(v.name) + '"' + (v.name === cur ? ' selected' : '') + '>' + esc(v.name) + ' (' + esc(v.lang) + ')</option>';
      }).join('');
      if (ttsWebVoiceSel) ttsWebVoiceSel.innerHTML = optsHtml;
      if (wingTtsWebVoiceSel) wingTtsWebVoiceSel.innerHTML = optsHtml;
    }
    syncTtsUI();
    if (window.speechSynthesis) {
      populateWebVoices();
      try { window.speechSynthesis.onvoiceschanged = populateWebVoices; } catch (e) {}
    }

    function stopSpeaking() {
      try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
      if (activeAudioEl) {
        try { activeAudioEl.pause(); activeAudioEl.src = ''; } catch (e) {}
        activeAudioEl = null;
      }
    }

    function speakAiText(rawText) {
      var text = String(rawText || '').replace(/[✨🎉🔥🧠🦀⚠️❌✅💖💢🍵🎭🔊🔇]+/g, '').trim();
      if (!text) return;
      stopSpeaking();
      if (ttsCfg.mode === 'local_api') {
        var u = String(ttsCfg.url || '').trim();
        var wingTtsStatus = document.getElementById('wing-tts-status');
        var isLocalOrLan = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|[a-z0-9-]+\.local)(:\d+)?(\/|$)/i.test(u);
        if (!isLocalOrLan) {
          var warnTxt = '🔒 仅允许连接本机（localhost / 127.0.0.1）或局域网（192.168.x.x / 10.x.x.x）TTS 链接。';
          if (wingTtsStatus) wingTtsStatus.textContent = warnTxt;
          showEnvAlert(warnTxt, true);
          return;
        }
        if (wingTtsStatus) wingTtsStatus.textContent = '⏳ 正在请求本机 TTS…';
        var resolvedVoice = ttsCfg.perPersona !== false
          ? resolvePersonaTtsVoice(ttsCfg.voice, ttsCfg.model, cfg.persona)
          : (ttsCfg.voice || '');
        var reqP;
        if (u.indexOf('{text}') !== -1) {
          var getUrl = u.replace(/\{text\}/g, encodeURIComponent(text)).replace(/\{voice\}/g, encodeURIComponent(resolvedVoice));
          reqP = fetch(getUrl, { method: 'GET' });
        } else if (/\/v1\/audio\/speech(?:\?|$)/i.test(u)) {
          reqP = fetch(u, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: ttsCfg.model || 'tts-1', input: text, voice: resolvedVoice || 'zh-CN-XiaoyiNeural', response_format: 'mp3' })
          });
        } else {
          var bodyObj = { text: text, input: text, text_language: 'zh' };
          if (resolvedVoice) { bodyObj.voice = resolvedVoice; bodyObj.speaker = resolvedVoice; }
          if (ttsCfg.model) bodyObj.model = ttsCfg.model;
          reqP = fetch(u, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bodyObj)
          });
        }
        reqP.then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          var ct = (r.headers.get('content-type') || '').toLowerCase();
          if (ct.indexOf('application/json') !== -1) {
            return r.json().then(function (j) {
              var audioUrl = (j && (j.audio_url || j.url || j.audio)) || '';
              if (!audioUrl) throw new Error('JSON 未返回音频链接');
              return { directUrl: audioUrl };
            });
          }
          return r.blob().then(function (b) { return { blob: b }; });
        }).then(function (res) {
          var playUrl = res.directUrl || URL.createObjectURL(res.blob);
          var isObjUrl = !res.directUrl;
          var audio = new Audio(playUrl);
          activeAudioEl = audio;
          audio.onended = function () { if (isObjUrl) URL.revokeObjectURL(playUrl); if (activeAudioEl === audio) activeAudioEl = null; };
          audio.onerror = function () { if (isObjUrl) URL.revokeObjectURL(playUrl); };
          audio.play().then(function () {
            if (wingTtsStatus) wingTtsStatus.textContent = '✅ 已连接本机 TTS 并播放';
          }).catch(function () {});
        }).catch(function (err) {
          var errMsg = '⚠️ 本机 TTS 连接失败：' + (err && err.message ? err.message : String(err)) + '（请确认服务已启动且允许跨域 CORS）';
          if (wingTtsStatus) wingTtsStatus.textContent = errMsg;
          if (liveTip) liveTip.textContent = errMsg;
        });
        return;
      }
      if (!window.speechSynthesis || typeof SpeechSynthesisUtterance !== 'function') return;
      var utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.rate = 1.04;
      var voices = window.speechSynthesis.getVoices() || [];
      var picked = ttsCfg.webVoice ? voices.filter(function (v) { return v.name === ttsCfg.webVoice; })[0] : null;
      if (!picked) picked = voices.filter(function (v) { return /zh-CN|zh_CN/i.test(v.lang || ''); })[0];
      if (picked) utter.voice = picked;
      window.speechSynthesis.speak(utter);
    }

    if (ttsModeSel) ttsModeSel.addEventListener('change', function () { ttsCfg.mode = ttsModeSel.value === 'local_api' ? 'local_api' : 'web'; saveTtsCfg(); syncTtsUI(); });
    if (ttsWebVoiceSel) ttsWebVoiceSel.addEventListener('change', function () { ttsCfg.webVoice = ttsWebVoiceSel.value || ''; saveTtsCfg(); });
    if (ttsUrlInput) ttsUrlInput.addEventListener('change', function () { ttsCfg.url = ttsUrlInput.value.trim(); saveTtsCfg(); });
    if (ttsModelInput) ttsModelInput.addEventListener('change', function () { ttsCfg.model = ttsModelInput.value.trim(); saveTtsCfg(); });
    if (ttsVoiceInput) ttsVoiceInput.addEventListener('change', function () { ttsCfg.voice = ttsVoiceInput.value.trim(); saveTtsCfg(); });
    if (ttsPerPersonaChk) {
      ttsPerPersonaChk.addEventListener('change', function () {
        ttsCfg.perPersona = !!ttsPerPersonaChk.checked;
        saveTtsCfg();
      });
    }
    document.querySelectorAll('.lai-tts-preset').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ttsCfg.mode = 'local_api';
        ttsCfg.url = btn.getAttribute('data-url') || '';
        ttsCfg.model = btn.getAttribute('data-model') || '';
        ttsCfg.voice = btn.getAttribute('data-voice') || '';
        ttsCfg.perPersona = btn.getAttribute('data-per-persona') !== '0';
        saveTtsCfg();
        syncTtsUI();
      });
    });
    function triggerTtsTest() {
      if (ttsUrlInput && ttsUrlInput.value.trim()) ttsCfg.url = ttsUrlInput.value.trim();
      if (wingTtsUrlInput && document.activeElement === wingTtsUrlInput) ttsCfg.url = wingTtsUrlInput.value.trim();
      if (ttsModelInput) ttsCfg.model = ttsModelInput.value.trim();
      if (ttsVoiceInput) ttsCfg.voice = ttsVoiceInput.value.trim();
      if (wingTtsVoiceInput && document.activeElement === wingTtsVoiceInput) ttsCfg.voice = wingTtsVoiceInput.value.trim();
      saveTtsCfg();
      syncTtsUI();
      var testNames = { mascot: 'zezeze 向导娘', deepseek: 'DeepSeek 娘', claude: 'Claude 娘', gemini: 'Gemini 娘' };
      var who = testNames[cfg.persona] || 'zezeze 向导娘';
      speakAiText('你好呀，我是' + who + '，现在的音色听起来是不是清亮多了？');
    }
    if (ttsTestBtn) ttsTestBtn.addEventListener('click', triggerTtsTest);
    if (wingTtsTestBtn) wingTtsTestBtn.addEventListener('click', triggerTtsTest);
    document.querySelectorAll('[data-wing-tts-mode]').forEach(function (tab) {
      tab.addEventListener('click', function () {
        ttsCfg.mode = tab.getAttribute('data-wing-tts-mode') === 'local_api' ? 'local_api' : 'web';
        saveTtsCfg();
        syncTtsUI();
      });
    });
    if (wingTtsWebVoiceSel) {
      wingTtsWebVoiceSel.addEventListener('change', function () {
        ttsCfg.webVoice = wingTtsWebVoiceSel.value || '';
        if (ttsWebVoiceSel) ttsWebVoiceSel.value = ttsCfg.webVoice;
        saveTtsCfg();
      });
    }
    if (wingTtsUrlInput) {
      wingTtsUrlInput.addEventListener('change', function () {
        ttsCfg.url = wingTtsUrlInput.value.trim();
        saveTtsCfg();
        syncTtsUI();
      });
    }
    if (wingTtsVoiceInput) {
      wingTtsVoiceInput.addEventListener('change', function () {
        ttsCfg.voice = wingTtsVoiceInput.value.trim();
        saveTtsCfg();
        syncTtsUI();
      });
    }
    if (wingTtsPerPersonaChk) {
      wingTtsPerPersonaChk.addEventListener('change', function () {
        ttsCfg.perPersona = !!wingTtsPerPersonaChk.checked;
        saveTtsCfg();
        syncTtsUI();
      });
    }
    if (wingTtsAutoChk) {
      wingTtsAutoChk.addEventListener('change', function () {
        cfg.ttsAuto = !!wingTtsAutoChk.checked;
        saveCfg();
        if (ttsAutoChk) ttsAutoChk.checked = cfg.ttsAuto;
        if (qbTtsBtn) {
          qbTtsBtn.textContent = cfg.ttsAuto ? '🔊 朗读中' : '🔇 朗读';
          qbTtsBtn.classList.toggle('is-active', !!cfg.ttsAuto);
        }
        if (!cfg.ttsAuto) stopSpeaking();
      });
    }
    document.querySelectorAll('.lai-copy-cmd-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cmd = btn.getAttribute('data-cmd') || '';
        if (!cmd) return;
        var orig = btn.textContent;
        var done = function () {
          btn.textContent = '✅ 已复制';
          setTimeout(function () { btn.textContent = orig; }, 1500);
        };
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(cmd).then(done).catch(function () {});
        } else {
          try {
            var ta = document.createElement('textarea');
            ta.value = cmd;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            done();
          } catch (_) {}
        }
      });
    });
    if (ttsAutoChk) {
      ttsAutoChk.addEventListener('change', function () {
        cfg.ttsAuto = !!ttsAutoChk.checked;
        if (!cfg.ttsAuto) stopSpeaking();
        pushConfigToWorker();
      });
    }
    if (qbTtsBtn) {
      qbTtsBtn.addEventListener('click', function () {
        cfg.ttsAuto = !cfg.ttsAuto;
        if (!cfg.ttsAuto) stopSpeaking();
        pushConfigToWorker();
      });
    }

    function setPersona(p) {
      if (p !== 'mascot' && p !== 'deepseek' && p !== 'claude' && p !== 'gemini') p = 'mascot';
      cfg.persona = p;
      pushConfigToWorker();
      var pTitle = { mascot: '🎀 zezeze 向导娘', deepseek: '🐋 DeepSeek 娘', claude: '📜 Claude 娘', gemini: '✦ Gemini 娘' };
      if (liveTip && state === 'ready') liveTip.textContent = '🎭 已切换陪聊角色：' + (pTitle[p] || pTitle.mascot);
    }
    if (personaSel) personaSel.addEventListener('change', function () { setPersona(personaSel.value); });
    if (qbPersonaBtn && qbPersonaMenu) {
      qbPersonaBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var open = qbPersonaMenu.hidden;
        qbPersonaMenu.hidden = !open;
        qbPersonaBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      qbPersonaMenu.querySelectorAll('.lai-persona-opt').forEach(function (opt) {
        opt.addEventListener('click', function () {
          setPersona(opt.getAttribute('data-persona'));
          qbPersonaMenu.hidden = true;
          qbPersonaBtn.setAttribute('aria-expanded', 'false');
        });
      });
      document.addEventListener('click', function (ev) {
        if (!qbPersonaMenu.hidden && !qbPersonaMenu.contains(ev.target) && ev.target !== qbPersonaBtn) {
          qbPersonaMenu.hidden = true;
          qbPersonaBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    function loadVisitorMemories() {
      try {
        var arr = JSON.parse(localStorage.getItem(MEM_KEY) || '[]');
        return Array.isArray(arr) ? arr.filter(function (s) { return typeof s === 'string' && s.trim(); }).slice(0, 6) : [];
      } catch (e) { return []; }
    }
    function saveVisitorMemories(arr) {
      try { localStorage.setItem(MEM_KEY, JSON.stringify((arr || []).slice(0, 6))); } catch (e) {}
    }
    function renderVisitorMemories() {
      if (!memListEl) return;
      var list = loadVisitorMemories();
      if (!list.length) {
        memListEl.innerHTML = '<span class="lai-mem-empty">暂无长期记忆（聊天透露喜好会自动记录，也可手动添加）</span>';
        return;
      }
      memListEl.innerHTML = '';
      list.forEach(function (item, idx) {
        var chip = document.createElement('span');
        chip.className = 'lai-mem-chip';
        chip.textContent = item;
        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'lai-mem-del';
        del.textContent = '×';
        del.title = '删除此条记忆';
        del.addEventListener('click', function () {
          var next = loadVisitorMemories();
          next.splice(idx, 1);
          saveVisitorMemories(next);
          renderVisitorMemories();
        });
        chip.appendChild(del);
        memListEl.appendChild(chip);
      });
    }
    function addVisitorMemory(note, bubEl) {
      var clean = String(note || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 48);
      if (clean.length < 2) return false;
      var list = loadVisitorMemories().filter(function (x) { return x !== clean; });
      list.unshift(clean);
      saveVisitorMemories(list.slice(0, 6));
      renderVisitorMemories();
      if (bubEl && bubEl.parentNode) {
        var sender = bubEl.parentNode.querySelector('.chat-sender');
        if (sender && !sender.querySelector('.chat-mem-pill')) {
          var pill = document.createElement('span');
          pill.className = 'chat-mem-pill';
          pill.textContent = '🧠 已记住';
          pill.title = clean;
          sender.appendChild(pill);
        }
      }
      return true;
    }
    renderVisitorMemories();
    if (memAddBtn && memInputEl) {
      memAddBtn.addEventListener('click', function () {
        if (addVisitorMemory(memInputEl.value)) memInputEl.value = '';
      });
      memInputEl.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          if (addVisitorMemory(memInputEl.value)) memInputEl.value = '';
        }
      });
    }
    if (memClearBtn) {
      memClearBtn.addEventListener('click', function () {
        saveVisitorMemories([]);
        renderVisitorMemories();
      });
    }

    function getTimeContextLabel() {
      var d = new Date();
      var days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      var h = d.getHours();
      var slot = h < 5 ? '深夜' : (h < 9 ? '清晨' : (h < 12 ? '上午' : (h < 14 ? '中午' : (h < 18 ? '下午' : (h < 22 ? '晚上' : '夜深')))));
      var hh = (h < 10 ? '0' : '') + h;
      var mm = (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
      return days[d.getDay()] + ' ' + slot + ' ' + hh + ':' + mm;
    }

    function getVisitorMemoryPrompt(tier) {
      var list = loadVisitorMemories();
      if (!list.length) return '';
      var cap = tier === 'compact' ? 2 : (tier === 'standard' ? 4 : 6);
      return list.slice(0, cap).join('；');
    }

    function attachBubbleTtsBtn(bubEl, text) {
      if (!bubEl || !bubEl.parentNode || !text) return;
      var sender = bubEl.parentNode.querySelector('.chat-sender');
      if (!sender || sender.querySelector('.chat-tts-btn')) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chat-tts-btn';
      btn.textContent = '🔊';
      btn.title = '朗读这条回复';
      btn.addEventListener('click', function () { speakAiText(text); });
      sender.appendChild(btn);
    }

    var AI_JUMP_MAP = {
      gallery: { href: 'gallery.html', label: '🎴 直达抽卡大厅 →' },
      atlas: { href: 'posts/comfyui-gallery.html', label: '🖼 直达全息图鉴 →' },
      arena: { href: 'arena.html', label: '🏟 直达 AI 演武场 →' },
      works: { href: 'works.html', label: '🚀 直达自研作品 →' },
      story: { href: 'works.html#ze-reigns-sec', label: '📖 直达 AI 自由剧情工坊 →' },
      theater: { href: 'gallery.html#v18-theater', label: '🎬 直达动态放映厅 →' },
      blog: { href: 'blog.html', label: '📝 直达随笔与留言 →' },
      article: { href: 'posts/ai-circle.html', label: '⚔️ 读《AI 圈二游化》可玩长文 →' },
      savecode: { modal: 'savecode', label: '💾 打开跨设备存档码 →' },
      admin: { href: 'admin.html', label: '🔐 打开站长后台 →', ownerOnly: true }
    };
    var activeReqUserText = {};

    function renderAiJumpButton(dest, bubEl) {
      if (!dest || !bubEl) return false;
      var item = AI_JUMP_MAP[dest];
      if (!item) return false;
      if (item.ownerOnly && (typeof isOwnerMode !== 'function' || !isOwnerMode())) return false;
      if (bubEl.querySelector('.chat-act-link[data-jump="' + dest + '"]')) return true;
      var wrap = document.createElement('div');
      if (item.modal === 'savecode') {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chat-act-link';
        btn.setAttribute('data-jump', dest);
        btn.textContent = item.label;
        btn.addEventListener('click', function () {
          if (window.ZEZEZE_SAVECODE && typeof window.ZEZEZE_SAVECODE.openModal === 'function') {
            window.ZEZEZE_SAVECODE.openModal();
          }
        });
        wrap.appendChild(btn);
      } else {
        var a = document.createElement('a');
        a.className = 'chat-act-link';
        a.setAttribute('data-jump', dest);
        a.href = item.href;
        a.textContent = item.label;
        wrap.appendChild(a);
      }
      bubEl.appendChild(wrap);
      if (chatLogEl) chatLogEl.scrollTop = chatLogEl.scrollHeight;
      return true;
    }

    function inferFallbackJumpDest(userText) {
      var q = String(userText || '').trim().toLowerCase();
      if (!q) return '';
      var hasIntent = /(带我去|去哪|在哪|怎么进|怎么去|想去|想看|想玩|打开|直达|跳转|入口|前往|找一下|帮我开|给我.*链接|去逛)/.test(q);
      if (!hasIntent && q.length > 16) return '';
      if (/(存档码|导出存档|导入存档|跨设备同步|备份进度|zez)/.test(q)) return 'savecode';
      if (/(自由剧情|剧情工坊|文字冒险|互动冒险|跑团|王权)/.test(q)) return 'story';
      if (/(放映厅|动态卡|动态立绘|20帧|live2d)/.test(q)) return 'theater';
      if (/(全息图鉴|纯享画廊|看画|赏画|画作|插画|图鉴)/.test(q)) return 'atlas';
      if (/(抽卡|祈愿|十连|保底|卡池|画廊大厅)/.test(q)) return 'gallery';
      if (/(斗蛐蛐|演武场|arena|押注|对战)/.test(q)) return 'arena';
      if (/(ai圈二游|二游化|可玩长文|84.*词条)/.test(q)) return 'article';
      if (/(随笔|博客|留言|便签墙|投票|催更)/.test(q)) return 'blog';
      if (/(自研作品|作品展区|steam|devlog)/.test(q)) return 'works';
      if (/(站长后台|管理台|admin)/.test(q) && typeof isOwnerMode === 'function' && isOwnerMode()) return 'admin';
      return '';
    }

    function attachFallbackJumpIfNeeded(userText, bubEl, actionTag) {
      if (!bubEl || cfg.siteSync === false) return;
      if (actionTag && /^JUMP:/i.test(String(actionTag))) return;
      if (bubEl.querySelector('.chat-act-link')) return;
      var dest = inferFallbackJumpDest(userText);
      if (dest) renderAiJumpButton(dest, bubEl);
    }

    function executeAiActionTag(tag, bubEl) {
      if (!tag || !bubEl) return;
      var up = String(tag).toUpperCase();
      if (up === 'COCOA') {
        if (typeof spawnSpark === 'function') { spawnSpark('🍵'); setTimeout(function () { spawnSpark('✨'); }, 180); }
        if (typeof adjustMood === 'function') adjustMood(3, 1);
        bubEl.insertAdjacentHTML('beforeend', '<div class="chat-act-card"><span>🍵</span><span><strong>递来一杯暖呼呼的热可可</strong> · 心情 +3</span></div>');
      } else if (up === 'ART') {
        var arts = (window.ZEZEZE_DATA && Array.isArray(window.ZEZEZE_DATA.artworks)) ? window.ZEZEZE_DATA.artworks : [];
        if (arts.length) {
          var a = arts[Math.floor(Math.random() * arts.length)];
          bubEl.insertAdjacentHTML('beforeend',
            '<div class="chat-act-card">' +
              '<img class="chat-act-art-thumb" src="assets/media/gallery/' + esc(a.file) + '" alt="' + esc(a.title || '精选画作') + '">' +
              '<div class="chat-act-art-info"><strong>[' + esc(a.rarity || 'SR') + '] ' + esc(a.title || '精选画作') + '</strong><span>' + esc(a.styleTag || '星穹画廊馆藏') + '</span></div>' +
              '<a class="chat-act-link" style="margin-top:0" href="posts/comfyui-gallery.html">看图鉴 →</a>' +
            '</div>'
          );
        }
      } else if (up.indexOf('JUMP:') === 0) {
        renderAiJumpButton(up.slice(5).toLowerCase(), bubEl);
      }
      if (chatLogEl) chatLogEl.scrollTop = chatLogEl.scrollHeight;
    }

    function extractActionTagClient(text) {
      var m = String(text || '').match(/\[\s*ACT\s*:\s*([A-Z]+(?::[a-z]+)?)\s*\]/i);
      return m ? m[1].trim() : '';
    }
    function extractMemoryNoteClient(text) {
      var m = String(text || '').match(/\[\s*MEM\s*:\s*([^\]\r\n]{2,48})\s*\]/i);
      return m ? m[1].trim() : '';
    }

    function extractMoodDeltaClient(text) {
      var m = String(text || '').match(/\[\s*MOOD\s*:\s*([+-]?\d+)\s*\]/i);
      if (!m) return 0;
      var n = parseInt(m[1], 10);
      if (isNaN(n)) return 0;
      return Math.max(-6, Math.min(6, n));
    }

    function applyAiMoodDelta(delta, bubEl) {
      if (!delta || typeof adjustMood !== 'function') return;
      var curMood = Number((document.getElementById('mascot-mood-val') || {}).textContent);
      if (isNaN(curMood)) curMood = 68;
      var safeDelta = delta;
      // 安全底线：AI 单次回复绝不直接把心情扣到 0 触发 404 踢人
      if (safeDelta < 0 && curMood + safeDelta < 12) {
        safeDelta = Math.min(0, 12 - curMood);
      }
      if (!safeDelta) return;
      var affGain = safeDelta > 0 ? Math.max(1, Math.round(safeDelta / 2)) : 0;
      adjustMood(safeDelta, affGain);
      if (typeof spawnSpark === 'function') spawnSpark(safeDelta > 0 ? '💖' : '💢');
      if (bubEl && bubEl.parentNode) {
        var sender = bubEl.parentNode.querySelector('.chat-sender');
        if (sender && !sender.querySelector('.chat-mood-pill')) {
          var pill = document.createElement('span');
          pill.className = 'chat-mood-pill ' + (safeDelta > 0 ? 'up' : 'down');
          pill.textContent = (safeDelta > 0 ? '💖 心情 +' : '💢 心情 ') + safeDelta;
          sender.appendChild(pill);
        }
      }
    }

    function resolvePromptTierClient(modelId) {
      if (cfg.promptTier === 'compact' || cfg.promptTier === 'standard' || cfg.promptTier === 'rich') return cfg.promptTier;
      var id = String(modelId || '').toLowerCase();
      if (/(?:0\.5b|0\.6b|0\.8b|tiny|mini|smol|135m|360m|500m|600m)/.test(id)) return 'compact';
      if (/(?:7b|8b|9b|12b|14b|20b|24b|27b|32b|70b|72b|pro|max|plus|r1|v3)/.test(id)) return 'rich';
      return 'standard';
    }

    function buildSiteContextSnapshot(tier) {
      var parts = [];
      try {
        var mRaw = JSON.parse(localStorage.getItem('zezeze_mascot_v2') || 'null');
        if (mRaw && typeof mRaw === 'object') {
          var pCnt = Number(mRaw.pats || 0);
          var aCnt = Array.isArray(mRaw.achievements) ? mRaw.achievements.length : 0;
          var trips = Number(mRaw.angryTrips || 0);
          var line = '互动档案：累计摸头 ' + pCnt + ' 次，向导成就 ' + aCnt + ' 枚';
          if (trips > 0) line += '，曾进 404 冷静室 ' + trips + ' 次';
          parts.push(line);
        }
      } catch (e) {}
      try {
        if (window.ZEZEZE_ECONOMY && typeof window.ZEZEZE_ECONOMY.getTickets === 'function') {
          parts.push('当前祈愿券余额：' + window.ZEZEZE_ECONOMY.getTickets() + ' 张');
        }
      } catch (e) {}
      try {
        var st = JSON.parse(localStorage.getItem('zezeze_owner_status_cache') || 'null');
        if (st && st.label) {
          parts.push('站长当前在线状态：' + st.label + (st.note ? '（' + String(st.note).slice(0, 28) + '）' : ''));
        }
      } catch (e) {}
      try {
        var gs = JSON.parse(localStorage.getItem('zezeze_gacha_state_v1') || 'null');
        if (gs && typeof gs === 'object') {
          var pulls = Number(gs.totalPulls || gs.pulls || 0);
          var unlockedCnt = Array.isArray(gs.unlocked) ? gs.unlocked.length : (gs.unlocked && typeof gs.unlocked === 'object' ? Object.keys(gs.unlocked).length : 0);
          if (pulls > 0 || unlockedCnt > 0) {
            parts.push('抽卡大厅记录：已祈愿 ' + pulls + ' 抽，已点亮 ' + unlockedCnt + ' 幅图鉴画作');
          }
        }
      } catch (e) {}
      try {
        var gh = JSON.parse(localStorage.getItem('zezeze_gacha_history_v1') || 'null');
        if (Array.isArray(gh) && gh.length) {
          var latest = gh[0];
          if (latest && (latest.title || latest.name)) {
            parts.push('最近一抽抽到：' + (latest.rarity ? '[' + latest.rarity + '] ' : '') + (latest.title || latest.name));
          }
        }
      } catch (e) {}
      try {
        var cf = JSON.parse(localStorage.getItem('zezeze_cross_flags') || '{}') || {};
        if (cf.lastArenaResult && cf.lastArenaResult.outcome) {
          var ar = cf.lastArenaResult;
          var extra = (ar.winSide ? ar.winSide + '获胜' : '') + (ar.mvpName ? '，MVP 为 ' + ar.mvpName : '');
          if (ar.outcome === 'win') {
            parts.push('最近 AI 演武场：押注猜中赢返 +' + ar.payout + ' 张券' + (extra ? '（' + extra + '）' : ''));
          } else if (ar.outcome === 'lose') {
            parts.push('最近 AI 演武场：押注 ' + ar.stake + ' 张券毒奶翻车' + (extra ? '（' + extra + '）' : ''));
          } else if (ar.outcome === 'watch' && extra) {
            parts.push('最近 AI 演武场观战：' + extra);
          }
        }
        var badges = [];
        if (cf.goldenSkin) badges.push('已破案解锁向导娘限定金皮');
        if (cf.terminalHacker) badges.push('曾触发 ~ 极客终端彩蛋');
        if (Array.isArray(cf.evidence) && cf.evidence.length) badges.push('已收集侦探证物 ' + cf.evidence.length + ' 件');
        if (badges.length) parts.push('隐藏彩蛋：' + badges.join('，'));
      } catch (e) {}
      if (tier === 'compact') {
        // 0.5B-0.6B 精简模式：仅保留最核心 2 条（祈愿券 + 最近演武场/抽卡），防止撑爆小模型注意力
        return parts.slice(0, 2).join('；').slice(0, 72);
      }
      if (tier === 'standard') {
        return parts.slice(0, 4).join('；').slice(0, 150);
      }
      return parts.join('；');
    }

    function collectPreWakeTurns() {
      if (!chatLogEl) return [];
      var raw = [];
      var rows = chatLogEl.querySelectorAll('.chat-row');
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var isU = r.classList.contains('is-user');
        var isB = r.classList.contains('is-bot');
        if (!isU && !isB) continue;
        var tagEl = r.querySelector('.chat-ai-tag');
        var tagTxt = tagEl ? String(tagEl.textContent || '') : '';
        if (/静态模式|新对话/.test(tagTxt)) continue;
        var msgEl = r.querySelector('.chat-msg');
        if (msgEl && msgEl.classList.contains('is-err')) continue;
        var bub = r.querySelector('.chat-bubble');
        if (!bub) continue;
        var clone = bub.cloneNode(true);
        clone.querySelectorAll('.chat-cta-wrap, .chat-ach-toast').forEach(function (n) { n.remove(); });
        var txt = String(clone.textContent || '').replace(/\s+/g, ' ').trim();
        if (!txt || txt === '思考中…' || /^[⚠️❌✅🔌🧹🎭]/.test(txt)) continue;
        raw.push({ role: isU ? 'user' : 'assistant', content: txt.slice(0, 260) });
      }
      var clean = sanitizeClientTurns(raw);
      if (clean.length && clean[clean.length - 1].role === 'user') clean.pop();
      return clean.slice(-8);
    }

    function extractKbRequestClient(text) {
      var m = String(text || '').match(/\[\s*KB\s*:\s*([a-z_]+)\s*\]/i);
      return m ? m[1].trim().toLowerCase() : '';
    }
    function stripThinkClient(text) {
      return String(text || '')
        .replace(/<(?:think|thought)>[\s\S]*?<\/(?:think|thought)>/gi, '')
        .replace(/<(?:think|thought)>[\s\S]*$/gi, '')
        .replace(/<\|thought\|>[\s\S]*?(?:<\|\/thought\|>|$)/gi, '')
        .replace(/\[\s*(?:MOOD|ACT|MEM|KB)\s*:[^\]\n]*\]/gi, '')
        .replace(/\[\s*(?:M(?:O(?:O(?:D(?::[^\]]*)?)?)?|E(?:M(?::[^\]]*)?)?)?|A(?:C(?:T(?::[^\]]*)?)?)?|K(?:B(?::[^\]]*)?)?)?$/i, '')
        .trim();
    }

    function computeEndpointCtxStats(trimmed) {
      var maxMsgs = cfg.maxTurns * 2;
      var usedMsgs = endpointHistory.length;
      var usedTurns = Math.ceil(usedMsgs / 2);
      var joined = endpointHistory.map(function (m) { return m.content || ''; }).join('\n');
      var estTokens = usedMsgs ? Math.round(joined.length * 1.15) + usedMsgs * 8 + 120 : 0;
      var maxBudget = cfg.ctxBudget || 4096;
      var turnPct = Math.round((usedMsgs / Math.max(1, maxMsgs)) * 100);
      var tokPct = usedMsgs ? Math.round((estTokens / Math.max(1, maxBudget - cfg.maxNewTokens)) * 100) : 0;
      var pct = Math.min(100, Math.max(turnPct, tokPct));
      return {
        usedMsgs: usedMsgs,
        maxMsgs: maxMsgs,
        usedTurns: usedTurns,
        maxTurns: cfg.maxTurns,
        estTokens: estTokens,
        maxTokensBudget: maxBudget,
        pct: pct,
        isNearFull: pct >= 75 && pct < 100,
        isFull: pct >= 100 || !!trimmed,
        trimmed: !!trimmed
      };
    }

    function syncParamUI() {
      if (autoTempChk) autoTempChk.checked = !!cfg.autoTemp;
      if (siteSyncChk) siteSyncChk.checked = cfg.siteSync !== false;
      if (kbAutoChk) kbAutoChk.checked = cfg.kbAuto !== false;
      if (promptTierSel) promptTierSel.value = cfg.promptTier || 'auto';
      if (personaSel) personaSel.value = cfg.persona || 'mascot';
      var pLabels = { mascot: '🎀 向导娘 ▾', deepseek: '🐋 DeepSeek娘 ▾', claude: '📜 Claude娘 ▾', gemini: '✦ Gemini娘 ▾' };
      if (qbPersonaBtn) qbPersonaBtn.textContent = pLabels[cfg.persona || 'mascot'] || pLabels.mascot;
      if (qbPersonaMenu) {
        qbPersonaMenu.querySelectorAll('.lai-persona-opt').forEach(function (opt) {
          opt.classList.toggle('is-active', opt.getAttribute('data-persona') === (cfg.persona || 'mascot'));
        });
      }
      if (ttsAutoChk) ttsAutoChk.checked = !!cfg.ttsAuto; if (wingTtsAutoChk) wingTtsAutoChk.checked = !!cfg.ttsAuto;
      if (qbTtsBtn) {
        qbTtsBtn.classList.toggle('is-on', !!cfg.ttsAuto);
        qbTtsBtn.textContent = cfg.ttsAuto ? '🔊 朗读中' : '🔇 朗读';
      }
      if (tempSlider) tempSlider.value = String(cfg.temperature);
      if (tempValEl) tempValEl.textContent = cfg.autoTemp ? '随心情' : cfg.temperature.toFixed(2);
      if (ctxSlider) ctxSlider.value = String(Math.min(120, cfg.maxTurns));
      if (ctxNumInput) ctxNumInput.value = String(cfg.maxTurns);
      if (ctxValEl) ctxValEl.textContent = cfg.maxTurns + ' 轮';
      if (maxTokSlider) maxTokSlider.value = String(Math.min(2048, cfg.maxNewTokens));
      if (maxTokNumInput) maxTokNumInput.value = String(cfg.maxNewTokens);
      if (maxTokValEl) maxTokValEl.textContent = cfg.maxNewTokens + ' tok';
      if (budgetSlider) budgetSlider.value = String(Math.min(32768, cfg.ctxBudget || 4096));
      if (budgetNumInput) budgetNumInput.value = String(cfg.ctxBudget || 4096);
      if (topPSlider) topPSlider.value = String(cfg.topP);
      if (topPValEl) topPValEl.textContent = cfg.topP.toFixed(2);
      if (paramsMini) {
        paramsMini.textContent =
          '温度: ' + (cfg.autoTemp ? '随心情' : cfg.temperature.toFixed(2)) +
          ' · 上下文: ' + cfg.maxTurns + ' 轮 / ' + Math.round((cfg.ctxBudget || 4096) / 1024) + 'K · 长度: ' + cfg.maxNewTokens;
      }
    }

    function pushConfigToWorker() {
      saveCfg();
      syncParamUI();
      if (window._ZEZEZE_SYNC_WING_AI && state === 'ready') window._ZEZEZE_SYNC_WING_AI({ ready: true, tempLabel: cfg.autoTemp ? '随心情' : cfg.temperature.toFixed(2) });
      if (engineMode === 'browser' && worker && state === 'ready') {
        worker.postMessage({ type: 'update_config', config: Object.assign({}, cfg) });
      } else if (engineMode === 'endpoint' && state === 'ready') {
        var trimmed = false;
        if (endpointHistory.length > cfg.maxTurns * 2) {
          endpointHistory = sanitizeClientTurns(endpointHistory.slice(-(cfg.maxTurns * 2)));
          trimmed = true;
        }
        renderCtxStats(computeEndpointCtxStats(trimmed));
      }
    }

    function renderCtxStats(s) {
      if (!s) return;
      var pct = Math.max(0, Math.min(100, s.pct || 0));
      var labelTxt = '上下文记忆：' + s.usedTurns + ' / ' + s.maxTurns + ' 轮 · 约 ' + s.estTokens + ' / ' + s.maxTokensBudget + ' tok';
      if (ctxLabel) ctxLabel.textContent = labelTxt;
      if (ctxFill) ctxFill.style.width = pct + '%';
      if (ctxWrap) {
        ctxWrap.classList.toggle('is-warn', !!s.isNearFull && !s.isFull);
        ctxWrap.classList.toggle('is-full', !!s.isFull);
      }
      if (ctxState) {
        if (s.isFull) ctxState.textContent = s.trimmed ? '已满·已自动遗忘最早一轮' : '已达上限·建议开新对话';
        else if (s.isNearFull) ctxState.textContent = '快满了 (' + pct + '%)';
        else ctxState.textContent = pct === 0 ? '空白' : '充裕 (' + pct + '%)';
      }
      if (quickBar) {
        quickBar.classList.toggle('is-warn', !!s.isNearFull && !s.isFull);
        quickBar.classList.toggle('is-full', !!s.isFull);
      }
      if (qbCtx) {
        if (s.isFull) qbCtx.textContent = '⚠️ 记忆已满 ' + s.usedTurns + '/' + s.maxTurns + ' 轮（自动遗忘旧对话）';
        else if (s.isNearFull) qbCtx.textContent = '🟠 记忆快满 ' + s.usedTurns + '/' + s.maxTurns + ' 轮 (' + pct + '%)';
        else qbCtx.textContent = '🧠 记忆 ' + s.usedTurns + '/' + s.maxTurns + ' 轮 (' + pct + '%)';
      }
      if (window._ZEZEZE_SYNC_WING_AI) window._ZEZEZE_SYNC_WING_AI({ ready: state === 'ready', ctx: s, tempLabel: cfg.autoTemp ? '随心情' : cfg.temperature.toFixed(2) });
      if (s.trimmed && liveTip && Date.now() - lastTrimWarnAt > 8000) {
        lastTrimWarnAt = Date.now();
        liveTip.textContent = '⚠️ 上下文已满，已自动滑窗遗忘最早的对话（点「✨ 开新对话」可彻底清空）';
      }
    }

    syncParamUI();

    if (tempSlider) {
      tempSlider.addEventListener('input', function () {
        cfg.temperature = Number(tempSlider.value);
        cfg.autoTemp = false;
        pushConfigToWorker();
      });
    }
    if (autoTempChk) {
      autoTempChk.addEventListener('change', function () {
        cfg.autoTemp = !!autoTempChk.checked;
        pushConfigToWorker();
      });
    }
    if (siteSyncChk) {
      siteSyncChk.addEventListener('change', function () {
        cfg.siteSync = !!siteSyncChk.checked;
        pushConfigToWorker();
      });
    }
    if (kbAutoChk) {
      kbAutoChk.addEventListener('change', function () {
        cfg.kbAuto = !!kbAutoChk.checked;
        pushConfigToWorker();
      });
    }
    if (promptTierSel) {
      promptTierSel.addEventListener('change', function () {
        cfg.promptTier = promptTierSel.value || 'auto';
        pushConfigToWorker();
      });
    }
    if (ctxSlider) {
      ctxSlider.addEventListener('input', function () {
        cfg.maxTurns = Number(ctxSlider.value);
        pushConfigToWorker();
      });
    }
    if (maxTokSlider) {
      maxTokSlider.addEventListener('input', function () {
        cfg.maxNewTokens = Number(maxTokSlider.value);
        pushConfigToWorker();
      });
    }
    if (topPSlider) {
      topPSlider.addEventListener('input', function () {
        cfg.topP = Number(topPSlider.value);
        pushConfigToWorker();
      });
    }
    if (resetParamsBtn) {
      resetParamsBtn.addEventListener('click', function () {
        cfg = Object.assign({}, DEFAULT_CFG);
        pushConfigToWorker();
      });
    }
    if (ctxNumInput) {
      ctxNumInput.addEventListener('change', function () {
        var v = Math.round(Number(ctxNumInput.value) || 12);
        cfg.maxTurns = Math.max(1, Math.min(200, v));
        pushConfigToWorker();
      });
    }
    if (maxTokNumInput) {
      maxTokNumInput.addEventListener('change', function () {
        var v = Math.round(Number(maxTokNumInput.value) || 256);
        cfg.maxNewTokens = Math.max(32, Math.min(4096, v));
        pushConfigToWorker();
      });
    }
    if (budgetSlider) {
      budgetSlider.addEventListener('input', function () {
        cfg.ctxBudget = Math.max(512, Math.min(65536, Math.round(Number(budgetSlider.value) || 4096)));
        pushConfigToWorker();
      });
    }
    if (budgetNumInput) {
      budgetNumInput.addEventListener('change', function () {
        cfg.ctxBudget = Math.max(512, Math.min(65536, Math.round(Number(budgetNumInput.value) || 4096)));
        pushConfigToWorker();
      });
    }
    if (hwPresetsWrap) {
      hwPresetsWrap.querySelectorAll('.lai-hw-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          hwPresetsWrap.querySelectorAll('.lai-hw-btn').forEach(function (b) { b.classList.remove('is-active'); });
          btn.classList.add('is-active');
          cfg.maxTurns = Number(btn.getAttribute('data-turns')) || 12;
          cfg.maxNewTokens = Number(btn.getAttribute('data-maxtok')) || 256;
          cfg.ctxBudget = Number(btn.getAttribute('data-budget')) || 4096;
          pushConfigToWorker();
        });
      });
    }

    var activeReqId = '';
    var abortedReqs = {};
    var activeReqPayloads = {};
    function setGenBusy(busy) {
      if (stopGenBtn) stopGenBtn.hidden = !busy;
      if (sendBtnEl) sendBtnEl.hidden = !!busy;
    }
    if (stopGenBtn) {
      stopGenBtn.addEventListener('click', function () {
        clearGenWatchdogs();
        setGenBusy(false);
        if (engineMode === 'browser') {
          var curId = activeReqId;
          if (curId) {
            abortedReqs[curId] = true;
            var curBub = activeBubbles[curId];
            if (curBub) {
              if (curBub.dataset.started === '1') {
                if (curBub.textContent.indexOf('已手动停止') === -1) curBub.textContent += '（已手动停止）';
              } else {
                curBub.textContent = '（已手动停止生成）';
              }
            }
            delete activeBubbles[curId];
            delete activeReqUserText[curId];
            delete activeReqPayloads[curId];
            activeReqId = '';
          }
          if (worker && state === 'ready') {
            try { worker.postMessage({ type: 'abort', reqId: curId }); } catch (e) {}
          }
          if (liveTip) liveTip.textContent = '⏹ 已手动停止当前生成';
        } else if (engineMode === 'endpoint' && endpointAbortCtrl) {
          try { endpointAbortCtrl.abort(); } catch (e) {}
        }
      });
    }
    function setBadge(txt, ready) {
      if (!badge) return;
      badge.textContent = txt;
      badge.classList.toggle('is-ready', !!ready);
    }
    function showEnvAlert(htmlMsg, isErr) {
      if (!envAlertEl) return;
      if (!htmlMsg) {
        envAlertEl.hidden = true;
        envAlertEl.innerHTML = '';
        envAlertEl.classList.remove('is-err');
        return;
      }
      envAlertEl.innerHTML = htmlMsg;
      envAlertEl.classList.toggle('is-err', !!isErr);
      envAlertEl.hidden = false;
    }
    function runEnvCheck() {
      if (activeTab === 'endpoint') {
        showEnvAlert('', false);
        return;
      }
      if (location.protocol === 'file:') {
        setBadge('需 HTTP/上线运行', false);
        showEnvAlert('⚠️ 检测到你是直接双击本地 HTML 文件打开（file://），浏览器会拦截内置 ONNX 线程；可切换到上方「🦀 本机引擎 (Rust/Ollama)」或部署后使用。', true);
        if (startBtn) startBtn.disabled = true;
        return;
      }
      if (startBtn) startBtn.disabled = false;
      if (isMobile) {
        setBadge('移动端不建议', false);
        showEnvAlert('⚠️ 检测到当前为手机/平板设备：加载内置大模型容易发热或内存不足，建议在电脑端使用，或切换到「🦀 本机引擎 (Rust/Ollama)」。', false);
        return;
      }
      if (!navigator.gpu || typeof navigator.gpu.requestAdapter !== 'function') {
        hasWebGpuAdapter = false;
        renderModelGuide();
        setBadge('CPU 兼容模式', false);
        showEnvAlert('⚠️ 当前浏览器未开放 WebGPU 接口：点确认后将自动以 <strong>CPU (WASM) 兼容模式</strong>运行；如需高速大参数模型，推荐用新版 Chrome/Edge 开启图形加速，或切换到「🦀 本机引擎」直连 Rust/Ollama。', false);
        return;
      }
      Promise.resolve()
        .then(function () { return navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); })
        .then(function (ad) { return ad || navigator.gpu.requestAdapter(); })
        .then(function (adapter) {
        if (!adapter) {
          hasWebGpuAdapter = false;
          renderModelGuide();
          setBadge('WebGPU 被拦截 · 可用 CPU', false);
          showEnvAlert('⚠️ 浏览器未放行 WebGPU 显卡适配器（即使已开「图形加速」，Chrome/Edge 也可能因显卡驱动黑名单或 ANGLE 后端拦截 WebGPU）。<strong>两步修复：</strong>地址栏打开 <code>chrome://flags/#enable-unsafe-webgpu</code>（Edge 为 <code>edge://flags/#enable-unsafe-webgpu</code>）设为 Enabled 并重启浏览器；或直接点下方走 <strong>CPU (WASM) 模式</strong> / 切右侧「🦀 本机引擎」跑满独显。', false);
        } else {
          hasWebGpuAdapter = true;
          renderModelGuide();
          showEnvAlert('', false);
        }
      }).catch(function () {
        setBadge('无 GPU · 可用 CPU', false);
        showEnvAlert('⚠️ WebGPU 检测受限，点下方按钮将自动切换为 <strong>CPU (WASM) 兼容模式</strong>。', false);
      });
    }

    var cacheMgrEl = document.getElementById('local-ai-cache-mgr');
    var cacheListEl = document.getElementById('local-ai-cache-list');
    var clearAllBtn = document.getElementById('local-ai-clear-all-btn');
    var permClearChatBtn = document.getElementById('mascot-clear-chat-btn');
    var copyChatBtn = document.getElementById('mascot-copy-chat-btn');
    if (copyChatBtn) {
      copyChatBtn.addEventListener('click', function () {
        if (!chatLogEl) return;
        var rows = chatLogEl.querySelectorAll('.chat-row');
        var lines = [];
        rows.forEach(function (row) {
          var isUser = row.classList.contains('is-user');
          var senderEl = row.querySelector('.chat-sender');
          var bubEl = row.querySelector('.chat-bubble');
          var who = isUser ? '访客' : 'zezeze 向导娘';
          if (senderEl) {
            var rawSender = (senderEl.textContent || '').replace(/🔊/g, '').replace(/\s+/g, ' ').trim();
            if (rawSender) who = rawSender;
          }
          var txt = bubEl ? (bubEl.textContent || '').replace(/\s+\n/g, '\n').trim() : '';
          if (txt) lines.push('[' + who + '] ' + txt);
        });
        if (!lines.length) {
          copyChatBtn.textContent = '⚠️ 暂无对话';
          setTimeout(function () { copyChatBtn.textContent = '📋 复制对话'; }, 1500);
          return;
        }
        var fullText = lines.join('\n\n');
        var doneUi = function () {
          copyChatBtn.textContent = '✅ 已复制(' + lines.length + '条)';
          setTimeout(function () { copyChatBtn.textContent = '📋 复制对话'; }, 1800);
        };
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(fullText).then(doneUi).catch(function () {
            try {
              var ta = document.createElement('textarea');
              ta.value = fullText;
              ta.style.position = 'fixed';
              ta.style.opacity = '0';
              document.body.appendChild(ta);
              ta.select();
              document.execCommand('copy');
              document.body.removeChild(ta);
              doneUi();
            } catch (_) {}
          });
        } else {
          try {
            var ta2 = document.createElement('textarea');
            ta2.value = fullText;
            ta2.style.position = 'fixed';
            ta2.style.opacity = '0';
            document.body.appendChild(ta2);
            ta2.select();
            document.execCommand('copy');
            document.body.removeChild(ta2);
            doneUi();
          } catch (_) {}
        }
      });
    }
    var currentLoadedModelId = '';

    function extractRepoFromUrl(url) {
      var m = String(url || '').match(/https?:\/\/[^/]+\/([^/]+\/[^/]+)\/(?:resolve|raw)\//i);
      return m ? m[1] : '其他缓存文件';
    }

    function deleteSingleModelCache(repoId) {
      if (!window.caches || typeof window.caches.keys !== 'function') return;
      var unloadedActive = false;
      if (state === 'ready' && engineMode === 'browser' && currentLoadedModelId === repoId) {
        stopAndUnload();
        unloadedActive = true;
      }
      window.caches.keys().then(function (keys) {
        var targets = keys.filter(function (k) {
          return !k.startsWith('zezeze-') && /transformers|huggingface|onnx|webgpu|hf/i.test(k);
        });
        if (targets.indexOf('transformers-cache') === -1) targets.push('transformers-cache');
        return Promise.all(targets.map(function (k) {
          return window.caches.open(k).then(function (cache) {
            return cache.keys().then(function (reqs) {
              var dels = reqs.filter(function (req) {
                return extractRepoFromUrl(req.url) === repoId;
              }).map(function (req) { return cache.delete(req); });
              return Promise.all(dels);
            });
          }).catch(function () {});
        }));
      }).then(function () {
        refreshCacheStatus();
        var b = createStreamingBotBubble(true);
        if (b) b.textContent = '✅ 已单独卸载模型「' + repoId + '」的本地缓存（其他已缓存模型已保留）' + (unloadedActive ? '，已切回静态模式～' : '～');
      }).catch(function () { refreshCacheStatus(); });
    }

    function refreshCacheStatus() {
      if (!window.caches || typeof window.caches.keys !== 'function') return;
      window.caches.keys().then(function (allKeys) {
        var targets = allKeys.filter(function (k) {
          return !k.startsWith('zezeze-') && /transformers|huggingface|onnx|webgpu|hf/i.test(k);
        });
        if (!targets.length) {
          if (clearCacheBtn) clearCacheBtn.hidden = true;
          if (cacheMgrEl) cacheMgrEl.hidden = true;
          if (state === 'idle' && activeTab === 'browser' && startBtn && location.protocol !== 'file:') {
            startBtn.textContent = '🚀 确认下载并唤醒真 AI';
            if (!isMobile) setBadge('未下载 · 0 流量', false);
            if (window._ZEZEZE_SYNC_WING_CACHE) window._ZEZEZE_SYNC_WING_CACHE(false);
          }
          return;
        }
        var grouped = {};
        return Promise.all(targets.map(function (k) {
          return window.caches.open(k).then(function (cache) {
            return cache.keys().then(function (reqs) {
              return Promise.all(reqs.map(function (req) {
                var repo = extractRepoFromUrl(req.url);
                if (!grouped[repo]) grouped[repo] = { files: 0, bytes: 0 };
                grouped[repo].files += 1;
                return cache.match(req).then(function (resp) {
                  var cl = resp && resp.headers && Number(resp.headers.get('content-length'));
                  if (cl > 0) grouped[repo].bytes += cl;
                }).catch(function () {});
              }));
            });
          }).catch(function () {});
        })).then(function () {
          var repos = Object.keys(grouped);
          var hasFiles = repos.length > 0;
          if (clearCacheBtn) clearCacheBtn.hidden = !hasFiles;
          if (cacheMgrEl) cacheMgrEl.hidden = !hasFiles;
          if (cacheListEl) {
            cacheListEl.innerHTML = '';
            repos.forEach(function (repo) {
              var info = grouped[repo];
              var mbTxt = info.bytes > 0 ? (' · ' + (info.bytes / 1048576).toFixed(1) + ' MB') : '';
              var row = document.createElement('div');
              row.className = 'local-ai-cache-item';
              var nameSpan = document.createElement('span');
              nameSpan.className = 'local-ai-cache-name';
              nameSpan.title = repo;
              nameSpan.textContent = repo;
              var metaSpan = document.createElement('span');
              metaSpan.className = 'local-ai-cache-meta';
              metaSpan.textContent = '(' + info.files + ' 文件' + mbTxt + ')';
              nameSpan.appendChild(metaSpan);
              var delBtn = document.createElement('button');
              delBtn.type = 'button';
              delBtn.className = 'local-ai-act danger';
              delBtn.textContent = '🗑 仅删此模型';
              delBtn.addEventListener('click', function () { deleteSingleModelCache(repo); });
              row.appendChild(nameSpan);
              row.appendChild(delBtn);
              cacheListEl.appendChild(row);
            });
          }
          if (hasFiles && state === 'idle' && activeTab === 'browser' && startBtn && location.protocol !== 'file:') {
            startBtn.textContent = '⚡ 从本地缓存唤醒 / 切换模型';
            setBadge('已缓存 ' + repos.length + ' 个模型', true);
            if (window._ZEZEZE_SYNC_WING_CACHE) window._ZEZEZE_SYNC_WING_CACHE(true);
          } else if (!hasFiles && state === 'idle' && activeTab === 'browser' && startBtn && location.protocol !== 'file:') {
            startBtn.textContent = '🚀 确认下载并唤醒真 AI';
            if (!isMobile) setBadge('未下载 · 0 流量', false);
            if (window._ZEZEZE_SYNC_WING_CACHE) window._ZEZEZE_SYNC_WING_CACHE(false);
          }
        });
      }).catch(function () {});
    }

    if (clearAllBtn) clearAllBtn.addEventListener('click', clearLocalModelCache);
    if (permClearChatBtn) {
      permClearChatBtn.addEventListener('click', function () {
        if (state === 'ready') {
          startNewChat();
        } else {
          if (chatLogEl) chatLogEl.innerHTML = '';
          var b = createStreamingBotBubble(true, '🧹 已清屏');
          if (b) b.textContent = '✨ 对话记录已清空！当前是 0 流量静态模式，想聊点什么或去哪个板块都可以直接问我～';
        }
      });
    }

    function clearLocalModelCache() {
      stopAndUnload();
      panel.hidden = true;
      var finishClear = function () {
        setBadge('缓存已清空 · 0 流量', false);
        if (window._ZEZEZE_SYNC_WING_CACHE) window._ZEZEZE_SYNC_WING_CACHE(false);
        if (clearCacheBtn) clearCacheBtn.hidden = true;
        if (startBtn) startBtn.textContent = '🚀 确认下载并唤醒真 AI';
        var b = createStreamingBotBubble(true);
        if (b) b.textContent = '✅ 已彻底删除本机浏览器中的本地 AI 模型缓存！硬盘空间已释放，现已恢复 0 流量静态模式～';
      };
      if (window.caches && typeof window.caches.keys === 'function') {
        window.caches.keys().then(function (keys) {
          var targets = keys.filter(function (k) {
            return !k.startsWith('zezeze-') && /transformers|huggingface|onnx|webgpu|hf/i.test(k);
          });
          if (targets.indexOf('transformers-cache') === -1) targets.push('transformers-cache');
          return Promise.all(targets.map(function (k) { return window.caches.delete(k); }));
        }).then(finishClear).catch(finishClear);
      } else {
        finishClear();
      }
    }

    var genWatchdog = null;
    var genSlowTimer = null;
    function clearGenWatchdogs() {
      if (genWatchdog) { clearTimeout(genWatchdog); genWatchdog = null; }
      if (genSlowTimer) { clearTimeout(genSlowTimer); genSlowTimer = null; }
    }
    function armGenWatchdog(reqId) {
      clearGenWatchdogs();
      genSlowTimer = setTimeout(function () {
        var b = activeBubbles[reqId];
        if (b && b.dataset.started !== '1') {
          var cur = String(b.textContent || '思考中…');
          if (cur.indexOf('可随时中断') === -1) {
            b.textContent = cur + ' · 点上方 ⏹ 可随时中断';
          }
        }
      }, 8000);
      genWatchdog = setTimeout(function () {
        var b = activeBubbles[reqId];
        if (!b) return;
        try { if (worker) worker.postMessage({ type: 'abort' }); } catch (_) {}
        setGenBusy(false);
        b.textContent = '⏱️ 本机推理超过 60 秒无新输出（可能是 WebGPU 驱动卡顿或模型过大），已自动中止。建议点「✨ 新对话」重试、切换更轻的模型（如 Qwen2.5-0.5B），或改用「🦀 本机引擎」。';
        delete activeBubbles[reqId];
        delete activeReqUserText[reqId];
      }, 60000);
    }

    function createStreamingBotBubble(isStaticNotice, customTag) {
      if (!chatLogEl) return null;
      var row = document.createElement('div');
      row.className = 'chat-row is-bot';
      row.innerHTML =
        '<div class="chat-ava" aria-hidden="true"><img src="assets/brand/mascot-live.webp" alt="zezeze 向导娘"></div>' +
        '<div class="chat-msg is-bot">' +
          '<div class="chat-sender">zezeze 向导娘 <span class="chat-ai-tag">' + (customTag || (isStaticNotice ? '💤 静态模式' : '🧠 本地 AI')) + '</span></div>' +
          '<div class="chat-bubble">思考中…</div>' +
        '</div>';
      chatLogEl.appendChild(row);
      chatLogEl.scrollTop = chatLogEl.scrollHeight;
      return row.querySelector('.chat-bubble');
    }

    function startNewChat() {
      if (typeof stopSpeaking === 'function') stopSpeaking();
      clearGenWatchdogs();
      setGenBusy(false);
      activeBubbles = {};
      activeReqUserText = {};
      if (engineMode === 'browser' && worker && state === 'ready') {
        worker.postMessage({ type: 'reset' });
      } else if (engineMode === 'endpoint' && state === 'ready') {
        if (endpointAbortCtrl) { try { endpointAbortCtrl.abort(); } catch (e) {} }
        endpointHistory = (cfg.siteSync !== false) ? collectPreWakeTurns() : [];
        renderCtxStats(computeEndpointCtxStats(false));
      }
      if (chatLogEl) chatLogEl.innerHTML = '';
      var line = NEWCHAT_LINES[Math.floor(Math.random() * NEWCHAT_LINES.length)];
      var b = createStreamingBotBubble(false, '✨ 新对话');
      if (b) b.textContent = line;
      if (liveTip) liveTip.textContent = '✨ 已开启全新对话，本地上下文记忆已清零';
    }

    function stopAndUnload() {
      if (typeof stopSpeaking === 'function') stopSpeaking();
      if (loadWatchdog) { clearTimeout(loadWatchdog); loadWatchdog = null; }
      if (worker) {
        try { worker.postMessage({ type: 'unload' }); } catch (e) {}
        try { if (typeof worker.terminate === 'function') worker.terminate(); } catch (e) {}
        worker = null;
      }
      if (workerBlobUrl) {
        try { URL.revokeObjectURL(workerBlobUrl); } catch (e) {}
        workerBlobUrl = '';
      }
      if (endpointAbortCtrl) {
        try { endpointAbortCtrl.abort(); } catch (e) {}
        endpointAbortCtrl = null;
      }
      endpointHistory = [];
      currentLoadedModelId = '';
      state = 'idle';
      setGenBusy(false);
      activeBubbles = {};
      toggleBtn.classList.remove('is-ready');
      toggleBtn.textContent = '🧠 本地 AI';
      setBadge('未加载 · 0 流量', false);
      if (modeTabsWrap) modeTabsWrap.hidden = false;
      if (controls) controls.hidden = false;
      if (noticeBoxEl) noticeBoxEl.hidden = false;
      if (progWrap) progWrap.hidden = true;
      if (activeRow) activeRow.hidden = true;
      if (quickBar) quickBar.hidden = true;
      if (window._ZEZEZE_SYNC_WING_AI) window._ZEZEZE_SYNC_WING_AI({ ready: false });
      if (progFill) progFill.style.width = '0%';
      if (pctText) pctText.textContent = '0%';
    }

    toggleBtn.addEventListener('click', function () {
      panel.hidden = !panel.hidden;
      if (chatLogEl) requestAnimationFrame(function () { chatLogEl.scrollTop = chatLogEl.scrollHeight; });
      if (!panel.hidden) refreshCacheStatus();
      if (!panel.hidden && state === 'idle') {
        if (noticeBoxEl) noticeBoxEl.hidden = false;
        runEnvCheck();
      }
    });

    if (cancelBtn) cancelBtn.addEventListener('click', function () { panel.hidden = true; });
    if (cancelBtn2) cancelBtn2.addEventListener('click', function () { panel.hidden = true; });
    if (closePanelBtn) closePanelBtn.addEventListener('click', function () { panel.hidden = true; });
    if (qbNewChat) qbNewChat.addEventListener('click', startNewChat);
    if (newChatBtn) newChatBtn.addEventListener('click', startNewChat);
    if (qbParams) {
      qbParams.addEventListener('click', function () {
        panel.hidden = false;
        if (paramsBox) paramsBox.open = true;
        refreshCacheStatus();
      });
    }

    // ── 模式 A：浏览器内置 ONNX 模型加载 ──
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        if (state === 'loading' || state === 'ready') return;
        if (location.protocol === 'file:') return;

        var chosenModel = (modelSelect && modelSelect.value) ? modelSelect.value : 'onnx-community/Qwen3-1.7B-ONNX';
        if (chosenModel === '__custom__') {
          var customId = customRepoInput ? customRepoInput.value.trim() : '';
          if (!customId || customId.indexOf('/') === -1) {
            showEnvAlert('❌ 请先输入合法的 HuggingFace ONNX 仓库 ID（格式如 <code>onnx-community/Qwen3-1.7B-ONNX</code>）。', true);
            return;
          }
          chosenModel = customId;
          try { localStorage.setItem(CUSTOM_REPO_KEY, customId); } catch (e) {}
        }

        engineMode = 'browser';
        state = 'loading';
        if (modeTabsWrap) modeTabsWrap.hidden = true;
        if (controls) controls.hidden = true;
        if (progWrap) progWrap.hidden = false;
        if (activeRow) activeRow.hidden = true;
        setBadge('下载 / 编译中…', false);
        showEnvAlert('', false);
        if (noticeBoxEl) noticeBoxEl.hidden = true;
        if (descEl) descEl.hidden = true;
        if (statusText) statusText.textContent = '正在拉取本地推理线程脚本…';
        if (progFill) progFill.style.width = '4%';
        if (pctText) pctText.textContent = '4%';

        function fetchTextWithTimeout(url, ms) {
          var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
          var tid = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, ms) : null;
          return fetch(url, ctrl ? { signal: ctrl.signal, cache: 'force-cache' } : { cache: 'force-cache' })
            .then(function (r) {
              if (tid) clearTimeout(tid);
              if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 0));
              return r.text();
            }, function (err) {
              if (tid) clearTimeout(tid);
              throw err;
            });
        }

        function resolveWorkerCode() {
          var relUrl = 'assets/js/local-ai-worker.js?v=30.62';
          var mirrorUrl = 'https://zezeze-blog.pages.dev/assets/js/local-ai-worker.js?v=30.62';
          var cacheHit = (typeof caches !== 'undefined' && caches.match)
            ? caches.match(relUrl).then(function (r) { return r && r.ok ? r.text() : null; }).catch(function () { return null; })
            : Promise.resolve(null);
          return cacheHit.then(function (code) {
            if (code && code.indexOf('worker_booted') !== -1) return { code: code, source: '本地缓存' };
            return fetchTextWithTimeout(relUrl, 6000)
              .then(function (txt) { return { code: txt, source: '主站' }; })
              .catch(function () {
                if (state === 'loading' && statusText) statusText.textContent = '主站线程脚本响应较慢，正自动切换 Cloudflare 镜像…';
                return fetchTextWithTimeout(mirrorUrl, 8000)
                  .then(function (txt) { return { code: txt, source: 'Cloudflare 镜像' }; });
              });
          });
        }

        function attachAndStartWorker(w, srcLabel) {
          if (state !== 'loading') {
            try { w.terminate(); } catch (_) {}
            return;
          }
          worker = w;
          var workerBooted = false;
          if (statusText) statusText.textContent = '线程脚本已就绪（' + srcLabel + '），正在唤醒独立线程…';
          if (progFill) progFill.style.width = '6%';
          if (pctText) pctText.textContent = '6%';

          worker.addEventListener('error', function (ev) {
            var errMsg = (ev && ev.message) ? ev.message : '推理线程脚本加载异常（可能是 CDN 被拦截或缓存损坏）';
            stopAndUnload();
            setBadge('线程启动失败', false);
            showEnvAlert('❌ 本地 AI 线程异常：' + errMsg + '。请点 Ctrl+F5 强制刷新页面，或检查网络是否能访问 jsDelivr/UNPKG。', true);
          });
          worker.addEventListener('messageerror', function () {
            stopAndUnload();
            setBadge('通信异常', false);
            showEnvAlert('❌ 本地 AI 线程消息解析失败，请重试。', true);
          });
          if (loadWatchdog) clearTimeout(loadWatchdog);
          loadWatchdog = setTimeout(function () {
            if (state === 'loading') {
              stopAndUnload();
              setBadge('连接超时', false);
              showEnvAlert('⏱️ 推理线程唤醒超时（来源：' + srcLabel + '）。请按 Ctrl+F5 强刷后重试，或切到右侧「🦀 本机引擎」直连本机模型。', true);
            }
          }, 18000);

          worker.addEventListener('message', function (ev) {
            var d = ev.data || {};
            if (d.type === 'worker_booted') {
              if (workerBooted) return;
              workerBooted = true;
              if (workerBlobUrl) {
                try { URL.revokeObjectURL(workerBlobUrl); } catch (_) {}
                workerBlobUrl = '';
              }
              if (progFill) progFill.style.width = '8%';
              if (pctText) pctText.textContent = '8%';
              if (statusText) statusText.textContent = '推理线程已启动，正在连接引擎 CDN…';
              if (loadWatchdog) clearTimeout(loadWatchdog);
              loadWatchdog = setTimeout(function () {
                if (state === 'loading') {
                  stopAndUnload();
                  setBadge('引擎拉取超时', false);
                  showEnvAlert('⏱️ 拉取 Transformers.js 引擎超过 45 秒无响应（4 个 CDN 均被拦截或网络超时）。请检查代理/网络，或直接切到「🦀 本机引擎 (Rust/Ollama)」。', true);
                }
              }, 60000);
              return;
            }
          if (d.type === 'progress' || d.type === 'ready' || d.type === 'error') {
            if (loadWatchdog) { clearTimeout(loadWatchdog); loadWatchdog = null; }
          }
          if (d.type === 'status') {
            if (statusText) statusText.textContent = d.text || '';
          } else if (d.type === 'progress') {
            var p = Math.max(4, Math.min(99, d.pct || 0));
            if (progFill) progFill.style.width = p + '%';
            if (pctText) pctText.textContent = p + '%';
            if (statusText) statusText.textContent = '正在缓存 ' + (d.file || '模型权重') + '（' + d.loadedMB + ' / ' + d.totalMB + ' MB）';
          } else if (d.type === 'ready') {
            state = 'ready';
            currentLoadedModelId = d.model || chosenModel;
            try { localStorage.setItem('zezeze_last_browser_model', currentLoadedModelId); } catch (_) {}
            if (progFill) progFill.style.width = '100%';
            if (pctText) pctText.textContent = '100%';
            if (progWrap) progWrap.hidden = true;
            if (activeRow) activeRow.hidden = false;
            if (quickBar) quickBar.hidden = false;
            panel.hidden = true;
            var shortName = String(d.model || chosenModel).split('/').pop();
            var bLabel = (d.backendLabel || (d.backend === 'wasm' ? 'CPU (WASM)' : 'WebGPU')) + ' · ' + shortName;
            setBadge(bLabel, true);
            toggleBtn.classList.add('is-ready');
            toggleBtn.textContent = '🧠 真 AI 在线';
            if (liveTip) liveTip.textContent = '✅ ' + bLabel + ' 已就绪，现在可以直接自由聊天';
            if (window._ZEZEZE_SYNC_WING_AI) window._ZEZEZE_SYNC_WING_AI({ ready: true, backendLabel: bLabel, modelName: shortName, dtype: d.dtype, tempLabel: cfg.autoTemp ? '随心情' : cfg.temperature.toFixed(2) });
            var preTurns = (cfg.siteSync !== false) ? collectPreWakeTurns() : [];
            if (preTurns.length && worker) {
              worker.postMessage({ type: 'seed_history', turns: preTurns });
            }
            var wakeLine = AWAKEN_LINES[Math.floor(Math.random() * AWAKEN_LINES.length)] + (preTurns.length ? '（已衔接唤醒前的 ' + Math.floor(preTurns.length / 2) + ' 轮对话记忆～）' : '');
            var b = createStreamingBotBubble(false, '🧠 ' + shortName);
            if (b) b.textContent = wakeLine;
          } else if (d.type === 'ctx_stats') {
            renderCtxStats(d);
          } else if (d.type === 'kb_request') {
            if (abortedReqs[d.reqId]) return;
            var prevPayload = activeReqPayloads[d.reqId];
            var bubKb = activeBubbles[d.reqId];
            if (prevPayload && worker) {
              var topicObj = (window.ZEZEZE_SITE_KB && typeof window.ZEZEZE_SITE_KB.getTopic === 'function')
                ? window.ZEZEZE_SITE_KB.getTopic(d.topic, resolvePromptTierClient(currentLoadedModelId))
                : { label: d.topic, text: '' };
              if (bubKb && bubKb.dataset.started !== '1') {
                bubKb.textContent = '📚 正在主动查阅知识库：' + (topicObj.label || d.topic) + '…';
              }
              if (liveTip) liveTip.textContent = '📚 AI 自主调用知识库：[' + (topicObj.label || d.topic) + ']';
              armGenWatchdog(d.reqId);
              var nextPayload = Object.assign({}, prevPayload, {
                kbContext: topicObj.text || ('未找到主题 ' + d.topic + '，请直接基于已知信息简洁作答。'),
                kbDone: true
              });
              activeReqPayloads[d.reqId] = nextPayload;
              worker.postMessage(nextPayload);
            }
          } else if (d.type === 'gen_stage') {
            if (abortedReqs[d.reqId]) return;
            var bubSt = activeBubbles[d.reqId];
            if (bubSt && bubSt.dataset.started !== '1') {
              bubSt.textContent = d.text || '思考中…';
            }
            if (d.reqId) armGenWatchdog(d.reqId);
          } else if (d.type === 'thinking') {
            if (abortedReqs[d.reqId]) return;
            var bubTh = activeBubbles[d.reqId];
            if (bubTh && bubTh.dataset.started !== '1') {
              bubTh.textContent = '思考中…（本机推理进行中 · ' + (d.tokens || 1) + ' tok）';
            }
            if (d.reqId) armGenWatchdog(d.reqId);
          } else if (d.type === 'chunk') {
            if (abortedReqs[d.reqId]) return;
            if (d.reqId) armGenWatchdog(d.reqId);
            var bub = activeBubbles[d.reqId];
            if (bub) {
              if (bub.dataset.started !== '1') {
                bub.dataset.started = '1';
                bub.textContent = '';
              }
              bub.textContent += d.text;
              if (chatLogEl) chatLogEl.scrollTop = chatLogEl.scrollHeight;
            }
          } else if (d.type === 'done') {
            if (abortedReqs[d.reqId]) { delete abortedReqs[d.reqId]; delete activeReqPayloads[d.reqId]; return; }
            clearGenWatchdogs();
            setGenBusy(false);
            if (activeReqId === d.reqId) activeReqId = '';
            var bubDone = activeBubbles[d.reqId];
            if (bubDone && d.text) bubDone.textContent = d.text;
            if (cfg.siteSync !== false && typeof d.moodDelta === 'number' && d.moodDelta !== 0) {
              applyAiMoodDelta(d.moodDelta, bubDone);
            }
            if (cfg.siteSync !== false && d.actionTag) executeAiActionTag(d.actionTag, bubDone);
            attachFallbackJumpIfNeeded(activeReqUserText[d.reqId] || '', bubDone, d.actionTag);
            delete activeReqUserText[d.reqId];
            delete activeReqPayloads[d.reqId];
            if (cfg.siteSync !== false && d.memoryNote) addVisitorMemory(d.memoryNote, bubDone);
            if (d.text) {
              attachBubbleTtsBtn(bubDone, d.text);
              if (cfg.ttsAuto) speakAiText(d.text);
            }
            if (liveTip && d.tps) {
              liveTip.textContent = '✅ 本地生成完成（' + d.tps + ' tok/s · T=' + (d.effTemp || cfg.temperature) + '）';
            }
            if (window._ZEZEZE_SYNC_WING_AI && d.tps) window._ZEZEZE_SYNC_WING_AI({ ready: true, tps: d.tps, tempLabel: d.effTemp || (cfg.autoTemp ? '随心情' : cfg.temperature.toFixed(2)) });
            delete activeBubbles[d.reqId];
          } else if (d.type === 'gen_error') {
            if (abortedReqs[d.reqId]) { delete abortedReqs[d.reqId]; delete activeReqPayloads[d.reqId]; return; }
            clearGenWatchdogs();
            setGenBusy(false);
            if (activeReqId === d.reqId) activeReqId = '';
            var bubErr = activeBubbles[d.reqId];
            if (bubErr) bubErr.textContent = '⚠️ ' + (d.message || '本地推理异常，请重试或切回静态模式。');
            delete activeBubbles[d.reqId];
            delete activeReqPayloads[d.reqId];
          } else if (d.type === 'busy') {
            clearGenWatchdogs();
            setGenBusy(false);
            var bubBusy = (d.reqId && activeBubbles[d.reqId]) ? activeBubbles[d.reqId] : createStreamingBotBubble();
            if (bubBusy) bubBusy.textContent = '别急别急，上一轮本机推理刚在收尾，等 1 秒再发一次就好～';
            if (d.reqId) { delete activeBubbles[d.reqId]; delete activeReqUserText[d.reqId]; }
          } else if (d.type === 'reset_done') {
            if (liveTip) liveTip.textContent = '🧹 已清空本地对话上下文记忆（屏幕记录保留），可直接开启新话题';
          } else if (d.type === 'error') {
            stopAndUnload();
            setBadge('加载失败', false);
            showEnvAlert('❌ ' + (d.message || '加载失败') + '（如为网络超时或自定义仓库缺少 ONNX 权重，请切换国内镜像源或更换模型重试）。', true);
          }
        });

          worker.postMessage({
            type: 'load',
            modelId: chosenModel,
            mirror: !!(mirrorChk && mirrorChk.checked),
            config: Object.assign({}, cfg)
          });
        }

        // V30.62: 优先使用独立于单页的 SharedWorker 跨页共享后台进程（不支持时自动无感回退普通 Worker）
        function createSharedWorkerAdapter(swUrl) {
          var sw = new SharedWorker(swUrl, { type: 'module', name: 'zezeze-local-ai-engine' });
          var port = sw.port;
          port.start();
          return {
            _isShared: true,
            postMessage: function (m) { port.postMessage(m); },
            addEventListener: function (ev, fn) {
              if (ev === 'error') sw.addEventListener('error', fn);
              else port.addEventListener(ev, fn);
            },
            terminate: function () {
              try { port.postMessage({ type: 'unload' }); } catch (_) {}
              try { port.close(); } catch (_) {}
            }
          };
        }

        if (typeof SharedWorker === 'function' && /^https?:$/i.test(location.protocol)) {
          try {
            var swAdapter = createSharedWorkerAdapter('assets/js/local-ai-worker.js?v=30.62');
            attachAndStartWorker(swAdapter, '独立共享后台线程 (SharedWorker)');
            return;
          } catch (_) {}
        }

        resolveWorkerCode().then(function (res) {
          if (state !== 'loading') return;
          try {
            var blob = new Blob([res.code], { type: 'text/javascript' });
            workerBlobUrl = URL.createObjectURL(blob);
            var w = new Worker(workerBlobUrl, { type: 'module' });
            attachAndStartWorker(w, res.source);
          } catch (blobErr) {
            try {
              var wDirect = new Worker('assets/js/local-ai-worker.js?v=30.62', { type: 'module' });
              attachAndStartWorker(wDirect, '直连回退');
            } catch (err) {
              stopAndUnload();
              setBadge('启动失败', false);
              showEnvAlert('❌ 无法启动本地 AI 线程：' + (err && err.message ? err.message : String(err)), true);
            }
          }
        }).catch(function (fetchErr) {
          if (state !== 'loading') return;
          try {
            var wFallback = new Worker('assets/js/local-ai-worker.js?v=30.62', { type: 'module' });
            attachAndStartWorker(wFallback, '直连兜底');
          } catch (err) {
            stopAndUnload();
            setBadge('脚本拉取失败', false);
            showEnvAlert('❌ 无法获取推理线程脚本（主站与镜像均超时：' + (fetchErr && fetchErr.message ? fetchErr.message : '网络异常') + '）。请检查网络或切到「🦀 本机引擎」。', true);
          }
        });
      });
    }

    // ── 模式 B：本机引擎（普通访客严格仅限 localhost 免密；管理员模式支持本机会话级私密 API Key 直连） ──
    var OWNER_KEY_SESSION = 'zezeze_owner_api_key_session';
    var ownerKeyBox = document.getElementById('lai-owner-key-box');
    var ownerKeyInput = document.getElementById('lai-owner-api-key');
    var ownerKeyClearBtn = document.getElementById('lai-owner-key-clear');
    var ownerKeyToggleBtn = document.getElementById('lai-owner-key-toggle');
    var OWNER_ROLE_KEY = 'zezeze_owner_role_v1';
    var OWNER_MEMO_KEY = 'zezeze_owner_private_memo_v1';
    var ownerCopilotBox = document.getElementById('lai-owner-copilot-box');
    var ownerRoleSel = document.getElementById('lai-owner-role');
    var ownerMemoInput = document.getElementById('lai-owner-memo');
    var ownerMemoClearBtn = document.getElementById('lai-owner-memo-clear');

    function getOwnerCopilotState() {
      if (typeof isOwnerMode !== 'function' || !isOwnerMode()) return { role: '', memo: '' };
      var role = 'partner';
      var memo = '';
      try {
        role = (ownerRoleSel && ownerRoleSel.value) || localStorage.getItem(OWNER_ROLE_KEY) || 'partner';
        memo = (ownerMemoInput ? ownerMemoInput.value : (localStorage.getItem(OWNER_MEMO_KEY) || '')).trim();
      } catch (e) {}
      if (role !== 'partner' && role !== 'assistant' && role !== 'mascot') role = 'partner';
      return { role: role, memo: memo.slice(0, 400) };
    }
    function buildOwnerRolePrompt(role, pTier) {
      if (role === 'partner') {
        return pTier === 'compact'
          ? '【站长专属·毒舌创作搭档】对方是你的老板 zezeze：直接喊老板/站长，少客套，敢直接给干货建议、挑刺文案和一起脑暴，同时保留当前心情底色。'
          : '【站长专属模式·毒舌创作搭档】对方是你的老板/站长 zezeze：少说客套话，直接喊老板或站长；聊天时像熟络的独立创作搭档一样直给干货、敢对点子/文案/剧情挑刺并给替代方案，同时保留你当前心情档位的情绪底色。';
      }
      if (role === 'assistant') {
        return pTier === 'compact'
          ? '【站长专属·高效创作助理】对方是站长 zezeze：回答清晰有条理，优先帮整理灵感、随笔大纲、文案审校或站点企划，言简意赅。'
          : '【站长专属模式·高效创作助理】对方是站长 zezeze：优先以清晰、结构化、可直接落地的创作助理风格回复（如列要点、写大纲、审文案、拆企划），语气亲近利落不废话。';
      }
      return '';
    }

    function getOwnerSessionKey() {
      if (typeof isOwnerMode !== 'function' || !isOwnerMode()) return '';
      var fromInput = ownerKeyInput ? ownerKeyInput.value.trim() : '';
      if (fromInput) return fromInput;
      try { return (sessionStorage.getItem(OWNER_KEY_SESSION) || '').trim(); } catch (e) { return ''; }
    }
    function syncOwnerKeyBoxVis() {
      var ownerOn = (typeof isOwnerMode === 'function' && isOwnerMode());
      if (ownerKeyBox) { ownerKeyBox.hidden = !ownerOn; ownerKeyBox.style.display = ownerOn ? '' : 'none'; }
      if (ownerCopilotBox) { ownerCopilotBox.hidden = !ownerOn; ownerCopilotBox.style.display = ownerOn ? '' : 'none'; }
      if (ownerOn) {
        try {
          var savedRole = localStorage.getItem(OWNER_ROLE_KEY) || 'partner';
          if (ownerRoleSel && (savedRole === 'partner' || savedRole === 'assistant' || savedRole === 'mascot')) ownerRoleSel.value = savedRole;
          var savedMemo = localStorage.getItem(OWNER_MEMO_KEY) || '';
          if (ownerMemoInput && !ownerMemoInput.value && savedMemo) ownerMemoInput.value = savedMemo;
        } catch (e) {}
      }
      if (ownerOn && ownerKeyInput && !ownerKeyInput.value) {
        try {
          var sk = sessionStorage.getItem(OWNER_KEY_SESSION) || '';
          if (sk) ownerKeyInput.value = sk;
        } catch (e) {}
      }
      if (!ownerOn) {
        if (ownerKeyInput) ownerKeyInput.value = '';
        try { sessionStorage.removeItem(OWNER_KEY_SESSION); } catch (e) {}
      }
      if (apiHintEl) {
        apiHintEl.textContent = ownerOn
          ? '👑 管理员模式已解锁：可直连本机免密引擎，或在上方填入仅存于当前标签页内存的私密 API Key 直连目标接口（不经任何中转服务器、不写入源码或硬盘）。'
          : '纯本机免密直连：仅连接你电脑本机的 Rust 本地引擎、Ollama、LM Studio 或 llama.cpp（localhost / 127.0.0.1），无需也绝不索要任何 API Key，0 服务器消耗（本机服务需允许 CORS）。';
      }
    }
    if (ownerKeyInput) {
      ownerKeyInput.addEventListener('input', function () {
        if (typeof isOwnerMode !== 'function' || !isOwnerMode()) return;
        var v = ownerKeyInput.value.trim();
        try {
          if (v) sessionStorage.setItem(OWNER_KEY_SESSION, v);
          else sessionStorage.removeItem(OWNER_KEY_SESSION);
        } catch (e) {}
      });
    }
    if (ownerKeyClearBtn) {
      ownerKeyClearBtn.addEventListener('click', function () {
        if (ownerKeyInput) ownerKeyInput.value = '';
        try { sessionStorage.removeItem(OWNER_KEY_SESSION); } catch (e) {}
        if (apiHintEl) apiHintEl.textContent = '🧹 已立即从当前浏览器标签页内存中彻底抹除管理员 API Key。';
      });
    }
    if (ownerKeyToggleBtn && ownerKeyInput) {
      ownerKeyToggleBtn.addEventListener('click', function () {
        ownerKeyInput.type = (ownerKeyInput.type === 'password') ? 'text' : 'password';
      });
    }
    if (ownerRoleSel) {
      ownerRoleSel.addEventListener('change', function () {
        try { localStorage.setItem(OWNER_ROLE_KEY, ownerRoleSel.value || 'partner'); } catch (e) {}
      });
    }
    if (ownerMemoInput) {
      ownerMemoInput.addEventListener('input', function () {
        try { localStorage.setItem(OWNER_MEMO_KEY, (ownerMemoInput.value || '').slice(0, 400)); } catch (e) {}
      });
    }
    if (ownerMemoClearBtn) {
      ownerMemoClearBtn.addEventListener('click', function () {
        if (ownerMemoInput) ownerMemoInput.value = '';
        try { localStorage.removeItem(OWNER_MEMO_KEY); } catch (e) {}
      });
    }
    syncOwnerKeyBoxVis();
    (function hookOwnerRefresh() {
      var prevRefresh = window._zezezeRefreshOwner;
      window._zezezeRefreshOwner = function (announce) {
        if (typeof prevRefresh === 'function') prevRefresh(announce);
        syncOwnerKeyBoxVis();
      };
    })();

    function isLocalEngineUrl(rawUrl) {
      var base = normalizeEndpointBase(rawUrl);
      if (/^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?(\/|$)/i.test(base)) return true;
      // 仅管理员模式下允许浏览器直连 HTTPS 接口（零中转、不经过网站服务器）
      if (typeof isOwnerMode === 'function' && isOwnerMode() && /^https:\/\/[^/\s]+/i.test(base)) return true;
      return false;
    }
    function buildEndpointHeaders() {
      var h = { 'Content-Type': 'application/json' };
      var k = getOwnerSessionKey();
      if (k) h['Authorization'] = 'Bearer ' + k;
      return h;
    }

    if (apiProbeBtn) {
      apiProbeBtn.addEventListener('click', function () {
        saveApiCfg();
        var base = normalizeEndpointBase(apiCfg.baseUrl);
        if (!base || !isLocalEngineUrl(base)) {
          showEnvAlert('🔒 出于安全考虑，本机引擎仅允许连接 <code>localhost</code> / <code>127.0.0.1</code> 本机免密服务（无需任何 API Key）。', true);
          return;
        }
        showEnvAlert('', false);
        apiProbeBtn.disabled = true;
        apiProbeBtn.textContent = '探测中…';
        fetch(buildModelsUrl(base), { method: 'GET', headers: buildEndpointHeaders() })
          .then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
          })
          .then(function (data) {
            var list = (data && Array.isArray(data.data)) ? data.data : (Array.isArray(data && data.models) ? data.models : []);
            var ids = list.map(function (it) { return it && (it.id || it.name || it.model); }).filter(Boolean);
            if (ids.length) {
              if (apiModelInput && (!apiModelInput.value.trim() || apiModelInput.value.trim() === 'local-model' || ids.indexOf(apiModelInput.value.trim()) === -1)) apiModelInput.value = ids[0];
              saveApiCfg();
              if (apiHintEl) apiHintEl.textContent = '✅ 已探测到 ' + ids.length + ' 个可用模型：' + ids.slice(0, 4).join('、') + (ids.length > 4 ? '…' : '');
            } else if (apiHintEl) {
              apiHintEl.textContent = '✅ 接口已连通，但未返回模型列表，请手动填写模型名称。';
            }
          })
          .catch(function (err) {
            showEnvAlert('⚠️ 探测 <code>/models</code> 失败：' + (err && err.message ? err.message : String(err)) + '（请确认本机引擎已启动且开启了 CORS，例如 Ollama 设置 <code>OLLAMA_ORIGINS=*</code>）。', true);
          })
          .finally(function () {
            apiProbeBtn.disabled = false;
            apiProbeBtn.textContent = '🔍 探测';
          });
      });
    }

    if (apiConnectBtn) {
      apiConnectBtn.addEventListener('click', function () {
        saveApiCfg();
        var base = normalizeEndpointBase(apiCfg.baseUrl);
        if (!base || !isLocalEngineUrl(base)) {
          showEnvAlert('🔒 出于安全考虑，仅允许连接你电脑本机的 <code>localhost</code> / <code>127.0.0.1</code> 免密引擎（不支持填写云端 Key 或公网接口）。', true);
          return;
        }
        var modelName = apiCfg.model || 'local-model';
        engineMode = 'endpoint';
        state = 'ready';
        endpointHistory = [];
        showEnvAlert('', false);
        if (modeTabsWrap) modeTabsWrap.hidden = true;
        if (controls) controls.hidden = true;
        if (noticeBoxEl) noticeBoxEl.hidden = true;
        if (progWrap) progWrap.hidden = true;
        if (activeRow) activeRow.hidden = false;
        if (quickBar) quickBar.hidden = false;
        panel.hidden = true;
        var isLocalHost = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])/i.test(base);
        var bLabel = '🦀 本机引擎 · ' + modelName;
        setBadge(bLabel, true);
        toggleBtn.classList.add('is-ready');
        toggleBtn.textContent = '🦀 本机引擎在线';
        if (liveTip) liveTip.textContent = '✅ 已直连 ' + base + '（模型：' + modelName + '）';
        if (window._ZEZEZE_SYNC_WING_AI) window._ZEZEZE_SYNC_WING_AI({ ready: true, backendLabel: bLabel, modelName: modelName, dtype: '本机接口', tempLabel: cfg.autoTemp ? '随心情' : cfg.temperature.toFixed(2) });
        renderCtxStats(computeEndpointCtxStats(false));
        var b = createStreamingBotBubble(false, '🦀 本机引擎');
        if (b) b.textContent = '🔌 已直连 ' + modelName + '！现在可以直接用你的本机引擎自由聊天啦（0 站长服务器消耗）' + (endpointHistory.length ? '，并已衔接刚才的 ' + Math.floor(endpointHistory.length / 2) + ' 轮对话记忆～' : '～');
      });
    }

    // ── V30.62: 全站知识库检索委托给独立模块 assets/js/home-kb.js ──
    function retrieveSiteKnowledge(userText, pTier) {
      if (cfg.kbAuto === false) return { text: '', used: [] };
      if (window.ZEZEZE_SITE_KB && typeof window.ZEZEZE_SITE_KB.retrieve === 'function') {
        return window.ZEZEZE_SITE_KB.retrieve(userText, pTier);
      }
      return { text: '', used: [] };
    }

    function askEndpoint(text, tier, moodNum, aff, isOwner, kbOverride) {
      var id = 'req_' + (++reqSeq);
      var tierNames = { sweet: '甜妹贴贴', normal: '元气向导', tsundere: '傲娇毒舌', angry: '红温炸毛' };
      var MOOD_STYLE = {
        sweet: { temp: 0.62, prompt: '当前心情 ' + moodNum + '/100（甜妹贴贴，好感 ' + aff + '）：语气亲切温柔、开心自然，但回答网站与常识问题必须清晰准确。' },
        normal: { temp: 0.55, prompt: '当前心情 ' + moodNum + '/100（元气向导，好感 ' + aff + '）：语气活泼大方、像朋友聊天，回答简洁准确。' },
        tsundere: { temp: 0.62, prompt: '当前心情 ' + moodNum + '/100（傲娇，好感 ' + aff + '）：嘴上略带小傲娇吐槽，但必须认真把正事和常识答准确，不能拒绝回答或攻击对方。' },
        angry: { temp: 0.65, prompt: '当前心情 ' + moodNum + '/100（气鼓鼓，好感 ' + aff + '）：带点委屈或炸毛并可提醒对方点头像摸摸头哄你，但仍要把问题简短答清楚，不骂人。' }
      };
      var mCfg = MOOD_STYLE[tier] || MOOD_STYLE.normal;
      var effTemp = cfg.autoTemp ? mCfg.temp : cfg.temperature;
      var pTier = resolvePromptTierClient(apiCfg.model || 'local-model');
      var epPersonas = {
        mascot: '',
        deepseek: '【客串角色：DeepSeek 娘】你现在以演武场客串角色「DeepSeek 娘」身份聊天：极客推理控、思路锐利带一点硬核代码梗与小得意，但依然友好直率、回答准确。',
        claude: '【客串角色：Claude 娘】你现在以演武场客串角色「Claude 娘」身份聊天：温柔细腻、条理清晰、略带文艺书卷气，擅长共情与娓娓道来。',
        gemini: '【客串角色：Gemini 娘】你现在以演武场客串角色「Gemini 娘」身份聊天：元气星辰感、脑洞活跃、思维跳跃却清晰，喜欢用轻快比喻陪对方聊天。'
      };
      var epPersonaLine = epPersonas[cfg.persona || 'mascot'] || '';
      var epTimeLine = '【当前本地时段】' + getTimeContextLabel();
      var epMemStr = getVisitorMemoryPrompt(pTier);
      var epMemLine = epMemStr ? ('【你记得关于这位访客的事】' + epMemStr) : '';
      var customAddonEp = (window.ZEZEZE_DATA && window.ZEZEZE_DATA.siteConfig && window.ZEZEZE_DATA.siteConfig.localAiConfig && window.ZEZEZE_DATA.siteConfig.localAiConfig.customSystemAddon) || '';
      var siteSnapEp = (cfg.siteSync !== false) ? buildSiteContextSnapshot(pTier) : '';
      var kbCatalogStr = (cfg.kbAuto !== false && window.ZEZEZE_SITE_KB && typeof window.ZEZEZE_SITE_KB.listCatalog === 'function')
        ? window.ZEZEZE_SITE_KB.listCatalog() : '';
      var kbResEp = kbOverride ? { text: kbOverride.text || '', used: kbOverride.label ? [kbOverride.label] : [] } : { text: '', used: [] };
      var ownerCopilotEp = isOwner ? getOwnerCopilotState() : { role: '', memo: '' };
      var ownerRoleLineEp = isOwner ? buildOwnerRolePrompt(ownerCopilotEp.role, pTier) : '';
      var ownerMemoCap = pTier === 'compact' ? 80 : (pTier === 'standard' ? 200 : 400);
      var ownerMemoLineEp = (isOwner && ownerCopilotEp.memo) ? ('【站长私人备忘（仅对站长生效）】' + ownerCopilotEp.memo.slice(0, ownerMemoCap)) : '';
      var sysPrompt = (pTier === 'compact' ? [
        '你是「zezeze 向导娘」，个人创作基地 zezeze.bbroot.com（站长：zezeze）的看板娘。画作称「精选画作/全息图鉴」，不说“原创”，不编造身世。',
        '板块：首页(互动/本地AI)、抽卡大厅(gallery.html免费抽卡)、全息图鉴(posts/comfyui-gallery.html)、AI演武场(arena.html)、随笔(blog.html)、作品(works.html)。',
        '规范：只用简体中文，闲聊1-2句，常识题直接答准，不确定就说不确定，严禁客服套话和自问自答。',
        epPersonaLine,
        epTimeLine,
        epMemLine,
        customAddonEp ? ('【站长补充】' + customAddonEp.slice(0, 80)) : '',
        siteSnapEp ? ('【站内近况】' + siteSnapEp) : '',
        kbResEp.text ? ('【按需检索到的站内知识】' + kbResEp.text) : '',
        ownerRoleLineEp,
        ownerMemoLineEp,
        (isOwner ? '对方是站长 zezeze。' : '对方是来逛小站的访客。') + '心情' + moodNum + '/100(' + tier + ')，好感' + aff + '。',
        (cfg.siteSync !== false ? '回复末尾附隐藏标签：[MOOD:+3](友善/夸奖)、[MOOD:-3](挑衅/吐槽)或[MOOD:0](中性)，正文不提。' : '')
      ] : [
        '【身份与边界】',
        '- 你是「zezeze 向导娘」（绝不拼错名字），是个人创作基地 zezeze.bbroot.com（站长：zezeze）的看板娘向导。',
        '- 你不是画师本人，严禁编造自己或站长的居住城市、年龄、学历或虚假身世。',
        '- 提到画廊画作时一律称「精选画作 / 馆藏画作 / 全息图鉴」，不要称作“原创”。',
        '【网站真实板块】',
        '- 首页：向导娘互动、摸头调心情、切换本地真 AI 或本机引擎。',
        '- 抽卡大厅（gallery.html）：免费星轨祈愿抽卡（新访客赠 15 抽、10 抽保底 SP/SSR，无任何充值付费）。',
        '- 全息图鉴（posts/comfyui-gallery.html）：星穹画廊精选画作收藏；AI 演武场（arena.html）：AI 娘电子斗蛐蛐与遗物押注。',
        '- 随笔与留言（blog.html）：站长随笔与留言板；自研作品（works.html）：小工具与作品展示。',
        '【回答规范（心情 / 网站 / 常识）】',
        '- 只用简体中文，日常闲聊 1-3 句，常识/技术问题优先给出客观准确的解答，不确定的事直接说“不确定/未收录”。',
        '- 对方聊心情/疲惫/日常吐槽时，先像朋友一样自然共情接梗，绝不每句硬推画廊或演武场；严禁客服套话与自问自答。',
        epPersonaLine,
        epTimeLine,
        epMemLine,
        customAddonEp ? ('【站长补充设定】' + customAddonEp) : '',
        siteSnapEp ? ('【当前站内实时状态与近期事件（自然衔接，勿生硬复读）】' + siteSnapEp) : '',
        kbResEp.text ? ('【你主动查阅到的站内资料（请据此自然作答，勿再输出 [KB:...]）】\n' + kbResEp.text) : (cfg.kbAuto !== false && !kbOverride && kbCatalogStr ? ('【自主查库能力】仅当对方问到本站具体数据/规则且你不确定时，才只输出 [KB:主题ID]（目录：' + kbCatalogStr + '），系统会自动把该条资料交给你再作答；普通闲聊或常识题请直接回答，不要调用。') : ''),
        ownerRoleLineEp,
        ownerMemoLineEp,
        (isOwner ? '当前对话对象是站长 zezeze。' : '当前对话对象是来逛小站的访客。') + mCfg.prompt,
        (cfg.siteSync !== false ? '【末尾隐藏指令（正文严禁提及）】1) 必附 [MOOD:+2..+5] / [MOOD:-2..-5] / [MOOD:0]；2) 可选动作：递热可可安慰 [ACT:COCOA]、展示随机精选画作 [ACT:ART]、直达传送 [ACT:JUMP:gallery|atlas|arena|works|story|theater|blog|article|savecode]；3) 若对方透露称呼/长期喜好可附 [MEM:10字内事实]。' : '')
      ]).filter(Boolean).join('\n');

      var prior = sanitizeClientTurns(endpointHistory.slice(-(cfg.maxTurns * 2)));
      if (prior.length && prior[prior.length - 1].role === 'user') prior.pop();
      var anchors = prior.length === 0 ? (pTier === 'compact' ? [
        { role: 'user', content: '你好' },
        { role: 'assistant', content: '你好呀！我是 zezeze 向导娘～欢迎来个人创作基地，想先去抽卡大厅试手气，还是去全息图鉴逛逛精选画作呀？' }
      ] : [
        { role: 'user', content: '你好' },
        { role: 'assistant', content: '你好呀！我是 zezeze 向导娘～欢迎来个人创作基地，想先去抽卡大厅试手气，还是去全息图鉴逛逛精选画作呀？' },
        { role: 'user', content: '地球绕太阳公转一圈大概多久？' },
        { role: 'assistant', content: '大约 365.25 天，也就是一个回归年，所以每四年会多出一个 2 月 29 日（闰年）来补齐这个小数差～' }
      ]) : [];
      var messages = [{ role: 'system', content: sysPrompt }].concat(anchors, prior, [{ role: 'user', content: text }]);

      var isLocalHost = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])/i.test(normalizeEndpointBase(apiCfg.baseUrl));
      setGenBusy(true);
      var epPNames = { mascot: '本机引擎 · ' + (tierNames[tier] || '元气向导'), deepseek: '🐋 DeepSeek娘 · 本机引擎', claude: '📜 Claude娘 · 本机引擎', gemini: '✦ Gemini娘 · 本机引擎' };
      var bub = (kbOverride && kbOverride.bub) ? kbOverride.bub : createStreamingBotBubble(false, '🦀 ' + (epPNames[cfg.persona || 'mascot'] || epPNames.mascot));
      endpointAbortCtrl = new AbortController();
      var t0 = performance.now();
      var rawReply = '';
      var chunkCount = 0;

      var epUrl = buildChatCompletionsUrl(apiCfg.baseUrl);
      var epModel = apiCfg.model || 'local-model';
      var isReasEp = /(?:^|\/|[-_])(o1|o3|o4-mini|gpt-5|deepseek-r1|qwq)/i.test(epModel);
      function buildEpBody(minimal) {
        var msgsOut = minimal
          ? messages.map(function (m, idx) {
              if (idx === 0 && m.role === 'system') return { role: 'user', content: '[设定] ' + m.content };
              return m;
            })
          : messages;
        var b = { model: epModel, messages: msgsOut, stream: !minimal };
        if (isReasEp || minimal) {
          b.max_completion_tokens = cfg.maxNewTokens;
        } else {
          b.temperature = Number(effTemp.toFixed(2));
          b.top_p = cfg.topP;
          b.frequency_penalty = 0.45;
          b.presence_penalty = 0.35;
          b.max_tokens = cfg.maxNewTokens;
        }
        return JSON.stringify(b);
      }
      function sendEp(minimal) {
        return fetch(epUrl, {
          method: 'POST',
          headers: buildEndpointHeaders(),
          signal: endpointAbortCtrl.signal,
          body: buildEpBody(minimal)
        }).then(function (res) {
          if (!res.ok && res.status === 400 && !minimal) return sendEp(true);
          return res;
        });
      }
      sendEp(false).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + (res.statusText || ''));
        var ct = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.body || ct.indexOf('application/json') !== -1) {
          return res.json().then(function (data) {
            var txt = (window.ZEZEZE_AI_COMPAT && window.ZEZEZE_AI_COMPAT.extractModelText(data)) || (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || (data && data.message && data.message.content);
            rawReply = String(txt || '');
            chunkCount = Math.max(1, Math.round(rawReply.length / 2));
          });
        }
        var reader = res.body.getReader();
        var decoder = new TextDecoder('utf-8');
        var buf = '';
        function pump() {
          return reader.read().then(function (step) {
            if (step.done) return;
            buf += decoder.decode(step.value, { stream: true });
            var lines = buf.split('\n');
            buf = lines.pop() || '';
            for (var i = 0; i < lines.length; i++) {
              var line = lines[i].trim();
              if (!line) continue;
              var payload = line.indexOf('data:') === 0 ? line.slice(5).trim() : (line[0] === '{' ? line : '');
              if (!payload) continue;
              if (payload === '[DONE]') continue;
              try {
                var obj = JSON.parse(payload);
                var delta = (obj && obj.choices && obj.choices[0] && obj.choices[0].delta && obj.choices[0].delta.content) || (obj && obj.message && obj.message.content);
                if (typeof delta === 'string' && delta) {
                  chunkCount += 1;
                  rawReply += delta;
                  var vis = stripThinkClient(rawReply);
                  if (bub && vis) {
                    bub.textContent = vis;
                    if (chatLogEl) chatLogEl.scrollTop = chatLogEl.scrollHeight;
                  }
                }
              } catch (_) {}
            }
            return pump();
          });
        }
        return pump();
      }).then(function () {
        var epKbReq = (cfg.kbAuto !== false && !kbOverride) ? extractKbRequestClient(rawReply) : '';
        if (epKbReq && window.ZEZEZE_SITE_KB && typeof window.ZEZEZE_SITE_KB.getTopic === 'function') {
          var topicObj = window.ZEZEZE_SITE_KB.getTopic(epKbReq, pTier);
          if (bub) bub.textContent = '📚 正在主动查阅知识库：' + (topicObj.label || epKbReq) + '…';
          if (liveTip) liveTip.textContent = '📚 AI 自主调用知识库：[' + (topicObj.label || epKbReq) + ']';
          askEndpoint(text, tier, moodNum, aff, isOwner, {
            text: topicObj.text || ('未找到主题 ' + epKbReq + '，请直接作答。'),
            label: topicObj.label || epKbReq,
            bub: bub
          });
          return;
        }
        var epMoodDelta = (cfg.siteSync !== false) ? extractMoodDeltaClient(rawReply) : 0;
        var epActTag = (cfg.siteSync !== false) ? extractActionTagClient(rawReply) : '';
        var epMemNote = (cfg.siteSync !== false) ? extractMemoryNoteClient(rawReply) : '';
        var clean = stripThinkClient(rawReply) || '（本机引擎未返回正文）';
        if (bub) bub.textContent = clean;
        if (epMoodDelta) applyAiMoodDelta(epMoodDelta, bub);
        if (epActTag) executeAiActionTag(epActTag, bub);
        attachFallbackJumpIfNeeded(text, bub, epActTag);
        if (epMemNote) addVisitorMemory(epMemNote, bub);
        attachBubbleTtsBtn(bub, clean);
        if (cfg.ttsAuto) speakAiText(clean);
        endpointHistory.push({ role: 'user', content: text });
        endpointHistory.push({ role: 'assistant', content: clean });
        var trimmed = false;
        if (endpointHistory.length > cfg.maxTurns * 2) {
          endpointHistory = sanitizeClientTurns(endpointHistory.slice(-(cfg.maxTurns * 2)));
          trimmed = true;
        }
        var sec = Math.max(0.1, (performance.now() - t0) / 1000);
        var tps = (chunkCount / sec).toFixed(1);
        if (liveTip) liveTip.textContent = '✅ 本机引擎回复完成（' + tps + ' tok/s · T=' + effTemp.toFixed(2) + '）';
        if (window._ZEZEZE_SYNC_WING_AI) window._ZEZEZE_SYNC_WING_AI({ ready: true, tps: tps, tempLabel: effTemp.toFixed(2) });
        renderCtxStats(computeEndpointCtxStats(trimmed));
      }).catch(function (err) {
        if (err && err.name === 'AbortError') {
          var partial = stripThinkClient(rawReply);
          if (bub) bub.textContent = partial ? (partial + '（已手动停止）') : '（已手动停止生成）';
          return;
        }
        if (bub) {
          bub.textContent = '⚠️ 无法连接到 ' + apiCfg.baseUrl + '：' + (err && err.message ? err.message : String(err)) + '（请检查本机服务是否运行、地址是否正确以及是否开启 CORS）。';
        }
      }).finally(function () {
        endpointAbortCtrl = null;
        setGenBusy(false);
      });
      return true;
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (engineMode === 'browser' && worker && state === 'ready') {
          worker.postMessage({ type: 'reset' });
        } else if (engineMode === 'endpoint' && state === 'ready') {
          endpointHistory = [];
          renderCtxStats(computeEndpointCtxStats(false));
          if (liveTip) liveTip.textContent = '🧹 已清空本地对话上下文记忆（屏幕记录保留），可直接开启新话题';
        }
      });
    }
    if (stopBtn) {
      stopBtn.addEventListener('click', function () {
        stopAndUnload();
        refreshCacheStatus();
        panel.hidden = true;
        var b = createStreamingBotBubble(true);
        if (b) b.textContent = SLEEP_LINES[Math.floor(Math.random() * SLEEP_LINES.length)];
      });
    }
    if (abortLoadBtn) abortLoadBtn.addEventListener('click', function () { stopAndUnload(); refreshCacheStatus(); setBadge('已取消加载', false); });
    if (clearCacheBtn) clearCacheBtn.addEventListener('click', clearLocalModelCache);
    if (clearCacheBtn2) clearCacheBtn2.addEventListener('click', clearLocalModelCache);

    function sleepToStaticMode() {
      stopAndUnload();
      refreshCacheStatus();
      if (panel) panel.hidden = true;
      var b = createStreamingBotBubble(true);
      if (b) b.textContent = SLEEP_LINES[Math.floor(Math.random() * SLEEP_LINES.length)];
    }
    window.ZEZEZE_LOCAL_AI = {
      isReady: function () { return state === 'ready' && (engineMode === 'endpoint' || !!worker); },
      isLoading: function () { return state === 'loading'; },
      sleep: sleepToStaticMode,
      clearCache: clearLocalModelCache,
      ask: function (text) {
        if (state !== 'ready') return false;
        var tier = (typeof getMoodTier === 'function') ? getMoodTier() : 'normal';
        var moodNum = Number((document.getElementById('mascot-mood-val') || {}).textContent); if (isNaN(moodNum)) moodNum = 68;
        var aff = (typeof getAffinityLabel === 'function') ? getAffinityLabel() : 'Lv.1 初识';
        var isOwner = (typeof isOwnerMode === 'function') ? isOwnerMode() : false;
        if (engineMode === 'endpoint') {
          return askEndpoint(text, tier, moodNum, aff, isOwner);
        }
        if (!worker) return false;
        reqSeq += 1;
        var id = 'req_' + reqSeq;
        var tierNames = { sweet: '甜妹贴贴', normal: '元气向导', tsundere: '傲娇毒舌', angry: '红温炸毛' };
        setGenBusy(true);
        var pNames = { mascot: '向导娘', deepseek: '🐋 DeepSeek娘', claude: '📜 Claude娘', gemini: '✦ Gemini娘' };
        var pCur = cfg.persona || 'mascot';
        var pTierCur = resolvePromptTierClient(currentLoadedModelId);
        var ownerCopilotWk = isOwner ? getOwnerCopilotState() : { role: '', memo: '' };
        var ownerTagLabel = (isOwner && pCur === 'mascot' && ownerCopilotWk.role === 'partner') ? '👑 站长搭档 · ' : ((isOwner && pCur === 'mascot' && ownerCopilotWk.role === 'assistant') ? '👑 站长助理 · ' : '🧠 本地 AI · ');
        activeReqId = id;
        activeReqUserText[id] = text;
        activeBubbles[id] = createStreamingBotBubble(false, pCur === 'mascot' ? (ownerTagLabel + (tierNames[tier] || '元气向导')) : ('🧠 ' + pNames[pCur]));
        armGenWatchdog(id);
        try {
          var kbCatalogWk = (cfg.kbAuto !== false && window.ZEZEZE_SITE_KB && typeof window.ZEZEZE_SITE_KB.listCatalog === 'function')
            ? window.ZEZEZE_SITE_KB.listCatalog() : '';
          var matchedKbText = '';
          if (cfg.kbAuto !== false) {
            var kbR = retrieveSiteKnowledge(text, pTierCur === 'compact' ? 'compact' : 'standard');
            if (kbR.used.length) {
              matchedKbText = kbR.text;
              if (liveTip) liveTip.textContent = '📚 本轮按需调取知识库：[' + kbR.used.join(' / ') + ']';
              var bubNow = activeBubbles[id];
              if (bubNow && bubNow.parentNode) {
                var snd = bubNow.parentNode.querySelector('.chat-sender');
                if (snd && !snd.querySelector('.chat-kb-pill')) {
                  var kp = document.createElement('span');
                  kp.className = 'chat-mem-pill chat-kb-pill';
                  kp.textContent = '📚 ' + kbR.used[0];
                  kp.title = '已按需调取站内知识库：' + kbR.used.join(' / ');
                  snd.appendChild(kp);
                }
              }
            }
          }
          var payload = {
            type: 'generate',
            reqId: id,
            text: text,
            mood: moodNum,
            moodTier: tier,
            affLabel: aff,
            isOwner: isOwner,
            ownerRole: ownerCopilotWk.role,
            ownerMemo: ownerCopilotWk.memo,
            persona: pCur,
            timeContext: getTimeContextLabel(),
            visitorMemory: getVisitorMemoryPrompt(pTierCur),
            customAddon: (window.ZEZEZE_DATA && window.ZEZEZE_DATA.siteConfig && window.ZEZEZE_DATA.siteConfig.localAiConfig && window.ZEZEZE_DATA.siteConfig.localAiConfig.customSystemAddon) || '',
            siteSync: cfg.siteSync !== false,
            kbAuto: cfg.kbAuto !== false,
            kbCatalog: kbCatalogWk,
            kbContext: matchedKbText,
            kbDone: false,
            promptTier: cfg.promptTier || 'auto',
            siteContext: (cfg.siteSync !== false) ? buildSiteContextSnapshot(pTierCur) : '',
            config: Object.assign({}, cfg)
          };
          activeReqPayloads[id] = payload;
          worker.postMessage(payload);
        } catch (prepErr) {
          clearGenWatchdogs();
          setGenBusy(false);
          if (activeBubbles[id]) activeBubbles[id].textContent = '⚠️ 发送推理请求失败：' + (prepErr && prepErr.message ? prepErr.message : String(prepErr));
          delete activeBubbles[id];
          delete activeReqUserText[id];
          delete activeReqPayloads[id];
          if (activeReqId === id) activeReqId = '';
        }
        return true;
      },
      syncTurn: function (role, content) {
        if (state !== 'ready' || !content) return;
        if (engineMode === 'browser' && worker) {
          worker.postMessage({ type: 'sync_turn', role: role, content: String(content) });
        } else if (engineMode === 'endpoint') {
          if (endpointHistory.length === 0 && role !== 'user') return;
          endpointHistory.push({ role: role === 'user' ? 'user' : 'assistant', content: String(content).slice(0, 320) });
          endpointHistory = sanitizeClientTurns(endpointHistory);
          renderCtxStats(computeEndpointCtxStats(false));
        }
      },
      newChat: startNewChat,
      unload: stopAndUnload
    };
  })();




  // V30.64: 一键导出/导入本机 AI 与 TTS 配置（不含任何密钥）
  (function () {
    var expBtn = document.getElementById('wing-cfg-export-btn');
    var impBtn = document.getElementById('wing-cfg-import-btn');
    var CFG_KEYS = ['zezeze_tts_cfg_v1', 'zezeze_local_ai_params_v1', 'zezeze_local_ai_engine_v1'];
    if (expBtn) {
      expBtn.addEventListener('click', function () {
        var pack = { v: window.ZEZEZE_VERSION || '30.64', data: {} };
        CFG_KEYS.forEach(function (k) {
          var v = localStorage.getItem(k);
          if (v) pack.data[k] = v;
        });
        var json = JSON.stringify(pack, null, 2);
        var blob = new Blob([json], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'zezeze-ai-tts-config.json';
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      });
    }
    if (impBtn) {
      impBtn.addEventListener('click', function () {
        var inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = '.json,application/json';
        inp.onchange = function () {
          var file = inp.files && inp.files[0];
          if (!file) return;
          var rd = new FileReader();
          rd.onload = function () {
            try {
              var parsed = JSON.parse(String(rd.result || '{}'));
              if (!parsed || !parsed.data) return;
              CFG_KEYS.forEach(function (k) {
                if (typeof parsed.data[k] === 'string') localStorage.setItem(k, parsed.data[k]);
              });
              location.reload();
            } catch (e) {}
          };
          rd.readAsText(file);
        };
        inp.click();
      });
    }
  })();
})();
