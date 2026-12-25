/* ==========================================================================
   zezeze · 夜航祈愿画廊 V18.0 — 远航生态扩展模块 (assets/js/v18-voyage.js)
   1. 跨设备「星轨引继码 (ZEZ18-...)」与「夜航馆长护照 PNG」导出
   2. 限时主题活动池倒计时条 (eventBanner)
   3. 「动态放映厅 / 剧场模式」原生支持动图 WebP 与轻量 MP4/WebM 短片
   4. 访客轻互动：下期共创投票卡 + 画作灯箱「点亮星光 & 手绘贴纸」
   5. 前台「🧭 夜航控制台」统一收纳抽屉（给界面做减法）
   ========================================================================== */
(function () {
  'use strict';

  var ROOT = (document.body && document.body.dataset && document.body.dataset.root) || '';
  var DATA = window.ZEZEZE_DATA || {};
  var TRANSFER_PREFIX = 'ZEZ18-';
  var POLL_STORAGE_KEY = 'zezeze_v18_poll_votes';
  var REACT_STORAGE_KEY = 'zezeze_v18_art_reacts';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function safeParse(raw, fb) {
    try { return raw ? JSON.parse(raw) : fb; } catch (e) { return fb; }
  }

  function showToast(msg) {
    var host = document.getElementById('v18-toast-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'v18-toast-host';
      host.className = 'v18-toast-host';
      document.body.appendChild(host);
    }
    var item = document.createElement('div');
    item.className = 'v18-toast';
    item.textContent = msg;
    host.appendChild(item);
    setTimeout(function () { item.classList.add('show'); }, 20);
    setTimeout(function () {
      item.classList.remove('show');
      setTimeout(function () { if (item.parentNode) item.parentNode.removeChild(item); }, 280);
    }, 2600);
  }

  /* ---- UTF-8 Safe Base64URL 编解码（星轨引继码） ---- */
  function encodeTransferPayload(obj) {
    var json = JSON.stringify(obj);
    var bytes = new TextEncoder().encode(json);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return TRANSFER_PREFIX + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeTransferPayload(code) {
    var clean = String(code || '').trim();
    if (clean.indexOf('#transfer=') !== -1) {
      clean = clean.split('#transfer=')[1].split('&')[0].trim();
    }
    if (clean.indexOf(TRANSFER_PREFIX) !== 0) {
      throw new Error('引继码格式不正确，需以 ' + TRANSFER_PREFIX + ' 开头');
    }
    var b64 = clean.slice(TRANSFER_PREFIX.length).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    var json = new TextDecoder().decode(bytes);
    var parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || !parsed.kv) {
      throw new Error('引继码数据已损坏或版本不兼容');
    }
    return parsed;
  }

  function collectArchiveSnapshot() {
    var kv = {};
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf('zezeze_') === 0) {
        kv[k] = localStorage.getItem(k);
      }
    }
    return { v: 18, ts: Date.now(), kv: kv };
  }

  function restoreArchiveSnapshot(parsed) {
    var keys = Object.keys(parsed.kv || {});
    var applied = 0;
    keys.forEach(function (k) {
      if (k.indexOf('zezeze_') === 0 && typeof parsed.kv[k] === 'string') {
        localStorage.setItem(k, parsed.kv[k]);
        applied++;
      }
    });
    return applied;
  }

  function getArchiveStats() {
    var artworks = DATA.artworks || [];
    var totalArt = artworks.length || 35;
    var st = safeParse(localStorage.getItem('zezeze_gacha_state_v1'), null) || {};
    var counts = (st.counts && typeof st.counts === 'object') ? st.counts : {};
    var unlockedList = Array.isArray(st.unlocked) ? st.unlocked : [];
    var unlockedSet = {};
    unlockedList.forEach(function (id) { unlockedSet[id] = true; });
    Object.keys(counts).forEach(function (id) { if (counts[id] > 0) unlockedSet[id] = true; });
    var unlockedIds = Object.keys(unlockedSet);
    var maxedCount = Object.keys(counts).filter(function (id) { return counts[id] >= 6; }).length;
    var l2d = safeParse(localStorage.getItem('zezeze_l2d_unlocked_v2'), []);
    var totalPulls = Number(st.totalPulls || st.pulls || 0);
    if (!totalPulls) {
      var hist = safeParse(localStorage.getItem('zezeze_gacha_history_v1'), []);
      if (Array.isArray(hist)) totalPulls = hist.length;
    }
    var showcase = safeParse(localStorage.getItem('zezeze_showcase_v1'), []);
    var pinned = Array.isArray(showcase) ? showcase.filter(Boolean) : [];
    if (!pinned.length) pinned = unlockedIds.slice(0, 3);
    var ratio = totalArt ? Math.round((unlockedIds.length / totalArt) * 100) : 0;
    var rank = ratio >= 90 ? '✦ 星穹传奇馆长' : (ratio >= 50 ? '✦ 夜航资深策展人' : (ratio >= 20 ? '✦ 见习星轨画师' : '✦ 初登甲板旅人'));
    return {
      totalArt: totalArt,
      unlockedCount: unlockedIds.length,
      ratio: ratio,
      maxedCount: maxedCount,
      l2dCount: Array.isArray(l2d) ? l2d.length : 0,
      totalPulls: totalPulls,
      pinned: pinned.slice(0, 3),
      rank: rank
    };
  }

  /* ========================================================================
     1. 跨设备「星轨引继码」+「夜航馆长护照 PNG」弹窗
     ======================================================================== */
  function drawPassportCanvas(stats, callback) {
    var W = 1080, H = 1350;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    var isLight = document.documentElement.getAttribute('data-theme') === 'light';

    // Background gradient
    var bg = ctx.createLinearGradient(0, 0, W, H);
    if (isLight) {
      bg.addColorStop(0, '#fbf8f1');
      bg.addColorStop(0.55, '#f4efe6');
      bg.addColorStop(1, '#ebe4d8');
    } else {
      bg.addColorStop(0, '#070b18');
      bg.addColorStop(0.55, '#111834');
      bg.addColorStop(1, '#1b1438');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle decorative frame
    ctx.strokeStyle = isLight ? 'rgba(180, 120, 40, 0.35)' : 'rgba(250, 204, 21, 0.38)';
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 42, W - 84, H - 84);

    // Header
    ctx.fillStyle = isLight ? '#b45309' : '#fde047';
    ctx.font = '700 28px system-ui, -apple-system, sans-serif';
    ctx.fillText('ZEZEZE · NIGHT VOYAGE PASSPORT', 84, 118);

    ctx.fillStyle = isLight ? '#181c28' : '#f8fafc';
    ctx.font = '800 58px system-ui, -apple-system, sans-serif';
    ctx.fillText('夜航馆长护照', 84, 192);

    ctx.fillStyle = isLight ? '#475569' : '#cbd5e1';
    ctx.font = '600 30px system-ui, -apple-system, sans-serif';
    ctx.fillText(stats.rank + '  ·  收集率 ' + stats.ratio + '%', 84, 248);

    // 4 KPI Cards
    var kpis = [
      { label: '图鉴点亮', val: stats.unlockedCount + ' / ' + stats.totalArt },
      { label: '满命藏品', val: stats.maxedCount + ' 张' },
      { label: '动态隐藏', val: stats.l2dCount + ' / 3' },
      { label: '累计祈愿', val: stats.totalPulls + ' 抽' }
    ];
    kpis.forEach(function (k, idx) {
      var x = 84 + idx * 234;
      var y = 296;
      ctx.fillStyle = isLight ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.07)';
      ctx.fillRect(x, y, 214, 138);
      ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, 214, 138);

      ctx.fillStyle = isLight ? '#64748b' : '#94a3b8';
      ctx.font = '600 22px system-ui, -apple-system, sans-serif';
      ctx.fillText(k.label, x + 22, y + 46);

      ctx.fillStyle = isLight ? '#0f172a' : '#fef08a';
      ctx.font = '800 38px system-ui, -apple-system, sans-serif';
      ctx.fillText(k.val, x + 22, y + 104);
    });

    // Featured 3 artworks section
    ctx.fillStyle = isLight ? '#334155' : '#e2e8f0';
    ctx.font = '700 28px system-ui, -apple-system, sans-serif';
    ctx.fillText('本命三卡展柜 · FEATURED TRIO', 84, 502);

    var artworks = DATA.artworks || [];
    var chosen = stats.pinned.map(function (id) {
      return artworks.find(function (a) { return a.id === id; });
    }).filter(Boolean);
    if (!chosen.length) chosen = artworks.slice(0, 3);

    var loaded = 0;
    var totalToLoad = chosen.length;

    function finish() {
      // Footer
      ctx.fillStyle = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect(84, 1170, W - 168, 2);

      var today = new Date().toISOString().slice(0, 10);
      ctx.fillStyle = isLight ? '#475569' : '#94a3b8';
      ctx.font = '600 26px system-ui, -apple-system, sans-serif';
      ctx.fillText((window.ZEZEZE_GET_HOST ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com') + '  ·  签发日期 ' + today, 84, 1234);

      ctx.fillStyle = isLight ? '#b45309' : '#38bdf8';
      ctx.font = '700 24px system-ui, -apple-system, sans-serif';
      ctx.fillText('✦ 扫一扫或导入星轨引继码，跨设备无缝续档', 84, 1276);

      callback(canvas.toDataURL('image/png'));
    }

    if (!totalToLoad) { finish(); return; }

    chosen.forEach(function (art, idx) {
      var x = 84 + idx * 314;
      var y = 536;
      var cw = 286, ch = 560;
      ctx.fillStyle = isLight ? '#e2e8f0' : 'rgba(255,255,255,0.06)';
      ctx.fillRect(x, y, cw, ch);

      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () {
        // Cover crop
        var ir = img.naturalWidth / img.naturalHeight;
        var cr = cw / ch;
        var sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
        if (ir > cr) { sw = img.naturalHeight * cr; sx = (img.naturalWidth - sw) / 2; }
        else { sh = img.naturalWidth / cr; sy = (img.naturalHeight - sh) * 0.2; }
        ctx.drawImage(img, sx, sy, sw, sh, x, y, cw, ch);
        // Bottom caption bar
        ctx.fillStyle = 'rgba(7, 11, 24, 0.78)';
        ctx.fillRect(x, y + ch - 76, cw, 76);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 24px system-ui, -apple-system, sans-serif';
        ctx.fillText(art.title.slice(0, 10), x + 16, y + ch - 30);
        loaded++;
        if (loaded === totalToLoad) finish();
      };
      img.onerror = function () {
        loaded++;
        if (loaded === totalToLoad) finish();
      };
      img.src = ROOT + 'assets/media/gallery/' + art.file;
    });
  }

  function openPassportModal(prefillCode) {
    var dlg = document.getElementById('v18-passport-modal');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'v18-passport-modal';
      dlg.className = 'v18-modal';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    }
    var stats = getArchiveStats();
    var code = encodeTransferPayload(collectArchiveSnapshot());
    var shareUrl = (location.origin && location.origin !== 'null' ? location.origin + location.pathname : 'https://zezeze.bbroot.com/') + '#transfer=' + code;

    dlg.innerHTML =
      '<div class="v18-modal-head">' +
        '<div><span class="v18-eyebrow">STARLIGHT PASSPORT & SYNC</span><h3>🪪 夜航馆长护照 · 跨设备引继码</h3></div>' +
        '<button type="button" class="v18-close" id="v18-pass-close" aria-label="关闭">✕</button>' +
      '</div>' +
      '<div class="v18-kpi-grid">' +
        '<div class="v18-kpi"><span>图鉴点亮</span><strong>' + stats.unlockedCount + ' / ' + stats.totalArt + '</strong></div>' +
        '<div class="v18-kpi"><span>满命藏品</span><strong>' + stats.maxedCount + ' 张</strong></div>' +
        '<div class="v18-kpi"><span>隐藏动态</span><strong>' + stats.l2dCount + ' / 3</strong></div>' +
        '<div class="v18-kpi"><span>馆长称号</span><strong class="v18-rank">' + esc(stats.rank) + '</strong></div>' +
      '</div>' +
      '<div class="v18-pass-actions">' +
        '<button type="button" class="v18-btn primary" id="v18-export-png">🎴 导出夜航馆长护照 PNG</button>' +
        '<button type="button" class="v18-btn" id="v18-copy-link">🔗 复制跨设备直达同步链接</button>' +
      '</div>' +
      '<div class="v18-sync-box">' +
        '<div class="v18-cloud-sync-bar">' +
          '<div><strong>☁️ 6 位云存档短码（推荐 · 30 天有效）</strong><small style="display:block;color:var(--muted);font-size:0.74rem;">生成类似 SKY-4829 的短码，手机直接手输 6 个字符即可跨设备续档</small></div>' +
          '<button type="button" class="v18-btn primary" id="v18-gen-short">☁️ 生成短码</button>' +
        '</div>' +
        '<div id="v18-short-result" class="v18-short-result" style="display:none;"></div>' +
        '<label style="margin-top:0.75rem;">离线完整引继码（永久有效 · 无需联网）</label>' +
        '<div class="v18-code-row">' +
          '<input type="text" id="v18-code-out" readonly value="' + esc(code) + '">' +
          '<button type="button" class="v18-btn" id="v18-copy-code">复制</button>' +
        '</div>' +
        '<label style="margin-top:0.75rem;">导入存档恢复进度（支持 6 位云短码如 SKY-4829 或 ZEZ18-... 离线码）</label>' +
        '<div class="v18-code-row">' +
          '<input type="text" id="v18-code-in" placeholder="输入 SKY-4829 或粘贴 ZEZ18-..." value="' + esc(prefillCode || '') + '">' +
          '<button type="button" class="v18-btn primary" id="v18-import-code">立即恢复</button>' +
        '</div>' +
      '</div>';

    dlg.querySelector('#v18-pass-close').addEventListener('click', function () { dlg.close(); });
    dlg.querySelector('#v18-copy-code').addEventListener('click', function () {
      var el = dlg.querySelector('#v18-code-out');
      el.select();
      if (navigator.clipboard) navigator.clipboard.writeText(el.value).catch(function () {});
      else document.execCommand('copy');
      showToast('✦ 星轨引继码已复制，换设备粘贴即可续档');
    });
    dlg.querySelector('#v18-copy-link').addEventListener('click', function () {
      if (navigator.clipboard) navigator.clipboard.writeText(shareUrl).catch(function () {});
      showToast('🔗 跨设备同步链接已复制，在手机浏览器打开即可恢复进度');
    });
    var genShortBtn = dlg.querySelector('#v18-gen-short');
    if (genShortBtn) {
      genShortBtn.addEventListener('click', function () {
        var apiBase = getInteractApi();
        if (!apiBase) { showToast('本地离线预览无法连云端，请使用下方离线引继码'); return; }
        genShortBtn.disabled = true;
        genShortBtn.textContent = '上传中…';
        fetch(apiBase, {
          method: 'POST',
          mode: 'cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'sync', payload: collectArchiveSnapshot() })
        }).then(function (r) { return r.json(); }).then(function (res) {
          genShortBtn.disabled = false;
          genShortBtn.textContent = '☁️ 生成短码';
          if (res && res.ok && res.code) {
            var box = dlg.querySelector('#v18-short-result');
            box.style.display = 'flex';
            box.innerHTML = '<span>你的云存档短码：<b>' + esc(res.code) + '</b>（30天内有效）</span><button type="button" class="v18-btn" id="v18-cp-short">复制</button>';
            box.querySelector('#v18-cp-short').addEventListener('click', function () {
              if (navigator.clipboard) navigator.clipboard.writeText(res.code).catch(function () {});
              showToast('☁️ 已复制短码 ' + res.code);
            });
            showToast('☁️ 云存档已上传！短码：' + res.code);
          } else {
            showToast('云存档暂未开启（请先在 Cloudflare 绑定 ZEZEZE_KV），可使用下方离线码');
          }
        }).catch(function () {
          genShortBtn.disabled = false;
          genShortBtn.textContent = '☁️ 生成短码';
          showToast('连网失败，请使用下方离线引继码');
        });
      });
    }

    dlg.querySelector('#v18-import-code').addEventListener('click', function () {
      var val = dlg.querySelector('#v18-code-in').value.trim();
      if (!val) { showToast('请先输入 6 位云短码或 ZEZ18- 引继码'); return; }
      function applyAndReload(parsed) {
        var n = restoreArchiveSnapshot(parsed);
        showToast('✦ 已成功恢复 ' + n + ' 项存档数据，正在刷新页面…');
        setTimeout(function () {
          if (location.hash && location.hash.indexOf('#transfer=') === 0) {
            history.replaceState(null, '', location.pathname + location.search);
          }
          location.reload();
        }, 800);
      }
      // 判断是否为 6 位云短码（如 SKY-4829）
      if (/^[A-Za-z]{3,4}-[A-Za-z0-9]{4}$/.test(val)) {
        var apiBase = getInteractApi();
        if (!apiBase) { showToast('当前为本地离线环境，无法拉取云短码'); return; }
        fetch(apiBase + '?type=sync&code=' + encodeURIComponent(val.toUpperCase()), { mode: 'cors' })
          .then(function (r) { return r.json(); })
          .then(function (res) {
            if (res && res.ok && res.payload) applyAndReload(res.payload);
            else showToast('恢复失败：' + ((res && res.message) || '短码不存在或已过期'));
          }).catch(function () { showToast('云端拉取失败，请检查网络'); });
        return;
      }
      try {
        applyAndReload(decodeTransferPayload(val));
      } catch (err) {
        showToast('恢复失败：' + err.message);
      }
    });
    dlg.querySelector('#v18-export-png').addEventListener('click', function () {
      var btn = this;
      btn.disabled = true;
      btn.textContent = '正在绘制护照…';
      drawPassportCanvas(stats, function (dataUrl) {
        var a = document.createElement('a');
        a.href = dataUrl;
        a.download = 'zezeze-passport.png';
        a.click();
        btn.disabled = false;
        btn.textContent = '🎴 导出夜航馆长护照 PNG';
        showToast('🎴 夜航馆长护照 PNG 已保存');
      });
    });

    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }

  function checkTransferHash() {
    if (location.hash && location.hash.indexOf('#transfer=ZEZ18-') === 0) {
      var code = location.hash.slice('#transfer='.length);
      setTimeout(function () {
        openPassportModal(code);
        showToast('检测到跨设备星轨引继码，点击「立即恢复」即可同步存档');
      }, 600);
    }
  }

  /* ========================================================================
     2. 限时主题活动池倒计时条 (eventBanner)
     ======================================================================== */
  function mountEventBanner() {
    var ev = DATA.eventBanner;
    if (!ev || !ev.enabled) return;
    var endTs = ev.endAt ? Date.parse(ev.endAt) : 0;
    if (endTs && endTs <= Date.now()) return;

    var info = document.querySelector('.banner-info');
    if (!info || document.getElementById('v18-event-ribbon')) return;

    var ribbon = document.createElement('div');
    ribbon.id = 'v18-event-ribbon';
    ribbon.className = 'v18-event-ribbon';
    ribbon.innerHTML =
      '<div class="v18-ev-left">' +
        '<span class="v18-ev-badge">' + esc(ev.badge || '限时活动池') + '</span>' +
        '<strong class="v18-ev-title">' + esc(ev.title || '') + '</strong>' +
      '</div>' +
      (endTs ? '<span class="v18-ev-timer" id="v18-ev-timer">计算中…</span>' : '');
    info.insertBefore(ribbon, info.firstChild);

    if (endTs) {
      var timerEl = ribbon.querySelector('#v18-ev-timer');
      function tick() {
        var diff = Math.max(0, endTs - Date.now());
        if (diff <= 0) {
          ribbon.style.display = 'none';
          return;
        }
        var d = Math.floor(diff / 86400000);
        var h = Math.floor((diff % 86400000) / 3600000);
        var m = Math.floor((diff % 3600000) / 60000);
        var s = Math.floor((diff % 60000) / 1000);
        timerEl.textContent = '余 ' + d + '天 ' + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
      }
      tick();
      setInterval(tick, 1000);
    }
  }

  /* ========================================================================
     3. 动态放映厅 / 剧场模式 (支持 WebP 动图与原生 MP4/WebM 短片)
     ======================================================================== */
  function openTheaterModal(item) {
    if (!item || item.type === 'upcoming') {
      showToast('🎬 该短片展位已预留，可在 admin.html 的 V18 面板随时上架 MP4/WebM');
      return;
    }
    var dlg = document.getElementById('v18-theater-modal');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'v18-theater-modal';
      dlg.className = 'v18-modal v18-theater-modal';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) {
        if (e.target === dlg) {
          var v = dlg.querySelector('video');
          if (v) v.pause();
          dlg.close();
        }
      });
    }
    var isVideo = item.type === 'video' || /\.(mp4|webm)$/i.test(item.src || '');
    var mediaSrc = ROOT + (item.src || '');
    var posterSrc = item.poster ? ROOT + item.poster : '';
    var mediaHtml = isVideo
      ? '<video id="v18-th-video" class="v18-th-media" src="' + esc(mediaSrc) + '" poster="' + esc(posterSrc) + '" controls autoplay loop playsinline></video>'
      : '<img class="v18-th-media" src="' + esc(mediaSrc) + '" alt="' + esc(item.title) + '">';

    dlg.innerHTML =
      '<div class="v18-modal-head">' +
        '<div><span class="v18-eyebrow">NIGHT THEATER · ' + esc(item.duration || 'LOOP') + '</span><h3>🎬 ' + esc(item.title) + '</h3></div>' +
        '<button type="button" class="v18-close" id="v18-th-close" aria-label="关闭">✕</button>' +
      '</div>' +
      '<div class="v18-th-stage" data-orient="' + esc(item.orient || 'landscape') + '">' + mediaHtml + '</div>' +
      '<div class="v18-th-note"><strong>🎙️ 放映笔记：</strong>' + esc(item.note || '夜航画廊动态典藏作品。') + '</div>';

    dlg.querySelector('#v18-th-close').addEventListener('click', function () {
      var v = dlg.querySelector('video');
      if (v) v.pause();
      dlg.close();
    });
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }

  function mountTheaterSection() {
    var list = DATA.theater;
    if (!Array.isArray(list) || !list.length) return;
    var anchor = document.getElementById('series') || document.getElementById('posts');
    if (!anchor || document.getElementById('v18-theater')) return;

    var sec = document.createElement('section');
    sec.id = 'v18-theater';
    sec.className = 'wrap section v18-theater-sec';
    sec.innerHTML =
      '<div class="sec-head">' +
        '<div><span class="sec-eyebrow">MOTION THEATER · 动态放映厅</span><h2 class="sec-title">动态立绘与短片剧场</h2></div>' +
        '<span class="v18-sec-hint">原生支持动图 WebP 与 MP4/WebM 短片</span>' +
      '</div>' +
      '<div class="v18-theater-grid">' +
        list.map(function (item, idx) {
          var isUpcoming = item.type === 'upcoming';
          var isVideo = !isUpcoming && (item.type === 'video' || /\.(mp4|webm)$/i.test(item.src || ''));
          var thumbHtml = isUpcoming
            ? '<div class="v18-th-placeholder"><span>🎬</span><small>MP4 / WebM 短片展位</small></div>'
            : (isVideo
                ? '<video src="' + esc(ROOT + item.src) + '" poster="' + esc(ROOT + (item.poster || '')) + '" muted loop playsinline preload="metadata"></video>'
                : '<img src="' + esc(ROOT + (item.poster || item.src)) + '" alt="' + esc(item.title) + '" loading="lazy">');
          return (
            '<article class="v18-th-card' + (isUpcoming ? ' is-upcoming' : '') + '" data-th-idx="' + idx + '" tabindex="0" role="button">' +
              '<div class="v18-th-cover">' +
                thumbHtml +
                '<span class="v18-th-pill">' + esc(item.duration || 'LOOP') + '</span>' +
                (!isUpcoming ? '<span class="v18-th-play">▶</span>' : '') +
              '</div>' +
              '<div class="v18-th-body">' +
                '<h3>' + esc(item.title) + '</h3>' +
                '<p>' + esc(item.note || '') + '</p>' +
              '</div>' +
            '</article>'
          );
        }).join('') +
      '</div>';

    anchor.parentNode.insertBefore(sec, anchor);

    sec.querySelectorAll('.v18-th-card').forEach(function (card) {
      var idx = Number(card.getAttribute('data-th-idx'));
      var item = list[idx];
      card.addEventListener('click', function () { openTheaterModal(item); });
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTheaterModal(item); }
      });
    });
  }

  /* ========================================================================
     4. 读者共创投票卡 (#v18-poll) + 画作灯箱「点亮星光 & 贴纸」
     ======================================================================== */
  function getInteractApi() {
    if (location.protocol === 'file:') return '';
    return (DATA && DATA.interactApi) ? String(DATA.interactApi).trim() : '';
  }

  var _bootPromise = null;
  function getBootData() {
    var apiBase = getInteractApi();
    if (!apiBase) return Promise.resolve(null);
    if (_bootPromise) return _bootPromise;
    var pollId = (DATA && DATA.poll && DATA.poll.id) ? DATA.poll.id : 'poll-2026-winter';
    _bootPromise = fetch(apiBase + '?type=boot&pollId=' + encodeURIComponent(pollId), { mode: 'cors' })
      .then(function (r) { return r.json(); })
      .then(function (res) { return (res && res.ok) ? res : null; })
      .catch(function () { return null; });
    return _bootPromise;
  }

  /* ========================================================================
     3.5 V18.6 全局管理员模式（口令验证 + 悬浮管理条 + 首页直删便签 + 站主认证徽章）
     ======================================================================== */
  var ADMIN_TOKEN_KEY = 'zezeze_admin_token';

  function getAdminToken() {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) || localStorage.getItem(ADMIN_TOKEN_KEY) || '';
  }

  function isAdminActive() {
    return !!getAdminToken();
  }

  function setAdminToken(token, persist) {
    if (token) {
      sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
      if (persist) localStorage.setItem(ADMIN_TOKEN_KEY, token);
      else localStorage.removeItem(ADMIN_TOKEN_KEY);
    } else {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    }
    syncAdminBar();
    window.dispatchEvent(new CustomEvent('zezeze:admin-change', { detail: { active: !!token } }));
  }

  function syncAdminBar() {
    var existing = document.getElementById('v18-admin-bar');
    if (!isAdminActive()) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    var bar = document.createElement('div');
    bar.id = 'v18-admin-bar';
    bar.className = 'v18-admin-bar';
    bar.innerHTML =
      '<span class="v18-admin-badge">👑 站主管理员模式</span>' +
      '<a class="v18-admin-link" href="' + ROOT + 'admin.html">⚙️ 进入管理后台</a>' +
      '<button type="button" class="v18-admin-exit" id="v18-admin-exit">退出</button>';
    document.body.appendChild(bar);
    bar.querySelector('#v18-admin-exit').addEventListener('click', function () {
      setAdminToken('', false);
      showToast('已退出管理员模式');
    });
  }

  function openAdminLoginModal() {
    if (isAdminActive()) {
      location.href = ROOT + 'admin.html';
      return;
    }
    var old = document.getElementById('v18-admin-login-modal');
    if (old) old.remove();
    var dlg = document.createElement('dialog');
    dlg.id = 'v18-admin-login-modal';
    dlg.className = 'v18-modal';
    dlg.innerHTML =
      '<div class="v18-modal-head">' +
        '<div><span class="v18-eyebrow">ADMIN AUTH · 站主身份验证</span><h3>进入管理员模式</h3></div>' +
        '<button type="button" class="v18-close" id="v18-adm-close" aria-label="关闭">✕</button>' +
      '</div>' +
      '<p class="v18-con-sub">输入你在 Cloudflare Pages 环境变量中设置的 <code>ADMIN_TOKEN</code> 口令。验证通过后，全站将显示站主管理条、发便签自动带 <b>👑 站主</b> 认证徽章，并可一键直达后台或直接删除便签。</p>' +
      '<form id="v18-adm-form" style="display:flex;flex-direction:column;gap:0.65rem;">' +
        '<input type="password" id="v18-adm-input" placeholder="输入管理员口令…" autocomplete="current-password" required style="padding:0.55rem 0.75rem;border-radius:10px;border:1px solid var(--line-strong);background:var(--panel);color:var(--fg);font-size:0.9rem;">' +
        '<label style="display:flex;align-items:center;gap:0.45rem;font-size:0.8rem;color:var(--muted);cursor:pointer;">' +
          '<input type="checkbox" id="v18-adm-remember"> 在此设备上记住管理员登录（公共电脑请勿勾选）' +
        '</label>' +
        '<div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-top:0.2rem;">' +
          '<button type="submit" class="v18-btn primary" id="v18-adm-submit">🔑 验证并开启管理员模式</button>' +
          
        '</div>' +
      '</form>';
    document.body.appendChild(dlg);
    dlg.querySelector('#v18-adm-close').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });

    dlg.querySelector('#v18-adm-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var tk = dlg.querySelector('#v18-adm-input').value.trim();
      var rem = dlg.querySelector('#v18-adm-remember').checked;
      var btn = dlg.querySelector('#v18-adm-submit');
      if (!tk) return;
      var apiBase = getInteractApi() || (window.ZEZEZE_GET_API ? window.ZEZEZE_GET_API() : '/api/interact');
      btn.disabled = true;
      btn.textContent = '验证中…';
      fetch(apiBase, {
        method: 'POST',
        mode: 'cors',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': tk },
        body: JSON.stringify({ type: 'auth_check' })
      }).then(function (r) { return r.json(); }).then(function (res) {
        btn.disabled = false;
        btn.textContent = '🔑 验证并开启管理员模式';
        if (res && res.ok && res.isAdmin) {
          setAdminToken(tk, rem);
          dlg.close();
          showToast('👑 验证通过！已进入站主管理员模式');
        } else {
          showToast('❌ ' + ((res && res.message) || '口令验证失败'));
        }
      }).catch(function () {
        btn.disabled = false;
        btn.textContent = '🔑 验证并开启管理员模式';
        showToast('网络验证失败，请稍后重试');
      });
    });
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    setTimeout(function () { var inp = dlg.querySelector('#v18-adm-input'); if (inp) inp.focus(); }, 60);
  }

  function setupAdminShortcut() {
    syncAdminBar();
    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        openAdminLoginModal();
      }
    });
    // 手机端暗门：2.5 秒内连续点按页脚版权区 5 次，弹出管理员口令验证框
    var tapCount = 0;
    var tapTimer = null;
    document.addEventListener('click', function (e) {
      var target = e.target && e.target.closest ? e.target.closest('.site-footer') : null;
      if (!target) return;
      tapCount += 1;
      clearTimeout(tapTimer);
      if (tapCount >= 5) {
        tapCount = 0;
        openAdminLoginModal();
        return;
      }
      tapTimer = setTimeout(function () { tapCount = 0; }, 2500);
    });
  }

  function mountPollSection() {
    var poll = DATA.poll;
    if (!poll || !Array.isArray(poll.options) || !poll.options.length) return;
    var anchor = document.getElementById('journal') || document.getElementById('posts');
    if (!anchor || document.getElementById('v18-poll')) return;

    var sec = document.createElement('section');
    sec.id = 'v18-poll';
    sec.className = 'wrap section v18-poll-sec';
    var remoteCounts = null;
    var isLive = false;
    var apiBase = getInteractApi();

    function renderPoll() {
      var saved = safeParse(localStorage.getItem(POLL_STORAGE_KEY), {});
      var myPick = saved[poll.id] || '';
      var total = poll.options.reduce(function (acc, o) {
        if (isLive && remoteCounts) return acc + (Number(remoteCounts[o.id]) || 0);
        return acc + (myPick === o.id ? 1 : 0);
      }, 0);
      var denom = total || 1;
      var statusLabel = isLive ? '🌐 全站实时统计 · ' + total + ' 票' : '💾 本地预览 · 绑定 KV 后自动汇总全站';

      sec.innerHTML =
        '<div class="v18-poll-card">' +
          '<div class="v18-poll-head">' +
            '<div><span class="sec-eyebrow">' + esc(poll.eyebrow || 'READER POLL') + '</span><h2 class="sec-title" style="margin:0.15rem 0 0;">' + esc(poll.title) + '</h2></div>' +
            '<span class="v18-poll-total">' + statusLabel + '</span>' +
          '</div>' +
          '<p class="v18-poll-sub">' + esc(poll.subtitle || '') + '</p>' +
          '<div class="v18-poll-list">' +
            poll.options.map(function (o) {
              var votes = isLive && remoteCounts ? (Number(remoteCounts[o.id]) || 0) : (myPick === o.id ? 1 : 0);
              var pct = total > 0 ? Math.round((votes / denom) * 100) : 0;
              var active = myPick === o.id;
              return (
                '<button type="button" class="v18-poll-opt' + (active ? ' voted' : '') + '" data-opt="' + esc(o.id) + '">' +
                  '<span class="v18-poll-bar" style="width:' + ((myPick || isLive) ? pct : 0) + '%"></span>' +
                  '<span class="v18-poll-label">' + (active ? '✓ ' : '') + esc(o.label) + '</span>' +
                  '<span class="v18-poll-pct">' + ((myPick || isLive) ? (pct + '% · ' + votes + '票') : '点我投票') + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +
          '<div class="v18-poll-foot">' +
            '<span class="v18-poll-tip">' + (myPick ? (isLive ? '已实时同步至全站统计，随时可改投。' : '已记录本地偏好，随时可改投。') : '投一票看看大家最期待什么～') + '</span>' +
            '<button type="button" class="v18-btn" id="v18-poll-copy">📋 复制催更口令</button>' +
          '</div>' +
        '</div>';

      sec.querySelectorAll('.v18-poll-opt').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var oid = btn.getAttribute('data-opt');
          var cur = safeParse(localStorage.getItem(POLL_STORAGE_KEY), {});
          var prev = cur[poll.id] || '';
          if (prev === oid) return;
          cur[poll.id] = oid;
          localStorage.setItem(POLL_STORAGE_KEY, JSON.stringify(cur));
          if (apiBase) {
            fetch(apiBase, {
              method: 'POST',
              mode: 'cors',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ type: 'poll', pollId: poll.id, optionId: oid, prevOptionId: prev })
            }).then(function (r) { return r.json(); }).then(function (res) {
              if (res && res.ok && res.counts) {
                remoteCounts = res.counts;
                isLive = true;
              }
              renderPoll();
              showToast(isLive ? '🌐 真实投票已同步到全站统计！' : '🗳️ 投票已记录！');
            }).catch(function () {
              renderPoll();
              showToast('🗳️ 投票已暂存本地');
            });
          } else {
            renderPoll();
            showToast('🗳️ 投票已记录！');
          }
        });
      });

      var copyBtn = sec.querySelector('#v18-poll-copy');
      if (copyBtn) {
        copyBtn.addEventListener('click', function () {
          var picked = poll.options.find(function (o) { return o.id === myPick; });
          var txt = picked
            ? '【夜航催更票】我投给了「' + picked.label + '」！来自 ' + (window.ZEZEZE_GET_HOST ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com')
            : '【夜航催更】打卡 ' + (window.ZEZEZE_GET_HOST ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com') + '，期待下期新画与新随笔！';
          if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(function () {});
          showToast('📋 催更口令已复制，可直接贴到评论区或群里');
        });
      }
    }

    renderPoll();
    anchor.parentNode.insertBefore(sec, anchor.nextSibling);

    if (apiBase) {
      getBootData().then(function (res) {
        if (res && res.poll) {
          remoteCounts = res.poll;
          isLive = true;
          renderPoll();
        }
      });
    }
  }

  function setupLightboxReactions() {
    var lb = document.getElementById('lightbox');
    if (!lb) return;
    var stickers = [
      { id: 'star', label: '✨ 点亮星光', base: 12 },
      { id: 'comp', label: '🎨 神仙构图', base: 5 },
      { id: 'color', label: '🌈 配色好绝', base: 4 },
      { id: 'more', label: '🔥 再来一张', base: 6 }
    ];

    function getCurrentArtKey() {
      var img = lb.querySelector('#lb-img, img');
      var src = img ? (img.getAttribute('src') || '') : '';
      return src.split('/').pop().split('?')[0] || 'default';
    }

    function renderBar() {
      var host = lb.querySelector('.lb-caption') || lb.querySelector('.lb-inner') || lb;
      var bar = lb.querySelector('#v18-lb-react');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'v18-lb-react';
        bar.className = 'v18-lb-react';
        host.appendChild(bar);
      }
      var artKey = getCurrentArtKey();
      var apiBase = getInteractApi();
      var store = safeParse(localStorage.getItem(REACT_STORAGE_KEY), {});
      var my = store[artKey] || {};
      var liveMap = (bar._liveCounts && bar._liveArtKey === artKey) ? bar._liveCounts : null;

      function paint() {
        bar.innerHTML = stickers.map(function (st) {
          var active = !!my[st.id];
          var cnt = liveMap ? (Number(liveMap[st.id]) || 0) : (active ? 1 : 0);
          return '<button type="button" class="v18-react-btn' + (active ? ' active' : '') + '" data-rk="' + st.id + '">' +
            st.label + ' <b>' + cnt + '</b></button>';
        }).join('');

        bar.querySelectorAll('.v18-react-btn').forEach(function (btn) {
          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            var rk = btn.getAttribute('data-rk');
            var cur = safeParse(localStorage.getItem(REACT_STORAGE_KEY), {});
            if (!cur[artKey]) cur[artKey] = {};
            var nextOn = !cur[artKey][rk];
            cur[artKey][rk] = nextOn;
            localStorage.setItem(REACT_STORAGE_KEY, JSON.stringify(cur));
            my = cur[artKey];
            if (liveMap) liveMap[rk] = Math.max(0, (Number(liveMap[rk]) || 0) + (nextOn ? 1 : -1));
            paint();
            if (nextOn) showToast('✨ 已为这幅画贴上「' + btn.textContent.replace(/\d+$/, '').trim() + '」');
            if (apiBase) {
              fetch(apiBase, {
                method: 'POST',
                mode: 'cors',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type: 'react', artKey: artKey, reactKey: rk, delta: nextOn ? 1 : -1 })
              }).then(function (r) { return r.json(); }).then(function (res) {
                if (res && res.ok && res.counts) {
                  bar._liveArtKey = artKey;
                  bar._liveCounts = res.counts;
                  liveMap = res.counts;
                  paint();
                }
              }).catch(function () {});
            }
          });
        });
      }
      paint();

      if (apiBase && bar._liveArtKey !== artKey) {
        fetch(apiBase + '?type=react&artKey=' + encodeURIComponent(artKey), { mode: 'cors' })
          .then(function (r) { return r.json(); })
          .then(function (res) {
            if (res && res.ok && res.counts) {
              bar._liveArtKey = artKey;
              bar._liveCounts = res.counts;
              liveMap = res.counts;
              paint();
            }
          }).catch(function () {});
      }
    }

    var mo = new MutationObserver(function () {
      if (lb.hasAttribute('open')) renderBar();
    });
    mo.observe(lb, { attributes: true, attributeFilter: ['open'] });
    var lbImg = lb.querySelector('#lb-img, img');
    if (lbImg) {
      var imgMo = new MutationObserver(function () {
        if (lb.hasAttribute('open')) renderBar();
      });
      imgMo.observe(lbImg, { attributes: true, attributeFilter: ['src'] });
    }
  }

  /* ========================================================================
     5. 前台减法：「🧭 夜航控制台」统一收纳抽屉
     ======================================================================== */
  function openVoyageConsole() {
    var dlg = document.getElementById('v18-console-modal');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'v18-console-modal';
      dlg.className = 'v18-modal v18-console-modal';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    }
    var stats = getArchiveStats();
    dlg.innerHTML =
      '<div class="v18-modal-head">' +
        '<div><span class="v18-eyebrow">VOYAGE CONSOLE · 站内中枢</span><h3>🧭 夜航控制台</h3></div>' +
        '<button type="button" class="v18-close" id="v18-con-close" aria-label="关闭">✕</button>' +
      '</div>' +
      '<p class="v18-con-sub">当前称号：<b>' + esc(stats.rank) + '</b> · 图鉴 ' + stats.unlockedCount + '/' + stats.totalArt + '</p>' +
      '<div class="v18-con-grid">' +
        '<button type="button" class="v18-con-tile v19-con-highlight" data-act="arcade"><span>⚔️</span><strong>夜航游乐场（赚券）</strong><small>PK / 拼图 / 猜画 / 欧皇对决领祈愿券</small></button>' +
        '<button type="button" class="v18-con-tile" data-act="passport"><span>🪪</span><strong>馆长护照与引继码</strong><small>跨设备同步进度 / 导出分享卡</small></button>' +
        '<button type="button" class="v18-con-tile" data-act="theater"><span>🎬</span><strong>动态放映厅</strong><small>查看动态隐藏卡与动画短片</small></button>' +
        '<button type="button" class="v18-con-tile" data-act="poll"><span>🗳️</span><strong>读者共创投票</strong><small>投票决定下期新画与随笔</small></button>' +
        '<button type="button" class="v18-con-tile" data-act="theme"><span>🌗</span><strong>切换浅色 / 深色</strong><small>双主题声景与质感联动</small></button>' +
        '<button type="button" class="v18-con-tile" data-act="view"><span>📱</span><strong>桌面 / 移动视图</strong><small>随时预览双端排版效果</small></button>' +
        (isAdminActive() ? '<button type="button" class="v18-con-tile" data-act="admin"><span>👑</span><strong>站主管理后台（已认证）</strong><small>直达后台与便签管理</small></button>' : '') +
      '</div>';

    dlg.querySelector('#v18-con-close').addEventListener('click', function () { dlg.close(); });
    dlg.querySelectorAll('button.v18-con-tile').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var act = btn.getAttribute('data-act');
        dlg.close();
        if (act === 'arcade') {
          if (typeof window.ZEZEZE_OPEN_PLAYGROUND === 'function') window.ZEZEZE_OPEN_PLAYGROUND('pk');
          else location.href = ROOT + 'gallery.html';
        } else if (act === 'passport') openPassportModal();
        else if (act === 'theater') {
          var sec = document.getElementById('v18-theater');
          if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          else location.href = ROOT + 'gallery.html#v18-theater';
        } else if (act === 'poll') {
          var psec = document.getElementById('v18-poll');
          if (psec) psec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          else location.href = ROOT + 'gallery.html#v18-poll';
        } else if (act === 'theme') {
          var tbtn = document.getElementById('theme-toggle');
          if (tbtn) tbtn.click();
        } else if (act === 'admin') { if (isAdminActive()) location.href = ROOT + 'admin.html'; else openAdminLoginModal(); }
        else if (act === 'view') {
          var vbtn = document.getElementById('v9-view-toggle');
          if (vbtn) vbtn.click();
        }
      });
    });

    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }

  function mountConsoleTrigger() {
    if (document.getElementById('v18-console-btn')) return;
    var dock = document.querySelector('.v7-dock');
    var nav = document.querySelector('.site-nav');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'v18-console-btn';
    btn.className = 'v18-console-trigger';
    btn.title = '打开夜航控制台（引继码 / 馆长护照 / 放映厅 / 投票）';
    btn.innerHTML = '🧭 控制台';
    btn.addEventListener('click', openVoyageConsole);
    if (dock) {
      dock.insertBefore(btn, dock.firstChild);
    } else if (nav) {
      nav.appendChild(btn);
    }
  }


  /* ========================================================================
     6. V18.2 全站公开访客便签墙 (#v18-guestbook) — Cloudflare KV 真实共享
     ======================================================================== */
  function mountGuestbookWall() {
    var pollSec = document.getElementById('v18-poll') || document.getElementById('journal');
    if (!pollSec || document.getElementById('v18-guestbook')) return;

    var sec = document.createElement('section');
    sec.id = 'v18-guestbook';
    sec.className = 'wrap section v18-gb-sec';
    var apiBase = getInteractApi();
    var isLive = false;
    var notes = safeParse(localStorage.getItem('zezeze_v9_guest_notes'), []);
    if (!Array.isArray(notes)) notes = [];

    function renderWall() {
      var badge = isLive ? '🌐 全站公开共享 · 最新 ' + notes.length + ' 条' : '💾 本地预览 · 绑定 KV 后全站互通';
      sec.innerHTML =
        '<div class="v18-poll-card">' +
          '<div class="v18-poll-head">' +
            '<div><span class="sec-eyebrow">NIGHT GUESTBOOK · 访客便签墙</span><h2 class="sec-title" style="margin:0.15rem 0 0;">给夜航画廊留一张小纸条</h2></div>' +
            '<span class="v18-poll-total">' + badge + '</span>' +
          '</div>' +
          '<form class="v18-gb-form" id="v18-gb-form">' +
            '<input type="text" id="v18-gb-author" maxlength="20" placeholder="你的昵称（选填）">' +
            '<input type="text" id="v18-gb-text" maxlength="140" placeholder="写句逛展感想或欧气打卡（140字内）…" required>' +
            '<button type="button" class="v18-btn" id="v18-doodle-toggle">🎨 附带像素涂鸦</button><button type="submit" class="v18-btn primary">📌 贴上便签墙</button>' +
          '<div id="v18-doodle-box" style="display:none;margin-top:.65rem;padding:.7rem;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(9,13,28,.55)"><div style="display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap;margin-bottom:.5rem;font-size:.78rem"><span>🎨 16×16 迷你像素涂鸦（随手画个表情贴在便签上）</span><div style="display:flex;gap:.3rem;align-items:center" id="v18-doodle-pal"><button type="button" data-col="1" style="width:20px;height:20px;border-radius:50%;border:2px solid #fff;background:#fbbf24;cursor:pointer"></button><button type="button" data-col="2" style="width:20px;height:20px;border-radius:50%;border:1px solid #fff;background:#f472b6;cursor:pointer"></button><button type="button" data-col="3" style="width:20px;height:20px;border-radius:50%;border:1px solid #fff;background:#38bdf8;cursor:pointer"></button><button type="button" data-col="4" style="width:20px;height:20px;border-radius:50%;border:1px solid #fff;background:#34d399;cursor:pointer"></button><button type="button" data-col="5" style="width:20px;height:20px;border-radius:50%;border:1px solid #fff;background:#f8fafc;cursor:pointer"></button><button type="button" data-col="0" style="width:20px;height:20px;border-radius:50%;border:1px solid #94a3b8;background:#1e293b;cursor:pointer"></button><button type="button" id="v18-doodle-clear" class="v18-btn" style="padding:.15rem .45rem;font-size:.72rem">清空</button></div></div><canvas id="v18-doodle-cv" width="192" height="192" style="border-radius:10px;border:1px solid rgba(255,255,255,.18);background:#0f172a;cursor:crosshair;touch-action:none;display:block"></canvas></div></form>' +
          '<div class="v27-souls-tpl" style="display:flex;gap:.35rem;flex-wrap:wrap;margin:.45rem 0 .2rem;font-size:.72rem;align-items:center"><span style="opacity:.75">🔥 快捷建言：</span><button type="button" class="v18-btn" data-gb-tpl="前有隐藏动态卡，因此需要准备十连！" style="padding:.18rem .5rem;font-size:.72rem">前有隐藏动态卡</button><button type="button" class="v18-btn" data-gb-tpl="前有红温向导娘，请谨慎自由提问！" style="padding:.18rem .5rem;font-size:.72rem">红温警告</button><button type="button" class="v18-btn" data-gb-tpl="[演武场战报] 刚去斗蛐蛐押了一把，心跳拉满！" style="padding:.18rem .5rem;font-size:.72rem">斗蛐蛐打卡</button><button type="button" class="v18-btn" data-gb-tpl="[刚从404爬回来] 向导娘脚力真狠，但我下次还敢！" style="padding:.18rem .5rem;font-size:.72rem">404 留念章</button></div>' +
          '<div class="v18-gb-list">' +
            (notes.length
              ? notes.slice(0, 12).map(function (n, idx) {
                  var ownerTag = n.isAdmin ? '<span class="v18-owner-tag">👑 站主</span>' : '';
                  var delBtn = isAdminActive() ? '<button type="button" class="v18-gb-del" data-gb-del-id="' + esc(n.id || '') + '" data-gb-del-idx="' + idx + '" title="管理员删除">删除</button>' : '';
                  var dUrl = (n.doodle && window._ZEZEZE_RENDER_DOODLE_URL) ? window._ZEZEZE_RENDER_DOODLE_URL(n.doodle) : ''; var dImg = dUrl ? '<img src="' + dUrl + '" alt="像素涂鸦" style="width:44px;height:44px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:#0f172a;image-rendering:pixelated;flex-shrink:0;">' : ''; return '<div class="v18-gb-item' + (n.isAdmin ? ' is-owner' : '') + '"><div class="v18-gb-meta"><b>' + esc(n.author || '夜航旅人') + ownerTag + '</b><span class="v18-gb-right">' + esc(n.date || '') + delBtn + '</span></div><div style="display:flex;align-items:flex-start;gap:.65rem;">' + dImg + '<p style="margin:0;flex:1;">' + esc(n.text || '') + '</p></div></div>';
                }).join('')
              : '<p class="v18-poll-tip" style="margin:0.4rem 0 0;">还没有便签，来当第一位留下足迹的访客吧～</p>') +
          '</div>' +
        '</div>';

      if (window._ZEZEZE_BIND_DOODLE_PAD) window._ZEZEZE_BIND_DOODLE_PAD();
      sec.querySelectorAll('[data-gb-tpl]').forEach(function (tb) {
        tb.addEventListener('click', function () {
          var inp = sec.querySelector('#v18-gb-text');
          if (inp) { inp.value = tb.getAttribute('data-gb-tpl'); inp.focus(); }
        });
      });
      sec.querySelector('#v18-gb-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var author = sec.querySelector('#v18-gb-author').value.trim() || '夜航旅人';
        var text = sec.querySelector('#v18-gb-text').value.trim();
        if (!text) return;
        var lastPost = Number(sessionStorage.getItem('zezeze_v18_gb_ts') || 0);
        if (Date.now() - lastPost < 15000) {
          showToast('⏳ 刚刚贴过便签啦，请稍等几秒再发～');
          return;
        }
        sessionStorage.setItem('zezeze_v18_gb_ts', String(Date.now()));
        var doodleVal = window._ZEZEZE_GET_DOODLE ? window._ZEZEZE_GET_DOODLE() : '';
        var nowD = new Date();
        var localDate = nowD.getFullYear() + '-' + String(nowD.getMonth() + 1).padStart(2, '0') + '-' + String(nowD.getDate()).padStart(2, '0');
        var localNote = { author: author, text: text, doodle: doodleVal || undefined, date: localDate };
        if (apiBase) {
          fetch(apiBase, {
            method: 'POST',
            mode: 'cors',
            headers: Object.assign({ 'Content-Type': 'application/json' }, isAdminActive() ? { 'X-Admin-Token': getAdminToken() } : {}),
            body: JSON.stringify({ type: 'notes', author: author, text: text, doodle: doodleVal || undefined })
          }).then(function (r) { return r.json(); }).then(function (res) {
            if (window._ZEZEZE_RESET_DOODLE) window._ZEZEZE_RESET_DOODLE();
            if (res && res.ok && Array.isArray(res.notes)) {
              notes = res.notes;
              isLive = true;
              renderWall();
              showToast('🌐 便签已贴上全站公开墙！');
            } else {
              notes.unshift(localNote);
              localStorage.setItem('zezeze_v9_guest_notes', JSON.stringify(notes.slice(0, 30)));
              renderWall();
              showToast('📌 便签已暂存本地');
            }
          }).catch(function () {
            if (window._ZEZEZE_RESET_DOODLE) window._ZEZEZE_RESET_DOODLE();
            notes.unshift(localNote);
            localStorage.setItem('zezeze_v9_guest_notes', JSON.stringify(notes.slice(0, 30)));
            renderWall();
            showToast('📌 便签已暂存本地');
          });
        } else {
          if (window._ZEZEZE_RESET_DOODLE) window._ZEZEZE_RESET_DOODLE();
          notes.unshift(localNote);
          localStorage.setItem('zezeze_v9_guest_notes', JSON.stringify(notes.slice(0, 30)));
          renderWall();
          showToast('📌 便签已记录！');
        }
      });

      sec.querySelectorAll('.v18-gb-del').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (!apiBase || !isAdminActive()) return;
          if (!confirm('确定删除这条访客便签吗？')) return;
          var nid = btn.getAttribute('data-gb-del-id') || '';
          var nidx = Number(btn.getAttribute('data-gb-del-idx'));
          btn.disabled = true;
          fetch(apiBase, {
            method: 'POST',
            mode: 'cors',
            headers: { 'Content-Type': 'application/json', 'X-Admin-Token': getAdminToken() },
            body: JSON.stringify({ type: 'delete_note', noteId: nid, noteIndex: nidx })
          }).then(function (r) { return r.json(); }).then(function (res) {
            if (res && res.ok && Array.isArray(res.notes)) {
              notes = res.notes;
              renderWall();
              showToast('🗑️ 已删除该条访客便签');
            } else {
              btn.disabled = false;
              showToast('删除失败：' + ((res && res.message) || '口令无效'));
            }
          }).catch(function () {
            btn.disabled = false;
            showToast('删除请求失败');
          });
        });
      });
    }

    window.addEventListener('zezeze:admin-change', renderWall);
    renderWall();
    pollSec.parentNode.insertBefore(sec, pollSec.nextSibling);

    if (apiBase) {
      getBootData().then(function (res) {
        if (res && Array.isArray(res.notes)) {
          notes = res.notes;
          isLive = true;
          renderWall();
        }
      });
    }
  }

  /* ========================================================================
     7. V18.2 全站累计祈愿大盘（抽卡匿名上报 + 首页实时展示）
     ======================================================================== */
  function setupGlobalGachaTelemetry() {
    var apiBase = getInteractApi();
    if (!apiBase) return;

    var latestStats = { pulls: 0, sp: 0, ssr: 0, l2d: 0 };
    var pending = { pulls: 0, sp: 0, ssr: 0, l2d: 0 };
    var flushTimer = null;
    var FLUSH_MS = 30000; // 30 秒合并批量上报一次，避免高频抽卡消耗 KV 免费写入额度

    function updateGlobalBadge(stats) {
      if (!stats || !stats.pulls) return;
      var ribbon = document.getElementById('v18-event-ribbon');
      var host = ribbon || document.querySelector('.banner-info');
      if (!host) return;
      var pill = document.getElementById('v18-global-gacha');
      if (!pill) {
        pill = document.createElement('div');
        pill.id = 'v18-global-gacha';
        pill.className = 'v18-global-gacha';
        host.parentNode.insertBefore(pill, host.nextSibling);
      }
      pill.textContent = '🌐 全站累计祈愿 ' + stats.pulls + ' 抽 · 累计出货 SP ' + (stats.sp || 0) + ' / 隐藏动态 ' + (stats.l2d || 0);
    }

    function flushPending(useKeepalive) {
      if (flushTimer) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
      if (!pending.pulls && !pending.l2d) return;
      var payload = {
        type: 'gacha',
        pulls: pending.pulls,
        sp: pending.sp,
        ssr: pending.ssr,
        l2d: pending.l2d
      };
      pending = { pulls: 0, sp: 0, ssr: 0, l2d: 0 };
      fetch(apiBase, {
        method: 'POST',
        mode: 'cors',
        keepalive: !!useKeepalive,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (res && res.ok && res.stats) {
          latestStats = res.stats;
          updateGlobalBadge({
            pulls: latestStats.pulls + pending.pulls,
            sp: (latestStats.sp || 0) + pending.sp,
            ssr: (latestStats.ssr || 0) + pending.ssr,
            l2d: (latestStats.l2d || 0) + pending.l2d
          });
        }
      }).catch(function () {});
    }

    getBootData().then(function (res) {
      if (res && res.gachaGlobal) {
        latestStats = res.gachaGlobal;
        updateGlobalBadge(latestStats);
      }
    });

    window.addEventListener('zezeze:gacha-pull', function (e) {
      var d = (e && e.detail) || {};
      pending.pulls += (typeof d.pulls === 'number' ? d.pulls : 1);
      pending.sp += (d.sp || 0);
      pending.ssr += (d.ssr || 0);
      pending.l2d += (d.l2d || 0);
      updateGlobalBadge({
        pulls: (latestStats.pulls || 0) + pending.pulls,
        sp: (latestStats.sp || 0) + pending.sp,
        ssr: (latestStats.ssr || 0) + pending.ssr,
        l2d: (latestStats.l2d || 0) + pending.l2d
      });
      if (!flushTimer) {
        flushTimer = setTimeout(function () { flushPending(false); }, FLUSH_MS);
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') flushPending(true);
    });
    window.addEventListener('pagehide', function () { flushPending(true); });
  }

  /* ========================================================================
     8. V18.2 AI 圈随笔：老模型献花 & 编外强者应援全站 KV 真计数同步
     ======================================================================== */
  function setupEssayCheersSync() {
    if (location.pathname.indexOf('ai-circle') === -1) return;
    var apiBase = getInteractApi();
    if (!apiBase) return;

    function syncGroup(group, selector, attr) {
      fetch(apiBase + '?type=cheer&group=' + encodeURIComponent(group), { mode: 'cors' })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res || !res.ok || !res.counts) return;
          document.querySelectorAll(selector).forEach(function (btn) {
            var id = btn.getAttribute(attr);
            if (!id || res.counts[id] == null) return;
            var cntEl = btn.querySelector('b, strong, .cnt, span:last-child');
            if (cntEl && /^\d+$/.test(cntEl.textContent.trim())) {
              cntEl.textContent = String(res.counts[id]);
            }
          });
        }).catch(function () {});

      var cheerCooldown = {};
      document.addEventListener('click', function (e) {
        var btn = e.target.closest && e.target.closest(selector);
        if (!btn) return;
        var id = btn.getAttribute(attr);
        if (!id) return;
        var now = Date.now();
        if (cheerCooldown[id] && now - cheerCooldown[id] < 3000) return;
        cheerCooldown[id] = now;
        fetch(apiBase, {
          method: 'POST',
          mode: 'cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'cheer', group: group, itemId: id })
        }).then(function (r) { return r.json(); }).then(function (res) {
          if (res && res.ok && res.counts && res.counts[id] != null) {
            var cntEl = btn.querySelector('b, strong, .cnt, span:last-child');
            if (cntEl && /^\d+$/.test(cntEl.textContent.trim())) {
              cntEl.textContent = String(res.counts[id]);
            }
          }
        }).catch(function () {});
      });
    }

    setTimeout(function () {
      syncGroup('memorial', '[data-mem-id]', 'data-mem-id');
      syncGroup('honorable', '[data-hon-id]', 'data-hon-id');
    }, 600);
  }


  /* ======================================================================
     7. V23.0 首页吸顶导览条 (#v19-hub-nav) + 逛展重点地图 (#v19-guide-hub)
        解决“找不到重点、引导不足、自主探索门槛高”与移动端顶栏遮挡
     ====================================================================== */
  function syncHubStickyTop() {
    var nav = document.getElementById('v19-hub-nav');
    var hdr = document.querySelector('.site-header');
    if (!nav || !hdr) return;
    var h = Math.ceil(hdr.getBoundingClientRect().height);
    if (h > 30) nav.style.top = h + 'px';
  }

  function mountQuickHubNav() {
    if (document.getElementById('v19-hub-nav')) return;
    var gachaSec = document.querySelector('section.gacha-stage');
    if (!gachaSec || !gachaSec.parentNode) return;

    // 7a. 吸顶分区快跳条
    var nav = document.createElement('nav');
    nav.id = 'v19-hub-nav';
    nav.className = 'v19-hub-nav';
    nav.setAttribute('aria-label', '站内板块快捷导览');
    nav.innerHTML =
      '<div class="v19-hub-inner">' +
        '<span class="v19-hub-label">导览</span>' +
        '<button type="button" class="v19-hub-pill" data-jump="gacha">✦ 抽卡祭坛</button>' +
        '<button type="button" class="v19-hub-pill" data-jump="guide">🗺️ 逛展地图</button>' +
        '<button type="button" class="v19-hub-pill" data-jump="showcase">🖼 精选画廊</button>' +
        '<button type="button" class="v19-hub-pill" data-jump="series">📚 系列画集</button>' +
        '<button type="button" class="v19-hub-pill" data-jump="posts">📝 AI 随笔</button>' +
        '<button type="button" class="v19-hub-pill" data-jump="theater">🎬 放映厅</button>' +
        '<button type="button" class="v19-hub-pill" data-jump="guestbook">💬 便签墙</button>' +
        '<button type="button" class="v19-hub-pill v19-hub-arcade" data-jump="arcade">🎟️ 游乐场赚券</button>' +
      '</div>';
    gachaSec.parentNode.insertBefore(nav, gachaSec.nextSibling);

    // 7b. 紧贴首屏下方的「站内逛展地图 + 新手 3 步路线」
    var stats = getArchiveStats();
    var tickets = (window.ZEZEZE_ECONOMY && typeof window.ZEZEZE_ECONOMY.getTickets === 'function')
      ? window.ZEZEZE_ECONOMY.getTickets() : 15;
    var hasPulled = stats.totalPulls > 0 || stats.unlockedCount > 0;
    var guideCollapsed = false;
    try { guideCollapsed = localStorage.getItem('zezeze_v19_steps_hide') === '1'; } catch (e) {}

    var hub = document.createElement('section');
    hub.id = 'v19-guide-hub';
    hub.className = 'wrap v19-guide-hub';
    hub.setAttribute('aria-label', '全站核心板块导览');
    hub.innerHTML =
      '<div class="v19-guide-head">' +
        '<div>' +
          '<span class="v19-guide-eyebrow">QUICK START · 一眼看懂全站重点</span>' +
          '<h2>不知道先逛哪？从这 4 个核心入口开始</h2>' +
        '</div>' +
        '<button type="button" class="v19-steps-toggle" id="v19-steps-toggle">' + (guideCollapsed ? '展开新手路线 ▾' : '收起新手路线 ▴') + '</button>' +
      '</div>' +
      '<div class="v19-steps-bar' + (guideCollapsed ? ' is-hidden' : '') + '" id="v19-steps-bar">' +
        '<button type="button" class="v19-step-chip' + (hasPulled ? ' is-done' : '') + '" data-step="pull">' +
          '<span class="v19-step-num">' + (hasPulled ? '✓' : '1') + '</span>' +
          '<span><strong>先抽一发十连</strong><small>体验抽卡与隐藏动态觉醒</small></span>' +
        '</button>' +
        '<button type="button" class="v19-step-chip" data-step="arcade">' +
          '<span class="v19-step-num">2</span>' +
          '<span><strong>去游乐场赚券</strong><small>玩 PK / 拼图 / 猜画白嫖祈愿券</small></span>' +
        '</button>' +
        '<button type="button" class="v19-step-chip" data-step="guestbook">' +
          '<span class="v19-step-num">3</span>' +
          '<span><strong>看画集或留便签</strong><small>给喜欢的画作投票打卡</small></span>' +
        '</button>' +
      '</div>' +
      '<div class="v19-pillars-grid">' +
        '<article class="v19-pillar-card" data-pillar="album">' +
          '<div class="v19-pillar-top"><span class="v19-pillar-ico">🎴</span><span class="v19-pillar-badge">已收集 ' + stats.unlockedCount + ' / ' + stats.totalArt + '</span></div>' +
          '<h3>抽卡与星穹全图鉴</h3>' +
          '<p>收录 精选画作与 3 张隐藏动态异画，随时查图鉴与真实掉落概率。</p>' +
          '<span class="v19-pillar-cta">打开完整图鉴 →</span>' +
        '</article>' +
        '<article class="v19-pillar-card v19-pillar-accent" data-pillar="arcade">' +
          '<div class="v19-pillar-top"><span class="v19-pillar-ico">🎮</span><span class="v19-pillar-badge" id="v19-hub-tkt">余券 ' + tickets + ' 张 · 最高+5</span></div>' +
          '<h3>夜航游乐场（赚券）</h3>' +
          '<p>没券了来这里！审美擂台、拼图、猜画与双人欧皇对决，玩完直接发券。</p>' +
          '<span class="v19-pillar-cta">立即玩小游戏 →</span>' +
        '</article>' +
        '<article class="v19-pillar-card" data-pillar="series">' +
          '<div class="v19-pillar-top"><span class="v19-pillar-ico">🖼</span><span class="v19-pillar-badge">5 大画集 · 剧场</span></div>' +
          '<h3>主题画廊与放映厅</h3>' +
          '<p>不想抽卡也能直接赏画：本命 3D 展柜、五大主题画集与 20 帧动态立绘。</p>' +
          '<span class="v19-pillar-cta">直达主题画集 →</span>' +
        '</article>' +
        '<article class="v19-pillar-card" data-pillar="posts">' +
          '<div class="v19-pillar-top"><span class="v19-pillar-ico">📝</span><span class="v19-pillar-badge">随笔 · 投票 · 便签</span></div>' +
          '<h3>AI 随笔与访客互动</h3>' +
          '<p>读 AI 圈观察长文与创作手记，参与下期企划投票并在公开便签墙打卡。</p>' +
          '<span class="v19-pillar-cta">去读随笔与留言 →</span>' +
        '</article>' +
      '</div>';

    nav.parentNode.insertBefore(hub, nav.nextSibling);

    function jumpTo(target) {
      if (target === 'arcade') {
        if (typeof window.ZEZEZE_OPEN_PLAYGROUND === 'function') window.ZEZEZE_OPEN_PLAYGROUND('pk');
        return;
      }
      if (target === 'album') {
        if (window.ZEZEZE_V16 && typeof window.ZEZEZE_V16.open === 'function') { window.ZEZEZE_V16.open('album'); return; }
        var dexBtn = document.querySelector('[data-open-album], #open-dex-btn');
        if (dexBtn) { dexBtn.click(); return; }
      }
      var el = null;
      if (target === 'gacha' || target === 'pull') el = document.querySelector('section.gacha-stage');
      else if (target === 'guide') el = document.getElementById('v19-guide-hub');
      else if (target === 'showcase') el = document.querySelector('section.showcase-sec');
      else if (target === 'series') el = document.getElementById('series');
      else if (target === 'posts') el = document.getElementById('posts');
      else if (target === 'theater') el = document.getElementById('v18-theater');
      else if (target === 'guestbook') el = document.getElementById('v18-guestbook');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (target === 'pull') {
        var btn10 = Array.from(document.querySelectorAll('button')).find(function (b) { return b.textContent.indexOf('十连祈愿') !== -1; });
        if (btn10) {
          btn10.classList.add('v19-cta-pulse');
          setTimeout(function () { btn10.classList.remove('v19-cta-pulse'); }, 2200);
        }
      }
    }

    nav.querySelectorAll('.v19-hub-pill').forEach(function (btn) {
      btn.addEventListener('click', function () { jumpTo(btn.getAttribute('data-jump')); });
    });
    hub.querySelectorAll('.v19-step-chip').forEach(function (btn) {
      btn.addEventListener('click', function () { jumpTo(btn.getAttribute('data-step')); });
    });
    hub.querySelectorAll('.v19-pillar-card').forEach(function (card) {
      card.addEventListener('click', function () { jumpTo(card.getAttribute('data-pillar')); });
    });

    var toggleBtn = hub.querySelector('#v19-steps-toggle');
    var stepsBar = hub.querySelector('#v19-steps-bar');
    if (toggleBtn && stepsBar) {
      toggleBtn.addEventListener('click', function () {
        var hidden = stepsBar.classList.toggle('is-hidden');
        toggleBtn.textContent = hidden ? '展开新手路线 ▾' : '收起新手路线 ▴';
        try { localStorage.setItem('zezeze_v19_steps_hide', hidden ? '1' : '0'); } catch (e) {}
      });
    }

    syncHubStickyTop();
    window.addEventListener('resize', syncHubStickyTop, { passive: true });
    setTimeout(syncHubStickyTop, 450);
  }


  /* ======================================================================
     8. V23.0 个人创作基地整合：身份名片 + 5 大分区视图 + 自研作品/Steam展位 (#v20-works)
        零功能削减，全面撑起画廊 / 独立游戏宣发 / 随笔 / 互动玩法长期扩展
     ====================================================================== */
  function mountSiteClarityHeader() {
    if (document.getElementById('v20-site-intro')) return;
    var mainEl = document.getElementById('main');
    var gachaSec = document.querySelector('section.gacha-stage');
    if (!mainEl || !gachaSec) return;

    // 8a. 顶部个人创作基地名片 + 5 大视图切换
    var intro = document.createElement('section');
    intro.id = 'v20-site-intro';
    intro.className = 'wrap v20-site-intro';
    intro.setAttribute('aria-label', '站点简介与分区视图切换');
    intro.innerHTML =
      '<div class="v20-intro-box">' +
        '<div class="v20-intro-identity">' +
          '<div class="v20-intro-kicker">ZEZEZE CREATOR HUB · 画廊 · 独立游戏 · 随笔 · 互动玩具</div>' +
          '<p class="v20-intro-desc"><strong>zezeze 的个人创作基地</strong> —— 收录个人画作、动态立绘、AI 观察随笔，以及未来的自研独立游戏与宣传页，顺带做了一套抽卡图鉴与 AI 电子斗蛐蛐小玩法。</p>' +
        '</div>' +
        '<div class="v20-view-bar" role="tablist" aria-label="切换浏览视图">' +
          '<button type="button" class="v20-vbtn active" data-v20-view="all">🏠 全部总览</button>' +
          '<button type="button" class="v20-vbtn" data-v20-view="works">🚀 自研作品</button>' +
          '<button type="button" class="v20-vbtn" data-v20-view="gallery">🖼 纯享画廊</button>' +
          '<button type="button" class="v20-vbtn" data-v20-view="play">🎴 抽卡与玩法</button>' +
          '<button type="button" class="v20-vbtn" data-v20-view="blog">📝 随笔与互动</button>' +
          '<button type="button" class="v20-vbtn v20-copy-view" id="v20-copy-view-btn" title="复制当前视图直达链接发给朋友">🔗 分享此视图</button>' +
        '</div>' +
      '</div>';
    mainEl.insertBefore(intro, gachaSec);

    // 8b. 数据驱动的「🚀 自研作品与创作企划 (#v20-works)」（支持未来无缝接入 Steam 商店链接与宣传页）
    var works = Array.isArray(DATA.works) ? DATA.works : [];
    var worksSec = null;
    if (works.length && !document.getElementById('v20-works')) {
      worksSec = document.createElement('section');
      worksSec.id = 'v20-works';
      worksSec.className = 'wrap section v20-works-sec';
      worksSec.setAttribute('data-v20-zone', 'works');
      worksSec.innerHTML =
        '<div class="sec-head">' +
          '<div>' +
            '<span class="eyebrow">CREATOR WORKS · 自研作品与项目展厅</span>' +
            '<h2>🚀 自研作品与未来企划</h2>' +
            '<p>这里集中展示我的个人制作——后续开发的独立游戏 Steam 商店页、宣传 PV 与工具项目都会直接挂在这里。</p>' +
          '</div>' +
        '</div>' +
        '<div class="v20-works-grid">' +
          works.map(function (w) {
            var steamBtn = w.steamUrl
              ? '<a class="v20-work-btn steam" href="' + esc(w.steamUrl) + '" target="_blank" rel="noopener">🎮 前往 Steam 商店页 ↗</a>'
              : '';
            var actBtn = w.actionLabel
              ? '<button type="button" class="v20-work-btn" data-work-act="' + esc(w.actionType || '') + '">' + esc(w.actionLabel) + '</button>'
              : '';
            return (
              '<article class="v20-work-card is-' + esc(w.status || 'live') + '">' +
                '<div class="v20-work-top"><span class="v20-work-badge">' + esc(w.badge || '自研项目') + '</span></div>' +
                '<h3>' + esc(w.title) + '</h3>' +
                '<p>' + esc(w.summary) + '</p>' +
                '<div class="v20-work-tags">' + (w.tags || []).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' +
                '<div class="v20-work-actions">' + steamBtn + actBtn + '</div>' +
              '</article>'
            );
          }).join('') +
        '</div>';
      var showcaseEl = document.querySelector('section.showcase-sec');
      if (showcaseEl && showcaseEl.parentNode) showcaseEl.parentNode.insertBefore(worksSec, showcaseEl);
      else mainEl.appendChild(worksSec);

      worksSec.querySelectorAll('[data-work-act]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var act = btn.getAttribute('data-work-act');
          if (act === 'arena' && window.ZEZEZE_V16 && window.ZEZEZE_V16.open) window.ZEZEZE_V16.open('arena');
          else if (act === 'guestbook') {
            applyView('all', false);
            var gb = document.getElementById('v18-guestbook');
            if (gb) gb.scrollIntoView({ behavior: 'smooth', block: 'start' });
          } else if (act && act.indexOf('view:') === 0) {
            applyView(act.slice(5), true);
          }
        });
      });
    }

    // 8c. 在「🎴 抽卡与玩法」专注视图中附带「三大核心玩法直达栏」
    var playBar = document.createElement('section');
    playBar.id = 'v20-play-hub';
    playBar.className = 'wrap v20-play-hub';
    playBar.setAttribute('data-v20-zone', 'play');
    playBar.innerHTML =
      '<div class="v20-play-grid">' +
        '<button type="button" class="v20-play-card" data-play-go="arcade"><span>🎮</span><div><strong>夜航游乐场（赚祈愿券）</strong><small>审美 PK / 拼图 / 猜画 / 欧皇对决</small></div></button>' +
        '<button type="button" class="v20-play-card" data-play-go="arena"><span>🏟</span><div><strong>AI 演武场（电子斗蛐蛐）</strong><small>10 位角色 1v1 / 3v3 · 押祈愿券对赌 · 猜中 2× 翻倍</small></div></button>' +
        '<button type="button" class="v20-play-card" data-play-go="album"><span>🌌</span><div><strong>星穹馆藏（全息集换图鉴）</strong><small>收藏册 · 虚拟画廊 · 月报海报 · 存档箱</small></div></button>' +
      '</div>';
    if (gachaSec.nextSibling) gachaSec.parentNode.insertBefore(playBar, gachaSec.nextSibling);
    else gachaSec.parentNode.appendChild(playBar);

    playBar.querySelectorAll('[data-play-go]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var go = btn.getAttribute('data-play-go');
        if (go === 'arcade' && typeof window.ZEZEZE_OPEN_PLAYGROUND === 'function') window.ZEZEZE_OPEN_PLAYGROUND('pk');
        else if (go === 'arena' && window.ZEZEZE_V16 && window.ZEZEZE_V16.open) window.ZEZEZE_V16.open('arena');
        else if (go === 'album' && window.ZEZEZE_V16 && window.ZEZEZE_V16.open) window.ZEZEZE_V16.open('album');
      });
    });

    function tagZones() {
      var map = [
        [document.querySelector('section.gacha-stage'), 'play'],
        [document.getElementById('v20-play-hub'), 'play'],
        [document.getElementById('v19-guide-hub'), 'all-only'],
        [document.getElementById('v20-works'), 'works'],
        [document.querySelector('section.showcase-sec'), 'gallery'],
        [document.getElementById('fan-deck') ? document.getElementById('fan-deck').closest('section') : null, 'gallery'],
        [document.getElementById('v18-theater'), 'gallery'],
        [document.getElementById('series'), 'gallery'],
        [document.getElementById('posts'), 'blog'],
        [document.getElementById('journal'), 'blog'],
        [document.getElementById('v18-poll'), 'blog'],
        [document.getElementById('v18-guestbook'), 'blog']
      ];
      map.forEach(function (pair) {
        if (pair[0] && !pair[0].getAttribute('data-v20-zone')) {
          pair[0].setAttribute('data-v20-zone', pair[1]);
        }
      });
    }

    var currentView = 'all';
    function applyView(view, updateHash) {
      tagZones();
      if (['all', 'works', 'gallery', 'play', 'blog'].indexOf(view) === -1) view = 'all';
      currentView = view;
      document.documentElement.setAttribute('data-v20-view', view);
      intro.querySelectorAll('[data-v20-view]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-v20-view') === view);
      });
      document.querySelectorAll('[data-v20-zone]').forEach(function (sec) {
        var z = sec.getAttribute('data-v20-zone');
        var show = false;
        if (view === 'all') {
          show = (sec.id !== 'v20-play-hub'); // play-hub only shows in focused play view so all-view stays clean
        } else {
          show = (z === view);
        }
        sec.classList.toggle('v20-zone-hidden', !show);
      });
      if (updateHash && window.history && history.replaceState) {
        var newHash = view === 'all' ? '' : '#view=' + view;
        if (location.hash !== newHash) {
          history.replaceState(null, '', location.pathname + location.search + newHash);
        }
      }
      syncHubStickyTop();
    }

    intro.querySelectorAll('[data-v20-view]').forEach(function (b) {
      b.addEventListener('click', function () {
        applyView(b.getAttribute('data-v20-view'), true);
      });
    });

    var copyBtn = intro.querySelector('#v20-copy-view-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var shareUrl = location.origin + location.pathname + (currentView === 'all' ? '' : '#view=' + currentView);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareUrl).catch(function () {});
        }
        var old = copyBtn.textContent;
        copyBtn.textContent = '✓ 链接已复制';
        setTimeout(function () { copyBtn.textContent = old; }, 1600);
      });
    }

    var hubNav = document.getElementById('v19-hub-nav');
    if (hubNav) {
      hubNav.addEventListener('click', function (e) {
        var btn = e.target.closest('.v19-hub-pill');
        if (!btn) return;
        var j = btn.getAttribute('data-jump');
        if (j && j !== 'arcade' && currentView !== 'all') applyView('all', false);
      }, true);
    }

    function dispatchOpenHash(delay) {
      var hStr = String(location.hash || '');
      var m = hStr.match(/view=(all|works|gallery|play|blog)/i);
      if (m) applyView(m[1].toLowerCase(), false);
      var om = hStr.match(/open=(arena|arcade|album|frame)/i);
      if (om) {
        var mod = om[1].toLowerCase();
        setTimeout(function () {
          if (mod === 'arena' && window.ZEZEZE_V16 && window.ZEZEZE_V16.open) window.ZEZEZE_V16.open('arena');
          else if (mod === 'album' && window.ZEZEZE_V16 && window.ZEZEZE_V16.open) window.ZEZEZE_V16.open('album');
          else if (mod === 'arcade' && typeof window.ZEZEZE_OPEN_PLAYGROUND === 'function') window.ZEZEZE_OPEN_PLAYGROUND('pk');
          else if (mod === 'frame' && typeof window.__ZEZEZE_OPEN_CINEMA__ === 'function') window.__ZEZEZE_OPEN_CINEMA__();
        }, delay || 80);
      }
    }
    setTimeout(function () {
      tagZones();
      var hStr = String(location.hash || '');
      var m = hStr.match(/view=(all|works|gallery|play|blog)/i);
      applyView(m ? m[1].toLowerCase() : 'all', false);
      dispatchOpenHash(380);
    }, 220);
    window.addEventListener('hashchange', function () { dispatchOpenHash(60); });

    window.ZEZEZE_SET_VIEW = function (v) { applyView(v, true); };
  }

  function boot() {
    setupAdminShortcut();
    try { var fh = window.ZEZEZE_GET_HOST && window.ZEZEZE_GET_HOST(); if (fh) document.querySelectorAll('.site-footer p').forEach(function (p) { if (p.textContent.trim() === 'zezeze.bbroot.com') p.textContent = fh; }); } catch (e) {}

    mountEventBanner();
    mountSiteClarityHeader();
    mountQuickHubNav();
    mountTheaterSection();
    mountPollSection();
    mountGuestbookWall();
    setupLightboxReactions();
    // V24.1: 已移除全站抽卡云端上报，抽卡统计改为纯本地，节省 Cloudflare KV 免费额度
    setupEssayCheersSync();
    setTimeout(mountConsoleTrigger, 350);
    checkTransferHash();
  }

  window.ZEZEZE_V18 = {
    openPassport: openPassportModal,
    openConsole: openVoyageConsole,
    openTheater: openTheaterModal,
    encodeTransfer: encodeTransferPayload,
    decodeTransfer: decodeTransferPayload
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* === V25.0 便签墙 16x16 迷你像素涂鸦 === */
  (function () {
    var PAL = ['transparent', '#fbbf24', '#f472b6', '#38bdf8', '#34d399', '#f8fafc', '#a78bfa'];
    var grid = new Array(256).fill(0), curCol = 1, drawing = false, hasDrawn = false;
    window._ZEZEZE_GET_DOODLE = function () { return hasDrawn ? grid.join('') : ''; };
    window._ZEZEZE_RESET_DOODLE = function () { grid.fill(0); hasDrawn = false; drawGrid(); };
    window._ZEZEZE_RENDER_DOODLE_URL = function (str) {
      if (!str || str.length !== 256) return '';
      var c = document.createElement('canvas'); c.width = 48; c.height = 48;
      var x = c.getContext('2d');
      for (var i = 0; i < 256; i++) { var v = Number(str[i]); if (v > 0 && PAL[v]) { x.fillStyle = PAL[v]; x.fillRect((i % 16) * 3, Math.floor(i / 16) * 3, 3, 3); } }
      return c.toDataURL();
    };
    function drawGrid() {
      var cv = document.getElementById('v18-doodle-cv'); if (!cv) return;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 192, 192);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      for (var g = 0; g <= 16; g++) { ctx.beginPath(); ctx.moveTo(g * 12, 0); ctx.lineTo(g * 12, 192); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, g * 12); ctx.lineTo(192, g * 12); ctx.stroke(); }
      for (var i = 0; i < 256; i++) { if (grid[i] > 0) { ctx.fillStyle = PAL[grid[i]] || '#fbbf24'; ctx.fillRect((i % 16) * 12 + 1, Math.floor(i / 16) * 12 + 1, 10, 10); } }
    }
    window._ZEZEZE_BIND_DOODLE_PAD = function () {
      var tog = document.getElementById('v18-doodle-toggle'), box = document.getElementById('v18-doodle-box'), cv = document.getElementById('v18-doodle-cv'), pal = document.getElementById('v18-doodle-pal'), clr = document.getElementById('v18-doodle-clear');
      if (!tog || !box || !cv || tog.dataset.doodleBound === '1') return;
      tog.dataset.doodleBound = '1';
      tog.addEventListener('click', function () { box.style.display = box.style.display === 'none' ? 'block' : 'none'; if (box.style.display === 'block') drawGrid(); });
      if (pal) pal.addEventListener('click', function (e) { var c = e.target.getAttribute('data-col'); if (c !== null) curCol = Number(c); });
      if (clr) clr.addEventListener('click', window._ZEZEZE_RESET_DOODLE);
      function paintAt(ev) { var r = cv.getBoundingClientRect(); var cx = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left, cy = (ev.touches ? ev.touches[0].clientY : ev.clientY) - r.top; var gx = Math.floor(cx / (r.width / 16)), gy = Math.floor(cy / (r.height / 16)); if (gx >= 0 && gx < 16 && gy >= 0 && gy < 16) { grid[gy * 16 + gx] = curCol; hasDrawn = grid.some(function (v) { return v > 0; }); drawGrid(); } }
      cv.addEventListener('pointerdown', function (e) { e.preventDefault(); drawing = true; if (cv.setPointerCapture) { try { cv.setPointerCapture(e.pointerId); } catch (_) {} } paintAt(e); });
      cv.addEventListener('pointermove', function (e) { if (drawing) { e.preventDefault(); paintAt(e); } });
      cv.addEventListener('touchmove', function (e) { if (drawing) e.preventDefault(); }, { passive: false });
      window.addEventListener('pointerup', function () { drawing = false; });
      window.addEventListener('pointercancel', function () { drawing = false; });
      drawGrid();
    };
    setTimeout(window._ZEZEZE_BIND_DOODLE_PAD, 400);
  })();

})();