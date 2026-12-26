/* ==========================================================================
   zezeze · 个人创作基地 · 零服务器跨设备存档码模块 (home-savecode.js · V30.59)
   纯前端本机编码：将访客 localStorage 进度打包为带 CRC32 校验的 ZEZ1 存档码或 .zez 文件
   严格隐私边界：导出与导入双向屏蔽所有站长权限、Token、API Key、私人备忘录与敏感字段
   ========================================================================== */
(function () {
  'use strict';

  var PREFIX = 'ZEZ1.';
  var BLOCKLIST_EXACT = {
    'zezeze_owner_mode': true,
    'zezeze_admin_token_v18': true,
    'zezeze_owner_api_key_session': true,
    'zezeze_owner_private_memo_v1': true,
    'zezeze_owner_role_v1': true
  };
  var BLOCKLIST_RE = /(token|secret|api_?key|owner_|password|passwd|auth)/i;

  function isSafeVisitorKey(k) {
    if (!k || typeof k !== 'string') return false;
    if (BLOCKLIST_EXACT[k]) return false;
    if (BLOCKLIST_RE.test(k)) return false;
    return k === 'theme' || k.indexOf('zezeze_') === 0;
  }

  // Standard IEEE CRC32 (8-char lowercase hex) for corruption/truncation detection
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var i = 0; i < 256; i++) {
      var c = i;
      for (var j = 0; j < 8; j++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32Hex(str) {
    var bytes = utf8Encode(str);
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    }
    return ((crc ^ 0xFFFFFFFF) >>> 0).toString(16).padStart(8, '0');
  }

  function utf8Encode(str) {
    if (typeof TextEncoder === 'function') return new TextEncoder().encode(str);
    var enc = unescape(encodeURIComponent(str));
    var out = new Uint8Array(enc.length);
    for (var i = 0; i < enc.length; i++) out[i] = enc.charCodeAt(i);
    return out;
  }

  function utf8Decode(bytes) {
    if (typeof TextDecoder === 'function') return new TextDecoder('utf-8').decode(bytes);
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return decodeURIComponent(escape(s));
  }

  function bytesToBase64Url(bytes) {
    var bin = '';
    var chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(b64u) {
    var b64 = b64u.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function collectSnapshot() {
    var data = {};
    var count = 0;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!isSafeVisitorKey(k)) continue;
        var v = localStorage.getItem(k);
        if (typeof v === 'string') {
          data[k] = v;
          count++;
        }
      }
    } catch (e) {}
    return {
      v: 1,
      app: 'zezeze',
      ts: new Date().toISOString(),
      count: count,
      data: data
    };
  }

  function describeSnapshot(snap) {
    var keys = Object.keys((snap && snap.data) || {});
    var tags = [];
    if (keys.some(function (k) { return k.indexOf('mascot') !== -1; })) tags.push('向导心情与好感');
    if (keys.some(function (k) { return k.indexOf('economy') !== -1 || k.indexOf('gacha') !== -1; })) tags.push('抽卡库存与祈愿券');
    if (keys.some(function (k) { return k.indexOf('mem') !== -1; })) tags.push('访客记忆本');
    if (keys.some(function (k) { return k.indexOf('story') !== -1 || k.indexOf('reigns') !== -1; })) tags.push('剧情工坊进度');
    if (keys.some(function (k) { return k.indexOf('local_ai') !== -1 || k.indexOf('tts') !== -1 || k.indexOf('browser_model') !== -1; })) tags.push('本地AI/TTS偏好');
    if (keys.indexOf('theme') !== -1) tags.push('界面主题');
    return {
      count: keys.length,
      ts: snap.ts || '',
      tags: tags.length ? tags : ['基础浏览偏好']
    };
  }

  function exportCode() {
    var snap = collectSnapshot();
    var json = JSON.stringify(snap);
    var payload = bytesToBase64Url(utf8Encode(json));
    var crc = crc32Hex(payload);
    return {
      code: PREFIX + payload + '.' + crc,
      snap: snap,
      summary: describeSnapshot(snap)
    };
  }

  function parseCode(raw) {
    var str = String(raw || '').trim().replace(/\s+/g, '');
    if (!str) return { ok: false, error: '请先粘贴存档码或选择存档文件。' };

    // Also allow raw JSON file content directly
    if (str.charAt(0) === '{') {
      try {
        var obj = JSON.parse(str);
        if (obj && obj.app === 'zezeze' && obj.data && typeof obj.data === 'object') {
          return { ok: true, snap: obj, summary: describeSnapshot(obj) };
        }
        return { ok: false, error: 'JSON 文件格式不是本站有效存档。' };
      } catch (e) {
        return { ok: false, error: 'JSON 文件解析失败：' + e.message };
      }
    }

    if (str.indexOf(PREFIX) !== 0) {
      return { ok: false, error: '存档码前缀无效（应以 ZEZ1. 开头）。' };
    }
    var rest = str.slice(PREFIX.length);
    var dot = rest.lastIndexOf('.');
    if (dot <= 0) return { ok: false, error: '存档码缺少末尾校验位，可能复制不完整。' };
    var payload = rest.slice(0, dot);
    var crc = rest.slice(dot + 1).toLowerCase();
    if (crc32Hex(payload) !== crc) {
      return { ok: false, error: '校验失败：存档码存在漏字、多字或被修改，已中止导入以保护当前存档。' };
    }
    try {
      var json = utf8Decode(base64UrlToBytes(payload));
      var snap = JSON.parse(json);
      if (!snap || snap.app !== 'zezeze' || !snap.data || typeof snap.data !== 'object') {
        return { ok: false, error: '存档数据结构异常，已中止导入。' };
      }
      return { ok: true, snap: snap, summary: describeSnapshot(snap) };
    } catch (e) {
      return { ok: false, error: '存档码解码失败：' + e.message };
    }
  }

  function applySnapshot(snap) {
    var written = 0;
    var skipped = 0;
    var data = (snap && snap.data) || {};
    Object.keys(data).forEach(function (k) {
      if (!isSafeVisitorKey(k) || typeof data[k] !== 'string') {
        skipped++;
        return;
      }
      try {
        localStorage.setItem(k, data[k]);
        written++;
      } catch (e) {
        skipped++;
      }
    });
    return { written: written, skipped: skipped };
  }

  function importCode(raw) {
    var parsed = parseCode(raw);
    if (!parsed.ok) return parsed;
    var res = applySnapshot(parsed.snap);
    return { ok: true, written: res.written, skipped: res.skipped, summary: parsed.summary };
  }

  function exportFile() {
    var out = exportCode();
    var blob = new Blob([out.code], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    a.href = url;
    a.download = 'zezeze-save-' + stamp + '.zez';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) {}
    }, 200);
    return out;
  }

  // ── UI Modal Wiring (index.html) ──
  function initSaveCodeUI() {
    var openBtn = document.getElementById('home-savecode-btn');
    var modal = document.getElementById('zezeze-savecode-modal');
    if (!modal) return;
    var outArea = document.getElementById('sc-export-text');
    var inArea = document.getElementById('sc-import-text');
    var statusEl = document.getElementById('sc-status');
    var genBtn = document.getElementById('sc-gen-btn');
    var copyBtn = document.getElementById('sc-copy-btn');
    var dlBtn = document.getElementById('sc-download-btn');
    var verifyBtn = document.getElementById('sc-verify-btn');
    var applyBtn = document.getElementById('sc-apply-btn');
    var fileInput = document.getElementById('sc-file-input');

    function setStatus(msg, isErr) {
      if (!statusEl) return;
      statusEl.textContent = msg;
      statusEl.className = 'sc-status' + (isErr ? ' is-err' : ' is-ok');
    }

    function refreshExport() {
      var res = exportCode();
      if (outArea) outArea.value = res.code;
      setStatus('已在本机打包 ' + res.summary.count + ' 项访客存档（' + res.summary.tags.join(' / ') + '），长度 ' + res.code.length + ' 字符 · 0 服务器流量。', false);
    }

    function openModal() {
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      refreshExport();
    }
    function closeModal() {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
    }

    if (openBtn) openBtn.addEventListener('click', openModal);
    modal.querySelectorAll('[data-close-modal="zezeze-savecode-modal"]').forEach(function (b) {
      b.addEventListener('click', closeModal);
    });
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
    if (genBtn) genBtn.addEventListener('click', refreshExport);
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (!outArea || !outArea.value) refreshExport();
        var txt = outArea ? outArea.value : '';
        if (!txt) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () {
            setStatus('✅ 存档码已复制到剪贴板，可粘贴到备忘录或新设备导入。', false);
          }, function () {
            outArea.select();
            document.execCommand('copy');
            setStatus('✅ 存档码已复制。', false);
          });
        } else {
          outArea.select();
          document.execCommand('copy');
          setStatus('✅ 存档码已复制。', false);
        }
      });
    }
    if (dlBtn) {
      dlBtn.addEventListener('click', function () {
        var res = exportFile();
        setStatus('📥 已导出本机存档文件（含 ' + res.summary.count + ' 项进度，纯前端生成）。', false);
      });
    }
    if (verifyBtn) {
      verifyBtn.addEventListener('click', function () {
        var p = parseCode(inArea ? inArea.value : '');
        if (!p.ok) return setStatus('❌ ' + p.error, true);
        var t = p.summary.ts ? p.summary.ts.replace('T', ' ').slice(0, 19) : '未知时间';
        setStatus('✅ 校验通过！含 ' + p.summary.count + ' 项数据（' + p.summary.tags.join(' / ') + ' · 生成于 ' + t + '），点「确认恢复」即可载入。', false);
      });
    }
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var res = importCode(inArea ? inArea.value : '');
        if (!res.ok) return setStatus('❌ ' + res.error, true);
        setStatus('🎉 已成功恢复 ' + res.written + ' 项访客存档，正在刷新页面同步界面…', false);
        setTimeout(function () { window.location.reload(); }, 900);
      });
    }
    if (fileInput) {
      fileInput.addEventListener('change', function () {
        var f = fileInput.files && fileInput.files[0];
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function () {
          if (inArea) inArea.value = String(reader.result || '').trim();
          var p = parseCode(inArea ? inArea.value : '');
          if (!p.ok) setStatus('❌ ' + p.error, true);
          else setStatus('✅ 已读取文件「' + f.name + '」：校验通过，含 ' + p.summary.count + ' 项数据，点「确认恢复」即可载入。', false);
        };
        reader.readAsText(f, 'utf-8');
        fileInput.value = '';
      });
    }

    window.ZEZEZE_SAVECODE.openModal = openModal;
    window.ZEZEZE_SAVECODE.closeModal = closeModal;
  }

  window.ZEZEZE_SAVECODE = {
    exportCode: exportCode,
    parseCode: parseCode,
    importCode: importCode,
    exportFile: exportFile,
    isSafeVisitorKey: isSafeVisitorKey,
    openModal: function () {},
    closeModal: function () {}
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initSaveCodeUI);
    } else {
      initSaveCodeUI();
    }
  }
})();
