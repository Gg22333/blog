/* =====================================================================
   zezeze · 端侧多模态能力中枢 (V30.68)
   零构建纯静态 / 严控首屏体积 / 0.6B 防撑爆守卫 / 红队安全清洗
   包含：SVG 安全沙盒与宿敌图谱 · 懒加载 OCR · Web Speech ASR ·
        ComfyUI PNG 零依赖读卡器 · Web Audio 合成音效 ·
        画作吸色换肤 · 离线 WebP 压图 · 文档切片 · 全站安全存档迁移
===================================================================== */
(function (global) {
  'use strict';

  var SFX_KEY = 'zezeze_sfx_muted_v1';
  var ARCHIVE_WHITELIST = [
    'zezeze_arena_stats_v1',
    'zezeze_blog_nudge_v1',
    'zezeze_sfx_muted_v1',
    'zezeze_mascot_v22',
    'zezeze_guide_mood_v1',
    'zezeze_gallery_fog_v1',
    'zezeze_gallery_pins_v1',
    'zezeze_gacha_bag_v1',
    'zezeze_gacha_pity_v1',
    'zezeze_tour_done_v1',
    'theme',
    'zezeze_local_endpoints_v1'
  ];
  var ARCHIVE_FORBIDDEN_RE = /(token|secret|password|admin|owner|key|auth)/i;

  var SAFE_SVG_TAGS = {
    svg: 1, g: 1, path: 1, circle: 1, ellipse: 1, rect: 1, line: 1,
    polyline: 1, polygon: 1, text: 1, tspan: 1, defs: 1, lineargradient: 1,
    radialgradient: 1, stop: 1, clippath: 1, mask: 1, title: 1, desc: 1,
    pattern: 1, filter: 1, fegaussianblur: 1, fedropshadow: 1, symbol: 1, use: 1
  };
  var DANGEROUS_URI_RE = /^\s*(javascript|vbscript|file)\s*:/i;
  var SAFE_DATA_IMG_RE = /^\s*data:image\/(png|jpeg|jpg|webp|gif);base64,/i;

  function escHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* -------------------------------------------------------------------
     1. 0.6B 小模型安全上下文守卫（防爆显存 + 防提示词注入）
  ------------------------------------------------------------------- */
  function guardForSmallModel(raw, maxChars) {
    var limit = Math.max(80, Math.min(800, Number(maxChars) || 480));
    var s = String(raw || '');
    // 移除控制字符（保留换行与制表）
    s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
    // 中和常见角色/系统注入标记
    s = s.replace(/<\|[^|]{1,32}\|>/g, ' ')
         .replace(/\[\/?(INST|SYS|SYSTEM)\]/gi, ' ')
         .replace(/(^|\n)\s*(system|assistant|developer)\s*:/gi, '$1[引用]:');
    s = s.replace(/\r\n?/g, '\n').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    if (s.length > limit) {
      s = s.slice(0, limit - 8).trim() + '…[已精简]';
    }
    return s;
  }

  /* -------------------------------------------------------------------
     2. 红队级 SVG 安全消毒器（严格白名单 DOM 清洗）
  ------------------------------------------------------------------- */
  function sanitizeSVG(rawSvg) {
    var fallback = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120"><rect width="240" height="120" rx="14" fill="#14182a" stroke="#38bdf8" stroke-width="2"/><text x="120" y="66" text-anchor="middle" fill="#e2e8f0" font-size="13" font-family="sans-serif">SVG 已安全拦截或为空</text></svg>';
    if (typeof rawSvg !== 'string' || !rawSvg.trim()) return fallback;
    if (rawSvg.length > 150000) return fallback;

    // 预剥离危险标签块
    var cleaned = rawSvg
      .replace(/<\s*(script|foreignObject|iframe|object|embed|applet|meta|link|base)[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
      .replace(/<\s*(script|foreignObject|iframe|object|embed|applet|meta|link|base)[^>]*\/?\s*>/gi, '');

    var doc = null;
    try {
      var parser = new DOMParser();
      doc = parser.parseFromString(cleaned, 'image/svg+xml');
      if (!doc || !doc.documentElement || doc.documentElement.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) {
        // 降级用 text/html 解析提取 <svg>
        var hdoc = parser.parseFromString(cleaned, 'text/html');
        var foundSvg = hdoc && hdoc.querySelector('svg');
        if (!foundSvg) return fallback;
        doc = { documentElement: foundSvg };
      }
    } catch (e) {
      return fallback;
    }

    var root = doc.documentElement;
    function walk(node) {
      var children = Array.prototype.slice.call(node.childNodes || []);
      for (var i = 0; i < children.length; i++) {
        var ch = children[i];
        if (ch.nodeType === 1) {
          var tag = ch.nodeName.toLowerCase().replace(/^svg:/, '');
          if (!SAFE_SVG_TAGS[tag]) {
            if (ch.parentNode) ch.parentNode.removeChild(ch);
            continue;
          }
          // 清洗属性
          var attrs = Array.prototype.slice.call(ch.attributes || []);
          for (var j = 0; j < attrs.length; j++) {
            var an = attrs[j].name;
            var al = an.toLowerCase();
            var av = String(attrs[j].value || '');
            if (al.indexOf('on') === 0) {
              ch.removeAttribute(an);
              continue;
            }
            if (al === 'href' || al === 'xlink:href' || al === 'src') {
              var trimmed = av.trim();
              if (trimmed.indexOf('#') !== 0 && !SAFE_DATA_IMG_RE.test(trimmed)) {
                ch.removeAttribute(an);
                continue;
              }
            }
            if (DANGEROUS_URI_RE.test(av) || /expression\s*\(|@import|url\s*\(\s*['"]?\s*javascript:/i.test(av)) {
              ch.removeAttribute(an);
              continue;
            }
            if (al === 'style' && /url\s*\(|@import|expression|behavior/i.test(av)) {
              ch.removeAttribute(an);
            }
          }
          walk(ch);
        } else if (ch.nodeType === 8) {
          if (ch.parentNode) ch.parentNode.removeChild(ch);
        }
      }
    }
    // 也清洗根 <svg> 自身属性
    var rootAttrs = Array.prototype.slice.call(root.attributes || []);
    for (var r = 0; r < rootAttrs.length; r++) {
      var rn = rootAttrs[r].name;
      var rl = rn.toLowerCase();
      var rv = String(rootAttrs[r].value || '');
      if (rl.indexOf('on') === 0 || DANGEROUS_URI_RE.test(rv) || (rl === 'style' && /url\s*\(|expression/i.test(rv))) {
        root.removeAttribute(rn);
      }
    }
    walk(root);
    if (!root.getAttribute('xmlns')) root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    try {
      return new XMLSerializer().serializeToString(root);
    } catch (e2) {
      return root.outerHTML || fallback;
    }
  }

  /* -------------------------------------------------------------------
     3. ComfyUI / SD PNG 二进制元数据零依赖读卡器
  ------------------------------------------------------------------- */
  function parsePngMetadata(arrayBuffer) {
    var out = { isPng: false, width: 0, height: 0, source: 'none', fields: {}, summary: '' };
    if (!arrayBuffer || arrayBuffer.byteLength < 24) return out;
    var u8 = new Uint8Array(arrayBuffer);
    // PNG magic: 89 50 4E 47 0D 0A 1A 0A
    if (u8[0] !== 137 || u8[1] !== 80 || u8[2] !== 78 || u8[3] !== 71) return out;
    out.isPng = true;
    var dv = new DataView(arrayBuffer);
    var pos = 8;
    var dec = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: false }) : null;
    function bytesToStr(slice) {
      if (dec) return dec.decode(slice);
      var s = '';
      for (var i = 0; i < slice.length; i++) s += String.fromCharCode(slice[i]);
      return s;
    }
    var chunksRead = 0;
    while (pos + 12 <= u8.length && chunksRead < 200) {
      chunksRead++;
      var len = dv.getUint32(pos, false);
      var type = String.fromCharCode(u8[pos + 4], u8[pos + 5], u8[pos + 6], u8[pos + 7]);
      var dataStart = pos + 8;
      var dataEnd = dataStart + len;
      if (dataEnd > u8.length) break;
      if (type === 'IHDR' && len >= 8) {
        out.width = dv.getUint32(dataStart, false);
        out.height = dv.getUint32(dataStart + 4, false);
      } else if (type === 'tEXt' && len > 2 && len < 2000000) {
        var zeroIdx = -1;
        for (var i = dataStart; i < dataEnd; i++) {
          if (u8[i] === 0) { zeroIdx = i; break; }
        }
        if (zeroIdx > dataStart) {
          var key = bytesToStr(u8.subarray(dataStart, zeroIdx));
          var val = bytesToStr(u8.subarray(zeroIdx + 1, dataEnd));
          out.fields[key] = val;
        }
      } else if (type === 'iTXt' && len > 6 && len < 2000000) {
        var kEnd = -1;
        for (var k = dataStart; k < dataEnd; k++) {
          if (u8[k] === 0) { kEnd = k; break; }
        }
        if (kEnd > dataStart && kEnd + 3 < dataEnd) {
          var compFlag = u8[kEnd + 1];
          if (compFlag === 0) {
            var p2 = kEnd + 3;
            while (p2 < dataEnd && u8[p2] !== 0) p2++;
            p2++;
            while (p2 < dataEnd && u8[p2] !== 0) p2++;
            p2++;
            if (p2 < dataEnd) {
              var ikey = bytesToStr(u8.subarray(dataStart, kEnd));
              var ival = bytesToStr(u8.subarray(p2, dataEnd));
              out.fields[ikey] = ival;
            }
          }
        }
      } else if (type === 'IEND') {
        break;
      }
      pos = dataEnd + 4;
    }

    // 提炼 ComfyUI 或 SD WebUI 摘要
    var parts = [];
    if (out.width && out.height) parts.push('尺寸 ' + out.width + '×' + out.height);
    if (out.fields.prompt) {
      out.source = 'ComfyUI';
      try {
        var pj = JSON.parse(out.fields.prompt);
        var texts = [];
        var loras = [];
        var ckpt = '';
        var sampler = '';
        Object.keys(pj).forEach(function (nid) {
          var node = pj[nid];
          if (!node || !node.inputs) return;
          var ct = String(node.class_type || '');
          if (typeof node.inputs.text === 'string' && node.inputs.text.trim()) {
            texts.push(node.inputs.text.trim());
          }
          if (node.inputs.ckpt_name) ckpt = String(node.inputs.ckpt_name);
          if (node.inputs.lora_name) loras.push(String(node.inputs.lora_name));
          if (ct.indexOf('KSampler') !== -1) {
            sampler = (node.inputs.sampler_name || '') + ' / steps:' + (node.inputs.steps || '?') + ' / cfg:' + (node.inputs.cfg || '?') + ' / seed:' + (node.inputs.seed || '?');
          }
        });
        if (ckpt) parts.push('底模: ' + ckpt);
        if (loras.length) parts.push('LoRA: ' + loras.slice(0, 3).join(', '));
        if (sampler) parts.push('采样: ' + sampler);
        if (texts.length) parts.push('Prompt: ' + texts[0].slice(0, 220));
      } catch (e3) {
        parts.push('Prompt: ' + String(out.fields.prompt).slice(0, 220));
      }
    } else if (out.fields.parameters) {
      out.source = 'SD WebUI';
      parts.push(String(out.fields.parameters).slice(0, 320));
    } else if (Object.keys(out.fields).length) {
      out.source = 'PNG tEXt';
      parts.push(Object.keys(out.fields).slice(0, 4).map(function (k) {
        return k + ': ' + String(out.fields[k]).slice(0, 80);
      }).join(' | '));
    }
    out.summary = parts.join('\n');
    return out;
  }

  /* -------------------------------------------------------------------
     4. 懒加载 Tesseract.js 端侧 OCR（首次触发才拉取 CDN）
  ------------------------------------------------------------------- */
  var _tessPromise = null;
  function loadTesseract() {
    if (global.Tesseract && typeof global.Tesseract.recognize === 'function') {
      return Promise.resolve(global.Tesseract);
    }
    if (_tessPromise) return _tessPromise;
    _tessPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      s.async = true;
      s.crossOrigin = 'anonymous';
      var timer = setTimeout(function () {
        _tessPromise = null;
        reject(new Error('OCR 引擎加载超时，请检查网络或切换本机视觉模型'));
      }, 15000);
      s.onload = function () {
        clearTimeout(timer);
        if (global.Tesseract) resolve(global.Tesseract);
        else { _tessPromise = null; reject(new Error('Tesseract 未挂载')); }
      };
      s.onerror = function () {
        clearTimeout(timer);
        _tessPromise = null;
        reject(new Error('离线或 CDN 不可达，无法加载 OCR 引擎'));
      };
      document.head.appendChild(s);
    });
    return _tessPromise;
  }

  function ocrImage(fileOrBlob, onProgress) {
    return loadTesseract().then(function (T) {
      return T.recognize(fileOrBlob, 'chi_sim+eng', {
        logger: function (m) {
          if (onProgress && m && typeof m.progress === 'number') {
            onProgress(Math.round(m.progress * 100), m.status || '识别中');
          }
        }
      });
    }).then(function (res) {
      var raw = (res && res.data && res.data.text) ? res.data.text : '';
      return {
        raw: raw,
        safeText: guardForSmallModel(raw, 420),
        confidence: (res && res.data && typeof res.data.confidence === 'number') ? Math.round(res.data.confidence) : 0
      };
    });
  }

  /* -------------------------------------------------------------------
     5. 浏览器原生 Web Speech 语音识别 (ASR)
  ------------------------------------------------------------------- */
  var _activeRec = null;
  function getSpeechCtor() {
    return global.SpeechRecognition || global.webkitSpeechRecognition || null;
  }
  function stopSpeech() {
    if (_activeRec) {
      try { _activeRec.stop(); } catch (e) {}
      _activeRec = null;
    }
  }
  function startSpeech(opts) {
    opts = opts || {};
    var Ctor = getSpeechCtor();
    if (!Ctor) {
      if (opts.onError) opts.onError('当前浏览器不支持 Web Speech 语音识别（建议使用 Chrome / Edge）');
      return false;
    }
    if (_activeRec) {
      stopSpeech();
      if (opts.onEnd) opts.onEnd();
      return false;
    }
    var rec = new Ctor();
    rec.lang = opts.lang || 'zh-CN';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    _activeRec = rec;
    var finalStr = '';
    rec.onstart = function () { if (opts.onStart) opts.onStart(); };
    rec.onresult = function (ev) {
      var interim = '';
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        var tr = ev.results[i][0] ? ev.results[i][0].transcript : '';
        if (ev.results[i].isFinal) finalStr += tr;
        else interim += tr;
      }
      if (opts.onResult) opts.onResult(finalStr + interim, !!finalStr);
    };
    rec.onerror = function (ev) {
      _activeRec = null;
      var msg = (ev && ev.error === 'not-allowed') ? '麦克风权限被拒绝，请在浏览器地址栏允许麦克风' : ('语音识别中断：' + (ev && ev.error || 'unknown'));
      if (opts.onError) opts.onError(msg);
    };
    rec.onend = function () {
      _activeRec = null;
      if (opts.onEnd) opts.onEnd(finalStr);
    };
    try {
      rec.start();
      return true;
    } catch (e) {
      _activeRec = null;
      if (opts.onError) opts.onError('无法启动麦克风：' + (e && e.message || e));
      return false;
    }
  }

  /* -------------------------------------------------------------------
     6. Web Audio 零资源街机合成音效
  ------------------------------------------------------------------- */
  var _audioCtx = null;
  function isSfxMuted() {
    try { return localStorage.getItem(SFX_KEY) === '1'; } catch (e) { return false; }
  }
  function toggleSfxMute() {
    var next = !isSfxMuted();
    try { localStorage.setItem(SFX_KEY, next ? '1' : '0'); } catch (e) {}
    return next;
  }
  function sfx(type) {
    if (isSfxMuted()) return;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return;
    try {
      if (!_audioCtx) _audioCtx = new AC();
      if (_audioCtx.state === 'suspended') _audioCtx.resume().catch(function () {});
      var now = _audioCtx.currentTime;
      var osc = _audioCtx.createOscillator();
      var gain = _audioCtx.createGain();
      osc.connect(gain);
      gain.connect(_audioCtx.destination);
      if (type === 'crit') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.16);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        osc.start(now); osc.stop(now + 0.18);
      } else if (type === 'dodge') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.exponentialRampToValueAtTime(1180, now + 0.11);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now); osc.stop(now + 0.13);
      } else if (type === 'ult') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.24);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.start(now); osc.stop(now + 0.27);
      } else if (type === 'ko') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(392, now);
        osc.frequency.setValueAtTime(523, now + 0.09);
        osc.frequency.setValueAtTime(784, now + 0.18);
        gain.gain.setValueAtTime(0.10, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        osc.start(now); osc.stop(now + 0.38);
      } else if (type === 'click' || type === 'toast') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(type === 'toast' ? 740 : 580, now);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.start(now); osc.stop(now + 0.08);
      } else {
        // hit / shield
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
        osc.start(now); osc.stop(now + 0.11);
      }
    } catch (e) {}
  }

  /* -------------------------------------------------------------------
     7. 演武场 45 组宿敌环形 SVG 关系图谱
  ------------------------------------------------------------------- */
  function renderRivalryGraphSVG(fighters, seenPairs, seenBonds) {
    if (!Array.isArray(fighters) || fighters.length < 2) return '';
    var seenSet = {};
    (seenPairs || []).forEach(function (k) { seenSet[k] = 1; });
    var W = 380, H = 300, cx = 190, cy = 150, R = 108;
    var n = fighters.length;
    var coords = fighters.map(function (f, i) {
      var ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return {
        id: f.id,
        short: (f.short || f.name || f.id).slice(0, 8),
        color: f.color || '#38bdf8',
        x: Math.round((cx + R * Math.cos(ang)) * 10) / 10,
        y: Math.round((cy + R * Math.sin(ang)) * 10) / 10,
        lx: Math.round((cx + (R + 28) * Math.cos(ang)) * 10) / 10,
        ly: Math.round((cy + (R + 22) * Math.sin(ang)) * 10) / 10
      };
    });
    var lines = [];
    for (var i = 0; i < n; i++) {
      for (var j = i + 1; j < n; j++) {
        var a = coords[i], b = coords[j];
        var key = a.id < b.id ? (a.id + '|' + b.id) : (b.id + '|' + a.id);
        var unlocked = !!seenSet[key];
        lines.push(
          '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" ' +
          'stroke="' + (unlocked ? '#38bdf8' : 'rgba(148,163,184,0.16)') + '" ' +
          'stroke-width="' + (unlocked ? '1.8' : '0.8') + '" ' +
          (unlocked ? '' : 'stroke-dasharray="2 3" ') +
          'opacity="' + (unlocked ? '0.85' : '0.55') + '">' +
          '<title>' + escHtml(a.short + ' × ' + b.short + (unlocked ? '（已点亮）' : '（待解锁）')) + '</title></line>'
        );
      }
    }
    var nodes = coords.map(function (c) {
      return (
        '<g class="ze-rv-node">' +
          '<circle cx="' + c.x + '" cy="' + c.y + '" r="8" fill="' + escHtml(c.color) + '" stroke="#0b0f1e" stroke-width="2">' +
            '<title>' + escHtml(c.short) + '</title>' +
          '</circle>' +
          '<text x="' + c.lx + '" y="' + (c.ly + 4) + '" text-anchor="middle" fill="#cbd5e1" font-size="10" font-family="system-ui,sans-serif">' + escHtml(c.short) + '</text>' +
        '</g>'
      );
    });
    return (
      '<svg class="ze-rivalry-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="45组宿敌环形关系图谱">' +
        '<rect width="' + W + '" height="' + H + '" rx="12" fill="rgba(10,14,28,0.55)"/>' +
        lines.join('') +
        nodes.join('') +
        '<text x="190" y="148" text-anchor="middle" fill="#e2e8f0" font-size="12" font-weight="700">' + (seenPairs ? seenPairs.length : 0) + '/45</text>' +
        '<text x="190" y="164" text-anchor="middle" fill="#94a3b8" font-size="9">宿敌点亮 · 羁绊 ' + (seenBonds ? seenBonds.length : 0) + '/7</text>' +
      '</svg>'
    );
  }

  /* -------------------------------------------------------------------
     8. 画作 5 色吸色 & 临时全站主题换肤
  ------------------------------------------------------------------- */
  function extractPaletteFromImg(imgEl) {
    try {
      var c = document.createElement('canvas');
      c.width = 36; c.height = 36;
      var ctx = c.getContext('2d');
      ctx.drawImage(imgEl, 0, 0, 36, 36);
      var data = ctx.getImageData(0, 0, 36, 36).data;
      var buckets = {};
      for (var i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue;
        var r = Math.round(data[i] / 32) * 32;
        var g = Math.round(data[i + 1] / 32) * 32;
        var b = Math.round(data[i + 2] / 32) * 32;
        var lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum < 35 || lum > 235) continue;
        var key = r + ',' + g + ',' + b;
        buckets[key] = (buckets[key] || 0) + 1;
      }
      var top = Object.keys(buckets).sort(function (a, b) { return buckets[b] - buckets[a]; }).slice(0, 5);
      if (!top.length) return ['#38bdf8', '#a855f7', '#f472b6', '#fbbf24', '#34d399'];
      return top.map(function (k) {
        var p = k.split(',').map(Number);
        return '#' + p.map(function (v) { return Math.min(255, v).toString(16).padStart(2, '0'); }).join('');
      });
    } catch (e) {
      return ['#38bdf8', '#a855f7', '#f472b6', '#fbbf24', '#34d399'];
    }
  }
  function applyDynamicAccent(hex) {
    if (!/^#[0-9a-fA-F]{6}$/.test(String(hex || ''))) return false;
    document.documentElement.style.setProperty('--accent', hex);
    document.documentElement.style.setProperty('--primary', hex);
    document.documentElement.setAttribute('data-ze-palette', hex);
    return true;
  }
  function resetDynamicAccent() {
    document.documentElement.style.removeProperty('--accent');
    document.documentElement.style.removeProperty('--primary');
    document.documentElement.removeAttribute('data-ze-palette');
  }

  /* -------------------------------------------------------------------
     9. 轻量文档切片喂 0.6B 模型
  ------------------------------------------------------------------- */
  function sliceTextForAI(text, query, maxChars) {
    var clean = String(text || '').replace(/\r\n?/g, '\n');
    var paras = clean.split(/\n{2,}/).map(function (p) { return p.trim(); }).filter(Boolean);
    if (!paras.length) return '';
    var qTokens = String(query || '').toLowerCase().split(/[\s,，。？！?!]+/).filter(function (t) { return t.length >= 2; });
    var scored = paras.map(function (p, idx) {
      var low = p.toLowerCase();
      var sc = idx === 0 ? 1 : 0;
      qTokens.forEach(function (t) { if (low.indexOf(t) !== -1) sc += 3; });
      return { p: p, sc: sc, idx: idx };
    });
    scored.sort(function (a, b) { return b.sc - a.sc || a.idx - b.idx; });
    var picked = scored.slice(0, 3).map(function (x) { return x.p; }).join('\n');
    return guardForSmallModel(picked, maxChars || 480);
  }

  /* -------------------------------------------------------------------
     10. 全站安全档案导出 / 导入（白名单 + 防原型链污染）
  ------------------------------------------------------------------- */
  function exportFullArchive() {
    var payload = {
      schema: 'zezeze-archive-v1',
      version: '30.78',
      exportedAt: new Date().toISOString(),
      data: {}
    };
    ARCHIVE_WHITELIST.forEach(function (k) {
      try {
        var v = localStorage.getItem(k);
        if (v !== null) payload.data[k] = v;
      } catch (e) {}
    });
    return JSON.stringify(payload, null, 2);
  }

  function importFullArchive(jsonText) {
    if (typeof jsonText !== 'string' || jsonText.length > 2 * 1024 * 1024) {
      return { ok: false, error: '档案过大或格式无效（上限 2MB）' };
    }
    var obj = null;
    try {
      obj = JSON.parse(jsonText);
    } catch (e) {
      return { ok: false, error: 'JSON 解析失败' };
    }
    if (!obj || typeof obj !== 'object' || obj.schema !== 'zezeze-archive-v1' || !obj.data || typeof obj.data !== 'object') {
      return { ok: false, error: '不是有效的 zezeze 档案文件' };
    }
    var applied = 0;
    var blocked = 0;
    Object.keys(obj.data).forEach(function (k) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') { blocked++; return; }
      if (ARCHIVE_FORBIDDEN_RE.test(k) || ARCHIVE_WHITELIST.indexOf(k) === -1) { blocked++; return; }
      var val = obj.data[k];
      if (typeof val !== 'string' || val.length > 500000) { blocked++; return; }
      try {
        localStorage.setItem(k, val);
        applied++;
      } catch (e2) {}
    });
    return { ok: true, applied: applied, blocked: blocked };
  }

  /* -------------------------------------------------------------------
     11. 浏览器离线 WebP 压图
  ------------------------------------------------------------------- */
  function compressImageToWebP(file, quality) {
    var q = Math.max(0.2, Math.min(0.98, Number(quality) || 0.82));
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement('canvas');
          c.width = img.naturalWidth;
          c.height = img.naturalHeight;
          c.getContext('2d').drawImage(img, 0, 0);
          c.toBlob(function (blob) {
            URL.revokeObjectURL(url);
            if (!blob) return reject(new Error('浏览器不支持 WebP 编码'));
            resolve({
              blob: blob,
              url: URL.createObjectURL(blob),
              origBytes: file.size || 0,
              newBytes: blob.size || 0,
              width: c.width,
              height: c.height
            });
          }, 'image/webp', q);
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('无法解码图片'));
      };
      img.src = url;
    });
  }

  /* -------------------------------------------------------------------
     12. 能力体检状态汇总
  ------------------------------------------------------------------- */
  function getHealthStatus() {
    return {
      asr: { label: '🎙️ 语音识别 (ASR)', ok: !!getSpeechCtor(), mode: getSpeechCtor() ? '浏览器原生秒开' : '当前浏览器不支持' },
      ocr: { label: '🔍 端侧 OCR 识字', ok: true, mode: global.Tesseract ? '已就绪' : '按需懒加载 (0 仓库体积)' },
      svg: { label: '🎨 SVG 安全消毒沙盒', ok: typeof DOMParser !== 'undefined', mode: '白名单防 XSS 已启用' },
      pngMeta: { label: '🧪 ComfyUI PNG 读卡器', ok: true, mode: '纯 JS 零依赖毫秒解析' },
      sfx: { label: '🔊 演武场合成音效', ok: !!(global.AudioContext || global.webkitAudioContext), mode: isSfxMuted() ? '已静音' : '已开启' },
      archive: { label: '💾 全站安全存档迁移', ok: true, mode: '白名单防污染保护' },
      localEp: { label: '🔌 本机高精接口', ok: true, mode: (getLocalEndpoints().whisperUrl || getLocalEndpoints().visionUrl) ? '已绑定 localhost' : '仅限 localhost 可选配置' },
      rich: { label: '📐 Mermaid / KaTeX', ok: true, mode: '博客按需懒加载 (0 首屏开销)' }
    };
  }

  /* -------------------------------------------------------------------
     13. V30.78: 本机免密高精接口（严格限定 localhost / 127.0.0.1）
  ------------------------------------------------------------------- */
  var LOCAL_EP_KEY = 'zezeze_local_endpoints_v1';
  var LOCALHOST_RE = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?(\/|$)/i;

  function isLocalhostUrl(u) {
    if (!u) return true;
    return LOCALHOST_RE.test(String(u).trim());
  }
  function getLocalEndpoints() {
    try {
      var raw = JSON.parse(localStorage.getItem(LOCAL_EP_KEY) || '{}');
      return {
        whisperUrl: isLocalhostUrl(raw.whisperUrl) ? (raw.whisperUrl || '') : '',
        visionUrl: isLocalhostUrl(raw.visionUrl) ? (raw.visionUrl || '') : ''
      };
    } catch (e) {
      return { whisperUrl: '', visionUrl: '' };
    }
  }
  function setLocalEndpoints(cfg) {
    cfg = cfg || {};
    var w = String(cfg.whisperUrl || '').trim();
    var v = String(cfg.visionUrl || '').trim();
    if (w && !isLocalhostUrl(w)) return { ok: false, error: '安全拦截：本机 Whisper 接口仅允许 localhost / 127.0.0.1' };
    if (v && !isLocalhostUrl(v)) return { ok: false, error: '安全拦截：本机视觉模型接口仅允许 localhost / 127.0.0.1' };
    try {
      localStorage.setItem(LOCAL_EP_KEY, JSON.stringify({ whisperUrl: w, visionUrl: v }));
    } catch (e) {}
    return { ok: true, whisperUrl: w, visionUrl: v };
  }

  /* -------------------------------------------------------------------
     14. V30.78: PNG tEXt 写入器（含标准 CRC32）+ 演武场约战海报 + 矢量通行证
  ------------------------------------------------------------------- */
  var _crcTable = null;
  function crc32(bytes) {
    if (!_crcTable) {
      _crcTable = new Uint32Array(256);
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        _crcTable[n] = c >>> 0;
      }
    }
    var crc = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) crc = _crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function embedPngTextChunk(pngBuffer, key, value) {
    var u8 = new Uint8Array(pngBuffer);
    if (u8.length < 24 || u8[0] !== 137 || u8[1] !== 80 || u8[2] !== 78 || u8[3] !== 71) return pngBuffer;
    var enc = new TextEncoder();
    var kb = enc.encode(String(key || 'comment'));
    var vb = enc.encode(String(value || ''));
    var data = new Uint8Array(kb.length + 1 + vb.length);
    data.set(kb, 0);
    data[kb.length] = 0;
    data.set(vb, kb.length + 1);
    var typeBytes = enc.encode('tEXt');
    var crcBuf = new Uint8Array(4 + data.length);
    crcBuf.set(typeBytes, 0);
    crcBuf.set(data, 4);
    var chunk = new Uint8Array(12 + data.length);
    var dv = new DataView(chunk.buffer);
    dv.setUint32(0, data.length, false);
    chunk.set(typeBytes, 4);
    chunk.set(data, 8);
    dv.setUint32(8 + data.length, crc32(crcBuf), false);
    // 插入到 IEND 之前（最后 12 字节）
    var insertAt = u8.length - 12;
    var out = new Uint8Array(u8.length + chunk.length);
    out.set(u8.subarray(0, insertAt), 0);
    out.set(chunk, insertAt);
    out.set(u8.subarray(insertAt), insertAt + chunk.length);
    return out.buffer;
  }

  function hashMatrixCells(seedStr, size) {
    var h = 2166136261;
    for (var i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    var rects = [];
    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        // 三个角定位框
        var inCorner = (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
        h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
        if (inCorner || ((h >>> 28) & 1)) {
          rects.push('<rect x="' + (c * 6) + '" y="' + (r * 6) + '" width="5" height="5" rx="1" fill="#38bdf8"/>');
        }
      }
    }
    return rects.join('');
  }

  function buildChallengePosterSVG(code, title, subtitle) {
    var safeCode = String(code || '').slice(0, 80);
    var safeTitle = String(title || 'AI 演武场 · 隔空约战海报').slice(0, 32);
    var safeSub = String(subtitle || '导入此图到演武场即可直接开打同款阵容').slice(0, 42);
    var mat = hashMatrixCells(safeCode, 11);
    return sanitizeSVG(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 190">' +
        '<defs><linearGradient id="cpG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e1b4b"/></linearGradient></defs>' +
        '<rect width="420" height="190" rx="18" fill="url(#cpG)" stroke="#38bdf8" stroke-width="2.5"/>' +
        '<text x="24" y="38" fill="#7dd3fc" font-size="11" font-weight="700" font-family="monospace">ZEZEZE ARENA · CHALLENGE POSTER</text>' +
        '<text x="24" y="68" fill="#f8fafc" font-size="19" font-weight="800" font-family="system-ui">' + escHtml(safeTitle) + '</text>' +
        '<text x="24" y="92" fill="#cbd5e1" font-size="12" font-family="system-ui">' + escHtml(safeSub) + '</text>' +
        '<rect x="24" y="114" width="286" height="48" rx="10" fill="rgba(2,6,23,0.72)" stroke="rgba(56,189,248,0.4)"/>' +
        '<text x="36" y="135" fill="#94a3b8" font-size="10" font-family="monospace">CHALLENGE CODE (EMBEDDED IN PNG)</text>' +
        '<text x="36" y="152" fill="#38bdf8" font-size="11" font-family="monospace">' + escHtml(safeCode.slice(0, 38)) + '</text>' +
        '<g transform="translate(328,58)">' +
          '<rect x="-6" y="-6" width="78" height="78" rx="10" fill="#020617" stroke="rgba(56,189,248,0.45)"/>' +
          mat +
        '</g>' +
      '</svg>'
    );
  }

  function buildVisitorPassSVG() {
    var st = {};
    try { st = JSON.parse(localStorage.getItem('zezeze_arena_stats_v1') || '{}'); } catch (e) {}
    var pairs = (st.seenPairs && st.seenPairs.length) || 0;
    var bonds = (st.seenBonds && st.seenBonds.length) || 0;
    var matches = st.totalMatches || 0;
    var theme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    var bg1 = theme === 'light' ? '#f8fafc' : '#0f172a';
    var bg2 = theme === 'light' ? '#e0f2fe' : '#1e1b4b';
    var fg = theme === 'light' ? '#0f172a' : '#f8fafc';
    var sub = theme === 'light' ? '#475569' : '#94a3b8';
    return sanitizeSVG(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 200">' +
        '<defs><linearGradient id="vpG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + bg1 + '"/><stop offset="100%" stop-color="' + bg2 + '"/></linearGradient></defs>' +
        '<rect width="420" height="200" rx="20" fill="url(#vpG)" stroke="#38bdf8" stroke-width="2.5"/>' +
        '<text x="26" y="36" fill="#38bdf8" font-size="11" font-weight="700" font-family="monospace">ZEZEZE · STARLIGHT VISITOR PASS · V30.78</text>' +
        '<text x="26" y="68" fill="' + fg + '" font-size="22" font-weight="800" font-family="system-ui">星穹基地访客矢量通行证</text>' +
        '<text x="26" y="92" fill="' + sub + '" font-size="12" font-family="system-ui">zezeze.bbroot.com · 纯端侧无损矢量导出</text>' +
        '<rect x="26" y="114" width="114" height="60" rx="12" fill="rgba(56,189,248,0.12)" stroke="rgba(56,189,248,0.35)"/>' +
        '<text x="83" y="140" text-anchor="middle" fill="#38bdf8" font-size="18" font-weight="800">' + pairs + '/45</text>' +
        '<text x="83" y="160" text-anchor="middle" fill="' + sub + '" font-size="10">双人宿敌图鉴</text>' +
        '<rect x="152" y="114" width="114" height="60" rx="12" fill="rgba(168,85,247,0.12)" stroke="rgba(168,85,247,0.35)"/>' +
        '<text x="209" y="140" text-anchor="middle" fill="#c084fc" font-size="18" font-weight="800">' + bonds + '/7</text>' +
        '<text x="209" y="160" text-anchor="middle" fill="' + sub + '" font-size="10">特殊团队羁绊</text>' +
        '<rect x="278" y="114" width="116" height="60" rx="12" fill="rgba(52,211,153,0.12)" stroke="rgba(52,211,153,0.35)"/>' +
        '<text x="336" y="140" text-anchor="middle" fill="#34d399" font-size="18" font-weight="800">' + matches + '</text>' +
        '<text x="336" y="160" text-anchor="middle" fill="' + sub + '" font-size="10">演武场累计局数</text>' +
      '</svg>'
    );
  }

  function exportChallengePosterPNG(code, title, subtitle) {
    var svg = buildChallengePosterSVG(code, title, subtitle);
    return new Promise(function (resolve, reject) {
      var blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas');
        c.width = 840; c.height = 380;
        c.getContext('2d').drawImage(img, 0, 0, 840, 380);
        URL.revokeObjectURL(url);
        c.toBlob(function (pngBlob) {
          if (!pngBlob) return reject(new Error('PNG 生成失败'));
          pngBlob.arrayBuffer().then(function (ab) {
            var enriched = embedPngTextChunk(ab, 'zezeze_challenge', String(code || ''));
            var outBlob = new Blob([enriched], { type: 'image/png' });
            resolve(outBlob);
          });
        }, 'image/png');
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('SVG 渲染失败')); };
      img.src = url;
    });
  }

  function readChallengeFromImageFile(file) {
    return file.arrayBuffer().then(function (ab) {
      var meta = parsePngMetadata(ab);
      if (meta && meta.fields && meta.fields.zezeze_challenge) {
        return { ok: true, code: meta.fields.zezeze_challenge.trim(), source: 'PNG 元数据' };
      }
      if (global.BarcodeDetector) {
        return createImageBitmap(file).then(function (bmp) {
          return new global.BarcodeDetector({ formats: ['qr_code'] }).detect(bmp);
        }).then(function (codes) {
          var hit = (codes || []).find(function (c) { return c.rawValue && c.rawValue.indexOf('ZE30AR:') === 0; });
          if (hit) return { ok: true, code: hit.rawValue.trim(), source: '二维码识别' };
          return { ok: false, error: '未在图片中发现约战挑战码（请使用演武场导出的约战海报 PNG）' };
        }).catch(function () {
          return { ok: false, error: '未在图片中发现约战挑战码' };
        });
      }
      return { ok: false, error: '未在图片中发现约战挑战码（请使用演武场导出的约战海报 PNG）' };
    });
  }

  /* -------------------------------------------------------------------
     15. V30.78: 博客 Mermaid 流程图 + KaTeX 公式按需懒加载渲染
  ------------------------------------------------------------------- */
  function enhanceRichContent(rootEl) {
    rootEl = rootEl || document.body;
    if (!rootEl) return;
    var mermaids = rootEl.querySelectorAll('code.language-mermaid, pre.mermaid, .mermaid');
    if (mermaids.length) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js';
      s.async = true;
      s.onload = function () {
        if (global.mermaid) {
          global.mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: document.documentElement.getAttribute('data-theme') === 'light' ? 'default' : 'dark' });
          global.mermaid.run({ nodes: mermaids });
        }
      };
      document.head.appendChild(s);
    }
    var maths = rootEl.querySelectorAll('.ze-math, code.language-math');
    if (maths.length) {
      var lk = document.createElement('link');
      lk.rel = 'stylesheet';
      lk.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css';
      document.head.appendChild(lk);
      var ks = document.createElement('script');
      ks.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js';
      ks.async = true;
      ks.onload = function () {
        if (!global.katex) return;
        maths.forEach(function (el) {
          try { global.katex.render(el.textContent || '', el, { throwOnError: false }); } catch (e) {}
        });
      };
      document.head.appendChild(ks);
    }
  }


  global.ZEZEZE_CAP = {
    version: '30.78',
    guardForSmallModel: guardForSmallModel,
    sanitizeSVG: sanitizeSVG,
    parsePngMetadata: parsePngMetadata,
    ocrImage: ocrImage,
    startSpeech: startSpeech,
    stopSpeech: stopSpeech,
    sfx: sfx,
    isSfxMuted: isSfxMuted,
    toggleSfxMute: toggleSfxMute,
    renderRivalryGraphSVG: renderRivalryGraphSVG,
    extractPaletteFromImg: extractPaletteFromImg,
    applyDynamicAccent: applyDynamicAccent,
    resetDynamicAccent: resetDynamicAccent,
    sliceTextForAI: sliceTextForAI,
    exportFullArchive: exportFullArchive,
    importFullArchive: importFullArchive,
    compressImageToWebP: compressImageToWebP,

    getHealthStatus: getHealthStatus,
    isLocalhostUrl: isLocalhostUrl,
    getLocalEndpoints: getLocalEndpoints,
    setLocalEndpoints: setLocalEndpoints,
    embedPngTextChunk: embedPngTextChunk,
    buildChallengePosterSVG: buildChallengePosterSVG,
    buildVisitorPassSVG: buildVisitorPassSVG,
    exportChallengePosterPNG: exportChallengePosterPNG,
    readChallengeFromImageFile: readChallengeFromImageFile,
    enhanceRichContent: enhanceRichContent
  };
})(window);
