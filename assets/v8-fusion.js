/* ==========================================================================
   zezeze · 夜航祈愿画廊 v8.0 终极完全版 — 全站融合引擎 (assets/v8-fusion.js)
   包含：
   1. 全站星轨成就殿堂 (window.ZEZEZE_ACH · 16 项成就 · 导航胶囊 + 分类弹窗 + 星辉联动)
   2. AI 圈长文：🕯 赛博哭丧纪念碑 + 🪪 我的 2026 AI 玩家成分表 PNG 导出
   3. 首页本命展柜：🖼 16:9 桌面壁纸 / 📱 9:16 手机锁屏壁纸 Canvas 合成器
   4. 画廊灯箱：🎨 以画换肤（画作主色氛围联动 + 一键还原）+ 🔍 材质细节寻宝 (4 幅藏宝名画)
   5. 移动端（<=768px）单悬浮收纳球 (✦)，默认收起工具栏与看板娘避免遮挡阅读
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.ZEZEZE_DATA || { artworks: [], aiRoster: [] };
  var ACH_KEY = 'zezeze_v8_achievements';
  var TITLE_KEY = 'zezeze_v8_equipped_title';
  var META_KEY = 'zezeze_v7_meta';
  var MEMORIAL_KEY = 'zezeze_v8_memorial_flowers';
  var TREASURE_KEY = 'zezeze_v8_treasures';
  var ART_THEME_KEY = 'zezeze_v8_art_theme';
  var GACHA_KEY = 'zezeze_gacha_state_v1';
  var AI_STORE_KEY = 'zezeze_ai_gacha_v8';

  var ACHIEVEMENTS = [
    // 画廊探索 (5)
    { id: 'first-wish', cat: 'gallery', tier: 'common', icon: '🌟', reward: 10, title: '初次夜航祈愿', desc: '在画廊任意卡池完成你的第一次星轨祈愿。', hint: '去首页或画廊抽 1 次卡即可解锁。' },
    { id: 'dex-10', cat: 'gallery', tier: 'common', icon: '📖', reward: 15, title: '星海初窥', desc: '画廊图鉴累计点亮 10 张不同画作。', hint: '继续在画廊祈愿，收集 10 张不同画作。' },
    { id: 'dex-25', cat: 'gallery', tier: 'legend', icon: '👑', reward: 50, title: '馆藏大师', desc: '画廊图鉴累计点亮 25 张以上不同画作。', hint: '点亮 25 张画廊图鉴画作即可封神。' },
    { id: 'wallpaper-export', cat: 'gallery', tier: 'rare', icon: '🖼', reward: 25, title: '私人桌布工匠', desc: '在首页本命展柜将 3 张本命画作合成 16:9 或 9:16 壁纸。', hint: '在首页「本命展柜」上方点击壁纸合成按钮。' },
    { id: 'art-theme-paint', cat: 'gallery', tier: 'rare', icon: '🎨', reward: 25, title: '以画换肤', desc: '在画廊灯箱提取画作主色调并应用为全站氛围皮肤。', hint: '点击任意画作进入灯箱，点击底部「🎨 以画换肤」。' },

    // AI 深渊 (7)
    { id: 'ai-alter-first', cat: 'ai', tier: 'rare', icon: '✧', reward: 25, title: '跨模态异格觉醒', desc: '在 AI 深渊抽取到任意一位模型的纯模型异格形态。', hint: '在《AI 圈长文》点击「✧ 抽异格形态」。' },
    { id: 'ai-frame-first', cat: 'ai', tier: 'rare', icon: '🖼', reward: 25, title: '官方平台装潢师', desc: '在 AI 深渊抽取到任意官方 IDE / CLI 卡面装饰。', hint: '在《AI 圈长文》点击「🎨 抽卡面装饰」。' },
    { id: 'ai-mcp-equip', cat: 'ai', tier: 'common', icon: '🔮', reward: 15, title: 'MCP 圣遗物共鸣', desc: '为 AI 4 人深渊配队装备一枚 MCP / Tool 圣遗物。', hint: '在 AI 配队面板切换任意一枚非空的 MCP 圣遗物。' },
    { id: 'ai-meta-team', cat: 'ai', tier: 'legend', icon: '🏆', reward: 50, title: '2026 版本答案', desc: '凑齐 GPT + Claude + 豆包/Seed + Gemini 标准 1~4 号位 T0 配队。', hint: '将 GPT、Claude、豆包/Seed、Gemini 按 1~4 号位编入队伍。' },
    { id: 'ai-abyss-12', cat: 'ai', tier: 'legend', icon: '✦', reward: 50, title: '12★ 深渊满星通关', desc: '在 AI 深渊 4 关实战检定中拿下 12★ / 12★ 满星。', hint: '提升主力命座、搭配异格/卡面与 MCP 圣遗物冲击 12★。' },
    { id: 'ai-pk-match', cat: 'ai', tier: 'rare', icon: '⚔️', reward: 25, title: '好友配队切磋', desc: '在 AI 深渊导入或发起一次好友配队码 PK 对决。', hint: '在 AI 深渊点击「🔗 分享码 / 好友PK」并完成一场对决。' },
    { id: 'ai-dna-card', cat: 'ai', tier: 'rare', icon: '🪪', reward: 25, title: '赛博成分鉴定', desc: '生成并导出《我的 2026 AI 玩家成分表》PNG 长图。', hint: '在《AI 圈长文》点击「🪪 生成我的 2026 AI 玩家成分表」。' },

    // 隐藏彩蛋 (4)
    { id: 'read-ai-article', cat: 'easter', tier: 'common', icon: '📜', reward: 15, title: '深度阅卷人', desc: '将《AI 圈长文》完整阅读至 85% 以上进度。', hint: '向下滚动通读《AI 圈长文》至文末区域。' },
    { id: 'memorial-flower', cat: 'easter', tier: 'common', icon: '🕯', reward: 15, title: '赛博守夜人', desc: '在「赛博哭丧纪念碑」为退役旧神献上一朵电子白花。', hint: '在《AI 圈长文》底部找到「赛博哭丧纪念碑」并献花。' },
    { id: 'treasure-1', cat: 'easter', tier: 'rare', icon: '🔍', reward: 25, title: '细节考据初探', desc: '在画廊灯箱发现 4 幅藏宝名画之一的隐藏工艺细节。', hint: '在灯箱打开 SP/SSR 代表作，点击「🔍 细节寻宝」或材质特效。' },
    { id: 'treasure-all', cat: 'easter', tier: 'legend', icon: '💎', reward: 50, title: '画作寻宝大满贯', desc: '集齐全部 4 幅藏宝名画的隐藏工艺彩蛋。', hint: '分别在灯箱检视：捐款漫画、毛巾黑发、雨后肖像、像素魔女。' }
  ];

  var TREASURES = {
    'ai-juankuan-manhua': { title: 'AI 圈捐款通道四格', note: '🔍 发现彩蛋：分镜角落藏着 2026 年 API 账单暴走与「加钱加钱」的精神状态名场面！' },
    'maojin-heifa': { title: '毛巾与黑发少女', note: '🔍 发现彩蛋：织物斜光下能看到超细腻的毛巾棉质颗粒与发丝高光过渡！' },
    'yuhou-xiaoxiang': { title: '雨后肖像', note: '🔍 发现彩蛋：冷暖色温在瞳孔与雨滴反光中形成双层空气透视层次！' },
    'xiangsu-monv': { title: '像素魔女', note: '🔍 发现彩蛋：在 CRT 扫描线滤镜下，像素网格会呈现复古掌机级的荧光边缘！' }
  };

  var MEMORIAL_LEGENDS = [
    { id: 'gpt-4o', name: 'GPT-4o', era: '2024.05 — 2026', epitaph: '「曾经的全民白月光，如今在博物馆里安静地写着温柔的破折号。」', toast: '你向 GPT-4o 献上白花：致敬一代全能初恋 🕯' },
    { id: 'claude-35', name: 'Claude 3.5 Sonnet', era: '2024.06 — 2025', epitaph: '「用一己之力把写代码变成享受，多少程序员的赛博义父。」', toast: '你向 Claude 3.5 Sonnet 献上白花：永远的写码白月光 🕯' },
    { id: 'gemini-25', name: 'Gemini 2.5 Pro', era: '2025.03 — 2026', epitaph: '「百万上下文与免费白嫖时代的精神图腾，功成身退。」', toast: '你向 Gemini 2.5 Pro 献上白花：感谢你曾慷慨送出的百万 Token 🕯' },
    { id: 'deepseek-r1', name: 'DeepSeek-R1', era: '2025.01 — 2026', epitaph: '「过年期间震碎华尔街算力神话的开源之光，服务器繁忙也是青春。」', toast: '你向 DeepSeek-R1 献上白花：服务器繁忙，请稍后再试 🕯' },
    { id: 'kimi-k25', name: 'Kimi K2.5', era: '2025 — 2026', epitaph: '「曾经的国产长文本与推理常青树，现已交棒 K3.1 Pro。」', toast: '你向 Kimi K2.5 献上白花：长夜漫漫，幸好曾有月之暗面 🕯' }
  ];

  function safeParse(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || 'null');
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function safeSave(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function showToast(msg) {
    var t = document.getElementById('zezeze-v8-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'zezeze-v8-toast';
      t.style.cssText = 'position:fixed;top:4.6rem;left:50%;transform:translateX(-50%) translateY(-10px);z-index:120;padding:0.62rem 1.1rem;border-radius:999px;background:rgba(15,23,46,0.94);border:1px solid rgba(251,191,36,0.58);color:#fde68a;font-size:0.84rem;font-weight:700;box-shadow:0 12px 32px rgba(0,0,0,0.45);opacity:0;pointer-events:none;transition:opacity 0.24s ease,transform 0.24s ease;max-width:90vw;text-align:center;';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = '1';
    t.style.transform = 'translateX(-50%) translateY(0)';
    clearTimeout(t._timer);
    t._timer = setTimeout(function () {
      t.style.opacity = '0';
      t.style.transform = 'translateX(-50%) translateY(-10px)';
    }, 3200);
  }

  function addStarlight(amount) {
    if (!amount) return;
    var meta = safeParse(META_KEY, { starlight: 0, streak: 1, lastCheckin: '', favs: [] });
    meta.starlight = (meta.starlight || 0) + amount;
    safeSave(META_KEY, meta);
    var el = document.getElementById('v7-starlight-val');
    if (el) el.textContent = meta.starlight;
  }

  /* ========================================================================
     1. 全站星轨成就殿堂 (window.ZEZEZE_ACH)
     ======================================================================== */
  var achState = safeParse(ACH_KEY, {});
  var achCatFilter = 'all';

  function getUnlockedCount() {
    return ACHIEVEMENTS.filter(function (a) { return !!achState[a.id]; }).length;
  }

  function getEquippedTitleObj() {
    var tid = '';
    try { tid = localStorage.getItem(TITLE_KEY) || ''; } catch (e) {}
    if (!tid || !achState[tid]) return null;
    return ACHIEVEMENTS.find(function (a) { return a.id === tid; }) || null;
  }

  function updateAchPills() {
    var count = getUnlockedCount();
    var total = ACHIEVEMENTS.length;
    var eq = getEquippedTitleObj();
    var pillText = eq ? ('🏆 ' + eq.title + ' · ' + count + '/' + total) : ('🏆 成就 ' + count + '/' + total);
    document.querySelectorAll('.nav-ach-pill').forEach(function (el) {
      el.textContent = pillText;
    });
    var dockBtn = document.getElementById('v8-dock-ach-btn');
    if (dockBtn) dockBtn.textContent = '🏆 ' + count + '/' + total;
  }

  function exportAllSaveJson() {
    var payload = { version: '8.1', exportedAt: new Date().toISOString(), data: {} };
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && (k.indexOf('zezeze_') === 0 || k === 'theme')) {
        payload.data[k] = localStorage.getItem(k);
      }
    }
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var dt = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    a.download = 'zezeze-starlight-save-' + dt + '.json';
    a.href = url;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast('💾 全站星轨存档已导出（含图鉴、命座、成就与星辉）！');
  }

  function importAllSaveJson() {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.addEventListener('change', function () {
      var file = inp.files && inp.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var parsed = JSON.parse(reader.result);
          var map = (parsed && parsed.data) ? parsed.data : parsed;
          var restored = 0;
          Object.keys(map || {}).forEach(function (k) {
            if (k.indexOf('zezeze_') === 0 || k === 'theme') {
              localStorage.setItem(k, typeof map[k] === 'string' ? map[k] : JSON.stringify(map[k]));
              restored++;
            }
          });
          if (!restored) throw new Error('empty');
          showToast('📂 已恢复 ' + restored + ' 项全站存档，正在刷新生效…');
          setTimeout(function () { location.reload(); }, 900);
        } catch (err) {
          showToast('存档文件格式无效，请选择导出的 zezeze-starlight-save JSON 文件');
        }
      };
      reader.readAsText(file);
    });
    inp.click();
  }

  function unlockAch(id, silent) {
    var def = ACHIEVEMENTS.find(function (a) { return a.id === id; });
    if (!def || achState[id]) return false;
    achState[id] = Date.now();
    safeSave(ACH_KEY, achState);
    if (!silent) {
      addStarlight(def.reward);
      showToast('🏆 解锁成就「' + def.title + '」 · 星辉 +' + def.reward);
    }
    updateAchPills();
    return true;
  }

  function openAchModal() {
    var d = document.getElementById('v8-ach-modal');
    if (!d) {
      d = document.createElement('dialog');
      d.id = 'v8-ach-modal';
      d.className = 'v7-modal';
      d.innerHTML =
        '<div class="v7-modal-head"><h2>🏆 全站星轨成就殿堂</h2><button type="button" class="pill-btn" data-close-v8>关闭 ×</button></div>' +
        '<div class="v7-modal-body" id="v8-ach-body"></div>';
      document.body.appendChild(d);
      d.querySelector('[data-close-v8]').addEventListener('click', function () { d.close(); });
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    }
    renderAchModalBody();
    d.showModal();
  }

  function renderAchModalBody() {
    var body = document.getElementById('v8-ach-body');
    if (!body) return;
    var unlockedCount = getUnlockedCount();
    var total = ACHIEVEMENTS.length;
    var pct = Math.round((unlockedCount / total) * 100);
    var totalRewardEarned = ACHIEVEMENTS.reduce(function (s, a) { return s + (achState[a.id] ? a.reward : 0); }, 0);

    var cats = [
      { id: 'all', label: '全部 (' + total + ')' },
      { id: 'gallery', label: '画廊探索' },
      { id: 'ai', label: 'AI 深渊' },
      { id: 'easter', label: '隐藏彩蛋' }
    ];
    var tierNames = { common: '普通', rare: '稀有', legend: '传说' };
    var list = ACHIEVEMENTS.filter(function (a) { return achCatFilter === 'all' || a.cat === achCatFilter; });

    var eqTitle = getEquippedTitleObj();
    body.innerHTML =
      '<div class="ach-summary-bar">' +
        '<div><strong>已点亮 ' + unlockedCount + ' / ' + total + ' 项成就（' + pct + '%）</strong><div style="font-size:0.75rem;color:var(--muted);margin-top:0.15rem">已领取成就星辉：✦ ' + totalRewardEarned + (eqTitle ? (' · 当前佩戴称号：【' + eqTitle.title + '】') : '') + '</div></div>' +
        '<div class="ach-progress-track"><div class="ach-progress-fill" style="width:' + pct + '%"></div></div>' +
        '<div style="display:flex;gap:0.4rem;flex-wrap:wrap">' +
          '<button type="button" class="pill-btn" id="btn-v8-export-save" title="导出全站图鉴、命座、成就与星辉存档">💾 导出存档</button>' +
          '<button type="button" class="pill-btn" id="btn-v8-import-save" title="从 JSON 文件恢复全站存档">📂 导入存档</button>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:0.42rem;margin-bottom:0.9rem">' +
        cats.map(function (c) {
          return '<button type="button" class="pill-btn' + (achCatFilter === c.id ? ' primary' : '') + '" data-ach-cat="' + c.id + '">' + c.label + '</button>';
        }).join('') +
      '</div>' +
      '<div class="ach-grid">' +
        list.map(function (a) {
          var isU = !!achState[a.id];
          var tierCls = a.tier === 'legend' ? ' tier-legend' : (a.tier === 'rare' ? ' tier-rare' : '');
          var dateStr = isU ? new Date(achState[a.id]).toLocaleDateString('zh-CN') : '未解锁';
          return '<div class="ach-card ' + (isU ? 'unlocked' : 'locked') + tierCls + '">' +
            '<div class="ach-card-icon">' + (isU ? a.icon : '🔒') + '</div>' +
            '<div class="ach-card-body">' +
              '<div class="ach-card-title"><span>' + a.title + '</span><span class="ach-tier-tag">' + tierNames[a.tier] + '</span></div>' +
              '<p class="ach-card-desc">' + (isU ? a.desc : a.hint) + '</p>' +
              '<div class="ach-card-meta"><span>✦ +' + a.reward + ' 星辉</span>' +
              (isU
                ? '<button type="button" class="ach-equip-btn' + (eqTitle && eqTitle.id === a.id ? ' equipped' : '') + '" data-equip-title="' + a.id + '">' + (eqTitle && eqTitle.id === a.id ? '✓ 已佩戴' : '✨ 佩戴称号') + '</button>'
                : '<span>' + dateStr + '</span>') +
              '</div>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';

    body.querySelectorAll('[data-ach-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        achCatFilter = btn.dataset.achCat;
        renderAchModalBody();
      });
    });
    var expBtn = body.querySelector('#btn-v8-export-save');
    var impBtn = body.querySelector('#btn-v8-import-save');
    if (expBtn) expBtn.addEventListener('click', exportAllSaveJson);
    if (impBtn) impBtn.addEventListener('click', importAllSaveJson);
    body.querySelectorAll('[data-equip-title]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tid = btn.dataset.equipTitle;
        var cur = '';
        try { cur = localStorage.getItem(TITLE_KEY) || ''; } catch (e) {}
        if (cur === tid) {
          localStorage.removeItem(TITLE_KEY);
          showToast('已卸下佩戴称号');
        } else {
          localStorage.setItem(TITLE_KEY, tid);
          var def = ACHIEVEMENTS.find(function (x) { return x.id === tid; });
          if (def) showToast('✨ 已佩戴称号「' + def.title + '」（同步展示于导航栏与成分表海报）');
        }
        updateAchPills();
        renderAchModalBody();
      });
    });
  }

  function syncExistingProgress(silent) {
    var gacha = safeParse(GACHA_KEY, null);
    if (gacha) {
      var pulls = gacha.totalPulls || gacha.pulls || 0;
      var owned = gacha.owned ? Object.keys(gacha.owned).length : 0;
      if (pulls >= 1 || owned >= 1) unlockAch('first-wish', silent);
      if (owned >= 10) unlockAch('dex-10', silent);
      if (owned >= 25) unlockAch('dex-25', silent);
    }
    var ai = safeParse(AI_STORE_KEY, null);
    if (ai) {
      if (ai.unlockedAlters && Object.keys(ai.unlockedAlters).length > 0) unlockAch('ai-alter-first', silent);
      if (ai.unlockedFrames && Object.keys(ai.unlockedFrames).length > 0) unlockAch('ai-frame-first', silent);
      if (ai.equippedMcp && ai.equippedMcp !== 'none') unlockAch('ai-mcp-equip', silent);
    }
    var tr = safeParse(TREASURE_KEY, {});
    var trCount = Object.keys(tr).length;
    if (trCount >= 1) unlockAch('treasure-1', silent);
    if (trCount >= 4) unlockAch('treasure-all', silent);
  }

  window.ZEZEZE_ACH = {
    unlock: function (id) { return unlockAch(id, false); },
    open: openAchModal,
    list: ACHIEVEMENTS,
    getState: function () { return Object.assign({}, achState); },
    getCount: getUnlockedCount
  };

  function mountNavAndDockAch() {
    var nav = document.querySelector('.site-nav');
    if (nav && !nav.querySelector('.nav-ach-pill')) {
      var pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'nav-ach-pill';
      pill.title = '打开全站星轨成就殿堂';
      pill.addEventListener('click', openAchModal);
      nav.appendChild(pill);
    }
    var dock = document.querySelector('.v7-dock');
    if (dock && !document.getElementById('v8-dock-ach-btn')) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'v8-dock-ach-btn';
      btn.title = '全站成就殿堂';
      btn.addEventListener('click', openAchModal);
      dock.appendChild(btn);
    }
    updateAchPills();
  }

  /* ========================================================================
     2. AI 圈长文：🕯 赛博哭丧纪念碑 + 🪪 2026 AI 玩家成分表 PNG + 阅读成就
     ======================================================================== */

  var HONORABLE_KEY = 'zezeze_v8_honorable_cheers';
  var HONORABLE_MODELS = [
    { id: 'minimax', name: 'MiniMax', badge: '3T 国产新王', model: 'MiniMax M4 · H3 / Speech 2.8', note: '3T 级国产旗舰 + MFlashKV 极致省显存，语音与视频多模态同样能打，差一张常驻立绘就能进主池。' },
    { id: 'meta', name: 'Meta AI', badge: '开源老牌大厂', model: 'Muse Spark Open · Ember 1.1 · Llama 4', note: '从 Llama 4 到新一代 Muse 家族，依然是全球本地部署与企业微调的开源基石。' },
    { id: 'mistral', name: 'Mistral AI', badge: '欧洲开源之光', model: 'Mistral 5 Flash/Nano · Large 4', note: '欧洲主权开源代表，NemoChonks 系列以小搏大，代码与前端评测频频越级单杀。' },
    { id: 'hunyuan', name: '腾讯混元', badge: '3D 赛道真神', model: 'Hy4 · HY3D 3.6 (8K PBR)', note: '文本百万窗稳步追赶，但真正封神的是混元 3D 3.6——做白模与 8K 贴图几乎是独立霸主。' },
    { id: 'stepfun', name: '阶跃星辰', badge: '多模态 / 车端黑马', model: 'Step 5 · StepAudio 3', note: '高智能低 Token 消耗的效率优等生，实时语音与智能座舱端侧生态存在感极强。' },
    { id: 'ernie', name: '百度文心', badge: '中文搜索长窗', model: 'ERNIE 5.5 Flash · ERNIE 5.1', note: '老牌国产选手，百万上下文与中文检索增强稳扎稳打，主打高性价比走量。' },
    { id: 'kling', name: '快手可灵', badge: '视频独立大魔王', model: 'Kling 4.5 Preview', note: '专精视频生成不卷通用文本，45 秒直出与 480p 样片先验模式让影视创作者直呼真香。' }
  ];

  function initHonorableMentions() {
    var roster = document.querySelector('.article-body .roster');
    if (DATA.siteConfig && Array.isArray(DATA.siteConfig.honorableModels) && DATA.siteConfig.honorableModels.length) { HONORABLE_MODELS = DATA.siteConfig.honorableModels; }
    if (!roster || document.getElementById('honorable-mentions')) return;
    var cheers = safeParse(HONORABLE_KEY, { minimax: 38, meta: 29, mistral: 24, hunyuan: 31, stepfun: 19, ernie: 12, kling: 45 });
    var sec = document.createElement('section');
    sec.id = 'honorable-mentions';
    sec.className = 'honorable-sec';
    sec.innerHTML =
      '<div class="honorable-head">' +
        '<h3>🎖 场外编外强者 · 未入主池荣誉提名</h3>' +
        '<span>主池仅收 9 位拟人立绘角色，以下 2026 实力派虽未登主榜，但在各自赛道同样声名显赫</span>' +
      '</div>' +
      '<div class="honorable-grid">' +
        HONORABLE_MODELS.map(function (m) {
          var cnt = cheers[m.id] || 0;
          return '<div class="honorable-card">' +
            '<div>' +
              '<div class="honorable-top"><strong>' + m.name + '</strong><span class="honorable-badge">' + m.badge + '</span></div>' +
              '<div class="honorable-model">' + m.model + '</div>' +
              '<p class="honorable-note">' + m.note + '</p>' +
            '</div>' +
            '<div class="honorable-foot">' +
              '<button type="button" class="honorable-assist-btn" data-set-assist="' + m.id + '">🤝 设为深渊助战</button>' +
              '<button type="button" class="honorable-cheer-btn" data-cheer="' + m.id + '">👏 打 Call (<span data-cheer-cnt="' + m.id + '">' + cnt + '</span>)</button>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';
    roster.parentNode.insertBefore(sec, roster.nextSibling);

    function refreshAssistButtons() {
      var curA = (window.ZEZEZE_GET_ASSIST && window.ZEZEZE_GET_ASSIST()) || localStorage.getItem('zezeze_v8_assist') || 'none';
      sec.querySelectorAll('[data-set-assist]').forEach(function (b) {
        var on = b.dataset.setAssist === curA;
        b.classList.toggle('active', on);
        b.textContent = on ? '✓ 助战中' : '🤝 设为深渊助战';
      });
    }
    window.ZEZEZE_REFRESH_HONORABLE = refreshAssistButtons;
    refreshAssistButtons();
    sec.querySelectorAll('[data-set-assist]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.dataset.setAssist;
        var curA = (window.ZEZEZE_GET_ASSIST && window.ZEZEZE_GET_ASSIST()) || 'none';
        var nextId = curA === id ? 'none' : id;
        if (window.ZEZEZE_SET_ASSIST) {
          window.ZEZEZE_SET_ASSIST(nextId);
        } else {
          localStorage.setItem('zezeze_v8_assist', nextId);
        }
        refreshAssistButtons();
        var item = HONORABLE_MODELS.find(function (x) { return x.id === id; });
        showToast(nextId === 'none' ? '已取消场外助战外援' : ('🤝 已委任「' + (item ? item.name : id) + '」为深渊第 5 人场外助战！'));
      });
    });

    sec.querySelectorAll('[data-cheer]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.dataset.cheer;
        var item = HONORABLE_MODELS.find(function (x) { return x.id === id; });
        cheers[id] = (cheers[id] || 0) + 1;
        safeSave(HONORABLE_KEY, cheers);
        var sp = sec.querySelector('[data-cheer-cnt="' + id + '"]');
        if (sp) sp.textContent = cheers[id];
        if (item) showToast('👏 已为「' + item.name + ' · ' + item.model + '」打 Call！下一期呼声 +1');
      });
    });

    var mainToc = document.getElementById('toc-nav');
    if (mainToc && !mainToc.querySelector('a[href="#honorable-mentions"]')) {
      var a = document.createElement('a');
      a.href = '#honorable-mentions';
      a.textContent = '🎖 场外 · 未上榜编外强者';
      var firstLink = mainToc.querySelector('a');
      if (firstLink && firstLink.nextSibling) {
        mainToc.insertBefore(a, firstLink.nextSibling);
      } else {
        mainToc.appendChild(a);
      }
    }
  }

  function initAiCircleExtras() {
    var article = document.querySelector('.article-body');
    if (!article || !document.getElementById('ai-gacha-box')) return;

    // 2A. 阅读 85% 进度解锁深度阅卷人成就
    var readDone = !!achState['read-ai-article'];
    if (!readDone) {
      window.addEventListener('scroll', function onReadScroll() {
        if (achState['read-ai-article']) {
          window.removeEventListener('scroll', onReadScroll);
          return;
        }
        var docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        if (window.scrollY / docH >= 0.85) {
          unlockAch('read-ai-article');
          window.removeEventListener('scroll', onReadScroll);
        }
      }, { passive: true });
    }

    // 2B. 🕯 赛博哭丧纪念碑
    if (!document.getElementById('cyber-memorial')) {
      var flowers = safeParse(MEMORIAL_KEY, { 'gpt-4o': 42, 'claude-35': 68, 'gemini-25': 39, 'deepseek-r1': 57, 'kimi-k25': 26 });
      var sec = document.createElement('section');
      sec.id = 'cyber-memorial';
      sec.className = 'memorial-sec';
      sec.innerHTML =
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.75rem">' +
          '<div>' +
            '<h3 style="margin:0;font-size:1.18rem">🕯 赛博哭丧纪念碑 · 致敬曾陪我们熬夜的旧神</h3>' +
            '<p style="margin:0.3rem 0 0;font-size:0.82rem;color:var(--muted)">版本更迭太快，但它们曾真切帮我们改过 Bug、写过方案、度过深夜。点击即可献上一朵电子白花。</p>' +
          '</div>' +
          '<button type="button" class="pill-btn primary" id="btn-export-ai-dna">🪪 生成我的 2026 AI 玩家成分表 PNG</button>' +
        '</div>' +
        '<div class="memorial-grid">' +
          MEMORIAL_LEGENDS.map(function (m) {
            var cnt = flowers[m.id] || 0;
            return '<div class="tomb-card" data-tomb="' + m.id + '">' +
              '<div style="font-size:1.5rem">🪦</div>' +
              '<h4>' + m.name + '</h4>' +
              '<span class="tomb-era">' + m.era + '</span>' +
              '<p class="tomb-epitaph">' + m.epitaph + '</p>' +
              '<button type="button" class="pill-btn" data-offer-flower="' + m.id + '">🌼 献电子白花 (<span data-flower-cnt="' + m.id + '">' + cnt + '</span>)</button>' +
            '</div>';
          }).join('') +
        '</div>';
      article.appendChild(sec);

      sec.querySelectorAll('[data-offer-flower]').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          var id = btn.dataset.offerFlower;
          var leg = MEMORIAL_LEGENDS.find(function (x) { return x.id === id; });
          flowers[id] = (flowers[id] || 0) + 1;
          safeSave(MEMORIAL_KEY, flowers);
          var span = sec.querySelector('[data-flower-cnt="' + id + '"]');
          if (span) span.textContent = flowers[id];

          var fl = document.createElement('div');
          fl.className = 'flower-float';
          fl.textContent = '🌼 +1 ' + (leg ? leg.name : '');
          fl.style.left = Math.min(window.innerWidth - 150, Math.max(20, e.clientX - 40)) + 'px';
          fl.style.top = Math.max(60, e.clientY - 24) + 'px';
          document.body.appendChild(fl);
          setTimeout(function () { fl.remove(); }, 1850);

          if (leg) showToast(leg.toast);
          unlockAch('memorial-flower');
        });
      });

      var dnaBtn = sec.querySelector('#btn-export-ai-dna');
      if (dnaBtn) dnaBtn.addEventListener('click', exportAiPlayerDnaPng);

      // 并入左侧唯一目录 #toc-nav
      var mainToc = document.getElementById('toc-nav');
      if (mainToc && !mainToc.querySelector('a[href="#cyber-memorial"]')) {
        var a = document.createElement('a');
        a.href = '#cyber-memorial';
        a.textContent = '🕯 彩蛋 · 赛博哭丧纪念碑';
        mainToc.appendChild(a);
      }
    }
  }

  function exportAiPlayerDnaPng() {
    var st = window.ZEZEZE_AI_STATE || null;
    var gacha = safeParse(GACHA_KEY, { owned: {} });
    var meta = safeParse(META_KEY, { starlight: 0 });
    var dexCount = gacha.owned ? Object.keys(gacha.owned).length : 0;
    var dexTotal = (DATA.artworks || []).length || 35;
    var achCount = getUnlockedCount();

    // 抓取节奏榜 T0 角色
    var t0Names = [];
    var t0Zone = document.querySelector('#tier-lab [data-tier="T0"]');
    if (t0Zone) {
      t0Zone.querySelectorAll('.tier-chip span').forEach(function (sp) { t0Names.push(sp.textContent.trim()); });
    }

    var W = 1080, H = 1440;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');

    // 背景星空渐变
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#090d1f');
    bg.addColorStop(0.52, '#161332');
    bg.addColorStop(1, '#0b182d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 装饰星尘
    for (var i = 0; i < 95; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(251,191,36,0.45)' : 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.arc((i * 197) % W, (i * 313) % H, (i % 3) + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 外框
    ctx.strokeStyle = 'rgba(251,191,36,0.52)';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    // 顶部标题
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('ZEZEZE · 夜航祈愿画廊 · 2026 年度鉴定', 72, 108);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 50px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('我的 2026 AI 玩家成分表', 72, 176);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('生成日期：' + new Date().toLocaleDateString('zh-CN') + '  ·  zezeze.bbroot.com' + (eqTitleObj ? ('  ·  称号：【' + eqTitleObj.title + '】') : ''), 72, 222);

    // 区块 1：当前 4 人深渊配队
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(72, 260, W - 144, 470);
    ctx.strokeStyle = 'rgba(244,114,182,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(72, 260, W - 144, 470);

    var ev = st && st.evalRes ? st.evalRes : null;
    var rankText = ev && ev.tier ? ev.tier.grade : '未评定';
    var scoreText = ev ? (ev.totalPower || 0) : 0;
    var starsText = ev ? ((ev.totalStars || 0) + '★ / 12★') : '—';
    var coffeeText = ev ? ('$' + ev.costUSD + ' ≈ ' + ev.coffees + ' 杯冰美式') : '待测算';
    var eqTitleObj = getEquippedTitleObj();

    ctx.fillStyle = '#f472b6';
    ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('⚔️ AI 深渊 4 人配队战报', 104, 314);

    ctx.fillStyle = '#fde68a';
    ctx.font = '900 42px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('评级 ' + rankText + '  ·  战力 ' + scoreText + '  ·  ' + starsText, 104, 374);

    var slots = ['1号位 · 主C', '2号位 · 副C', '3号位 · 辅助拐', '4号位 · 兜底奶'];
    var teamArr = (st && st.team) ? st.team : [null, null, null, null];
    for (var s = 0; s < 4; s++) {
      var y = 420 + s * 66;
      var ch = teamArr[s];
      ctx.fillStyle = 'rgba(15,23,46,0.75)';
      ctx.fillRect(104, y, W - 208, 54);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 22px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(slots[s], 124, y + 35);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 24px "PingFang SC", "Microsoft YaHei", sans-serif';
      if (ch) {
        var chName = typeof ch === 'string' ? ch : (ch.name || '');
        var cLv = (st.constellations && st.constellations[chName]) || 0;
        var altTxt = (st.activeAlter && st.activeAlter[chName]) ? (' · 异格[' + st.activeAlter[chName] + ']') : '';
        ctx.fillText(chName + '  C' + cLv + altTxt, 310, y + 35);
      } else {
        ctx.fillStyle = '#64748b';
        ctx.fillText('（空位待编入）', 310, y + 35);
      }
    }

    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 23px "PingFang SC", "Microsoft YaHei", sans-serif';
    var assistStr = (st && st.equippedAssist && st.equippedAssist !== 'none' && st.assistName) ? ('  ·  ' + st.assistName) : '';
    ctx.fillText('☕ 预估高难账单：' + coffeeText + assistStr, 104, 706);

    // 区块 2：我的 T0 节奏榜心头好
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(72, 766, W - 144, 180);
    ctx.strokeStyle = 'rgba(56,189,248,0.42)';
    ctx.strokeRect(72, 766, W - 144, 180);

    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('🔥 我钦点的 2026 T0 真神梯队', 104, 818);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 30px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(t0Names.length ? t0Names.join('  /  ') : '（前往节奏榜拖拽你心中的 T0 吧）', 104, 886);

    // 区块 3：全站星轨足迹统计
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(72, 982, W - 144, 240);
    ctx.strokeStyle = 'rgba(251,191,36,0.42)';
    ctx.strokeRect(72, 982, W - 144, 240);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('🌌 夜航画廊全站星轨成就统计', 104, 1034);

    var stats = [
      { label: '画廊图鉴收集', val: dexCount + ' / ' + dexTotal },
      { label: '全站星轨成就', val: achCount + ' / ' + ACHIEVEMENTS.length },
      { label: '累计持有星辉', val: '✦ ' + (meta.starlight || 0) }
    ];
    stats.forEach(function (item, idx) {
      var sx = 104 + idx * 296;
      ctx.fillStyle = 'rgba(15,23,46,0.75)';
      ctx.fillRect(sx, 1068, 272, 124);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '22px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(item.label, sx + 22, 1110);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 36px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(item.val, sx + 22, 1164);
    });

    // 底部印章
    ctx.fillStyle = '#94a3b8';
    ctx.font = '22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('✦ 本成分表由本地 Canvas 实时生成 · 欢迎截图发给群友晒出你的 2026 AI 阵容', 72, 1345);

    var link = document.createElement('a');
    link.download = 'zezeze-2026-ai-player-dna.png';
    link.href = cv.toDataURL('image/png');
    link.click();
    unlockAch('ai-dna-card');
    showToast('🪪 《我的 2026 AI 玩家成分表》PNG 已生成并开始下载！');
  }

  /* ========================================================================
     3. 首页本命展柜：16:9 桌面壁纸 & 9:16 手机锁屏壁纸 Canvas 合成器
     ======================================================================== */
  function initPedestalWallpaperComposer() {
    var grid = document.getElementById('pedestal-grid');
    if (!grid || document.getElementById('pedestal-wallpaper-bar')) return;

    var bar = document.createElement('div');
    bar.id = 'pedestal-wallpaper-bar';
    bar.className = 'pedestal-tools-row';
    bar.innerHTML =
      '<span style="font-size:0.78rem;color:var(--muted);margin-right:auto">✦ 把当前 3 张本命展柜画作一键合成私人壁纸</span>' +
      '<button type="button" class="pill-btn" id="btn-wp-16-9">💻 拼 16:9 桌面壁纸</button>' +
      '<button type="button" class="pill-btn" id="btn-wp-9-16">📱 拼 9:16 手机锁屏壁纸</button>';
    grid.parentElement.insertBefore(bar, grid);

    bar.querySelector('#btn-wp-16-9').addEventListener('click', function () { composePedestalWallpaper('16:9'); });
    bar.querySelector('#btn-wp-9-16').addEventListener('click', function () { composePedestalWallpaper('9:16'); });
  }

  function loadImg(src) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = function () { resolve(im); };
      im.onerror = reject;
      im.src = src;
    });
  }

  function drawCover(ctx, img, x, y, w, h, radius) {
    ctx.save();
    ctx.beginPath();
    var r = radius || 18;
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.clip();

    var ir = img.width / img.height;
    var br = w / h;
    var dw, dh, dx, dy;
    if (ir > br) {
      dh = h; dw = h * ir; dx = x - (dw - w) / 2; dy = y;
    } else {
      dw = w; dh = w / ir; dx = x; dy = y - (dh - h) / 2;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  }

  function composePedestalWallpaper(ratio) {
    var imgs = Array.prototype.slice.call(document.querySelectorAll('#pedestal-grid .pedestal-card img')).map(function (el) { return el.src; });
    if (!imgs.length) {
      showToast('请先在画廊或首页抽卡并展示本命画作');
      return;
    }
    while (imgs.length < 3) imgs.push(imgs[0]);
    showToast('🎨 正在合成 ' + ratio + ' 高清壁纸…');

    Promise.all(imgs.slice(0, 3).map(loadImg)).then(function (loaded) {
      var isWide = ratio === '16:9';
      var W = isWide ? 1920 : 1080;
      var H = isWide ? 1080 : 1920;
      var cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');

      var g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#070b18');
      g.addColorStop(0.5, '#14112c');
      g.addColorStop(1, '#081526');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      for (var i = 0; i < 120; i++) {
        ctx.fillStyle = i % 4 === 0 ? 'rgba(251,191,36,0.42)' : 'rgba(255,255,255,0.22)';
        ctx.beginPath();
        ctx.arc((i * 251) % W, (i * 397) % H, (i % 2) + 1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (isWide) {
        // 16:9 三联画桌面壁纸
        var pad = 64, gap = 36;
        var cardW = Math.floor((W - pad * 2 - gap * 2) / 3);
        var cardH = H - 220;
        [0, 1, 2].forEach(function (idx) {
          var cx = pad + idx * (cardW + gap);
          var cy = idx === 1 ? 82 : 114;
          var ch = idx === 1 ? cardH + 24 : cardH - 20;
          drawCover(ctx, loaded[idx], cx, cy, cardW, ch, 26);
          ctx.strokeStyle = idx === 1 ? 'rgba(251,191,36,0.75)' : 'rgba(255,255,255,0.28)';
          ctx.lineWidth = idx === 1 ? 4 : 2;
          ctx.strokeRect(cx, cy, cardW, ch);
        });
        ctx.fillStyle = 'rgba(253,230,138,0.85)';
        ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText('✦ ZEZEZE · 夜航祈愿画廊 · 本命三联藏品', 64, H - 46);
      } else {
        // 9:16 手机锁屏壁纸（顶部留出锁屏时钟区）
        drawCover(ctx, loaded[1], 76, 360, W - 152, 920, 34);
        ctx.strokeStyle = 'rgba(251,191,36,0.78)';
        ctx.lineWidth = 4;
        ctx.strokeRect(76, 360, W - 152, 920);

        var subW = (W - 152 - 32) / 2;
        drawCover(ctx, loaded[0], 76, 1316, subW, 460, 24);
        drawCover(ctx, loaded[2], 76 + subW + 32, 1316, subW, 460, 24);
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 2;
        ctx.strokeRect(76, 1316, subW, 460);
        ctx.strokeRect(76 + subW + 32, 1316, subW, 460);

        ctx.fillStyle = 'rgba(253,230,138,0.86)';
        ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText('✦ ZEZEZE · 夜航祈愿画廊', 76, 1848);
      }

      var a = document.createElement('a');
      a.download = isWide ? 'zezeze-wallpaper-16x9.png' : 'zezeze-lockscreen-9x16.png';
      a.href = cv.toDataURL('image/png');
      a.click();
      unlockAch('wallpaper-export');
      showToast('✨ ' + ratio + ' 本命壁纸已合成并下载！');
    }).catch(function () {
      showToast('壁纸合成失败：请确保画作图片已加载完成');
    });
  }

  /* ========================================================================
     4. 画廊灯箱：🎨 以画换肤 + 🔍 材质细节寻宝 (4 幅藏宝名画)
     ======================================================================== */
  function applySavedArtTheme(themeObj) {
    if (!themeObj || !themeObj.hex) {
      document.body.classList.remove('custom-art-theme');
      document.documentElement.style.removeProperty('--accent');
      document.documentElement.style.removeProperty('--v8-art-glow');
      document.body.style.backgroundImage = '';
      return;
    }
    document.body.classList.add('custom-art-theme');
    document.documentElement.style.setProperty('--accent', themeObj.hex);
    document.documentElement.style.setProperty('--v8-art-glow', themeObj.rgba);
    document.body.style.backgroundImage =
      'radial-gradient(circle at 18% 12%, ' + themeObj.rgba + ', transparent 46%), radial-gradient(circle at 82% 85%, ' + themeObj.rgba2 + ', transparent 48%)';
  }

  function extractDominantTheme(imgEl) {
    var cv = document.createElement('canvas');
    cv.width = 24; cv.height = 24;
    var ctx = cv.getContext('2d');
    ctx.drawImage(imgEl, 0, 0, 24, 24);
    var data = ctx.getImageData(0, 0, 24, 24).data;
    var r = 0, g = 0, b = 0, cnt = 0;
    for (var i = 0; i < data.length; i += 4) {
      var br = (data[i] + data[i + 1] + data[i + 2]) / 3;
      if (br < 28 || br > 240) continue;
      r += data[i]; g += data[i + 1]; b += data[i + 2]; cnt++;
    }
    if (!cnt) { r = 244; g = 114; b = 182; cnt = 1; }
    r = Math.min(245, Math.max(95, Math.round(r / cnt)));
    g = Math.min(245, Math.max(95, Math.round(g / cnt)));
    b = Math.min(245, Math.max(95, Math.round(b / cnt)));
    var hex = '#' + [r, g, b].map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
    return {
      hex: hex,
      rgba: 'rgba(' + r + ',' + g + ',' + b + ',0.24)',
      rgba2: 'rgba(' + Math.max(40, b) + ',' + Math.max(40, r) + ',' + Math.max(40, g) + ',0.16)'
    };
  }

  function enhanceLightboxV8() {
    var lb = document.getElementById('lightbox');
    if (!lb) return;
    var extra = lb.querySelector('.lb-extra-bar');
    if (!extra || extra.dataset.v8Bound) return;
    extra.dataset.v8Bound = '1';

    var img = lb.querySelector('#lightbox-img');
    var capEl = lb.querySelector('#lightbox-cap');

    function getCurrentArt() {
      var cap = (capEl || {}).textContent || '';
      var src = (img && img.getAttribute('src')) || '';
      return (DATA.artworks || []).find(function (a) {
        return (a.file && src.indexOf(a.file) !== -1) || (a.title && cap.indexOf(a.title) !== -1);
      }) || null;
    }

    // 🎨 以画换肤 + ↺ 还原原色
    var themeBtn = document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.className = 'lb-tool-btn';
    themeBtn.id = 'lb-art-theme-btn';
    themeBtn.textContent = '🎨 以画换肤';

    var resetThemeBtn = document.createElement('button');
    resetThemeBtn.type = 'button';
    resetThemeBtn.className = 'lb-tool-btn';
    resetThemeBtn.id = 'lb-art-theme-reset';
    resetThemeBtn.textContent = '↺ 还原原色';
    resetThemeBtn.style.display = safeParse(ART_THEME_KEY, null) ? '' : 'none';

    themeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      try {
        var theme = extractDominantTheme(img);
        safeSave(ART_THEME_KEY, theme);
        applySavedArtTheme(theme);
        resetThemeBtn.style.display = '';
        unlockAch('art-theme-paint');
        showToast('🎨 已提取画作主色 ' + theme.hex + ' 为全站换肤！');
      } catch (err) {
        showToast('未能读取该画作主色，请稍后再试');
      }
    });

    resetThemeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      localStorage.removeItem(ART_THEME_KEY);
      applySavedArtTheme(null);
      resetThemeBtn.style.display = 'none';
      showToast('↺ 已恢复画廊默认夜航配色');
    });

    // 🔍 细节寻宝
    var treasures = safeParse(TREASURE_KEY, {});
    var huntBtn = document.createElement('button');
    huntBtn.type = 'button';
    huntBtn.className = 'lb-tool-btn';
    huntBtn.id = 'lb-treasure-btn';
    function refreshHuntLabel() {
      huntBtn.textContent = '🔍 细节寻宝 (' + Object.keys(treasures).length + '/4)';
    }
    refreshHuntLabel();

    function inspectTreasure(explicitClick) {
      var art = getCurrentArt();
      if (!art) return;
      var t = TREASURES[art.id];
      if (t) {
        if (!treasures[art.id]) {
          treasures[art.id] = Date.now();
          safeSave(TREASURE_KEY, treasures);
          refreshHuntLabel();
        }
        showToast(t.note);
        unlockAch('treasure-1');
        if (Object.keys(treasures).length >= 4) unlockAch('treasure-all');
      } else if (explicitClick) {
        showToast('🔍 这幅画作未埋藏寻宝印记，试试看「捐款漫画 / 毛巾黑发 / 雨后肖像 / 像素魔女」吧！');
      }
    }

    huntBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      inspectTreasure(true);
    });

    // 当用户在藏宝名画上切换材质特效或滤镜时也自动触发细节发现
    var craftBtn = extra.querySelector('#lb-craft-btn');
    var filterBtn = extra.querySelector('#lb-filter-btn');
    if (craftBtn) craftBtn.addEventListener('click', function () { inspectTreasure(false); });
    if (filterBtn) filterBtn.addEventListener('click', function () { inspectTreasure(false); });

    // 将工具栏移入 .lb-figure 底部（紧跟 figcaption 下方），彻底告别遮挡简介文字
    var fig = lb.querySelector('.lb-figure');
    if (fig && extra.parentNode !== fig) {
      fig.appendChild(extra);
    }

    // 放大后支持鼠标/触控拖拽平移，并支持滚轮缩放与一键复位
    var panState = { scale: 1, x: 0, y: 0, dragging: false, sx: 0, sy: 0, moved: false };
    var resetZoomBtn = document.createElement('button');
    resetZoomBtn.type = 'button';
    resetZoomBtn.className = 'lb-tool-btn';
    resetZoomBtn.id = 'lb-zoom-reset-btn';
    resetZoomBtn.textContent = '🔎 缩放 1.0×';

    function applyPanTransform() {
      if (!img) return;
      if (panState.scale <= 1.01) {
        panState.scale = 1; panState.x = 0; panState.y = 0;
        img.classList.remove('zoomed', 'v8-panning');
        img.style.transform = '';
        img.style.cursor = 'zoom-in';
        resetZoomBtn.textContent = '🔎 放大查看';
      } else {
        img.classList.add('v8-panning');
        img.style.transform = 'translate(' + panState.x + 'px, ' + panState.y + 'px) scale(' + panState.scale.toFixed(2) + ')';
        img.style.cursor = panState.dragging ? 'grabbing' : 'grab';
        resetZoomBtn.textContent = '↺ 复位 ' + panState.scale.toFixed(1) + '×';
      }
    }

    resetZoomBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (panState.scale > 1.01) {
        panState.scale = 1; panState.x = 0; panState.y = 0;
      } else {
        panState.scale = 1.85; panState.x = 0; panState.y = 0;
      }
      applyPanTransform();
    });

    if (img && !img.dataset.v8PanBound) {
      img.dataset.v8PanBound = '1';
      img.setAttribute('draggable', 'false');
      img.addEventListener('pointerdown', function (e) {
        if (panState.scale <= 1.01) return;
        e.preventDefault();
        panState.dragging = true;
        panState.moved = false;
        panState.sx = e.clientX - panState.x;
        panState.sy = e.clientY - panState.y;
        img.setPointerCapture && img.setPointerCapture(e.pointerId);
        applyPanTransform();
      });
      img.addEventListener('pointermove', function (e) {
        if (!panState.dragging) return;
        panState.moved = true;
        panState.x = e.clientX - panState.sx;
        panState.y = e.clientY - panState.sy;
        applyPanTransform();
      });
      img.addEventListener('pointerup', function () {
        if (!panState.dragging) return;
        panState.dragging = false;
        applyPanTransform();
      });
      img.addEventListener('click', function (e) {
        if (panState.moved) {
          e.stopImmediatePropagation();
          panState.moved = false;
          return;
        }
        e.stopImmediatePropagation();
        if (panState.scale <= 1.01) {
          panState.scale = 1.85; panState.x = 0; panState.y = 0;
        } else {
          panState.scale = 1; panState.x = 0; panState.y = 0;
        }
        applyPanTransform();
      }, true);
      img.addEventListener('wheel', function (e) {
        e.preventDefault();
        var delta = e.deltaY < 0 ? 0.25 : -0.25;
        panState.scale = Math.min(3.2, Math.max(1, panState.scale + delta));
        if (panState.scale <= 1.01) { panState.x = 0; panState.y = 0; }
        applyPanTransform();
      }, { passive: false });
      // 切换图片时自动复位缩放
      var obs = new MutationObserver(function () {
        panState.scale = 1; panState.x = 0; panState.y = 0;
        applyPanTransform();
      });
      obs.observe(img, { attributes: true, attributeFilter: ['src'] });
    }

    extra.appendChild(resetZoomBtn);
    extra.appendChild(themeBtn);
    extra.appendChild(resetThemeBtn);
    extra.appendChild(huntBtn);
  }

  /* ========================================================================
     5. 移动端（<=768px）单悬浮收纳球 (✦)
     ======================================================================== */
  function initMobileFab() {
    if (document.getElementById('v8-mobile-fab')) return;
    var fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'v8-mobile-fab';
    fab.className = 'mobile-fab-toggle';
    fab.setAttribute('aria-label', '展开或收起底部夜航工具栏');
    fab.textContent = '✦';
    fab.addEventListener('click', function () {
      var open = document.body.classList.toggle('mobile-dock-open');
      fab.textContent = open ? '×' : '✦';
    });
    document.body.appendChild(fab);
  }

  /* ========================================================================
     启动与监听
     ======================================================================== */
  function boot() {
    applySavedArtTheme(safeParse(ART_THEME_KEY, null));
    mountNavAndDockAch();
    syncExistingProgress(true);
    initHonorableMentions();
    initAiCircleExtras();
    initPedestalWallpaperComposer();
    enhanceLightboxV8();
    initMobileFab();

    // 监听画廊抽卡后同步图鉴与首抽成就
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.closest && (t.closest('#btn-pull-1') || t.closest('#btn-pull-10') || t.closest('[data-pull]'))) {
        setTimeout(function () { syncExistingProgress(false); }, 350);
      }
    });
    // 若灯箱在晚些时候才由 v7-arcade 增强，补一次挂钩
    setTimeout(function () {
      mountNavAndDockAch();
      enhanceLightboxV8();
    }, 450);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
