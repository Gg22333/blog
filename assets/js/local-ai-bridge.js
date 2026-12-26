/* zezeze · 跨页本地 AI 联动桥接与四大玩法模块（V30.43）
   1) AI 演武场赛后毒舌解说（arena.html）
   2) 无限 AI 王权实验室（works.html）
   3) 星穹画廊 AI 策展点评 & 本机视觉看图锐评（gallery.html / posts/comfyui-gallery.html）
   4) 博客随笔 AI 伴读速览 & 四娘圆桌短评（blog.html）
   严格无密钥安全：本机引擎与本机 TTS 仅限 localhost / 127.0.0.1 / 0.0.0.0 / [::1]，不发送任何鉴权请求头 */
(function () {
  'use strict';

  var VERSION = '30.43';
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

  function getApiCfg() {
    var d = safeJsonParse(localStorage.getItem(API_CFG_KEY), {}) || {};
    var baseUrl = normalizeBaseUrl(d.baseUrl || '');
    return {
      baseUrl: isLocalHostUrl(baseUrl) ? baseUrl : '',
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

  function stripControlTags(txt) {
    return String(txt || '')
      .replace(/<think>[\s\S]*?<\/think>/gi, '')
      .replace(/\[(?:MOOD|ACT|MEM):[^\]]+\]/gi, '')
      .trim();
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

  // ── 轻量按需浏览器端 Worker（复刻 V30.43 双源 Blob 极速唤醒） ──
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
        w.postMessage({
          type: 'load',
          modelId: chosenModel,
          mirror: true,
          config: Object.assign({ maxNewTokens: 220, temperature: 0.72 }, getAiCfg())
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
          if (d.type === 'chunk' && d.reqId === reqId) {
            acc += (d.text || '');
          } else if (d.type === 'done' && d.reqId === reqId) {
            clearTimeout(timer);
            browserBusy = false;
            w.removeEventListener('message', onGen);
            var txt = stripControlTags(d.fullText || acc || '');
            resolve({ ok: true, text: txt, source: '🧠 浏览器模型 · ' + (browserWorkerModel.split('/').pop() || 'ONNX') });
          } else if (d.type === 'error') {
            clearTimeout(timer);
            browserBusy = false;
            w.removeEventListener('message', onGen);
            reject(new Error(d.message || '推理失败'));
          }
        }
        w.addEventListener('message', onGen);
        w.postMessage({ type: 'reset' });
        w.postMessage({
          type: 'generate',
          reqId: reqId,
          prompt: (opts.system ? opts.system + '\n\n' : '') + opts.prompt,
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
      return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl ? ctrl.signal : undefined,
        body: JSON.stringify({
          model: model,
          messages: [
            { role: 'system', content: opts.system || getPersona().prompt },
            { role: 'user', content: userContent }
          ],
          temperature: typeof opts.temperature === 'number' ? opts.temperature : 0.75,
          max_tokens: opts.maxTokens || 320,
          stream: false
        })
      }).then(function (r) {
        if (tid) clearTimeout(tid);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }, function (e) {
        if (tid) clearTimeout(tid);
        throw e;
      }).then(function (j) {
        var txt = j && j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content : '';
        txt = stripControlTags(txt);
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
  // 玩法 1：AI 演武场 · 赛后毒舌解说（arena.html）
  // =========================================================================
  function mountArenaCommentary() {
    var root = document.getElementById('arena-standalone-root');
    if (!root || document.getElementById('ze-arena-ai-box')) return;

    var st = getEngineStatus();
    var box = document.createElement('section');
    box.id = 'ze-arena-ai-box';
    box.className = 'ze-ai-card';
    box.innerHTML =
      '<div class="ze-ai-head">' +
        '<div class="ze-ai-title-wrap">' +
          '<h3 class="ze-ai-title">🎙️ AI 演武场 · 赛后毒舌解说台</h3>' +
          '<span class="ze-ai-badge' + (st.mode === 'local' ? ' is-local' : '') + '" id="ze-arena-ai-badge">' + escHtml(st.label) + '</span>' +
        '</div>' +
        '<div class="ze-ai-personas">' + renderPersonaButtonsHtml() + '</div>' +
      '</div>' +
      '<div class="ze-ai-actions">' +
        '<button type="button" class="ze-ai-btn" id="ze-arena-ai-gen">🎙️ 生成本局毒舌点评</button>' +
        '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" id="ze-arena-ai-speak" disabled>🔊 朗读解说</button>' +
        '<label class="ze-ai-chk"><input type="checkbox" id="ze-arena-ai-auto"> 完赛自动解说</label>' +
      '</div>' +
      '<div class="ze-ai-output" id="ze-arena-ai-out">打完一局演武场后，点上方「生成本局毒舌点评」即可让当前选中的 AI 娘现场复盘 MVP、局势词条和你的押注战绩～</div>' +
      '<div class="ze-ai-meta"><span id="ze-arena-ai-match">等待战报数据…</span><span>无密钥纯本地运行 · 战报自动同步首页记忆本</span></div>';

    root.parentNode.insertBefore(box, root.nextSibling);
    bindPersonaButtons(box);

    var outEl = box.querySelector('#ze-arena-ai-out');
    var matchEl = box.querySelector('#ze-arena-ai-match');
    var genBtn = box.querySelector('#ze-arena-ai-gen');
    var speakBtn = box.querySelector('#ze-arena-ai-speak');
    var autoChk = box.querySelector('#ze-arena-ai-auto');
    var lastText = '';

    function readLastMatch() {
      var cf = safeJsonParse(localStorage.getItem('zezeze_cross_flags'), {}) || {};
      return cf.lastArenaResult || null;
    }

    function updateMatchLine(m) {
      if (!m) {
        matchEl.textContent = '尚无最近战报（可直接开打一局，或点按钮先听开场热身吐槽）';
        return;
      }
      var resLabel = m.outcome === 'win' ? ('押注猜中 +' + (m.payout || 0) + ' 券')
        : (m.outcome === 'lose' ? ('毒奶翻车 -' + (m.stake || 0) + ' 券') : '纯观战');
      matchEl.textContent = '最近战报：' + (m.winSide || '未知阵营') + '获胜' +
        (m.mvpName ? ' · MVP ' + m.mvpName : '') +
        (m.modName ? ' · 词条「' + m.modName + '」' : '') +
        ' · ' + resLabel;
    }

    function buildOfflineArenaFallback(m, p) {
      if (!m) {
        return p.icon + ' ' + p.fullName + '：还没开打呢？赶紧拉两队 AI 娘上台互殴，让我看看今天谁的显卡先冒烟！';
      }
      var mvp = m.mvpName || '全场主力';
      var side = m.winSide || '胜方';
      var mod = m.modName ? '在「' + m.modName + '」局势下，' : '';
      var bet = m.outcome === 'win' ? '你这手押注居然蒙中了，今晚可以加鸡腿！'
        : (m.outcome === 'lose' ? '至于你那手毒奶押注……建议下次反向买，稳赚不赔。' : '你就站场边白嫖观战，主打一个零风险吃瓜。');
      return p.icon + ' ' + p.fullName + '：' + mod + side + '直接把对面打穿了！' + mvp + ' 这波输出堪称离谱，队友躺赢姿势非常优雅。' + bet;
    }

    function runCommentary() {
      var m = readLastMatch();
      var p = getPersona();
      updateMatchLine(m);
      genBtn.disabled = true;
      outEl.textContent = p.icon + ' ' + p.fullName + ' 正在翻看战报准备开麦…';

      var prompt = m
        ? ('请用简体中文写一段 2-4 句的演武场赛后毒舌解说（有梗、生动、不写标题和列表）：\n' +
           '- 胜方：' + (m.winSide || '未知') + '\n' +
           '- 本场 MVP：' + (m.mvpName || '未知') + '\n' +
           '- 随机词条：' + (m.modName || '标准对战') + '\n' +
           '- 访客押注结果：' + (m.outcome === 'win' ? '猜中赢了 ' + m.payout + ' 张祈愿券' : (m.outcome === 'lose' ? '押注翻车亏了 ' + m.stake + ' 张祈愿券' : '纯观战未押注')))
        : '现在演武场还没开打，请用 2 句话催促访客选两队 AI 娘开打电子斗蛐蛐，幽默带梗。';

      ask({
        system: p.prompt,
        prompt: prompt,
        maxTokens: 200,
        temperature: 0.82,
        allowBrowserFallback: true,
        onStatus: function (s) { outEl.textContent = p.icon + ' ' + s; }
      }).then(function (res) {
        genBtn.disabled = false;
        if (res.ok) {
          lastText = res.text;
          outEl.textContent = p.icon + ' ' + p.fullName + '（' + res.source + '）：\n' + res.text;
          speakBtn.disabled = false;
          if (m && m.mvpName) appendMemory('演武场战报：' + (m.winSide || '') + '胜，MVP 是 ' + m.mvpName);
        } else {
          lastText = buildOfflineArenaFallback(m, p);
          outEl.textContent = lastText + '\n\n（💡 ' + res.error + '，当前为本地离线快评；在首页连接本机引擎或加载模型后即可解锁真 AI 毒舌解说）';
          speakBtn.disabled = false;
        }
      });
    }

    updateMatchLine(readLastMatch());
    genBtn.addEventListener('click', runCommentary);
    speakBtn.addEventListener('click', function () { speak(lastText); });

    window.addEventListener('zezeze:arena-finished', function (ev) {
      var detail = ev && ev.detail ? ev.detail : readLastMatch();
      updateMatchLine(detail);
      if (autoChk && autoChk.checked) {
        runCommentary();
      } else {
        outEl.textContent = '🏁 新战报已送达！点上方「🎙️ 生成本局毒舌点评」听 ' + getPersona().fullName + ' 锐评本场对决。';
      }
    });
  }

  // =========================================================================
  // 玩法 2：无限 AI 王权 · 创作基地实验室（works.html）
  // =========================================================================
  var CLASSIC_REIGNS_DECK = [
    { speaker: '🎀 向导娘', title: '深夜算力告警', desc: '本地 4090 风扇发出直升机起飞声，群友都在催你把 1.7B 模型换成更大的版本。', leftText: '强行超频硬扛', rightText: '降档保显卡命', leftDelta: [-14, -6, 12, 10], rightDelta: [14, 6, -6, -4] },
    { speaker: '🐋 DeepSeek 娘', title: '凌晨三点重构冲动', desc: '你突然觉得首页排版和 Worker 架构还能再优雅 20%，虽然明天还要早起。', leftText: '通宵重构一波', rightText: '写进 TODO 先睡', leftDelta: [-10, 0, 10, 14], rightDelta: [10, 4, -4, -6] },
    { speaker: '📜 Claude 娘', title: '画廊特展企划', desc: '精选画作已经攒了一批，要不要办一场主题全息图鉴特展？', leftText: '精雕细琢策展', rightText: '先发预告吊胃口', leftDelta: [-8, -10, 16, 8], rightDelta: [4, 4, 6, -4] },
    { speaker: '✦ Gemini 娘', title: '跨界脑洞提案', desc: '提议把抽卡、演武场和王权小游戏全都接上本地 AI 互相吐槽！', leftText: '全都要直接开工', rightText: '先做最小原型', leftDelta: [-12, -8, 14, 16], rightDelta: [6, 4, 4, 4] },
    { speaker: '⚡ 运维日志', title: 'CDN 线路突发抽风', desc: '某条静态线路在晚高峰丢包严重，访客反馈打开有点慢。', leftText: '加双源镜像容灾', rightText: '劝大家多刷两次', leftDelta: [-6, -10, 14, 4], rightDelta: [6, 8, -14, 0] },
    { speaker: '☕ 深夜咖啡机', title: '补给站告急', desc: '咖啡豆见底了，但脑子里正好冒出一段绝佳的动画分镜。', leftText: '先画分镜再说', rightText: '出门买豆补给', leftDelta: [-8, 4, 4, 15], rightDelta: [10, -10, 0, -4] },
    { speaker: '🎮 试玩访客', title: '神秘热心提意见', desc: '留言墙有人发了 800 字长评，夸了画廊也顺手挑了三个细节毛病。', leftText: '连夜修完致谢', rightText: '点赞收藏排期', leftDelta: [-10, -4, 16, 6], rightDelta: [6, 2, 6, 2] },
    { speaker: '🎬 短片企划组', title: '480p 样片出炉', desc: 'AI 动画草稿节奏很炸裂，但升 1080p 终版要烧掉不少时长和耐心。', leftText: '直接冲 1080p 终版', rightText: '先打磨分镜细节', leftDelta: [-14, -12, 14, 8], rightDelta: [4, 6, 4, 12] }
  ];

  function mountInfiniteReigns() {
    var worksSec = document.getElementById('works-sec');
    if (!worksSec || document.getElementById('ze-reigns-sec')) return;

    var st = getEngineStatus();
    var sec = document.createElement('section');
    sec.id = 'ze-reigns-sec';
    sec.className = 'home-sec';
    sec.innerHTML =
      '<div class="wrap">' +
        '<div class="ze-ai-card">' +
          '<div class="ze-ai-head">' +
            '<div class="ze-ai-title-wrap">' +
              '<h3 class="ze-ai-title">👑 无限 AI 王权 · 创作基地模拟器</h3>' +
              '<span class="ze-ai-badge' + (st.mode === 'local' ? ' is-local' : '') + '">' + escHtml(st.label) + '</span>' +
              '<span class="ze-ai-badge" id="ze-reigns-turn">第 1 回合</span>' +
            '</div>' +
            '<div class="ze-ai-personas">' + renderPersonaButtonsHtml() + '</div>' +
          '</div>' +
          '<div class="ze-ai-actions">' +
            '<label class="ze-ai-chk"><input type="checkbox" id="ze-reigns-ai-mode"> 🧠 开启 AI 无限事件模式（由本地模型实时续写剧情）</label>' +
            '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" id="ze-reigns-ai-once">✨ AI 立即出题</button>' +
            '<button type="button" class="ze-ai-btn ze-ai-btn-ghost" id="ze-reigns-reset">🔄 重新执政</button>' +
          '</div>' +
          '<div class="ze-reigns-stats" id="ze-reigns-stats"></div>' +
          '<div class="ze-reigns-stage" id="ze-reigns-stage">' +
            '<div class="ze-reigns-speaker" id="ze-r-speaker">🎀 向导娘</div>' +
            '<h4 class="ze-reigns-card-title" id="ze-r-title"></h4>' +
            '<p class="ze-reigns-card-desc" id="ze-r-desc"></p>' +
            '<div class="ze-reigns-choices">' +
              '<button type="button" class="ze-reigns-choice" id="ze-r-left"></button>' +
              '<button type="button" class="ze-reigns-choice" id="ze-r-right"></button>' +
            '</div>' +
          '</div>' +
          '<div class="ze-ai-meta"><span id="ze-reigns-log">保持四项指标在 1～99 之间，别让任何一项归零或爆表！</span><span>支持 0.6B 小模型 JSON 校验与无缝兜底</span></div>' +
        '</div>' +
      '</div>';

    worksSec.parentNode.insertBefore(sec, worksSec.nextSibling);
    bindPersonaButtons(sec);

    var STAT_META = [
      { key: 'compute', label: '⚡ 算力' },
      { key: 'budget', label: '💰 经费' },
      { key: 'rep', label: '💖 口碑' },
      { key: 'muse', label: '✨ 灵感' }
    ];
    var stats = [50, 50, 50, 50];
    var turn = 1;
    var deckIdx = 0;
    var lastDecision = '刚接手创作基地';
    var currentCard = null;
    var gameOver = false;

    var statsEl = sec.querySelector('#ze-reigns-stats');
    var turnEl = sec.querySelector('#ze-reigns-turn');
    var speakerEl = sec.querySelector('#ze-r-speaker');
    var titleEl = sec.querySelector('#ze-r-title');
    var descEl = sec.querySelector('#ze-r-desc');
    var leftBtn = sec.querySelector('#ze-r-left');
    var rightBtn = sec.querySelector('#ze-r-right');
    var logEl = sec.querySelector('#ze-reigns-log');
    var aiModeChk = sec.querySelector('#ze-reigns-ai-mode');
    var aiOnceBtn = sec.querySelector('#ze-reigns-ai-once');
    var resetBtn = sec.querySelector('#ze-reigns-reset');

    function renderStats() {
      statsEl.innerHTML = STAT_META.map(function (m, idx) {
        var v = Math.max(0, Math.min(100, stats[idx]));
        var danger = v <= 18 || v >= 84;
        return '<div class="ze-rstat">' +
          '<div class="ze-rstat-top"><span>' + m.label + '</span><span>' + v + '</span></div>' +
          '<div class="ze-rstat-bar"><div class="ze-rstat-fill' + (danger ? ' is-danger' : '') + '" style="width:' + v + '%"></div></div>' +
        '</div>';
      }).join('');
      turnEl.textContent = '第 ' + turn + ' 回合';
    }

    function showCard(card, tag) {
      currentCard = card;
      speakerEl.textContent = card.speaker + (tag ? ' · ' + tag : '');
      titleEl.textContent = card.title;
      descEl.textContent = card.desc;
      leftBtn.textContent = '👈 ' + card.leftText;
      rightBtn.textContent = '👉 ' + card.rightText;
      leftBtn.disabled = false;
      rightBtn.disabled = false;
    }

    function nextClassicCard() {
      var c = CLASSIC_REIGNS_DECK[deckIdx % CLASSIC_REIGNS_DECK.length];
      deckIdx += 1;
      showCard(c, '经典事件库');
    }

    function parseAiReignsJson(raw) {
      var m = String(raw || '').match(/\{[\s\S]*\}/);
      if (!m) return null;
      var obj = safeJsonParse(m[0], null);
      if (!obj || !obj.title || !obj.desc || !obj.leftText || !obj.rightText) return null;
      function normDelta(arr, fallback) {
        if (!Array.isArray(arr) || arr.length !== 4) return fallback;
        return arr.map(function (n) {
          var v = parseInt(n, 10);
          if (isNaN(v)) v = 0;
          return Math.max(-22, Math.min(22, v));
        });
      }
      var p = getPersona();
      return {
        speaker: String(obj.speaker || (p.icon + ' ' + p.name)).slice(0, 18),
        title: String(obj.title).slice(0, 22),
        desc: String(obj.desc).slice(0, 110),
        leftText: String(obj.leftText).slice(0, 22),
        rightText: String(obj.rightText).slice(0, 22),
        leftDelta: normDelta(obj.leftDelta, [-8, -6, 10, 8]),
        rightDelta: normDelta(obj.rightDelta, [8, 6, -8, -4])
      };
    }

    function generateAiCard() {
      if (gameOver) return;
      leftBtn.disabled = true;
      rightBtn.disabled = true;
      aiOnceBtn.disabled = true;
      var p = getPersona();
      logEl.textContent = '🧠 正在让 ' + p.fullName + ' 根据当前四维数值编写新剧情…';

      var prompt =
        '你是一个王权风格(Reigns)个人创作基地模拟游戏的剧情生成器。只输出一个严格合法的 JSON 对象，不要输出任何解释或 Markdown 代码块。\n' +
        '当前第 ' + turn + ' 回合，四维(0-100)：算力=' + stats[0] + '，经费=' + stats[1] + '，口碑=' + stats[2] + '，灵感=' + stats[3] + '。\n' +
        '上一回合抉择：' + lastDecision + '。\n' +
        '请按以下 JSON 字段输出一个有趣的新突发事件（中文，每项 delta 在 -18 到 18 之间，有取舍感）：\n' +
        '{"speaker":"角色名","title":"8字以内标题","desc":"30-60字剧情描述","leftText":"左选项10字内","rightText":"右选项10字内","leftDelta":[算力,经费,口碑,灵感],"rightDelta":[算力,经费,口碑,灵感]}';

      ask({
        system: p.prompt + ' 必须严格输出纯 JSON 对象。',
        prompt: prompt,
        maxTokens: 240,
        temperature: 0.85,
        allowBrowserFallback: true,
        onStatus: function (s) { logEl.textContent = '🧠 ' + s; }
      }).then(function (res) {
        aiOnceBtn.disabled = false;
        if (res.ok) {
          var parsed = parseAiReignsJson(res.text);
          if (parsed) {
            showCard(parsed, 'AI 实时生成');
            logEl.textContent = '✨ 新事件已由 ' + res.source + ' 实时生成！';
            return;
          }
          logEl.textContent = '⚠️ 模型返回的 JSON 格式略有跑偏，已自动无缝回退到经典事件库（不中断游戏）。';
        } else {
          logEl.textContent = '💡 ' + res.error + '，已自动切回经典事件库。';
        }
        nextClassicCard();
      });
    }

    function checkEnding() {
      var endings = [
        ['算力归零：显卡彻底罢工，基地被迫进入纯手绘时代！', '算力爆表：机房功率直冲云霄，整栋楼跳闸了！'],
        ['经费见底：咖啡豆都买不起，全员被迫喝白开水发电！', '经费爆表：预算多到花不完，你干脆退休环球旅行了！'],
        ['口碑崩盘：访客全跑去隔壁看猫片，基地门可罗雀！', '口碑封神：全网慕名围观，流量直接把静态页挤爆了！'],
        ['灵感枯竭：对着空白画布发呆三天，彻底躺平！', '灵感溢出：脑洞开到 100 个新坑，一个都填不完了！']
      ];
      for (var i = 0; i < 4; i++) {
        if (stats[i] <= 0 || stats[i] >= 100) {
          gameOver = true;
          var msg = stats[i] <= 0 ? endings[i][0] : endings[i][1];
          speakerEl.textContent = '🏁 执政结局 · 共坚持 ' + turn + ' 回合';
          titleEl.textContent = msg;
          descEl.textContent = '本局最终四维：算力 ' + stats[0] + ' / 经费 ' + stats[1] + ' / 口碑 ' + stats[2] + ' / 灵感 ' + stats[3] + '。点击下方「重新执政」开启新周目！';
          leftBtn.disabled = true;
          rightBtn.disabled = true;
          logEl.textContent = '📜 已将该局传奇结局写入本地访客记忆本，回首页可被向导娘调侃！';
          appendMemory('王权模拟器坚持了 ' + turn + ' 回合：' + msg.slice(0, 26));
          return true;
        }
      }
      return false;
    }

    function applyChoice(side) {
      if (gameOver || !currentCard) return;
      var delta = side === 'left' ? currentCard.leftDelta : currentCard.rightDelta;
      var txt = side === 'left' ? currentCard.leftText : currentCard.rightText;
      lastDecision = currentCard.title + ' → ' + txt;
      for (var i = 0; i < 4; i++) {
        stats[i] = Math.max(0, Math.min(100, stats[i] + (delta[i] || 0)));
      }
      turn += 1;
      renderStats();
      logEl.textContent = '上回抉择「' + txt + '」：' +
        STAT_META.map(function (m, idx) {
          var d = delta[idx] || 0;
          return d === 0 ? '' : (m.label + (d > 0 ? '+' + d : d));
        }).filter(Boolean).join(' · ');

      if (checkEnding()) return;
      if (aiModeChk && aiModeChk.checked) {
        generateAiCard();
      } else {
        nextClassicCard();
      }
    }

    function resetGame() {
      stats = [50, 50, 50, 50];
      turn = 1;
      gameOver = false;
      lastDecision = '重新执政创作基地';
      renderStats();
      logEl.textContent = '新周目已开启！勾选「AI 无限事件模式」即可让本地模型实时续写无限剧情。';
      nextClassicCard();
    }

    leftBtn.addEventListener('click', function () { applyChoice('left'); });
    rightBtn.addEventListener('click', function () { applyChoice('right'); });
    aiOnceBtn.addEventListener('click', generateAiCard);
    resetBtn.addEventListener('click', resetGame);

    renderStats();
    nextClassicCard();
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
            '<span class="ze-ai-badge' + (st.mode === 'local' ? ' is-local' : '') + '">' + escHtml(st.label) + '</span>' +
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
  // V30.43：全站本地 AI 引擎 & 缓存一键体检弹窗 + 顶栏轻量入口（零悬浮重叠）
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
        memList.innerHTML = '<li><span>暂无跨页记忆条目（玩一局演武场/王权或点评画作即可自动沉淀）</span></li>';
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
