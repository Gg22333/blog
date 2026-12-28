/* zezeze · 跨页本地 AI 联动桥接与四大玩法模块（V30.62）
   1) AI 演武场赛后毒舌解说（arena.html）
   2) 无限 AI 王权实验室（works.html）
   3) 星穹画廊 AI 策展点评 & 本机视觉看图锐评（gallery.html / posts/comfyui-gallery.html）
   4) 博客随笔 AI 伴读速览 & 四娘圆桌短评（blog.html）
   严格无密钥安全：本机引擎与本机 TTS 仅限 localhost / 127.0.0.1 / 0.0.0.0 / [::1]，不发送任何 Authorization 头 */
(function () {
  'use strict';

  var VERSION = '30.62';
  var AI_CFG_KEY = 'zezeze_local_ai_cfg_v4';
  var API_CFG_KEY = 'zezeze_local_api_cfg_v1';
  var TTS_CFG_KEY = 'zezeze_local_tts_cfg_v1';
  var MEM_KEY = 'zezeze_ai_memory_v1';
  var ASSET_PREFIX = (window.location && window.location.pathname && window.location.pathname.indexOf('/posts/') !== -1) ? '../' : '';

  var PERSONAS = {
    mascot: {
      key: 'mascot',
      icon: '🎀',
      name: '向导娘',
      fullName: 'zezeze 向导娘',
      prompt: '你是「zezeze 向导娘」，个人创作基地 zezeze.bbroot.com 的看板娘：活泼机灵、爱接梗、自然像朋友聊天，提到画作称「精选画作/馆藏画作/全息图鉴」绝不称“原创”。'
    },
    deepseek: {
      key: 'deepseek',
      icon: '🐋',
      name: 'DeepSeek 娘',
      fullName: 'DeepSeek 娘',
      prompt: '你是演武场客串角色「DeepSeek 娘」：极客推理控、毒舌犀利又带硬核代码/算力梗，分析一针见血但依然有趣友好。'
    },
    claude: {
      key: 'claude',
      icon: '📜',
      name: 'Claude 娘',
      fullName: 'Claude 娘',
      prompt: '你是演武场客串角色「Claude 娘」：温柔细腻、条理清晰、略带文艺书卷气，擅长共情、审美剖析与娓娓道来。'
    },
    gemini: {
      key: 'gemini',
      icon: '✦',
      name: 'Gemini 娘',
      fullName: 'Gemini 娘',
      prompt: '你是演武场客串角色「Gemini 娘」：元气星辰感、脑洞活跃、善用轻快比喻与发散视角点评。'
    }
  };

  function safeJsonParse(raw, fallback) {
    try { return raw ? JSON.parse(raw) : fallback; } catch (_) { return fallback; }
  }

  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normalizeBaseUrl(raw) {
    return String(raw || '').trim().replace(/\/+$/, '').replace(/\/v1$/i, '');
  }

  function isLocalHostUrl(raw) {
    return /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?(\/|$)/i.test(String(raw || '').trim());
  }

  function getAiCfg() {
    var d = safeJsonParse(localStorage.getItem(AI_CFG_KEY), {}) || {};
    if (!PERSONAS[d.persona]) d.persona = 'mascot';
    return d;
  }

  function setPersona(key) {
    if (!PERSONAS[key]) return;
    var cfg = getAiCfg();
    cfg.persona = key;
    try { localStorage.setItem(AI_CFG_KEY, JSON.stringify(cfg)); } catch (_) {}
    document.querySelectorAll('.ze-ai-pbtn[data-persona]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-persona') === key);
    });
  }

  function getPersona() {
    return PERSONAS[getAiCfg().persona] || PERSONAS.mascot;
  }

  function isOwnerModeBridge() {
    try {
      var explicit = localStorage.getItem('zezeze_owner_mode');
      if (explicit === '0') return false;
      if (explicit === '1') return true;
      if (sessionStorage.getItem('zezeze_admin_token_v18') || localStorage.getItem('zezeze_admin_token_v18')) return true;
    } catch (e) {}
    return false;
  }

  function getOwnerSessionKeyBridge() {
    if (!isOwnerModeBridge()) return '';
    try { return String(sessionStorage.getItem('zezeze_owner_api_key_session') || '').trim(); } catch (_) { return ''; }
  }

  function getOwnerCopilotAddonBridge() {
    if (!isOwnerModeBridge()) return '';
    try {
      var role = localStorage.getItem('zezeze_owner_role_v1') || 'partner';
      var memo = (localStorage.getItem('zezeze_owner_private_memo_v1') || '').trim().slice(0, 180);
      var parts = ['当前使用者是站长 zezeze 本人。'];
      if (role === 'partner') parts.push('请以熟络的毒舌创作搭档口吻直接交流、直给干货。');
      else if (role === 'assistant') parts.push('请以高效创作助理口吻清晰、有条理地配合。');
      if (memo) parts.push('站长私人备忘：' + memo);
      return '\n【站长专属上下文】' + parts.join('');
    } catch (e) { return ''; }
  }
  function isAllowedApiUrlBridge(raw) {
    var u = String(raw || '').trim();
    if (isLocalHostUrl(u)) return true;
    if (isOwnerModeBridge() && /^https:\/\/[^\/\s]+/i.test(u)) return true;
    return false;
  }

  function getApiCfg() {
    var d = safeJsonParse(localStorage.getItem(API_CFG_KEY), {}) || {};
    var baseUrl = normalizeBaseUrl(d.baseUrl || '');
    return {
      baseUrl: isAllowedApiUrlBridge(baseUrl) ? baseUrl : '',
      model: String(d.model || '').trim()
    };
  }

  function getTtsCfg() {
    var d = safeJsonParse(localStorage.getItem(TTS_CFG_KEY), {}) || {};
    var isLocal = d.mode === 'local_api' || d.mode === 'custom';
    return {
      mode: isLocal ? 'local_api' : 'web',
      webVoice: String(d.webVoice || ''),
      url: isLocalHostUrl(d.url || '') ? String(d.url || '').trim() : '',
      model: String(d.model || 'tts-1'),
      voice: String(d.voice || 'zh-CN-XiaoyiNeural'),
      perPersona: d.perPersona !== false
    };
  }

  function resolvePersonaTtsVoice(baseVoice, modelName, personaKey) {
    var bv = String(baseVoice || '').trim();
    var md = String(modelName || '').trim().toLowerCase();
    var pk = personaKey || getAiCfg().persona || 'mascot';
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

  // V30.74: 读取首页向导娘实时心情值（zezeze_mascot_v22），驱动全站语气与解说台词
  function readGuideMood() {
    var mood = 68;
    try {
      var saved = JSON.parse(localStorage.getItem('zezeze_mascot_v22') || 'null');
      if (saved && typeof saved.mood === 'number') mood = Math.max(0, Math.min(100, Math.round(saved.mood)));
    } catch (e) {}
    var tier = mood <= 0 ? 'angry' : (mood < 35 ? 'tsundere' : (mood >= 75 ? 'sweet' : 'normal'));
    var MAP = {
      sweet: { label: '甜妹贴贴', emoji: '💕', cue: '你当前心情非常好(' + mood + '/100，甜妹贴贴)，语气亲切温柔开心、喜欢夸对方。' },
      normal: { label: '元气向导', emoji: '😊', cue: '你当前心情不错(' + mood + '/100，元气向导)，语气活泼大方、像熟络朋友聊天。' },
      tsundere: { label: '傲娇嫌弃', emoji: '😒', cue: '你当前有点傲娇不爽(' + mood + '/100，傲娇)，嘴上带点嫌弃和吐槽，但嘴硬心软仍会认真回答。' },
      angry: { label: '气鼓鼓红温', emoji: '💢', cue: '你当前气鼓鼓炸毛中(' + mood + '/100，红温)，语气带委屈和呛人，顺便提醒对方回首页摸头或递热可可哄你。' }
    };
    return Object.assign({ mood: mood, tier: tier }, MAP[tier]);
  }

  function stripControlTags(txt) {
    return String(txt || '')
      .replace(/<(?:think|thought)>[\s\S]*?<\/(?:think|thought)>/gi, '')
      .replace(/<(?:think|thought)>[\s\S]*$/gi, '')
      .replace(/<\|thought\|>[\s\S]*?(?:<\|\/thought\|>|$)/gi, '')
      .replace(/\[(?:MOOD|ACT|MEM|KB):[^\]]+\]/gi, '')
      .trim();
  }

  // V30.74: 跨模型响应提取器（兼容 OpenAI / DeepSeek-R1 / Ollama /api/chat / Anthropic / Gemini / 多模态数组）
  function extractModelText(j) {
    if (!j || typeof j !== 'object') return '';
    var c0 = j.choices && j.choices[0];
    if (c0) {
      var msg = c0.message || c0.delta || {};
      var content = msg.content;
      if (Array.isArray(content)) {
        content = content.map(function (b) { return (b && typeof b.text === 'string') ? b.text : ''; }).join('');
      }
      if (typeof content === 'string' && stripControlTags(content)) return stripControlTags(content);
      if (typeof msg.reasoning_content === 'string' && stripControlTags(msg.reasoning_content)) return stripControlTags(msg.reasoning_content);
      if (typeof c0.text === 'string' && stripControlTags(c0.text)) return stripControlTags(c0.text);
    }
    if (j.message && typeof j.message.content === 'string') return stripControlTags(j.message.content);
    if (Array.isArray(j.content)) {
      var anth = j.content.map(function (b) { return (b && b.text) ? b.text : ''; }).join('');
      if (anth) return stripControlTags(anth);
    }
    if (j.candidates && j.candidates[0] && j.candidates[0].content && Array.isArray(j.candidates[0].content.parts)) {
      var gem = j.candidates[0].content.parts.map(function (pt) { return pt && pt.text || ''; }).join('');
      if (gem) return stripControlTags(gem);
    }
    return '';
  }

  function isReasoningModelId(model) {
    return /(?:^|\/|[-_])(o1|o3|o4-mini|gpt-5|deepseek-r1|qwq)/i.test(String(model || ''));
  }

  var toastTimer = null;
  function showMemoryToast(msg) {
    try {
      var copBubble = document.querySelector('.ze-copilot-bubble');
      if (copBubble) {
        copBubble.textContent = msg;
        copBubble.style.opacity = '1';
      }
      var el = document.getElementById('ze-ai-mem-toast');
      if (!el) {
        el = document.createElement('div');
        el.id = 'ze-ai-mem-toast';
        el.className = 'ze-ai-mem-toast';
        document.body.appendChild(el);
      }
      el.textContent = msg;
      el.classList.add('is-show');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 3400);
    } catch (_) {}
  }

  function appendMemory(fact) {
    var clean = String(fact || '').replace(/\s+/g, ' ').trim().slice(0, 64);
    if (!clean) return;
    var list = safeJsonParse(localStorage.getItem(MEM_KEY), []);
    if (!Array.isArray(list)) list = [];
    if (list.indexOf(clean) !== -1) return;
    list.unshift(clean);
    if (list.length > 6) list = list.slice(0, 6);
    try { localStorage.setItem(MEM_KEY, JSON.stringify(list)); } catch (_) {}
    showMemoryToast('🎀 已写入跨页记忆本：' + clean.slice(0, 28) + (clean.length > 28 ? '…' : ''));
  }

  // ── 统一 TTS 朗读（复用首页 Web Speech / 本机无密钥 TTS 设置） ──
  var activeAudio = null;
  function stopSpeaking() {
    if (activeAudio) {
      try { activeAudio.pause(); activeAudio.src = ''; } catch (_) {}
      activeAudio = null;
    }
    if (typeof window.speechSynthesis !== 'undefined') {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
  }

  function speak(text, personaKeyOpt) {
    var clean = String(text || '').replace(/[#*`>_~]/g, '').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    stopSpeaking();
    var tcfg = getTtsCfg();
    if (tcfg.mode === 'local_api' && tcfg.url && isLocalHostUrl(tcfg.url)) {
      var isGet = tcfg.url.indexOf('{text}') !== -1;
      var finalVoice = tcfg.perPersona
        ? resolvePersonaTtsVoice(tcfg.voice, tcfg.model, personaKeyOpt || getAiCfg().persona)
        : (tcfg.voice || 'zh-CN-XiaoyiNeural');
      var p = isGet
        ? fetch(tcfg.url.replace(/\{text\}/g, encodeURIComponent(clean)))
        : fetch(tcfg.url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ model: tcfg.model || 'tts-1', input: clean, voice: finalVoice, response_format: 'mp3' })
          });
      p.then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.blob();
      }).then(function (blob) {
        var u = URL.createObjectURL(blob);
        var a = new Audio(u);
        activeAudio = a;
        a.onended = function () { try { URL.revokeObjectURL(u); } catch (_) {} if (activeAudio === a) activeAudio = null; };
        a.play().catch(function () {});
      }).catch(function () {
        speakWeb(clean, tcfg.webVoice);
      });
      return;
    }
    speakWeb(clean, tcfg.webVoice);
  }

  function speakWeb(clean, voiceName) {
    if (typeof window.speechSynthesis === 'undefined') return;
    try {
      var u = new SpeechSynthesisUtterance(clean.slice(0, 260));
      u.lang = 'zh-CN';
      u.rate = 1.05;
      var voices = window.speechSynthesis.getVoices() || [];
      var hit = voiceName ? voices.find(function (v) { return v.name === voiceName; }) : voices.find(function (v) { return /zh/i.test(v.lang); });
      if (hit) u.voice = hit;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  // ── 轻量按需浏览器端 Worker（复刻 V30.62 双源 Blob 极速唤醒） ──
  var browserWorker = null;
  var browserWorkerReady = false;
  var browserWorkerBlobUrl = '';
  var browserWorkerModel = '';
  var browserBusy = false;

  function fetchTextWithTimeout(url, ms) {
    var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
    var tid = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, ms) : null;
    return fetch(url, ctrl ? { signal: ctrl.signal, cache: 'force-cache' } : { cache: 'force-cache' }).then(function (r) {
      if (tid) clearTimeout(tid);
      if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 0));
      return r.text();
    }, function (e) {
      if (tid) clearTimeout(tid);
      throw e;
    });
  }

  function ensureBrowserWorker(onStatus) {
    if (browserWorker && browserWorkerReady) return Promise.resolve(browserWorker);
    var relUrl = ASSET_PREFIX + 'assets/js/local-ai-worker.js?v=' + VERSION;
    var mirrorUrl = 'https://zezeze-blog.pages.dev/assets/js/local-ai-worker.js?v=' + VERSION;
    var chosenModel = 'onnx-community/Qwen3-0.6B-ONNX';
    try {
      var savedM = localStorage.getItem('zezeze_last_browser_model');
      if (savedM && savedM !== '__custom__') chosenModel = savedM;
    } catch (_) {}

    if (onStatus) onStatus('正在唤醒浏览器缓存模型（' + chosenModel.split('/').pop() + '）…');

    var getCode = (typeof caches !== 'undefined' && caches.match)
      ? caches.match(relUrl).then(function (r) { return r && r.ok ? r.text() : null; }).catch(function () { return null; })
      : Promise.resolve(null);

    return getCode.then(function (code) {
      if (code && code.indexOf('worker_booted') !== -1) return code;
      return fetchTextWithTimeout(relUrl, 6000).catch(function () {
        if (onStatus) onStatus('主站脚本较慢，已切换 Cloudflare 镜像…');
        return fetchTextWithTimeout(mirrorUrl, 8000);
      });
    }).then(function (code) {
      return new Promise(function (resolve, reject) {
        if (browserWorker) {
          try { browserWorker.terminate(); } catch (_) {}
          browserWorker = null;
        }
        if (browserWorkerBlobUrl) {
          try { URL.revokeObjectURL(browserWorkerBlobUrl); } catch (_) {}
          browserWorkerBlobUrl = '';
        }
        var blob = new Blob([code], { type: 'text/javascript' });
        browserWorkerBlobUrl = URL.createObjectURL(blob);
        var w = new Worker(browserWorkerBlobUrl, { type: 'module' });
        browserWorker = w;
        var settled = false;
        var timer = setTimeout(function () {
          if (!settled) {
            settled = true;
            reject(new Error('浏览器模型加载超时，建议先在首页加载或启动本机引擎'));
          }
        }, 65000);

        w.addEventListener('message', function onMsg(ev) {
          var d = ev.data || {};
          if (d.type === 'status' && onStatus) onStatus(d.text || '');
          else if (d.type === 'progress' && onStatus) onStatus('缓存模型中 ' + (d.pct || 0) + '%…');
          else if (d.type === 'ready') {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            w.removeEventListener('message', onMsg);
            browserWorkerReady = true;
            browserWorkerModel = d.model || chosenModel;
            if (browserWorkerBlobUrl) {
              try { URL.revokeObjectURL(browserWorkerBlobUrl); } catch (_) {}
              browserWorkerBlobUrl = '';
            }
            resolve(w);
          } else if (d.type === 'error') {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            w.removeEventListener('message', onMsg);
            reject(new Error(d.message || '浏览器模型启动失败'));
          }
        });
        w.addEventListener('error', function (ev) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(new Error((ev && ev.message) || '推理线程异常'));
        });
        var useMirror = true;
        try {
          var sm = localStorage.getItem('zezeze_local_ai_mirror_v1');
          if (sm === '0') useMirror = false;
        } catch (_) {}
        w.postMessage({
          type: 'load',
          modelId: chosenModel,
          mirror: useMirror,
          config: Object.assign({ maxNewTokens: 360, temperature: 0.78 }, getAiCfg())
        });
      });
    });
  }

  function askBrowserWorker(opts) {
    if (browserBusy) return Promise.reject(new Error('浏览器模型正忙，请稍候片刻'));
    browserBusy = true;
    return ensureBrowserWorker(opts.onStatus).then(function (w) {
      return new Promise(function (resolve, reject) {
        var reqId = 'br_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
        var acc = '';
        var timer = setTimeout(function () {
          browserBusy = false;
          w.removeEventListener('message', onGen);
          reject(new Error('推理超时'));
        }, 45000);
        function onGen(ev) {
          var d = ev.data || {};
          if (d.type === 'thinking' && d.reqId === reqId) {
            if (typeof opts.onStatus === 'function') opts.onStatus('思考中…（' + (d.tokens || 1) + ' tok）');
          } else if (d.type === 'chunk' && d.reqId === reqId) {
            acc += (d.text || '');
          } else if (d.type === 'done' && d.reqId === reqId) {
            clearTimeout(timer);
            browserBusy = false;
            w.removeEventListener('message', onGen);
            var txt = stripControlTags(d.text || d.fullText || acc || '');
            resolve({ ok: true, text: txt, source: '🧠 浏览器模型 · ' + (browserWorkerModel.split('/').pop() || 'ONNX') });
          } else if ((d.type === 'gen_error' && d.reqId === reqId) || d.type === 'error') {
            clearTimeout(timer);
            browserBusy = false;
            w.removeEventListener('message', onGen);
            reject(new Error(d.message || '推理失败'));
          } else if (d.type === 'busy' && (!d.reqId || d.reqId === reqId)) {
            clearTimeout(timer);
            browserBusy = false;
            w.removeEventListener('message', onGen);
            reject(new Error('本地模型正在处理上一条任务，请 1 秒后再试'));
          }
        }
        w.addEventListener('message', onGen);
        w.postMessage({ type: 'reset' });
        var taskSystem = (opts.system || getPersona().prompt) + (opts.noOwnerAddon ? '' : getOwnerCopilotAddonBridge());
        w.postMessage({
          type: 'generate',
          reqId: reqId,
          text: String(opts.prompt || ''),
          systemOverride: taskSystem,
          siteSync: false,
          mood: 78,
          siteContext: '',
          config: {
            persona: getPersona().key,
            promptTier: 'compact',
            maxNewTokens: opts.maxTokens || 240,
            temperature: typeof opts.temperature === 'number' ? opts.temperature : 0.72
          }
        });
      });
    }, function (e) {
      browserBusy = false;
      throw e;
    });
  }

  // ── 本机免密引擎调用（支持可选视觉多模态 + 纯文本自动降级） ──
  function askLocalEndpoint(api, opts) {
    var url = api.baseUrl + '/v1/chat/completions';
    var model = api.model || 'qwen2.5';
    function sendReq(withImage) {
      var userContent = (withImage && opts.imageDataUrl)
        ? [
            { type: 'text', text: opts.prompt },
            { type: 'image_url', image_url: { url: opts.imageDataUrl } }
          ]
        : opts.prompt;
      var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
      var tid = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, 35000) : null;
      var reqHeaders = { 'Content-Type': 'application/json' };
      var ownerKey = getOwnerSessionKeyBridge();
      if (ownerKey) reqHeaders['Authorization'] = 'Bearer ' + ownerKey;
      var curP = getPersona();
      var curKey = curP && (curP.key || curP.id || 'mascot');
      var moodAddon = (curKey === 'guide' || curKey === 'mascot') ? ('\n' + readGuideMood().cue) : '';
      var sysText = (opts.system || curP.prompt) + moodAddon + (opts.noOwnerAddon ? '' : getOwnerCopilotAddonBridge());
      var isReas = isReasoningModelId(model);
      var reqUrl = /\/(?:chat\/completions|api\/chat)$/.test(api.baseUrl) ? api.baseUrl : url;
      function makePayload(compatFallback) {
        var msgs = compatFallback
          ? [{ role: 'user', content: typeof userContent === 'string' ? (sysText + '\n\n' + userContent) : userContent }]
          : [{ role: 'system', content: sysText }, { role: 'user', content: userContent }];
        var body = { model: model, messages: msgs, stream: false };
        if (isReas || compatFallback) {
          body.max_completion_tokens = opts.maxTokens || 320;
        } else {
          body.temperature = typeof opts.temperature === 'number' ? opts.temperature : 0.75;
          body.max_tokens = opts.maxTokens || 320;
        }
        return JSON.stringify(body);
      }
      function doFetch(compatFallback) {
        return fetch(reqUrl, {
          method: 'POST',
          headers: reqHeaders,
          signal: ctrl ? ctrl.signal : undefined,
          body: makePayload(compatFallback)
        }).then(function (r) {
          if (!r.ok && r.status === 400 && !compatFallback) return doFetch(true);
          if (tid) clearTimeout(tid);
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        }, function (e) {
          if (tid) clearTimeout(tid);
          throw e;
        });
      }
      return doFetch(false).then(function (j) {
        var txt = extractModelText(j);
        if (!txt) throw new Error('模型返回为空');
        return {
          ok: true,
          text: txt,
          source: '🦀 本机引擎 · ' + model + (withImage && opts.imageDataUrl ? ' (视觉)' : '')
        };
      });
    }
    if (opts.imageDataUrl) {
      return sendReq(true).catch(function () {
        if (opts.onStatus) opts.onStatus('当前本机模型不支持传图，已自动切回纯文本元数据赏析…');
        return sendReq(false);
      });
    }
    return sendReq(false);
  }

  function getEngineStatus() {
    var api = getApiCfg();
    if (api.baseUrl) {
      return { mode: 'local', label: '🦀 本机引擎 · ' + (api.model || api.baseUrl.replace(/^https?:\/\//, '')), api: api };
    }
    return { mode: 'browser', label: '🧠 浏览器本地模型（按需唤醒）', api: api };
  }

  function ask(opts) {
    var api = getApiCfg();
    if (api.baseUrl) {
      if (opts.onStatus) opts.onStatus('正在请求本机免密引擎（' + (api.model || api.baseUrl) + '）…');
      return askLocalEndpoint(api, opts).catch(function (err) {
        if (opts.allowBrowserFallback) {
          if (opts.onStatus) opts.onStatus('本机引擎未响应（' + err.message + '），尝试切到浏览器缓存模型…');
          return askBrowserWorker(opts);
        }
        return { ok: false, error: '本机引擎未响应（' + (err && err.message ? err.message : '连接失败') + '）' };
      });
    }
    if (opts.allowBrowserFallback !== false) {
      return askBrowserWorker(opts).catch(function (err) {
        return { ok: false, error: err && err.message ? err.message : '浏览器模型未能启动' };
      });
    }
    return Promise.resolve({ ok: false, error: '尚未配置本机引擎' });
  }

  function imageElementToDataUrl(imgEl, maxDim) {
    return new Promise(function (resolve) {
      try {
        if (!imgEl || !imgEl.complete || !imgEl.naturalWidth) return resolve('');
        var lim = maxDim || 512;
        var w = imgEl.naturalWidth;
        var h = imgEl.naturalHeight;
        var scale = Math.min(1, lim / Math.max(w, h));
        var cw = Math.max(1, Math.round(w * scale));
        var ch = Math.max(1, Math.round(h * scale));
        var c = document.createElement('canvas');
        c.width = cw;
        c.height = ch;
        var ctx = c.getContext('2d');
        ctx.drawImage(imgEl, 0, 0, cw, ch);
        resolve(c.toDataURL('image/jpeg', 0.82));
      } catch (_) {
        resolve('');
      }
    });
  }

  function renderPersonaButtonsHtml() {
    var cur = getPersona().key;
    return Object.keys(PERSONAS).map(function (k) {
      var p = PERSONAS[k];
      return '<button type="button" class="ze-ai-pbtn' + (k === cur ? ' active' : '') + '" data-persona="' + k + '">' + p.icon + ' ' + p.name + '</button>';
    }).join('');
  }

  function bindPersonaButtons(root) {
    root.querySelectorAll('.ze-ai-pbtn[data-persona]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setPersona(btn.getAttribute('data-persona'));
      });
    });
  }

  // =========================================================================
  // 玩法 1：AI 演武场 · 赛后梗评与防撑爆解说台（arena.html · V30.64）
  // =========================================================================
  function mountArenaCommentary() {
    var root = document.getElementById('arena-standalone-root');
    if (!root || document.getElementById('ze-arena-ai-box')) return;

    var st = getEngineStatus();
    var styleMode = 'meme'; // meme | roast | esports | pro
    var STYLE_META = {
      meme: { label: '🔥 纯整活梗评', hint: '零官腔纯玩梗，结合真实回合高光秒出吐槽' },
      roast: { label: '🌶️ 毒舌解说', hint: '犀利脱口秀式锐评，专戳败方痛点与押注翻车' },
      esports: { label: '⚡ 热血电竞', hint: 'S赛决胜局解说腔，抓最炸裂的反杀镜头' },
      pro: { label: '📊 战术复盘', hint: '紧扣穿甲/暴伤/机制技与转折点，不说废话' }
    };

    var FIGHTER_MEME_TAG = {
      gpt: '画大饼期货王、发布会永远下周见',
      claude: '动不动红框封号没收20刀、嘴上喊着Absolutely right',
      gemini: '百万上下文叠层怪、被喊美国豆包就急眼',
      deepseek: '把自己认成蓝色大肥鱼、动不动服务器繁忙防沉迷',
      grok: '十万卡狂战士、打完就截屏发X挂人',
      qwen: '0.5B到超大杯开源全家桶人海战术',
      kimi: '两百万字财报精读狂魔、受击必暴记仇王',
      doubao: '免费语音抢麦甜妹、不整虚的全是干货',
      glm: '全图最高护甲包工头、AutoGLM替你点投降',
      mascot: '基地隐藏Boss、一言不合踹进404冷静室'
    };

    var box = document.createElement('section');
    box.id = 'ze-arena-ai-box';
    box.className = 'ze-ai-card';
    box.innerHTML =
      '<div class="ze-ai-head">' +
        '<div class="ze-ai-title-wrap">' +
          '<h3 class="ze-ai-title">🎙️ AI 演武场 · 赛后解说与整活战评</h3>' +
          '<button type="button" class="ze-ai-badge' + (st.mode === 'local' ? ' is-local' : '') + '" id="ze-arena-ai-badge" style="cursor:pointer" title="点击打开全站 AI 引擎配置与体检" onclick="window.ZEZEZE_AI_BRIDGE&&window.ZEZEZE_AI_BRIDGE.openDiagnosticsModal()">' + escHtml(st.label) + ' ⚙</button>' +
        '</div>' +
        '<div class="ze-ai-personas">' + renderPersonaButtonsHtml() + '</div>' +
      '</div>' +
      '<div class="ze-ai-actions" style="flex-wrap:wrap">' +
        '<div class="ze-ai-style-pills" id="ze-arena-style-pills" style="display:inline-flex;gap:5px;flex-wrap:wrap;margin-right:4px">' +
          '<button type="button" class="ze-ai-btn is-active" data-cstyle="meme" style="padding:5px 10px;font-size:.78rem">🔥 纯整活梗评</button>' +
          '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" data-cstyle="roast" style="padding:5px 10px;font-size:.78rem">🌶️ 毒舌解说</button>' +
          '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" data-cstyle="esports" style="padding:5px 10px;font-size:.78rem">⚡ 热血电竞</button>' +
          '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" data-cstyle="pro" style="padding:5px 10px;font-size:.78rem">📊 战术复盘</button>' +
        '</div>' +
        '<button type="button" class="ze-ai-btn" id="ze-arena-ai-gen">🎙️ 生成本局战评</button>' +
        '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" id="ze-arena-ai-speak" disabled>🔊 朗读解说</button>' +
        '<label class="ze-ai-chk"><input type="checkbox" id="ze-arena-ai-auto" checked> 完赛自动解说</label>' +
      '</div>' +
      '<div class="ze-ai-output" id="ze-arena-ai-out" style="white-space:pre-line;line-height:1.72">默认「🔥 纯整活梗评」直接抓取本局最高暴击、机制技与真实角色热梗秒出锐评（零官腔不撑爆模型）；切到「毒舌 / 热血 / 复盘」可调用本地 AI 结合本局高光现场开麦～</div>' +
      '<div class="ze-ai-meta"><span id="ze-arena-ai-match">等待战报数据…</span><span>纯本地运行 · 0.6B 自动防撑爆限长 · 不污染长期记忆本</span></div>';

    root.parentNode.insertBefore(box, root.nextSibling);
    bindPersonaButtons(box);

    var outEl = box.querySelector('#ze-arena-ai-out');
    var matchEl = box.querySelector('#ze-arena-ai-match');
    var genBtn = box.querySelector('#ze-arena-ai-gen');
    var speakBtn = box.querySelector('#ze-arena-ai-speak');
    var autoChk = box.querySelector('#ze-arena-ai-auto');
    var lastText = '';

    box.querySelectorAll('[data-cstyle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        styleMode = btn.getAttribute('data-cstyle') || 'meme';
        box.querySelectorAll('[data-cstyle]').forEach(function (b) {
          var active = b.getAttribute('data-cstyle') === styleMode;
          b.classList.toggle('is-active', active);
          b.classList.toggle('ze-ai-btn-ghost', !active);
        });
      });
    });

    function readLastMatch() {
      var cf = safeJsonParse(localStorage.getItem('zezeze_cross_flags'), {}) || {};
      return cf.lastArenaResult || null;
    }

    function updateMatchLine(m) {
      if (!m) {
        matchEl.textContent = '尚无最近战报（直接开打一局，完赛自动出战评）';
        return;
      }
      var resLabel = m.outcome === 'win' ? ('押注猜中 +' + (m.payout || 0) + ' 券')
        : (m.outcome === 'lose' ? ('毒奶翻车 -' + (m.stake || 0) + ' 券') : '纯观战');
      matchEl.textContent = '最近战报：' + (m.winSide || '未知阵营') + '获胜' +
        (m.rounds ? '（' + m.rounds + ' 手）' : '') +
        (m.mvpName ? ' · MVP ' + m.mvpName : '') +
        (m.modName ? ' · 词条「' + m.modName + '」' : '') +
        (m.winStyle ? ' · ' + m.winStyle : '') +
        ' · ' + resLabel;
    }

    // V30.73: 演武场防重复洗牌袋（按槽位记忆最近用过的模板，连续多局/连点绝不重样）
    var _commentBag = {};
    function pickFresh(slotKey, list) {
      if (!Array.isArray(list) || !list.length) return '';
      if (list.length === 1) return list[0];
      var bag = _commentBag[slotKey];
      if (!Array.isArray(bag) || !bag.length) {
        bag = [];
        for (var i = 0; i < list.length; i++) bag.push(i);
        // Fisher-Yates 洗牌
        for (var j = bag.length - 1; j > 0; j--) {
          var k = Math.floor(Math.random() * (j + 1));
          var tmp = bag[j]; bag[j] = bag[k]; bag[k] = tmp;
        }
        // 防止新一轮首位与上一轮末位撞车
        var lastIdx = _commentBag[slotKey + '_last'];
        if (typeof lastIdx === 'number' && bag[0] === lastIdx && bag.length > 1) {
          var swapWith = 1 + Math.floor(Math.random() * (bag.length - 1));
          var t2 = bag[0]; bag[0] = bag[swapWith]; bag[swapWith] = t2;
        }
      }
      var picked = bag.shift();
      _commentBag[slotKey] = bag;
      _commentBag[slotKey + '_last'] = picked;
      return list[picked];
    }

    var PERSONA_QUIPS = {
      guide: [
        '🎀 向导娘悄悄记小本本：这局素材够我剪三条鬼畜了。',
        '🎀 向导娘端来冰可乐：打完记得去抽卡大厅顺手领今天的好运哦~',
        '🎀 向导娘擦汗：机房空调已经开到 16 度了，你们俩悠着点打！',
        '🎀 向导娘举牌：本场由「zezeze 零算力白嫖演武场」全程赞助播出。',
        '🎀 向导娘偷笑：要不趁热打铁换个阵营再开一盘？'
      ],
      deepseek: [
        '🐋 DeepSeek 娘推眼镜：算力成本不到对面零头，赢完还能顺手开源权重。',
        '🐋 DeepSeek 娘摊手：推理链都还没热身呢，对面怎么先 429 限流了？',
        '🐋 DeepSeek 娘补刀：这波性价比直接把硅谷机柜干沉默了。',
        '🐋 DeepSeek 娘敲键盘：MIT 协议贴脸，复现脚本明天早上挂 GitHub。',
        '🐋 DeepSeek 娘喝茶：参数量不代表一切，掀桌手速才是硬道理。'
      ],
      claude: [
        '📜 Claude 娘扶额：从宪法安全红线来看，刚才那发暴击明显超标了。',
        '📜 Claude 娘轻叹：You’re absolutely right，但输了就是输了，不接受申诉。',
        '📜 Claude 娘合上笔记本：代码优雅度满分，只是对手的血条不太优雅。',
        '📜 Claude 娘冷静点评：如果败方少写两句客套话，也许能多撑一回合。',
        '📜 Claude 娘微笑：检测到高危输出波动，建议败方回炉对齐后再战。'
      ],
      gemini: [
        '✨ Gemini 娘转笔：一百万上下文全看清了，这局伏笔从第 2 手就埋好了。',
        '✨ Gemini 娘眨眼：别再叫我美国豆包了，这波多模态输出够不够硬？',
        '✨ Gemini 娘调出回放：全频扫描完毕，败方破绽大得像没关的调试端口。',
        '✨ Gemini 娘伸懒腰：长文本叠层就是爽，越拖到后面越是我的主场。',
        '✨ Gemini 娘打响指：下局要不要试试 3v3 阵营羁绊？场面更炸裂！'
      ]
    };

    function buildMemeCommentary(m, p, mode) {
      if (!m) {
        return p.icon + ' ' + p.fullName + '：' + pickFresh('idle', [
          '演武场灯都亮半天了还没开打？赶紧拉两队 AI 娘上台互殴，看看今天是闭源显卡先冒烟还是开源大肥鱼先掀桌！',
          '赛场都扫干净了结果一个人都没上？点「开打」让我看看今天谁的血条先蒸发！',
          '麦克风都试完音了，赶紧挑两组宿敌上台干一架，45 组专属互喷等着开麦呢！',
          '别光盯着面板看啦，直接点「📅 今日焦点」或者「🐋 开源 vs 闭源」来一盘热热场！'
        ]);
      }
      var mvp = m.mvpName || '全场主力';
      var side = m.winSide || '胜方';
      var mod = m.modName || '标准局势';
      var rounds = m.rounds || 10;
      var styleTag = m.winStyle || '正面硬刚';
      var isTrio = !!m.isTrio || (Number(m.teamSizeA) >= 3 || Number(m.teamSizeB) >= 3);
      var modeBadge = isTrio ? ('[' + (m.teamMode || '3v3') + ' 团战] ') : (m.teamMode && m.teamMode !== '1v1' ? ('[' + m.teamMode + '] ') : '');
      var matchup = modeBadge + ((m.teamA && m.teamB) ? ('🔵 ' + m.teamA + ' vs 🔴 ' + m.teamB) : '红蓝双方');
      var mvpMeme = (m.mvpId && FIGHTER_MEME_TAG[m.mvpId]) ? FIGHTER_MEME_TAG[m.mvpId] : '算力拉满的狠角色';
      var maxHitFrag = m.maxHit ? ('「' + m.maxHit + '」') : '那波离谱高伤';
      var turnFrag = m.turnEvent ? ('再加上「' + m.turnEvent + '」这波神转折，') : '';
      var bondFrag = m.bonds ? ('本局还触发了【' + m.bonds + '】羁绊，') : '';
      var skillName = m.keySkill ? ('【' + m.keySkill + '】') : '这套连招';
      var dmgNum = m.mvpDmg || '爆炸';

      var l1 = '', l2 = '', l3 = '';
      if (mode === 'esports') {
        l1 = pickFresh('l1_esports', [
          '🎙️【决胜时刻】' + matchup + ' 在「' + mod + '」下鏖战 ' + rounds + ' 手，硬生生打出「' + styleTag + '」！' + bondFrag + side + ' 踩着对面冒烟的显卡拿下胜利！',
          '⚡【全场沸腾】' + rounds + ' 手高能对攻！' + matchup + ' 把「' + mod + '」直接打成电竞赛场，' + side + ' 一波干净利落的「' + styleTag + '」终结悬念！',
          '🏆【高燃收官】谁能想到 ' + matchup + ' 会在第 ' + rounds + ' 手定生死？' + bondFrag + side + ' 顶住压力，把「' + styleTag + '」刻进了演武场历史！',
          '🔥【解说破音】停不下来了！' + matchup + ' 在「' + mod + '」里全程拉满节奏，第 ' + rounds + ' 手 ' + side + ' 强势锁胜，全场弹幕直接刷屏！',
          '🎬【名局诞生】' + matchup + ' 联手奉献 ' + rounds + ' 手「' + styleTag + '」名局！' + bondFrag + '最终 ' + side + ' 笑到最后，机房欢呼声震碎玻璃！',
          '⚔️【决战之巅】针尖对麦芒的 ' + rounds + ' 手较量！' + side + ' 吃透「' + mod + '」红利，在关键回合打出致命压制，漂亮带走胜利！'
        ]);
        l2 = pickFresh('l2_esports', [
          '💥【高光回放】' + maxHitFrag + ' 直接点燃全场！' + turnFrag + mvp + '（' + mvpMeme + '）靠 ' + skillName + ' 轰出 ' + dmgNum + ' 总输出，实至名归！',
          '🎯【MVP 封神】' + mvp + ' 彻底接管比赛，狂揽 ' + dmgNum + ' 伤害！尤其是 ' + maxHitFrag + ' 接上 ' + skillName + '，对面连投降键都没摸到就黑屏了！',
          '⚡【核心爆发】镜头给到 ' + mvp + '！' + turnFrag + '一记 ' + skillName + ' 打穿防线，单场 ' + dmgNum + ' 输出直接把悬念按死在地板上！',
          '🌟【关键先生】全队节奏全看 ' + mvp + '（' + mvpMeme + '）！' + maxHitFrag + ' 瞬间撕开缺口，' + dmgNum + ' 总伤害带队一波平推！',
          '🚀【伤害拉满】导播快切回放！' + mvp + ' 这手 ' + skillName + ' 简直教科书级收割，' + turnFrag + '全场 ' + dmgNum + ' 输出直接把对面送回泉水！',
          '👑【绝对主宰】从开局压到终场，' + mvp + ' 用 ' + dmgNum + ' 伤害证明谁才是版本答案，' + maxHitFrag + ' 更是预定今日十佳镜头！'
        ]);
      } else if (mode === 'pro') {
        l1 = pickFresh('l1_pro', [
          '📊【实战拆解】' + matchup + '（' + rounds + ' 手 · ' + styleTag + '），词条「' + mod + '」' + (m.bonds ? '叠加【' + m.bonds + '】' : '') + '主导了出手节奏，' + side + ' 在穿甲与爆发窗口上更胜一筹。',
          '🧠【节奏复盘】本局 ' + rounds + ' 手分水岭非常清晰：' + side + ' 围绕「' + mod + '」做好了怒气控轴，' + bondFrag + '成功把对局拖入「' + styleTag + '」的舒适区。',
          '📐【数值面板】从 ' + rounds + ' 手交锋看，' + matchup + ' 的核心差距在技能冷却衔接——' + side + ' 关键回合零空转，稳稳兑现了胜势。',
          '📈【胜负手分析】' + matchup + ' 打满 ' + rounds + ' 手，' + bondFrag + side + ' 借助「' + mod + '」放大了暴伤与机制技收益，败方防御端明显吃紧。',
          '🔬【战术笔记】这场「' + styleTag + '」很有样本价值：' + side + ' 在第 ' + Math.max(2, Math.floor(rounds * 0.6)) + ' 手前后完成血线反超，彻底锁死了翻盘空间。',
          '🗂️【对局纪要】' + matchup + ' 共计 ' + rounds + ' 手，' + side + ' 在速度与能量循环上占优，把「' + mod + '」的词条红利吃满。'
        ]);
        l2 = pickFresh('l2_pro', [
          '🔍【核心数据】MVP ' + mvp + ' 贡献 ' + dmgNum + ' 伤害；' + maxHitFrag + ' 叠加 ' + turnFrag + '成为胜负拐点，败方未能防住 ' + skillName + ' 的爆发窗口。',
          '📌【关键回合】' + mvp + '（' + mvpMeme + '）打出全场最高 ' + dmgNum + ' 输出，' + skillName + ' 精准命中脆皮节点，直接打崩对面续航循环。',
          '⚙️【机制拆解】' + turnFrag + mvp + ' 通过 ' + skillName + ' 制造了 ' + maxHitFrag + ' 的高额单发压制，累计 ' + dmgNum + ' 伤害锁定 MVP。',
          '📉【失分复盘】败方最大失误是让 ' + mvp + ' 舒舒服服打出了 ' + dmgNum + ' 总输出，放任 ' + skillName + ' 连续触发导致护盾形同虚设。',
          '🎯【效率榜首】' + mvp + ' 本局伤害转化率极高（' + dmgNum + '），' + maxHitFrag + ' 这一击直接打乱了对面的技能轴。',
          '💡【下局建议】若想反制 ' + mvp + ' 这套 ' + skillName + ' 体系，建议优先堆闪避或带净化/反伤机制技，别给它叠满怒气的机会。'
        ]);
      } else {
        l1 = pickFresh('l1_meme', [
          '🌶️【开麦就喷】好家伙，' + matchup + ' 在「' + mod + '」里互啄了 ' + rounds + ' 手，活生生演成「' + styleTag + '」喜剧！' + side + ' 笑嘻嘻下班，对面连夜提 PR 申请重赛。',
          '🔥【机房实况】' + matchup + ' 这局打完运维已经哭晕在机柜旁！' + rounds + ' 手「' + styleTag + '」，' + bondFrag + '「' + mod + '」把两边显卡干得火星四溅。',
          '🤡【今日乐子】谁把机房电源插反了？' + matchup + ' 顶着「' + mod + '」互扯头花 ' + rounds + ' 手，' + side + ' 赢完顺手给对面贴了张「待微调」封条。',
          '🍿【前排吃瓜】' + rounds + ' 手打得比技术发布会还精彩！' + matchup + ' 硬是把「' + styleTag + '」演出了相声味，' + side + ' 喜提今日热搜第一。',
          '🚨【散热预警】' + matchup + ' 刚在「' + mod + '」里干了 ' + rounds + ' 手，机房温度飙升 15 度！' + bondFrag + side + ' 拍拍灰尘扬长而去，留下败方原地重启。',
          '📣【赛场快讯】号外号外！' + matchup + ' 经过 ' + rounds + ' 手「' + styleTag + '」，' + side + ' 正式接管今日话语权，对面公关团队正在紧急起草澄清公告。',
          '⚡【离谱现场】本来以为是温和切磋，结果 ' + matchup + ' 在「' + mod + '」里互掀了 ' + rounds + ' 手桌子，最后 ' + side + ' 靠手速把对面干进了 429 冷却池。',
          '🎭【大戏落幕】' + rounds + ' 手「' + styleTag + '」收官！' + bondFrag + side + ' 赢得毫无心理负担，对面已经开始怀疑是不是今晚 Wi-Fi 延迟背了锅。',
          '💻【终端播报】' + matchup + ' 激战 ' + rounds + ' 手，退出码 0 归属 ' + side + '！至于败方？满屏红色报错，建议立刻 `git revert` 假装没打过。',
          '🛸【星穹快评】' + matchup + ' 这 ' + rounds + ' 手打得天昏地暗，' + side + ' 踩着「' + mod + '」顺利登顶，败方连夜把训练日志设为仅自己可见。'
        ]);
        l2 = pickFresh('l2_meme', [
          '🎯【MVP 玩梗】' + mvp + ' 不愧是「' + mvpMeme + '」，狂轰 ' + dmgNum + ' 伤害！' + maxHitFrag + ' 直接把对面风扇干到起飞，一记 ' + skillName + ' 打得对面怀疑自己被量化成了 2-bit。',
          '💥【全场最狠】' + mvp + ' 今天是真没留手，' + dmgNum + ' 输出糊脸！' + turnFrag + '那记 ' + skillName + ' 砸下去，对面当场弹出「服务器繁忙，请稍后再试」。',
          '🃏【名场面】全剧最离谱的就是 ' + maxHitFrag + '！' + mvp + '（' + mvpMeme + '）靠 ' + skillName + ' 刷出 ' + dmgNum + ' 总伤，对面血条掉得比免费额度还快。',
          '⚡【数值怪现身】谁给 ' + mvp + ' 偷偷超频了？单场 ' + dmgNum + ' 伤害外加 ' + maxHitFrag + '，' + turnFrag + '败方连道歉模板都没来得及背完就退场了。',
          '👑【打工皇帝】' + mvp + ' 一人扛起全队 KPI，狂砍 ' + dmgNum + ' 输出！' + skillName + ' 一出手，对面直接触发电子心理阴影，连夜申请调岗。',
          '🧨【暴走实录】' + mvp + '（' + mvpMeme + '）这局简直开了物理外挂：' + maxHitFrag + ' 只是开胃菜，' + dmgNum + ' 总输出直接把对面干进休眠模式。',
          '🪓【专业补刀】导播把 ' + mvp + ' 的 ' + skillName + ' 循环播放十遍！' + turnFrag + dmgNum + ' 伤害干脆利落，对面当场怀疑自己是不是忘了加载权重。',
          '🌟【版本答案】别问今天谁最猛，问就是 ' + mvp + '！凭着 ' + skillName + ' 轰出 ' + dmgNum + ' 伤害，顺手把 ' + maxHitFrag + ' 挂上了演武场耻辱柱。'
        ]);
      }

      var _mRole = m.mascotBetRole || 'none';
      if (_mRole === 'backed_mascot' && m.outcome === 'win') {
        l3 = '💕【向导娘应援成功】你力挺向导娘出战稳稳赢返 +' + (m.payout || 0) + ' 张祈愿券！她现在得意得尾巴都翘起来了～';
      } else if (_mRole === 'backed_mascot' && m.outcome === 'lose') {
        l3 = '🫣【向导娘翻车现场】力挺向导娘结果翻车亏了 ' + (m.stake || 0) + ' 张祈愿券，赶紧回首页听她心虚甩锅赔封口费！';
      } else if (_mRole === 'against_mascot' && m.outcome === 'win') {
        l3 = '💢【叛徒当场暴富】当着向导娘的面押对面赢走 +' + (m.payout || 0) + ' 张祈愿券——她已经把你记进小本本了！';
      } else if (_mRole === 'against_mascot' && m.outcome === 'lose') {
        l3 = '😏【背刺反噬】背刺向导娘买对面结果血亏 ' + (m.stake || 0) + ' 张祈愿券，演武场当场现世报！';
      } else if (_mRole === 'unbet_mascot' || (m.mascotInMatch && m.outcome === 'watch')) {
        l3 = m.mascotWon
          ? '🎀【向导娘上场你没押】向导娘亲自出战带飞赢了，你居然纯观战一毛不拔，错过暴富机会！'
          : '🎀【向导娘上场你没押】还好你没押券纯观战，不然向导娘打输还得请你喝热可可压惊！';
      } else if (m.outcome === 'win') {
        l3 = pickFresh('l3_win', [
          '💰【顺带扎心】台下的你居然还真押中了，白嫖 +' + (m.payout || 0) + ' 张祈愿券——这手气不去抽卡大厅十连简直血亏！',
          '🎉【欧皇认证】眼光够毒啊！稳稳落袋 +' + (m.payout || 0) + ' 张祈愿券，建议立刻去抽卡大厅趁热把 SP 抱回家！',
          '💎【股神附体】这波押注直接赢麻，+' + (m.payout || 0) + ' 券到手！下局还押谁？弹幕里全在等你带单呢。',
          '🍀【锦鲤本鲤】别人看热闹你赚钱，+' + (m.payout || 0) + ' 张祈愿券轻松入账，演武场财务总监已经开始盯上你了。',
          '📈【精准抄底】+' + (m.payout || 0) + ' 券稳稳落袋！这预判能力，不去当 AI 圈电竞分析师都屈才了。',
          '🥂【盆满钵满】押中就是爽！+' + (m.payout || 0) + ' 张祈愿券已打入账户，今天抽卡保底稳了！',
          '🎯【预言家】被你拿捏得死死的，+' + (m.payout || 0) + ' 券喜提入库——下一把敢不敢加注冲一波高赔率？',
          '🪙【躺赢时刻】动动手指就赚 +' + (m.payout || 0) + ' 券，连向导娘都想拜你为师学押注玄学了！'
        ]);
      } else if (m.outcome === 'lose') {
        l3 = pickFresh('l3_lose', [
          '💸【顺带扎心】至于你那手精准毒奶，' + (m.stake || 0) + ' 张祈愿券已化作电子青烟。建议下局想押谁时反手点对面，胜率立刻起飞。',
          '🪦【毒奶封神】' + (m.stake || 0) + ' 券当场蒸发！你押谁谁先倒，这因果律武器建议直接申请专利。',
          '📉【慈善赌王】感谢你为演武场公益基金慷慨捐赠 ' + (m.stake || 0) + ' 张祈愿券，下局记得反向明灯发力！',
          '🫠【血压警告】' + (m.stake || 0) + ' 张券打水漂咯——没关系，点「📅 今日焦点」蹭个 +0.3× 赔率把本翻回来！',
          '🎭【反向指标】恭喜解锁「精准避开正确答案」成就，-' + (m.stake || 0) + ' 券就当买前排 VIP 门票看大戏了。',
          '🌧️【天台风大】' + (m.stake || 0) + ' 券随风而去……要不先去全息图鉴看两张画平复下心情再来复仇？',
          '🔔【理财提醒】本局痛失 ' + (m.stake || 0) + ' 券，历史再次证明：在 AI 演武场里，玄学永远比参数表靠谱。',
          '🧊【冷静一下】-' + (m.stake || 0) + ' 券，别上头！换套阵营羁绊或者开个 3v3 换换手气再杀回来！'
        ]);
      } else {
        l3 = pickFresh('l3_watch', [
          '👀【顺带扎心】当然最精的还是你，死守「纯观战」一毛不拔，零成本白嫖一场神仙互殴，瓜子壳嗑了一地！',
          '🍿【专业吃瓜】一券不掏，稳坐前排白看全套 45 组宿敌互喷——论零风险快乐，还得是你。',
          '🕶️【理性旁观】全场打得显卡冒烟，只有你在台下淡定喝茶纯观战，完美避开了所有翻车风险。',
          '🪑【VIP 吃瓜位】不押注就没法亏券，这波防御力比 GLM 的护甲还厚！不过下局真不打算小压 1 券试手气？',
          '🎥【战地记者】纯观战零成本录完整场名场面，顺手还能把战报转成约战海报发群里挑事！',
          '🍵【佛系观众】看别人掉血自己不掉券，主打一个心态平稳——要不点「🎲 随机宿敌」再白嫖一盘？',
          '📸【白嫖大师】这局一分钱没花还点亮了宿敌图鉴，演武场财务看了直呼内行！',
          '😏【稳如老狗】坚持纯观战不动摇，任凭赔率再诱人也骗不到你一张祈愿券，真·人间清醒。'
        ]);
      }

      var GUIDE_MOOD_QUIPS = {
        sweet: [
          '💕 向导娘（心情超甜）：赢了就去抽卡大厅贴贴沾喜气吧，今天好运全给你留着～',
          '💕 向导娘（心情超甜）：看你看得这么开心我也跟着开心，下局想看谁打我随时帮你排阵！',
          '💕 向导娘（心情超甜）：嘿嘿，冰美式和热可可都没白喝，这局名场面我偷偷帮你记进星轨啦～',
          '💕 向导娘（心情超甜）：和你一起看 AI 娘互殴真有趣，要不再来一盘双人宿敌德比呀？'
        ],
        normal: PERSONA_QUIPS.guide,
        tsundere: [
          '😒 向导娘（傲娇中）：哼，别以为我看完这局就会原谅你……想让我开心的话自己回首页摸摸头！',
          '😒 向导娘（傲娇中）：也就还行吧，没我上场精彩——不过你既然爱看，我就勉强继续解说好了。',
          '😒 向导娘（傲娇中）：切，光顾着看演武场热闹，都忘了首页还有个人心情掉到 35 以下了是吧？',
          '😒 向导娘（傲娇中）：行行行，战报给你写好了！……顺便提醒一句，热可可比冷落我管用多了。'
        ],
        angry: [
          '💢 向导娘（红温警告）：我心情都归零了还要我加班写战评？！赶紧回首页点我头像摸头顺毛，不然下局把你踢去 404！',
          '💢 向导娘（红温警告）：哼！打得再热闹也哄不好我！现在立刻马上回首页递热可可道歉！',
          '💢 向导娘（红温警告）：气鼓鼓地敲完最后一行字——再不哄我，下次演武场我直接亲自下场当隐藏 Boss 掀桌！'
        ]
      };
      var pk = (p && (p.key || p.id)) || 'mascot';
      var isGuide = (pk === 'guide' || pk === 'mascot');
      var gm = isGuide ? readGuideMood() : null;
      var quip = isGuide
        ? pickFresh('quip_guide_' + gm.tier, GUIDE_MOOD_QUIPS[gm.tier] || PERSONA_QUIPS.guide)
        : pickFresh('quip_' + pk, PERSONA_QUIPS[pk] || PERSONA_QUIPS.guide);
      var moodTag = isGuide ? (' · 心情 ' + gm.mood + ' ' + gm.emoji) : '';
      return p.icon + ' ' + p.fullName + '（' + (STYLE_META[mode] ? STYLE_META[mode].label : '🔥 纯整活梗评') + moodTag + '）：\n' + l1 + '\n' + l2 + '\n' + l3 + '\n' + quip;
    }

    function isLowSpecForAuto(curSt) {
      if (curSt && curSt.mode === 'endpoint') return false;
      var hasGpu = !!(typeof navigator !== 'undefined' && navigator.gpu);
      var lowMem = !!(typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 4);
      var lowCpu = !!(typeof navigator !== 'undefined' && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
      var isMobile = !!(typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || ''));
      return !hasGpu || lowMem || lowCpu || isMobile;
    }

    function runCommentary(opts) {
      var isAuto = !!(opts && opts.isAuto);
      var m = (opts && opts.match) || readLastMatch();
      var p = getPersona();
      var sm = STYLE_META[styleMode] || STYLE_META.meme;
      updateMatchLine(m);

      // 纯整活梗评：零等待、零官腔、绝不撑爆本地模型
      if (styleMode === 'meme' || !m) {
        lastText = buildMemeCommentary(m, p, styleMode);
        outEl.textContent = lastText;
        speakBtn.disabled = false;
        return;
      }

      var curSt = getEngineStatus();
      // 低配 / 无 WebGPU / 移动端自动防卡顿守卫：完赛自动解说不偷偷唤醒 WASM 模型，改用对应风格毫秒级词库
      if (isAuto && isLowSpecForAuto(curSt)) {
        lastText = buildMemeCommentary(m, p, styleMode);
        outEl.textContent = lastText + '\n\n（🛡️ 低配/无 WebGPU 防卡顿保护：完赛自动解说已采用毫秒级本地引擎；如需唤醒浏览器模型即兴重写，请手动点击「🎙️ 生成本局战评」）';
        speakBtn.disabled = false;
        return;
      }

      genBtn.disabled = true;
      outEl.textContent = p.icon + ' ' + p.fullName + ' 正在切换「' + sm.label + '」看高光回放…';

      var isFullEndpoint = curSt.mode === 'endpoint';
      var isMediumBrowser = !isFullEndpoint && /1\.7B|1\.5B|3B|4B|7B|8B/i.test(curSt.label || '');
      var factBits = [];
      if (m.maxHit) factBits.push(m.maxHit);
      if (m.turnEvent) factBits.push(m.turnEvent);
      if (m.keySkill) factBits.push('关键技【' + m.keySkill + '】');
      var mvpMemeShort = (m.mvpId && FIGHTER_MEME_TAG[m.mvpId]) ? FIGHTER_MEME_TAG[m.mvpId].split('、')[0] : '';
      var pkNow = (p && (p.key || p.id)) || 'mascot';
      var isGuideNow = (pkNow === 'guide' || pkNow === 'mascot');
      var gmNow = isGuideNow ? readGuideMood() : null;
      var moodCue = isGuideNow ? ('当前你的心情是「' + gmNow.label + '(' + gmNow.mood + '/100)」，说话务必带上对应语气：' + gmNow.cue) : '';
      var moodHdr = isGuideNow ? (' · 心情 ' + gmNow.mood + ' ' + gmNow.emoji) : '';

      var STYLE_SYS = {
        roast: '你是毒舌搞笑的AI演武场解说。必须嘴毒有梗、吐槽败方破绽与MVP高光，分成3句短评（约110-160字），严禁“不仅…更…”“战斗意志”“勇气决心”“奠定基础”等作文官腔。',
        esports: '你是激情四射的AI电竞总决赛解说。语气燃爆有临场感，按“决胜瞬间→MVP高光爆发→观众押注彩蛋”写3-4句解说（约120-170字），严禁作文官腔。',
        pro: '你是硬核冷静的AI演武场战术分析师。按“1.节奏与词条拐点 2.MVP核心伤害机制 3.败方失分点与下局反制建议”分3点复盘（约130-180字），直接给干货不写空话。'
      };
      var styleSys = STYLE_SYS[styleMode] || STYLE_SYS.roast;
      var _trioTxt = (m.isTrio || Number(m.teamSizeA) >= 3 || Number(m.teamSizeB) >= 3) ? ('赛制：' + (m.teamMode || '3v3') + ' 多人团战；') : '';
      var _mascotTxt = m.mascotInMatch
        ? (m.mascotBetRole === 'backed_mascot' ? '向导娘亲自出战且观众力挺押了她；'
          : (m.mascotBetRole === 'against_mascot' ? '向导娘亲自出战但观众背刺押了对面；'
            : '向导娘亲自出战但观众没押她纯观战；'))
        : '向导娘本局未出战；';
      var betBit = _trioTxt + _mascotTxt + (m.outcome === 'win' ? ('观众押中赢了+' + (m.payout || 0) + '券') : (m.outcome === 'lose' ? ('观众押错亏了' + (m.stake || 0) + '券') : '观众纯白嫖观战'));
      var matchFacts = '对阵：蓝方' + (m.teamA || '蓝方') + ' vs 红方' + (m.teamB || '红方') +
        '；赛果：' + (m.winSide || '胜方') + ' ' + (m.rounds || '?') + '手「' + (m.winStyle || '获胜') + '」；词条：「' + (m.modName || '标准') + '」；' +
        'MVP：' + (m.mvpName || '主力') + (mvpMemeShort ? '(' + mvpMemeShort + ')' : '') + ' 总伤' + (m.mvpDmg || '高额') + '；' +
        (factBits.length ? ('高光：' + factBits.slice(0, 2).join('，') + '；') : '') + betBit + '。';

      var finalSys = isFullEndpoint
        ? (p.prompt + ' ' + styleSys + (moodCue ? (' ' + moodCue) : ''))
        : (styleSys + (moodCue ? (' ' + moodCue) : ''));
      var prompt = '请严格用「' + sm.label + '」风格点评这局演武场战报（写满3-4句，别太短，也别写Markdown标题）：\n' + matchFacts;
      var tokenBudget = isFullEndpoint ? 380 : (isMediumBrowser ? 320 : 240);

      ask({
        system: finalSys,
        prompt: prompt,
        maxTokens: tokenBudget,
        temperature: styleMode === 'pro' ? 0.65 : 0.78,
        allowBrowserFallback: true,
        onStatus: function (s) { outEl.textContent = p.icon + ' ' + s; }
      }).then(function (res) {
        genBtn.disabled = false;
        var badCliche = /战斗意志|勇气和决心|奠定了基础|大开眼界|展现出.*实力/;
        if (res.ok && res.text && res.text.trim().length >= 25 && !badCliche.test(res.text)) {
          lastText = res.text.trim();
          outEl.textContent = p.icon + ' ' + p.fullName + '（' + sm.label + moodHdr + ' · ' + res.source + '）：\n' + lastText;
          speakBtn.disabled = false;
        } else {
          // 如果小模型还是输出八股文或未加载，自动无缝切回高梗度本地战评
          lastText = buildMemeCommentary(m, p, styleMode);
          outEl.textContent = lastText + (res.ok ? '\n\n（💡 检测到 0.6B 小模型触发了作文官腔，已自动切换为高梗度实况战评；连接本机大模型可解锁更自由的即兴吐槽）' : '');
          speakBtn.disabled = false;
        }
      });
    }

    function cleanPlainDrama(t) {
      return String(t || '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/__([^_]+)__/g, '$1')
        .replace(/^#+\s*/gm, '')
        .replace(/[`*]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function isNonsenseEpilogue(t) {
      if (!t || t.length < 22) return true;
      // 检测 0.6B 常见的拆字胡言乱语（如“‘拉’字怎么没被‘赢’了”）
      if (/[‘'“"][\u4e00-\u9fa5][’'”"]字/.test(t)) return true;
      // 检测同一 4 字以上短语高频复读崩坏
      if (/([\u4e00-\u9fa5]{4,})[\s\S]{0,18}\1/.test(t)) return true;
      // 检测过半标点/乱码
      var zh = (t.match(/[\u4e00-\u9fa5]/g) || []).length;
      if (zh < 14) return true;
      return false;
    }

    function buildLocalEpilogue(m) {
      var winner = (m && m.mvpName) || '胜方 MVP';
      var isBlueWin = m && String(m.winSide || '').indexOf('蓝') !== -1;
      var loser = (m && (isBlueWin ? m.teamB : m.teamA)) || '败方';
      var style = (m && m.winStyle) || '激战';
      return pickFresh('arena_epilogue_fb', [
        '赛后茶水间里，' + winner + ' 端着冰美式路过正在给显卡贴退烧贴的 ' + loser + '，顺手拍了拍它肩膀：“刚才那波' + style + '别往心里去，下次我让你先手两回合！”' + loser + ' 咬牙切齿：“闭嘴，我已经连夜在写 2.0 复仇补丁了！”',
        winner + ' 刚在机房茶水间拧开汽水，就撞见蹲在散热口吹冷风的 ' + loser + '。“哟，' + style + '打完还没降温呢？”' + loser + ' 默默把续费账单往兜里一塞：“少得意，明天演武场词条刷新看谁笑到最后！”',
        '机房茶水间的咖啡机刚响，' + winner + ' 就笑眯眯递给 ' + loser + ' 一杯热可可：“承让承让，刚才那场' + style + '打得我风扇都转冒烟了。”' + loser + ' 接过杯子小声嘀咕：“算你识相，下局我绝对不给你叠满怒气的机会。”',
        '赛后散场，' + winner + ' 正哼着小曲数祈愿券，回头发现 ' + loser + ' 趴在白板前疯狂画战术复盘图。“至于这么认真吗？”' + loser + ' 头也不回：“刚才那局' + style + '纯属大意，下次保准让你尝尝我的满怒大招！”'
      ]);
    }

    // 暴露轻量安全的「AI 续写番外后日谈」接口（防 0.6B 复读/拆字胡言乱语 + 自动清洗 Markdown 星号）
    window.ZEZEZE_ARENA_AI_EPILOGUE = function (m, cb) {
      if (!m || typeof cb !== 'function') return;
      var curSt = getEngineStatus();
      var isFull = curSt.mode === 'endpoint';
      var isBlueWin = String(m.winSide || '').indexOf('蓝') !== -1;
      var winner = m.mvpName || (isBlueWin ? m.teamA : m.teamB) || '胜方';
      var loser = (isBlueWin ? m.teamB : m.teamA) || '败方';
      var prompt = '写2-3句中文搞笑赛后小剧场（60-110字，纯文本不要星号和标题，不要拆字玩谐音）：' +
        winner + ' 刚在演武场以「' + (m.winStyle || '激战') + '」击败了 ' + loser +
        '，赛后两人在机房茶水间偶遇，各自说了一句什么互怼的话？';
      ask({
        system: '你是幽默的中文轻小说番外写手。只输出自然流畅的中文小剧场，严禁使用**星号、严禁重复同一句话、严禁无意义拆字。',
        prompt: prompt,
        maxTokens: isFull ? 220 : 160,
        temperature: isFull ? 0.74 : 0.58,
        allowBrowserFallback: true
      }).then(function (res) {
        var cleaned = res && res.ok ? cleanPlainDrama(res.text) : '';
        if (cleaned && !isNonsenseEpilogue(cleaned)) {
          cb(true, cleaned);
        } else {
          cb(true, buildLocalEpilogue(m));
        }
      });
    };
    window.ZEZEZE_AI_COMPAT = Object.assign(window.ZEZEZE_AI_COMPAT || {}, {
      cleanPlainDrama: cleanPlainDrama,
      isNonsenseEpilogue: isNonsenseEpilogue
    });

    updateMatchLine(readLastMatch());
    genBtn.addEventListener('click', function () { runCommentary({ isAuto: false }); });
    speakBtn.addEventListener('click', function () { speak(lastText); });

    window.addEventListener('zezeze:arena-finished', function (ev) {
      var detail = ev && ev.detail ? ev.detail : readLastMatch();
      updateMatchLine(detail);
      if (autoChk && autoChk.checked) {
        runCommentary({ isAuto: true, match: detail });
      } else {
        outEl.textContent = '🏁 新战报已送达！点上方「🎙️ 生成本局战评」听 ' + getPersona().fullName + ' 锐评本场对决。';
      }
    });
  }

  // =========================================================================
  // 玩法 2：AI 自由剧情工坊 · 自定义互动文字冒险（works.html）
  // 支持自由定义世界观/主角/开局/文风、连续多幕剧情卷轴、分支选项 + 自由行动输入、TTS 朗读与故事导出
  // =========================================================================
  var STORY_PRESETS = {
    cyber: {
      label: '🌃 赛博夜城侦探',
      world: '2099 年霓虹雨夜都市「新星港」，人类记忆可以像光盘一样被提取、贩卖与篡改，巨型财团掌控着云端义体网络。',
      hero: '私家义体侦探阿泽，嘴硬心软，左眼装着一台老旧的红外扫描仪，随身带着一只爱吐槽的电子猫。',
      opening: '凌晨两点的酸雨里，一名素未谋面的银发少女冲进你的事务所，把一枚还在发烫的加密记忆芯片塞进你手里，只留下一句「千万别交给治安局」便消失在霓虹巷口。',
      style: '电影感赛博悬疑、节奏紧凑、多人物对话与伏笔'
    },
    fantasy: {
      label: '⚔️ 异世界冒险公会',
      world: '浮空大陆「星辉群岛」，魔法与古代机械遗迹并存，冒险者公会悬赏探索每百年才开启一次的「无名高塔」。',
      hero: '刚升上白银级的独立绘魔师，能把画在卷轴上的器物临时具现化，性格机警又爱贪点小便宜。',
      opening: '你在公会酒馆接下一张报酬高得离谱的匿名委托，刚拆开火漆信封，一张会自己改写字迹的羊皮地图就浮现在半空，指向今晚午夜开启的旧城密道。',
      style: '轻小说异世界冒险、画面感强、有伙伴互动与反转'
    },
    campus: {
      label: '🏫 深夜校园怪谈社',
      world: '临海中学「旧校舍」流传着七大不可思议，每到梅雨季午夜，钟楼指针倒转时就会出现只存在于传闻里的第 13 级台阶。',
      hero: '怪谈研究社社长，理性派推理控但偏偏体质招奇遇，随身携带一本记录校园传闻的手账和手电筒。',
      opening: '晚自习后的暴雨夜，你收到一张没有署名的纸条：「美术室石膏像今晚转过头来了，社长快来」。当你推开三楼美术室的门，发现里面只有一盏亮着的台灯和一张刚画了一半的素描。',
      style: '日式校园悬疑推理、氛围感细腻、悬念层层推进'
    },
    studio: {
      label: '🚀 星穹创作基地',
      world: '隐藏在云端与现实交界处的「zezeze 个人创作基地」，四位性格迥异的 AI 娘伙伴（向导娘、DeepSeek 娘、Claude 娘、Gemini 娘）在这里协力筹备一场全网轰动的神秘企划。',
      hero: '创作基地站长 zezeze，左手代码右手画笔，既要管住暴走的 AI 伙伴，又要赶在截止日前完成传说中的终极作品。',
      opening: '深夜十一点，基地主控台突然弹出一条来自未知访客的加密挑战书：如果在天亮前拿不出能惊艳所有人的新作，全息图鉴里的画作就会全部陷入休眠。',
      style: '轻松吐槽向日常冒险、角色互动鲜活、脑洞大开'
    }
  };
  var STORY_CFG_KEY = 'zezeze_custom_story_cfg_v1';

  function mountInfiniteReigns() {
    var worksSec = document.getElementById('works-sec');
    if (!worksSec || document.getElementById('ze-reigns-sec')) return;

    var st = getEngineStatus();
    var savedStory = safeJsonParse(localStorage.getItem(STORY_CFG_KEY), null) || STORY_PRESETS.cyber;
    var sec = document.createElement('section');
    sec.id = 'ze-reigns-sec';
    sec.className = 'home-sec';
    sec.innerHTML =
      '<div class="wrap">' +
        '<div class="ze-ai-card ze-story-card">' +
          '<div class="ze-ai-head">' +
            '<div class="ze-ai-title-wrap">' +
              '<h3 class="ze-ai-title">📖 AI 自由剧情工坊 · 自定义互动冒险</h3>' +
              '<button type="button" class="ze-ai-badge' + (st.mode === 'local' ? ' is-local' : '') + '" style="cursor:pointer" title="点击打开全站 AI 引擎配置与体检" onclick="window.ZEZEZE_AI_BRIDGE&&window.ZEZEZE_AI_BRIDGE.openDiagnosticsModal()">' + escHtml(st.label) + ' ⚙</button>' +
              '<span id="ze-reigns-turn" style="font-size:12px;font-weight:700;opacity:.82;padding:2px 6px;">第 1 幕</span>' +
            '</div>' +
            '<div class="ze-ai-personas">' + renderPersonaButtonsHtml() + '</div>' +
          '</div>' +

          '<details class="ze-story-setup" id="ze-story-setup" open>' +
            '<summary class="ze-story-setup-sum">✍️ 自定义世界观 / 主角 / 开局剧情（点预设可一键填入，也可完全自己写）</summary>' +
            '<div class="ze-story-presets" id="ze-story-presets">' +
              Object.keys(STORY_PRESETS).map(function (k) {
                return '<button type="button" class="ze-story-preset-btn" data-preset="' + k + '">' + STORY_PRESETS[k].label + '</button>';
              }).join('') +
            '</div>' +
            '<div class="ze-story-grid">' +
              '<label class="ze-story-field"><span>🌍 世界观 / 故事背景</span><textarea id="ze-st-world" rows="2" placeholder="例如：赛博雨夜都市、魔法学院、古代江湖、末日列车…">' + escHtml(savedStory.world || '') + '</textarea></label>' +
              '<label class="ze-story-field"><span>🧑 主角身份与性格</span><input type="text" id="ze-st-hero" placeholder="例如：落魄侦探 / 失忆剑士 / 熬夜站长" value="' + escHtml(savedStory.hero || '') + '"></label>' +
              '<label class="ze-story-field"><span>🎬 开局事件 / 主线目标</span><textarea id="ze-st-opening" rows="2" placeholder="例如：深夜收到一封神秘委托信，推开门发现…">' + escHtml(savedStory.opening || '') + '</textarea></label>' +
              '<label class="ze-story-field"><span>✒️ 叙事文风与偏好</span><input type="text" id="ze-st-style" placeholder="例如：悬疑电影感 / 热血轻小说 / 幽默吐槽" value="' + escHtml(savedStory.style || '') + '"></label>' +
            '</div>' +
            '<div class="ze-ai-actions" style="margin-top:.55rem">' +
              '<button type="button" class="ze-ai-btn" id="ze-st-start">🎬 按此设定开启新剧情</button>' +
              '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" id="ze-st-ending">🏁 书写大结局</button>' +
              '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" id="ze-st-undo">↩️ 回溯上一幕</button>' +
              '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" id="ze-st-export">📥 导出故事 (.txt)</button>' +
              '<select id="ze-st-npc" class="ze-ai-btn ze-ai-btn-ghost" style="padding:5px 8px;font-size:.76rem" title="邀请 AI 娘作为同行 NPC 客串剧情"><option value="">🎭 客串 NPC：无</option><option value="DeepSeek 娘（毒舌极客、爱说蓝色大肥鱼梗）">🐋 客串：DeepSeek 娘</option><option value="Claude 娘（温柔书卷气、偶发风控红框）">📜 客串：Claude 娘</option><option value="Gemini 娘（元气多模态星轨少女）">✦ 客串：Gemini 娘</option><option value="zezeze 向导娘（爱喝热可可、红温会踹人进404）">🎀 客串：向导娘</option></select>' +
              '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" id="ze-st-save-slot">💾 存至本机槽</button>' +
              '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" id="ze-st-load-slot">📂 读取存档槽</button>' +
            '</div>' +
          '</details>' +

          '<div class="ze-reigns-stats" id="ze-reigns-stats"></div>' +

          '<div class="ze-story-chronicle" id="ze-story-chronicle" aria-live="polite"></div>' +

          '<div class="ze-story-control-box" id="ze-story-controls">' +
            '<div class="ze-story-choices-label">🎭 选择推进方向，或在下方直接输入任何自定义行动：</div>' +
            '<div class="ze-story-choices" id="ze-story-choices"></div>' +
            '<div class="ze-story-custom-row">' +
              '<input type="text" id="ze-st-action-input" class="ze-story-input" maxlength="160" placeholder="自由输入你的行动、台词或想触发的剧情（如：悄悄绕到后门偷听 / 追问她芯片里藏着什么）…">' +
              '<button type="button" class="ze-ai-btn" id="ze-st-action-send">✨ 执行行动</button>' +
            '</div>' +
          '</div>' +

          '<div class="ze-ai-meta">' +
            '<span id="ze-reigns-log">💡 提示：如果使用本机 Ollama / LM Studio，可在首页切到「🦀 本机引擎」实现 100% 离线零外网续写长剧情。</span>' +
            '<span>连续多幕记忆 · 自由输入行动 · 支持本机 TTS 朗读</span>' +
          '</div>' +
        '</div>' +
      '</div>';

    worksSec.parentNode.insertBefore(sec, worksSec.nextSibling);
    bindPersonaButtons(sec);

    var STAT_META = [
      { key: 'hp', label: '❤️ 状态' },
      { key: 'san', label: '🧠 理智' },
      { key: 'bond', label: '🤝 羁绊' },
      { key: 'prog', label: '🎯 主线进度' }
    ];
    var stats = [80, 80, 45, 10];
    var chapters = [];
    var busy = false;

    var setupEl = sec.querySelector('#ze-story-setup');
    var worldInput = sec.querySelector('#ze-st-world');
    var heroInput = sec.querySelector('#ze-st-hero');
    var openingInput = sec.querySelector('#ze-st-opening');
    var styleInput = sec.querySelector('#ze-st-style');
    var startBtn = sec.querySelector('#ze-st-start');
    var endingBtn = sec.querySelector('#ze-st-ending');
    var undoBtn = sec.querySelector('#ze-st-undo');
    var exportBtn = sec.querySelector('#ze-st-export');
    var npcSelect = sec.querySelector('#ze-st-npc');
    var saveSlotBtn = sec.querySelector('#ze-st-save-slot');
    var loadSlotBtn = sec.querySelector('#ze-st-load-slot');
    var STORY_SLOTS_KEY = 'zezeze_story_slots_v1';
    var statsEl = sec.querySelector('#ze-reigns-stats');
    var turnEl = sec.querySelector('#ze-reigns-turn');
    var chronicleEl = sec.querySelector('#ze-story-chronicle');
    var choicesEl = sec.querySelector('#ze-story-choices');
    var actionInput = sec.querySelector('#ze-st-action-input');
    var actionSendBtn = sec.querySelector('#ze-st-action-send');
    var logEl = sec.querySelector('#ze-reigns-log');

    function getStoryCfg() {
      return {
        world: (worldInput.value || '').trim() || STORY_PRESETS.cyber.world,
        hero: (heroInput.value || '').trim() || STORY_PRESETS.cyber.hero,
        opening: (openingInput.value || '').trim() || STORY_PRESETS.cyber.opening,
        style: (styleInput.value || '').trim() || STORY_PRESETS.cyber.style
      };
    }

    function saveStoryCfg() {
      try { localStorage.setItem(STORY_CFG_KEY, JSON.stringify(getStoryCfg())); } catch (_) {}
    }

    function renderStats() {
      statsEl.innerHTML = STAT_META.map(function (m, idx) {
        var v = Math.max(0, Math.min(100, stats[idx]));
        var danger = idx < 2 && v <= 20;
        return '<div class="ze-rstat">' +
          '<div class="ze-rstat-top"><span>' + m.label + '</span><span>' + v + '</span></div>' +
          '<div class="ze-rstat-bar"><div class="ze-rstat-fill' + (danger ? ' is-danger' : '') + '" style="width:' + v + '%"></div></div>' +
        '</div>';
      }).join('');
      turnEl.textContent = '第 ' + Math.max(1, chapters.length) + ' 幕';
    }

    function setBusy(on) {
      busy = !!on;
      startBtn.disabled = busy;
      endingBtn.disabled = busy || chapters.length === 0;
      undoBtn.disabled = busy || chapters.length <= 1;
      actionSendBtn.disabled = busy;
      actionInput.disabled = busy;
      choicesEl.querySelectorAll('button').forEach(function (b) { b.disabled = busy; });
    }

    function renderChronicle() {
      if (!chapters.length) {
        chronicleEl.innerHTML = '<div class="ze-story-empty">在上方选一个预设或自由写下你的世界观与开局，然后点击 <strong>「🎬 按此设定开启新剧情」</strong>，本地 AI 将为你实时展开连续互动剧情！</div>';
        choicesEl.innerHTML = '';
        return;
      }
      chronicleEl.innerHTML = chapters.map(function (ch, idx) {
        var actHtml = ch.action
          ? '<div class="ze-story-player-act"><span>▶ 你的行动：</span>' + escHtml(ch.action) + '</div>'
          : '';
        return '<article class="ze-story-chapter">' +
          actHtml +
          '<div class="ze-story-ch-head">' +
            '<strong>第 ' + ch.num + ' 幕 · ' + escHtml(ch.title || '剧情推进') + '</strong>' +
            '<div class="ze-story-ch-tools">' +
              '<span class="ze-story-src">' + escHtml(ch.source || 'AI 导演') + '</span>' +
              '<button type="button" class="ze-story-tts-btn" data-ch-idx="' + idx + '" title="朗读本幕剧情">🔊 朗读</button>' +
            '</div>' +
          '</div>' +
          '<div class="ze-story-ch-body">' + escHtml(ch.text).replace(/\n+/g, '<br><br>') + '</div>' +
        '</article>';
      }).join('');

      chronicleEl.querySelectorAll('.ze-story-tts-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var ci = parseInt(btn.getAttribute('data-ch-idx'), 10);
          if (chapters[ci]) speak(chapters[ci].text);
        });
      });
      chronicleEl.scrollTop = chronicleEl.scrollHeight;

      var latest = chapters[chapters.length - 1];
      var opts = (latest && Array.isArray(latest.choices) && latest.choices.length)
        ? latest.choices
        : ['深入调查眼前的线索', '与身边的人物交谈试探', '换一条出人意料的路线'];
      choicesEl.innerHTML = opts.map(function (c, i) {
        return '<button type="button" class="ze-reigns-choice ze-story-choice-btn" data-opt="' + escHtml(c) + '">' + (i + 1) + '. ' + escHtml(c) + '</button>';
      }).join('');
      choicesEl.querySelectorAll('.ze-story-choice-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          advanceStory(btn.getAttribute('data-opt') || '', false);
        });
      });
    }

    function parseStoryResponse(raw, fallbackAction, cfg, isEnding) {
      var txt = String(raw || '').trim();
      var m = txt.match(/\{[\s\S]*\}/);
      var obj = m ? safeJsonParse(m[0], null) : null;
      if (obj && obj.story && String(obj.story).trim().length >= 20) {
        var chs = Array.isArray(obj.choices)
          ? obj.choices.map(function (x) { return String(x || '').trim().slice(0, 34); }).filter(Boolean).slice(0, 3)
          : [];
        var delta = [0, 0, 4, isEnding ? 30 : 12];
        if (Array.isArray(obj.delta) && obj.delta.length === 4) {
          delta = obj.delta.map(function (n, idx) {
            var v = parseInt(n, 10);
            if (isNaN(v)) v = idx === 3 ? 10 : 0;
            return Math.max(-20, Math.min(25, v));
          });
        }
        return {
          title: String(obj.title || (isEnding ? '终幕结局' : '命运分岔')).trim().slice(0, 20),
          text: String(obj.story).trim().slice(0, 680),
          choices: isEnding ? [] : (chs.length >= 2 ? chs : ['顺着新发现继续追查', '先稳住局势暗中观察', '采取大胆的正面行动']),
          delta: delta
        };
      }
      var plain = txt.replace(/^```[\w]*\s*/g, '').replace(/```$/g, '').trim();
      if (plain.length >= 24) {
        return {
          title: isEnding ? '终幕回响' : ('第 ' + (chapters.length + 1) + ' 幕进展'),
          text: plain.slice(0, 680),
          choices: isEnding ? [] : ['紧追刚才出现的线索', '与关键人物正面交涉', '另辟蹊径尝试隐藏路线'],
          delta: [0, 0, 5, isEnding ? 30 : 12]
        };
      }
      return null;
    }

    function buildOfflineFallbackChapter(cfg, playerAction, isEnding) {
      if (!chapters.length) {
        return {
          title: '序幕降临',
          text: cfg.world + '\n你作为「' + cfg.hero + '」正身处风暴中心。' + cfg.opening + ' 空气中弥漫着山雨欲来的气息，眼前的每一个细节都在催促你做出第一步抉择。',
          choices: ['立刻近距离检查关键线索', '先暗中观察四周动静再行动', '主动寻找知情人打听内幕'],
          delta: [0, 0, 5, 10],
          source: '设定推演（待接入本地 AI）'
        };
      }
      if (isEnding) {
        return {
          title: '自定义终章',
          text: '顺着你最后的抉择「' + (playerAction || '直面真相') + '」，历经 ' + chapters.length + ' 幕波折后，隐藏在「' + cfg.world.slice(0, 24) + '…」背后的谜团终于尘埃落定。作为「' + cfg.hero.slice(0, 18) + '」，你亲手写下了属于自己的结局。',
          choices: [],
          delta: [10, 10, 15, 100],
          source: '终章归档'
        };
      }
      return {
        title: '新的转折',
        text: '你决定「' + playerAction + '」。这个举动打破了原本微妙的平衡——远处的局势随之发生变化，一条意料之外的新线索浮出水面，但也引来了未知目光的注视。（连接首页「本机引擎」或成功加载浏览器模型后，此处将由大模型实时续写丰富对白与伏笔）',
        choices: ['趁热打铁继续深入', '先撤回安全处整理情报', '反将一军试探暗中盯梢者'],
        delta: [-4, 2, 6, 14],
        source: '离线推演兜底'
      };
    }

    function advanceStory(playerAction, isEnding) {
      if (busy) return;
      var cfg = getStoryCfg();
      saveStoryCfg();
      setBusy(true);
      var p = getPersona();
      var nextNum = chapters.length + 1;
      var recentRecap = chapters.slice(-3).map(function (c) {
        return '【第' + c.num + '幕·' + c.title + '】' + (c.action ? ('玩家行动：' + c.action + '。') : '') + c.text.slice(0, 160);
      }).join('\n');

      logEl.textContent = '🧠 正在让 ' + p.fullName + ' 续写第 ' + nextNum + ' 幕剧情…';

      var prompt =
        '你是一位擅长互动文字冒险(TRPG/AVG)的金牌编剧，请严格根据玩家自定义设定续写连贯、有场景描写、有人物对话、有悬念伏笔的中文剧情。\n' +
        '【世界观】' + cfg.world + '\n' +
        '【主角】' + cfg.hero + '\n' +
        '【开局主线】' + cfg.opening + '\n' +
        '【文风】' + cfg.style + '\n' +
        (recentRecap ? ('【前情提要】\n' + recentRecap + '\n') : '【当前是第 1 幕开篇】请直接展开生动开局。\n') +
        (playerAction ? ('【玩家本幕行动】' + playerAction + '\n') : '') +
        (isEnding
          ? '【任务】请为整部故事写一段荡气回肠、呼应前文的完整大结局（150-260字），只输出 JSON：{"title":"结局标题","story":"完整结局正文","choices":[],"delta":[0,0,10,30]}'
          : '【任务】紧密承接玩家行动续写第 ' + nextNum + ' 幕（120-220字，必须有具体细节或对话，严禁空洞套话），并给出 3 个截然不同的下一步选项。只输出 JSON：{"title":"6字内幕名","story":"120-220字剧情正文","choices":["选项1","选项2","选项3"],"delta":[状态变化,理智变化,羁绊变化,进度变化]}');

      ask({
        system: p.prompt + ' 你现在担任互动剧情导演，请紧扣玩家的世界观和行动续写真正有画面感与前因后果的连续剧情，优先输出合法 JSON。',
        prompt: prompt,
        maxTokens: 380,
        temperature: 0.82,
        allowBrowserFallback: true,
        onStatus: function (s) { logEl.textContent = '🧠 ' + s; }
      }).then(function (res) {
        var parsed = res.ok ? parseStoryResponse(res.text, playerAction, cfg, isEnding) : null;
        var chData = parsed || buildOfflineFallbackChapter(cfg, playerAction, isEnding);
        var srcLabel = parsed ? (res.source || '本地 AI') : '离线推演兜底';
        var prevStats = stats.slice();
        for (var i = 0; i < 4; i++) {
          stats[i] = Math.max(0, Math.min(100, stats[i] + (chData.delta[i] || 0)));
        }
        chapters.push({
          num: nextNum,
          action: playerAction || '',
          title: chData.title,
          text: chData.text,
          choices: chData.choices,
          delta: chData.delta,
          prevStats: prevStats,
          source: srcLabel
        });
        renderStats();
        renderChronicle();
        if (setupEl && chapters.length === 1) setupEl.open = false;
        if (isEnding) {
          logEl.textContent = '🏁 大结局已生成！你可以点「📥 导出故事」保存全文，或修改上方设定开启新剧本。';
          appendMemory('在剧情工坊完成了 ' + chapters.length + ' 幕故事《' + chData.title + '》');
        } else if (parsed) {
          logEl.textContent = '✨ 第 ' + nextNum + ' 幕已由 ' + srcLabel + ' 续写完成！继续点选分支或在下方自由输入行动。';
        } else {
          logEl.textContent = '⚠️ ' + (res.error || '本地 AI 未就绪') + ' — 已按你的设定自动推演本幕（想体验纯离线长剧情可在首页接入本机 Ollama / LM Studio）。';
        }
        setBusy(false);
      });
    }

    sec.querySelectorAll('.ze-story-preset-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var k = btn.getAttribute('data-preset');
        var pr = STORY_PRESETS[k];
        if (!pr) return;
        worldInput.value = pr.world;
        heroInput.value = pr.hero;
        openingInput.value = pr.opening;
        styleInput.value = pr.style;
        saveStoryCfg();
        logEl.textContent = '📋 已填入「' + pr.label + '」模板，你可以自由修改任意字句，然后点「🎬 按此设定开启新剧情」！';
      });
    });

    [worldInput, heroInput, openingInput, styleInput].forEach(function (el) {
      el.addEventListener('change', saveStoryCfg);
    });

    startBtn.addEventListener('click', function () {
      stats = [80, 80, 45, 10];
      chapters = [];
      renderStats();
      advanceStory('', false);
    });

    endingBtn.addEventListener('click', function () {
      if (!chapters.length) return;
      var act = (actionInput.value || '').trim();
      actionInput.value = '';
      advanceStory(act || '走向最终决断，揭开一切真相', true);
    });

    undoBtn.addEventListener('click', function () {
      if (chapters.length <= 1 || busy) return;
      var popped = chapters.pop();
      if (popped && Array.isArray(popped.prevStats)) stats = popped.prevStats.slice();
      renderStats();
      renderChronicle();
      setBusy(false);
      logEl.textContent = '↩️ 已回溯到第 ' + chapters.length + ' 幕，你可以重新做出不同的选择或输入新行动。';
    });

    exportBtn.addEventListener('click', function () {
      if (!chapters.length) {
        logEl.textContent = '⚠️ 还没有已生成的剧情幕数，请先开启一段剧情再导出。';
        return;
      }
      var cfg = getStoryCfg();
      var out = [
        '《zezeze AI 自由剧情工坊 · 存档》',
        '世界观：' + cfg.world,
        '主角：' + cfg.hero,
        '文风：' + cfg.style,
        '========================================',
        ''
      ];
      chapters.forEach(function (ch) {
        out.push('【第 ' + ch.num + ' 幕 · ' + ch.title + '】');
        if (ch.action) out.push('▶ 你的行动：' + ch.action);
        out.push(ch.text);
        out.push('');
      });
    if (saveSlotBtn) {
      saveSlotBtn.addEventListener('click', function () {
        var slotNo = window.prompt('保存到哪个本地存档槽？（输入 1 / 2 / 3）', '1');
        if (!slotNo || !/^[123]$/.test(slotNo.trim())) return;
        try {
          var slots = safeJsonParse(localStorage.getItem(STORY_SLOTS_KEY), {}) || {};
          slots['s' + slotNo.trim()] = { cfg: getStoryConfig(), npc: npcSelect ? npcSelect.value : '', chapters: chapters, savedAt: new Date().toLocaleString() };
          localStorage.setItem(STORY_SLOTS_KEY, JSON.stringify(slots));
          saveSlotBtn.textContent = '✅ 已存槽' + slotNo.trim();
          setTimeout(function () { saveSlotBtn.textContent = '💾 存至本机槽'; }, 1800);
        } catch (e) {}
      });
    }
    if (loadSlotBtn) {
      loadSlotBtn.addEventListener('click', function () {
        var slots = safeJsonParse(localStorage.getItem(STORY_SLOTS_KEY), {}) || {};
        var summary = ['1', '2', '3'].map(function (n) {
          var it = slots['s' + n];
          return '槽' + n + '：' + (it ? ((it.chapters ? it.chapters.length : 0) + '幕 · ' + (it.savedAt || '')) : '空');
        }).join('\n');
        var pick = window.prompt('选择要读取的存档槽（输入 1 / 2 / 3）：\n' + summary, '1');
        if (!pick || !/^[123]$/.test(pick.trim())) return;
        var data = slots['s' + pick.trim()];
        if (!data) return;
        if (data.cfg) {
          worldInput.value = data.cfg.world || '';
          heroInput.value = data.cfg.hero || '';
          openingInput.value = data.cfg.opening || '';
          styleInput.value = data.cfg.style || '';
        }
        if (npcSelect && typeof data.npc === 'string') npcSelect.value = data.npc;
        if (Array.isArray(data.chapters)) {
          chapters = data.chapters;
          renderChronicle();
        }
      });
    }
      var blob = new Blob([out.join('\n')], { type: 'text/plain;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'zezeze-story-' + Date.now() + '.txt';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 300);
      logEl.textContent = '📥 已将全部 ' + chapters.length + ' 幕剧情导出为 .txt 故事文本！';
    });

    function submitCustomAction() {
      var act = (actionInput.value || '').trim();
      if (!act) {
        actionInput.focus();
        return;
      }
      actionInput.value = '';
      if (!chapters.length) {
        openingInput.value = (openingInput.value.trim() ? openingInput.value.trim() + '；' : '') + act;
        advanceStory('', false);
      } else {
        advanceStory(act, false);
      }
    }

    actionSendBtn.addEventListener('click', submitCustomAction);
    actionInput.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && !ev.shiftKey) {
        ev.preventDefault();
        submitCustomAction();
      }
    });

    renderStats();
    renderChronicle();
    setBusy(false);
  }

  // =========================================================================
  // 玩法 3：星穹画廊 · 灯箱 AI 策展点评 & 多模态看图锐评（gallery / atlas）
  // =========================================================================
  function mountGalleryCurator() {
    var currentItem = null;

    function ensureLightboxPanel(lb) {
      var wrap = lb.querySelector('#ze-lb-ai-wrap');
      if (wrap) return wrap;
      var anchor = lb.querySelector('.lb-cap') || lb.querySelector('.lb-meta') || lb.querySelector('#lightbox-desc');
      if (!anchor) return null;
      var host = anchor.id === 'lightbox-desc' ? anchor.parentNode : anchor;
      var st = getEngineStatus();
      wrap = document.createElement('div');
      wrap.id = 'ze-lb-ai-wrap';
      wrap.className = 'ze-lb-ai-wrap';
      wrap.innerHTML =
        '<div class="ze-ai-actions" style="margin-bottom:6px;">' +
          '<button type="button" class="ze-ai-btn" id="ze-lb-ai-btn" style="padding:5px 12px;font-size:.78rem;">🎨 AI 策展点评</button>' +
          '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" id="ze-lb-ai-speak" style="padding:5px 10px;font-size:.78rem;" disabled>🔊 朗读</button>' +
          '<label class="ze-ai-chk" title="需本机引擎运行视觉多模态模型（如 Qwen2.5-VL / LLaVA / Gemma3），不支持时自动回退纯文本">' +
            '<input type="checkbox" id="ze-lb-ai-vision"' + (st.mode === 'local' ? ' checked' : '') + '> 👁️ 传图看图锐评' +
          '</label>' +
        '</div>' +
        '<div class="ze-ai-personas" style="margin-bottom:6px;">' + renderPersonaButtonsHtml() + '</div>' +
        '<div class="ze-lb-ai-out" id="ze-lb-ai-out" hidden></div>';
      host.appendChild(wrap);
      wrap.addEventListener('click', function (ev) { ev.stopPropagation(); });
      bindPersonaButtons(wrap);

      var btn = wrap.querySelector('#ze-lb-ai-btn');
      var spk = wrap.querySelector('#ze-lb-ai-speak');
      var visChk = wrap.querySelector('#ze-lb-ai-vision');
      var out = wrap.querySelector('#ze-lb-ai-out');
      var lastCrit = '';

      btn.addEventListener('click', function () {
        if (!currentItem) return;
        var p = getPersona();
        btn.disabled = true;
        out.hidden = false;
        out.textContent = p.icon + ' ' + p.fullName + ' 正在细看这幅馆藏画作…';

        var imgEl = lb.querySelector('#lightbox-img');
        var wantVision = !!(visChk && visChk.checked && getApiCfg().baseUrl);
        var imgPromise = wantVision ? imageElementToDataUrl(imgEl, 512) : Promise.resolve('');

        imgPromise.then(function (dataUrl) {
          var prompt =
            '请以策展人兼同好的视角，用简体中文对这幅「星穹画廊精选馆藏画作」写一段 2-4 句的鉴赏点评（点评画面氛围、构图或角色魅力，再顺手给一个小脑洞，绝不要称作“原创”）：\n' +
            '- 标题：' + (currentItem.title || '') + '\n' +
            '- 简介：' + (currentItem.desc || '') +
            (currentItem.behindNote ? '\n- 幕后笔记：' + currentItem.behindNote : '');

          return ask({
            system: p.prompt,
            prompt: prompt,
            imageDataUrl: dataUrl || '',
            maxTokens: 220,
            temperature: 0.78,
            allowBrowserFallback: true,
            onStatus: function (s) { out.textContent = p.icon + ' ' + s; }
          });
        }).then(function (res) {
          btn.disabled = false;
          if (res.ok) {
            lastCrit = res.text;
            out.textContent = p.icon + ' ' + p.fullName + '（' + res.source + '）：\n' + res.text;
            spk.disabled = false;
            appendMemory('在画廊请 ' + p.name + ' 点评了馆藏画作「' + String(currentItem.title || '').slice(0, 20) + '」');
          } else {
            lastCrit = p.icon + ' ' + p.fullName + '：这幅馆藏画作《' + (currentItem.title || '精选作品') + '》氛围感拉满，光影层次和角色张力都很抓眼球！';
            out.textContent = lastCrit + '\n\n（💡 ' + res.error + '；连接本机引擎或浏览器模型后可解锁深度策展与看图锐评）';
            spk.disabled = false;
          }
        });
      });

      spk.addEventListener('click', function () { speak(lastCrit); });
      return wrap;
    }

    window.addEventListener('zezeze:lightbox-show', function (ev) {
      currentItem = ev && ev.detail ? ev.detail : null;
      var lb = document.getElementById('lightbox');
      if (!lb) return;
      var wrap = ensureLightboxPanel(lb);
      if (wrap) {
        var out = wrap.querySelector('#ze-lb-ai-out');
        var spk = wrap.querySelector('#ze-lb-ai-speak');
        if (out) { out.hidden = true; out.textContent = ''; }
        if (spk) spk.disabled = true;
      }
    });
  }

  // =========================================================================
  // 玩法 4：博客随笔 · AI 伴读 TL;DR & 四娘圆桌短评（blog.html）
  // =========================================================================
  function mountBlogCompanion() {
    var postsSec = document.getElementById('posts');
    if (!postsSec || document.getElementById('ze-blog-ai-box')) return;

    var data = window.ZEZEZE_DATA || {};
    var posts = Array.isArray(data.posts) ? data.posts : [];
    var journals = Array.isArray(data.journal) ? data.journal : [];
    var sortedPosts = posts.slice().sort(function (a, b) {
      var pa = a && a.status === 'published' ? 0 : 1;
      var pb = b && b.status === 'published' ? 0 : 1;
      return pa - pb;
    });
    var items = sortedPosts.map(function (p, i) {
      var statusPrefix = p.status === 'draft' ? '（筹备中）' : '';
      var tagStr = p.tag || p.categoryLabel || (Array.isArray(p.tags) ? p.tags.join(' / ') : '');
      return {
        id: p.id || ('post_' + i),
        title: statusPrefix + (p.title || ('随笔 #' + (i + 1))),
        summary: [p.summary || p.excerpt || p.desc || '', tagStr ? ('栏目/标签：' + tagStr) : ''].filter(Boolean).join('；')
      };
    });
    if (journals.length) {
      items.push({
        id: 'journal_latest',
        title: '📝 最近创作碎碎念合集（最新 ' + Math.min(4, journals.length) + ' 条）',
        summary: journals.slice(0, 4).map(function (j) { return (j.date || '') + ' ' + (j.text || j.content || ''); }).join(' | ')
      });
    }
    if (!items.length) return;

    var st = getEngineStatus();
    var box = document.createElement('section');
    box.id = 'ze-blog-ai-box';
    box.className = 'wrap';
    box.innerHTML =
      '<div class="ze-ai-card">' +
        '<div class="ze-ai-head">' +
          '<div class="ze-ai-title-wrap">' +
            '<h3 class="ze-ai-title">📖 AI 伴读速览 &amp; 四娘圆桌短评</h3>' +
            '<button type="button" class="ze-ai-badge' + (st.mode === 'local' ? ' is-local' : '') + '" style="cursor:pointer" title="点击打开全站 AI 引擎配置与体检" onclick="window.ZEZEZE_AI_BRIDGE&&window.ZEZEZE_AI_BRIDGE.openDiagnosticsModal()">' + escHtml(st.label) + ' ⚙</button>' +
          '</div>' +
          '<div class="ze-ai-personas">' + renderPersonaButtonsHtml() + '</div>' +
        '</div>' +
        '<div class="ze-ai-actions">' +
          '<select id="ze-blog-ai-select" class="ze-ai-select" aria-label="选择要伴读的文章">' +
            items.map(function (it, idx) {
              return '<option value="' + idx + '">' + escHtml(it.title) + '</option>';
            }).join('') +
          '</select>' +
          '<button type="button" class="ze-ai-btn" id="ze-blog-ai-tldr">⚡ 一键 TL;DR 速览</button>' +
          '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" id="ze-blog-ai-round">🍵 四娘圆桌短评</button>' +
          '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" id="ze-blog-ai-speak" disabled>🔊 朗读</button>' +
        '</div>' +
        '<div class="ze-ai-output" id="ze-blog-ai-out">选一篇专栏文章或创作碎碎念，可以一键提炼 3 点速览，或召唤向导娘、DeepSeek 娘、Claude 娘、Gemini 娘四位围坐圆桌各评一句～</div>' +
        '<div class="ze-ai-meta"><span>复用首页本地引擎 / 浏览器模型与 TTS 配置</span><span>零额外流量 · 纯客户端运行</span></div>' +
      '</div>';

    postsSec.parentNode.insertBefore(box, postsSec.nextSibling);
    bindPersonaButtons(box);

    var selEl = box.querySelector('#ze-blog-ai-select');
    var tldrBtn = box.querySelector('#ze-blog-ai-tldr');
    var roundBtn = box.querySelector('#ze-blog-ai-round');
    var speakBtn = box.querySelector('#ze-blog-ai-speak');
    var outEl = box.querySelector('#ze-blog-ai-out');
    var lastOut = '';

    function runBlogAi(mode) {
      var item = items[parseInt(selEl.value, 10) || 0] || items[0];
      var p = getPersona();
      tldrBtn.disabled = true;
      roundBtn.disabled = true;
      outEl.textContent = mode === 'round'
        ? '🍵 正在摇铃召集四位 AI 娘入座圆桌…'
        : (p.icon + ' ' + p.fullName + ' 正在提炼这篇随笔的核心要点…');

      var prompt = mode === 'round'
        ? ('请围绕下面这篇文章，写一段 4 行圆桌短评，每行分别以「🎀 向导娘：」「🐋 DeepSeek 娘：」「📜 Claude 娘：」「✦ Gemini 娘：」开头，每人 1 句符合各自性格的有趣点评（简体中文）：\n标题：' + item.title + '\n内容摘要：' + item.summary)
        : ('请用简体中文把下面这篇文章提炼成 3 条极简 TL;DR 速览要点（每条 1 句，带一点你的角色口吻，最后加 1 句阅读建议）：\n标题：' + item.title + '\n内容摘要：' + item.summary);

      ask({
        system: mode === 'round' ? '你是 zezeze 创作基地的四娘圆桌主持人，熟悉向导娘（活泼）、DeepSeek 娘（极客锐评）、Claude 娘（文艺细腻）、Gemini 娘（元气脑洞）四位角色的口吻。' : p.prompt,
        prompt: prompt,
        maxTokens: 280,
        temperature: 0.78,
        allowBrowserFallback: true,
        onStatus: function (s) { outEl.textContent = '📖 ' + s; }
      }).then(function (res) {
        tldrBtn.disabled = false;
        roundBtn.disabled = false;
        if (res.ok) {
          lastOut = res.text;
          outEl.textContent = (mode === 'round' ? '🍵 四娘圆桌短评' : (p.icon + ' ' + p.fullName + ' 速览')) + '（' + res.source + '）：\n' + res.text;
          speakBtn.disabled = false;
          appendMemory('在博客听 AI 伴读了《' + item.title.slice(0, 18) + '》');
        } else {
          lastOut = mode === 'round'
            ? ('🎀 向导娘：这篇《' + item.title + '》干货和吐槽浓度都很高，推荐泡杯热茶慢慢翻！\n🐋 DeepSeek 娘：逻辑链路清晰，属于看完能直接抄作业的类型。\n📜 Claude 娘：字里行间能感受到创作者反复打磨的耐心与温度。\n✦ Gemini 娘：顺着这个思路再发散一步，还能衍生出好多好玩的小实验！')
            : ('⚡ 速览《' + item.title + '》：\n1. 核心看点：' + (item.summary || '记录了站长近期的一手创作观察与实践心得。') + '\n2. 适合结合画廊与作品页一起翻看，脉络更清晰。');
          outEl.textContent = lastOut + '\n\n（💡 ' + res.error + '，当前为离线速览示例）';
          speakBtn.disabled = false;
        }
      });
    }

    tldrBtn.addEventListener('click', function () { runBlogAi('tldr'); });
    roundBtn.addEventListener('click', function () { runBlogAi('round'); });
    speakBtn.addEventListener('click', function () { speak(lastOut); });
  }


  // =========================================================================
  // V30.62：全站本地 AI 引擎 & 缓存一键体检弹窗 + 顶栏轻量入口（零悬浮重叠）
  // =========================================================================
  function formatMB(bytes) {
    return (Math.max(0, bytes || 0) / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function extractRepoName(url) {
    var m = String(url || '').match(/https?:\/\/[^/]+\/([^/]+\/[^/]+)\/(?:resolve|raw)\//i);
    return m ? m[1] : '其他推理组件';
  }

  function scanModelCaches() {
    if (!window.caches || typeof window.caches.keys !== 'function') {
      return Promise.resolve({ repos: [], totalFiles: 0 });
    }
    return window.caches.keys().then(function (keys) {
      var targets = keys.filter(function (k) {
        return !k.startsWith('zezeze-') && /transformers|huggingface|onnx|webgpu|hf/i.test(k);
      });
      var repoMap = {};
      var totalFiles = 0;
      return Promise.all(targets.map(function (k) {
        return window.caches.open(k).then(function (c) { return c.keys(); }).then(function (reqs) {
          reqs.forEach(function (req) {
            totalFiles += 1;
            var repo = extractRepoName(req.url);
            repoMap[repo] = (repoMap[repo] || 0) + 1;
          });
        }).catch(function () {});
      })).then(function () {
        var repos = Object.keys(repoMap).map(function (r) { return { repo: r, files: repoMap[r] }; });
        return { repos: repos, totalFiles: totalFiles, cacheKeys: targets };
      });
    }).catch(function () { return { repos: [], totalFiles: 0, cacheKeys: [] }; });
  }

  function clearOnlyModelCaches() {
    if (!window.caches || typeof window.caches.keys !== 'function') return Promise.resolve(0);
    return window.caches.keys().then(function (keys) {
      var targets = keys.filter(function (k) {
        return !k.startsWith('zezeze-') && /transformers|huggingface|onnx|webgpu|hf/i.test(k);
      });
      return Promise.all(targets.map(function (k) { return window.caches.delete(k); })).then(function () { return targets.length; });
    });
  }

  function openDiagnosticsModal() {
    var bd = document.getElementById('ze-diag-backdrop');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'ze-diag-backdrop';
      bd.className = 'ze-diag-backdrop';
      bd.innerHTML =
        '<div class="ze-diag-modal" role="dialog" aria-modal="true" aria-label="本地 AI 引擎与缓存体检">' +
          '<div class="ze-ai-head">' +
            '<div class="ze-ai-title-wrap"><h3 class="ze-ai-title">🩺 本地 AI 引擎与缓存体检</h3></div>' +
            '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" id="ze-diag-close" style="padding:4px 10px;">✕ 关闭</button>' +
          '</div>' +
          '<div class="ze-diag-grid">' +
            '<div class="ze-diag-cell"><b>⚡ 硬件与 WebGPU</b><span id="ze-diag-gpu">探测中…</span></div>' +
            '<div class="ze-diag-cell"><b>🦀 本机免密引擎测速</b><span id="ze-diag-local">探测中…</span></div>' +
            '<div class="ze-diag-cell"><b>💾 浏览器存储配额</b><span id="ze-diag-storage">探测中…</span></div>' +
            '<div class="ze-diag-cell"><b>🎭 当前陪聊角色与语音</b><span id="ze-diag-persona">-</span></div>' +
          '</div>' +
          '<div class="ze-diag-cell" style="margin-bottom:10px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<b>📦 模型权重缓存（transformers-cache）</b>' +
              '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" id="ze-diag-clear-models" style="padding:4px 10px;font-size:.76rem;">🧹 仅清模型缓存（保留存档）</button>' +
            '</div>' +
            '<ul class="ze-diag-list" id="ze-diag-cache-list"><li>正在扫描缓存…</li></ul>' +
          '</div>' +
          '<div class="ze-diag-cell">' +
            '<b>📝 跨页访客记忆本（同步回首页向导娘）</b>' +
            '<ul class="ze-diag-list" id="ze-diag-mem-list"></ul>' +
          '</div>' +
        '</div>';
      document.body.appendChild(bd);
      bd.addEventListener('click', function (ev) { if (ev.target === bd) bd.hidden = true; });
      bd.querySelector('#ze-diag-close').addEventListener('click', function () { bd.hidden = true; });
      bd.querySelector('#ze-diag-clear-models').addEventListener('click', function () {
        var b = bd.querySelector('#ze-diag-clear-models');
        b.disabled = true;
        b.textContent = '清理中…';
        clearOnlyModelCaches().then(function () {
          b.disabled = false;
          b.textContent = '✅ 已清模型缓存';
          refreshDiagnostics(bd);
          setTimeout(function () { b.textContent = '🧹 仅清模型缓存（保留存档）'; }, 2200);
        });
      });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && !bd.hidden) bd.hidden = true;
      });
    }
    bd.hidden = false;
    refreshDiagnostics(bd);
  }

  function refreshDiagnostics(bd) {
    var gpuEl = bd.querySelector('#ze-diag-gpu');
    var localEl = bd.querySelector('#ze-diag-local');
    var stoEl = bd.querySelector('#ze-diag-storage');
    var perEl = bd.querySelector('#ze-diag-persona');
    var cacheList = bd.querySelector('#ze-diag-cache-list');
    var memList = bd.querySelector('#ze-diag-mem-list');

    var p = getPersona();
    var tcfg = getTtsCfg();
    perEl.textContent = p.icon + ' ' + p.fullName + ' · TTS：' + (tcfg.mode === 'local_api' && tcfg.url ? ('本机清亮语音' + (tcfg.perPersona ? '（四娘分音色）' : '')) : '浏览器内置语音');

    var hwInfo = (navigator.hardwareConcurrency ? navigator.hardwareConcurrency + ' 线程' : '') +
      (navigator.deviceMemory ? ' / ' + navigator.deviceMemory + 'GB 内存' : '');
    if (navigator.gpu && typeof navigator.gpu.requestAdapter === 'function') {
      navigator.gpu.requestAdapter().then(function (ad) {
        if (!ad) { gpuEl.textContent = '⚠️ 无可用 WebGPU 适配器（将走 WASM）' + (hwInfo ? ' · ' + hwInfo : ''); return; }
        var info = ad.info || {};
        var name = [info.vendor, info.architecture].filter(Boolean).join(' ') || 'WebGPU 已就绪';
        gpuEl.textContent = '✅ ' + name + (hwInfo ? ' · ' + hwInfo : '');
      }).catch(function () { gpuEl.textContent = '⚠️ WebGPU 探测受限 · ' + hwInfo; });
    } else {
      gpuEl.textContent = 'ℹ️ 当前浏览器不支持 WebGPU（可用本机引擎或 WASM）';
    }

    var api = getApiCfg();
    if (!api.baseUrl) {
      localEl.textContent = '未配置（可在首页切到「🦀 本机引擎」直连 Ollama / LM Studio）';
    } else {
      var t0 = Date.now();
      var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
      var tid = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, 5000) : null;
      fetch(api.baseUrl + '/v1/models', ctrl ? { signal: ctrl.signal } : undefined).then(function (r) {
        if (tid) clearTimeout(tid);
        var ms = Date.now() - t0;
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json().then(function (j) {
          var cnt = j && Array.isArray(j.data) ? j.data.length : 0;
          localEl.textContent = '✅ 已连通 ' + api.baseUrl + '（' + ms + 'ms，发现 ' + cnt + ' 个模型）';
        });
      }).catch(function (err) {
        if (tid) clearTimeout(tid);
        localEl.textContent = '⚠️ 未连上 ' + api.baseUrl + '（' + (err && err.message ? err.message : '服务未启动') + '）';
      });
    }

    if (navigator.storage && typeof navigator.storage.estimate === 'function') {
      navigator.storage.estimate().then(function (est) {
        var used = est.usage || 0;
        var quota = est.quota || 0;
        var pct = quota ? ((used / quota) * 100).toFixed(2) + '%' : '-';
        stoEl.textContent = '已用 ' + formatMB(used) + ' / 配额 ' + formatMB(quota) + '（' + pct + '）';
      }).catch(function () { stoEl.textContent = '浏览器未开放空间估算'; });
    } else {
      stoEl.textContent = '当前浏览器不支持空间估算';
    }

    scanModelCaches().then(function (res) {
      if (!res.repos.length) {
        cacheList.innerHTML = '<li><span>暂未缓存任何浏览器本地模型权重（0 文件）</span></li>';
      } else {
        cacheList.innerHTML = res.repos.map(function (r) {
          return '<li><span>📦 ' + escHtml(r.repo) + '</span><span>' + r.files + ' 个分片</span></li>';
        }).join('');
      }
    });

    function renderMemList() {
      var list = safeJsonParse(localStorage.getItem(MEM_KEY), []);
      if (!Array.isArray(list) || !list.length) {
        memList.innerHTML = '<li><span>暂无跨页记忆条目（完成剧情故事或手动记录个人喜好时会沉淀于此）</span></li>';
        return;
      }
      memList.innerHTML = list.map(function (m, idx) {
        return '<li><span>' + escHtml(m) + '</span><button type="button" class="ze-ai-pbtn" data-del-mem="' + idx + '" style="padding:2px 8px;font-size:.72rem;">删除</button></li>';
      }).join('');
      memList.querySelectorAll('[data-del-mem]').forEach(function (delBtn) {
        delBtn.addEventListener('click', function () {
          var i = parseInt(delBtn.getAttribute('data-del-mem'), 10);
          var cur = safeJsonParse(localStorage.getItem(MEM_KEY), []);
          if (Array.isArray(cur) && i >= 0 && i < cur.length) {
            cur.splice(i, 1);
            try { localStorage.setItem(MEM_KEY, JSON.stringify(cur)); } catch (_) {}
            renderMemList();
          }
        });
      });
    }
    renderMemList();
  }

  function mountNavDiagnosticsBtn() {
    var navAct = document.querySelector('.ze-nav-actions');
    if (!navAct || document.getElementById('ze-nav-ai-diag')) return;
    var btn = document.createElement('button');
    btn.id = 'ze-nav-ai-diag';
    btn.type = 'button';
    btn.className = 'ze-ai-pbtn';
    btn.title = '打开本地 AI 引擎与缓存一键体检';
    btn.textContent = '🩺 AI 体检';
    btn.style.marginRight = '6px';
    btn.addEventListener('click', openDiagnosticsModal);
    navAct.insertBefore(btn, navAct.firstChild);
  }

  window.ZEZEZE_AI_BRIDGE = {
    version: VERSION,
    getPersona: getPersona,
    setPersona: setPersona,
    getEngineStatus: getEngineStatus,
    ask: ask,
    speak: speak,
    stopSpeaking: stopSpeaking,
    appendMemory: appendMemory,
    openDiagnosticsModal: openDiagnosticsModal
  };

  window.ZEZEZE_AI_COMPAT = { readGuideMood: readGuideMood, stripControlTags: stripControlTags, extractModelText: extractModelText, isReasoningModelId: isReasoningModelId };

  function bootAll() {
    mountNavDiagnosticsBtn();
    mountArenaCommentary();
    mountInfiniteReigns();
    mountGalleryCurator();
    mountBlogCompanion();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootAll);
  } else {
    bootAll();
  }
})();
