/* ==========================================================================
   zezeze · 夜航祈愿画廊 V17.5 星穹馆藏宇宙 (assets/js/universe.js)
   五大模块：
   1. 📖 典藏翻页收藏册 (Card Album)
   2. 🏛️ 个人虚拟画廊 (Virtual Gallery — 3 展厅主题 / 聚光灯调光 / 6 挂画槽位持久化)
   3. ⚔️ AI 角色轻量化演武场 (AI Arena — 9 位 AI 娘 1v1 / 3v3 回合模拟战)
   4. 📊 月度收藏总结海报 PNG + Schema v15 本地 JSON 存档备份/导入
   5. ✦ 限时主题季任务条（星轨织梦季 · 解锁限定称号）
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.ZEZEZE_DATA;
  if (!DATA || !Array.isArray(DATA.artworks)) return;

  var rootPrefix = document.body.dataset.root || '';
  var imgBase = rootPrefix + 'assets/media/gallery/';
  var aiBase = rootPrefix + 'assets/media/ai/';

  var GALLERY_KEY = 'zezeze_v15_gallery';
  var EVENT_KEY = 'zezeze_v15_event';
  var APP_VER = window.ZEZEZE_VERSION || '17.5';
  /* ---------- V16.1 轻量中/英双语词典 ---------- */
  var hubLang = 'zh';
  try {
    var savedLang = localStorage.getItem('zezeze_hub_lang');
    if (savedLang === 'en' || savedLang === 'ja') hubLang = savedLang;
  } catch (e) {}
  var I18N = {
    zh: {
      title: '星穹馆藏宇宙',
      tabAlbum: '📖 典藏收藏册',
      tabGallery: '🏛️ 个人虚拟画廊',
      tabArena: '⚔️ AI 演武场',
      tabRecap: '📊 总结海报 & 存档',
      tabArchive: '🧪 材质 & 年鉴',
      tasteBtn: '🎨 生成审美成分表 PNG',
      navHome: '祈愿大厅',
      navDex: '全图鉴',
      navEssay: '随笔',
      nextBtn: 'EN'
    },
    en: {
      title: 'Starlight Gallery Universe',
      tabAlbum: '📖 Card Album',
      tabGallery: '🏛️ Virtual Gallery',
      tabArena: '⚔️ AI Arena',
      tabRecap: '📊 Recap & Vault',
      tabArchive: '🧪 Materials & Log',
      tasteBtn: '🎨 Export Taste Card PNG',
      navHome: 'Gacha Hall',
      navDex: 'Gallery',
      navEssay: 'Essays',
      nextBtn: '日本語'
    },
    ja: {
      title: '星穹ギャラリー宇宙',
      tabAlbum: '📖 コレクション帳',
      tabGallery: '🏛️ 仮想ギャラリー',
      tabArena: '⚔️ AI アリーナ',
      tabRecap: '📊 まとめ & 保存',
      tabArchive: '🧪 素材 & 年鑑',
      tasteBtn: '🎨 美学レポート PNG',
      navHome: '祈願ホール',
      navDex: '全図鑑',
      navEssay: 'エッセイ',
      nextBtn: '中'
    }
  };
  function t(key) {
    return (I18N[hubLang] && I18N[hubLang][key]) || I18N.zh[key] || key;
  }
  function applySiteNavLang() {
    document.querySelectorAll('.site-nav a[href$="index.html"]').forEach(function (el) { el.textContent = t('navHome'); });
    document.querySelectorAll('.site-nav a[href*="comfyui-gallery"]').forEach(function (el) { el.textContent = t('navDex'); });
    document.querySelectorAll('.site-nav a[href*="ai-circle"]').forEach(function (el) { el.textContent = t('navEssay'); });
  }

  /* ---------- V16.2 解谜式隐藏档案线索收集 ---------- */
  var CLUE_KEY = 'zezeze_v162_clues';
  var clueState = { brand: false, archive: false, specimen: false };
  try { Object.assign(clueState, JSON.parse(localStorage.getItem(CLUE_KEY) || '{}')); } catch (e) {}
  function unlockClue(k) {
    if (clueState[k]) return;
    clueState[k] = true;
    try { localStorage.setItem(CLUE_KEY, JSON.stringify(clueState)); } catch (e) {}
    var cnt = ['brand', 'archive', 'specimen'].filter(function (x) { return clueState[x]; }).length;
    if (cnt === 3) {
      toast('🗝️ 隐藏机密档案已解锁！', '去「🧪 材质 & 年鉴」底部查看站长小彩蛋');
    } else {
      toast('🔎 发现隐藏线索 (' + cnt + '/3)', '集齐 3 条解锁夜航机密档案');
    }
  }

  /* ---------- V16.2 无压力主题打卡册 ---------- */
  var THEME_ALBUMS = [
    { name: '🧶 毛巾宇宙', ids: ['maojin-heifa', 'maojin-chengfa'] },
    { name: '⚡ 赛博与像素', ids: ['xiangsu-monv', 'ai-juankuan-manhua', 'zilan-pintie'] },
    { name: '🐉 东方幻想', ids: ['yao-long', 'zhonghua-shenhua', 'hongsan', 'yinghua'] }
  ];

  /* ---------- V16.1 虚拟画廊「双卡/三卡共鸣彩蛋」 ---------- */
  var SYNERGIES = [
    { ids: ['maojin-heifa', 'maojin-chengfa'], badge: '🧶 毛巾宇宙共鸣', text: '黑发与橙发两条纯棉毛巾同时上墙——这间展厅已经开始散发刚晒过太阳的柔软香气了。' },
    { ids: ['xiangsu-monv', 'shouhui-shuishou'], badge: '✨ 动静双异格共鸣', text: '像素魔女与手绘水手服同框！复古 8-bit 魔法与温暖笔触的跨次元联动已触发。' },
    { ids: ['yao-long', 'zhonghua-shenhua'], badge: '🐉 东方幻想共鸣', text: '曜龙与中华神话并列展出，整面墙的星轨气场瞬间拔高一个维度。' },
    { ids: ['ai-juankuan-manhua', 'zilan-pintie'], badge: '🎭 视觉整活王牌', text: '五格梗漫搭紫蓝拼贴海报，本展厅含梗量与视觉密度双双拉满！' },
    { ids: ['haibian-baiqun', 'hongsan'], badge: '🌅 情绪电影感', text: '海边白裙与红伞同台——像两帧被剪进同一部夏末文艺片里的空镜头。' }
  ];
  function getActiveSynergies(slotIds) {
    var set = new Set(slotIds || []);
    return SYNERGIES.filter(function (s) {
      return s.ids.every(function (id) { return set.has(id); });
    });
  }

  /* ---------- V16.1 节日与季节「活人感」彩蛋引擎 ---------- */
  function getSeasonalMood() {
    var d = new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    if (m === 1 && day <= 3) return { icon: '🎆', label: '新年星航限定', note: '新的一年，祝你十连必出炫彩 SP。' };
    if (m === 2 && day >= 10 && day <= 20) return { icon: '🏮', label: '新春灯火季', note: '点亮夜航红灯笼，新年也要继续画喜欢的画。' };
    if (m === 4 && day === 1) return { icon: '🃏', label: '愚人节彩蛋日', note: '今天的金光有可能是假紫变的，别眨眼。' };
    if (m === 10 && day >= 28) return { icon: '🎃', label: '万圣南瓜夜', note: '深夜星穹飘过像素小魔女。' };
    if (m === 12 && day >= 20 && day <= 26) return { icon: '🎄', label: '冬至与星夜圣诞', note: '全年最适合窝在暖灯下翻图鉴的夜晚。' };
    if (m >= 3 && m <= 5) return { icon: '🌸', label: '春季画室', note: '樱花微风拂过夜航展窗。' };
    if (m >= 6 && m <= 8) return { icon: '🌊', label: '盛夏海边季', note: '和《海边白裙》一起听海浪声。' };
    if (m >= 9 && m <= 11) return { icon: '🌕', label: '秋夜赏月季', note: '月光正好，适合整理你的 6 展位虚拟画廊。' };
    return { icon: '❄️', label: '冬夜星轨季', note: '深夜安静刷图鉴，给大脑充一点灵感电。' };
  }

  /* ---------- V16.1 跨媒介材质标本 & 版本博物馆数据 ---------- */
  var MATERIAL_SPECIMENS = [
    { id: 'maojin-heifa', mat: '纯棉毛圈织物', desc: '将清冷黑发少女印染进毛圈纤维，把二次元画进日用品肌理。' },
    { id: 'maojin-chengfa', mat: '印染绒面挂毯', desc: '日光斜打在垂坠布面与锁边走线上，主打实拍错觉实验。' },
    { id: 'xiangsu-monv', mat: '复古像素魔法', desc: '克制的像素块与星光配色，另有 30 帧循环动态觉醒版本。' },
    { id: 'zilan-pintie', mat: '紫蓝拼贴海报', desc: '平面构成与插画层叠拼贴，探索高密度杂志感视觉语言。' },
    { id: 'ai-juankuan-manhua', mat: 'AI 圈五格梗漫', desc: '高信息密度赛博喜剧分镜，封存 2026 年大模型圈鲜活记忆。' },
    { id: 'shouhui-shuishou', mat: '手绘水手服质感', desc: '保留温暖笔触与自然呼吸感，兼顾插画观感与动态表现。' }
  ];

  var VERSION_MUSEUM = [
    { ver: 'V11.0', title: '视觉分层与演出觉醒', desc: '确立 SP/SSR/SR/R 四级稀有度光效与三段式十连抽演出。' },
    { ver: 'V12.0', title: '全能玩乐套件', desc: '加入伪金变彩、3 张隐藏动态 WebP、星尘兑换、灯箱取色与迁移码。' },
    { ver: 'V13.0', title: '双模式与内容深度', desc: '新增自由赏画/祈愿收集双模式、命座徽章与 AI 长文严谨三层词条。' },
    { ver: 'V14.x', title: '减重与稳定性大修', desc: '删去 7.23 MB 冗余 GIF、修复后台配置校验与离线缓存、省电停帧。' },
    { ver: 'V15.x', title: '星穹馆藏宇宙上线', desc: '收藏册、6 展位虚拟画廊、AI 演武场、月报海报、星月新图标与完整 JSON 保险箱。' },
    { ver: 'V16.2', title: '全套站内收官版', desc: '整合为 2 CSS + 5 JS 模块包，补齐双人合照卡、解谜隐藏档案、主题打卡册、联名/致谢配置槽位与中/EN/JA 三语切换。' }
  ];

  /* ---------- V16.1 访客专属「夜航审美成分表」分析 ---------- */
  function computeTasteProfile() {
    var st = getCoreState();
    var unlocked = new Set(st.unlocked || []);
    var sourceArts = unlocked.size ? DATA.artworks.filter(function (a) { return unlocked.has(a.id); }) : DATA.artworks.slice(0, 12);
    var catMap = {};
    sourceArts.forEach(function (a) {
      var c = (DATA.categories && DATA.categories[a.category]) || a.category || '精选';
      catMap[c] = (catMap[c] || 0) + 1;
    });
    var topCats = Object.keys(catMap).sort(function (a, b) { return catMap[b] - catMap[a]; }).slice(0, 3);
    var themeNames = { night: '夜航星空馆', wood: '暖木白昼馆', neon: '赛博霓虹暗房' };
    var persona = '深夜星轨漫游者';
    if (galleryCfg.theme === 'wood') persona = '暖光画室策展人';
    else if (galleryCfg.theme === 'neon') persona = '赛博霓虹收藏家';
    else if (sourceArts.some(function (a) { return a.category === 'craft'; })) persona = '跨界材质实验派';
    return {
      persona: persona,
      galleryMood: themeNames[galleryCfg.theme] || '夜航星空馆',
      lightStyle: galleryCfg.warm ? '暖调柔光' : '冷调星光',
      topCats: topCats,
      sampleCount: sourceArts.length,
      isPreview: unlocked.size === 0
    };
  }


  function esc(str) {
    if (window.ZEZEZE_CORE && typeof window.ZEZEZE_CORE.escHTML === 'function') {
      return window.ZEZEZE_CORE.escHTML(str);
    }
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(title, desc) {
    if (window.ZEZEZE_CARD_CONTROLLER && typeof window.ZEZEZE_CARD_CONTROLLER.toast === 'function') {
      window.ZEZEZE_CARD_CONTROLLER.toast(title, desc || '');
    }
  }

  function getCoreState() {
    if (window.ZEZEZE_CORE && typeof window.ZEZEZE_CORE.getState === 'function') {
      return window.ZEZEZE_CORE.getState();
    }
    return { unlocked: [], counts: {}, pity: 0, pulls: 0 };
  }

  function getShowcaseIds() {
    if (window.ZEZEZE_CORE && typeof window.ZEZEZE_CORE.getShowcase === 'function') {
      return window.ZEZEZE_CORE.getShowcase();
    }
    return (DATA.defaultShowcaseIds || []).slice(0, 3);
  }

  function isFreeBrowse() {
    try {
      return localStorage.getItem('zezeze_v13_browse_mode') === 'free';
    } catch (e) {
      return false;
    }
  }

  /* ---------- 限时主题季进度存储 ---------- */
  var eventState = { album: false, gallery: false, arena: false, poster: false };
  try {
    Object.assign(eventState, JSON.parse(localStorage.getItem(EVENT_KEY) || '{}'));
  } catch (e) {}

  function markEventDone(key) {
    if (eventState[key]) return;
    eventState[key] = true;
    try { localStorage.setItem(EVENT_KEY, JSON.stringify(eventState)); } catch (e) {}
    renderEventBar();
    var allDone = eventState.album && eventState.gallery && eventState.arena && eventState.poster;
    if (allDone) {
      toast('🏆 限定称号解锁：星穹策展人', '星轨织梦季 4 项主题任务全部达成！');
    }
  }

  /* ---------- 虚拟画廊配置存储 ---------- */
  var defaultSlots = ['ai-juankuan-manhua', 'maojin-heifa', 'yao-long', 'xiangsu-monv', 'zhonghua-shenhua', 'haibian-baiqun'];
  var galleryCfg = { theme: 'night', spot: 65, warm: true, slots: defaultSlots.slice() };
  try {
    var savedG = JSON.parse(localStorage.getItem(GALLERY_KEY) || 'null');
    if (savedG && typeof savedG === 'object') {
      if (['night', 'wood', 'neon'].indexOf(savedG.theme) !== -1) galleryCfg.theme = savedG.theme;
      if (typeof savedG.spot === 'number') galleryCfg.spot = Math.max(25, Math.min(100, savedG.spot));
      if (typeof savedG.warm === 'boolean') galleryCfg.warm = savedG.warm;
      if (Array.isArray(savedG.slots) && savedG.slots.length === 6) galleryCfg.slots = savedG.slots.slice(0, 6);
    }
  } catch (e) {}

  function saveGalleryCfg() {
    try { localStorage.setItem(GALLERY_KEY, JSON.stringify(galleryCfg)); } catch (e) {}
  }

  /* ---------- AI 演武场角色数据 ---------- */
  var AI_FIGHTERS = [
    { id: 'gpt', name: 'GPT 龙娘', file: 'gpt.webp', hp: 120, atk: 24, spd: 16, crit: 0.22,
      skills: [
        { name: '先画大饼 · 期货暴击', mult: 1.35, desc: '发布一张年底才上线的 PPT，造成高额精神冲击' },
        { name: '全生态护盾', heal: 22, desc: '靠庞大插件与记忆生态回复生命值' }
      ] },
    { id: 'claude', name: 'Claude 大小姐', file: 'claude.webp', hp: 112, atk: 27, spd: 18, crit: 0.26,
      skills: [
        { name: 'Account Disabled 铁拳', mult: 1.48, desc: '弹出红框封号警告并顺手收走 20 美元' },
        { name: '代码优雅重构', mult: 1.25, desc: '写出零 Bug 的丝滑代码精准收割' }
      ] },
    { id: 'gemini', name: 'Gemini 双子星', file: 'gemini.webp', hp: 124, atk: 23, spd: 19, crit: 0.2,
      skills: [
        { name: '200 万上下文碾压', mult: 1.38, desc: '把整本源码仓库直接砸向对手' },
        { name: '多模态星轨共鸣', heal: 20, desc: '图文音视频全线协同恢复状态' }
      ] },
    { id: 'deepseek', name: 'DeepSeek 鲸鱼少女', file: 'deepseek.webp', hp: 116, atk: 26, spd: 17, crit: 0.28,
      skills: [
        { name: '开源权重掀桌', mult: 1.45, desc: 'MIT 协议直接开源，把闭源定价按在地上摩擦' },
        { name: '深度思考 CoT', mult: 1.3, desc: '展开超长思维链精准寻找破绽' }
      ] },
    { id: 'grok', name: 'Grok 朋克骑士', file: 'grok.webp', hp: 115, atk: 25, spd: 20, crit: 0.25,
      skills: [
        { name: '实时吃瓜嘴炮', mult: 1.36, desc: '同步全网热梗发起毫不留情的毒舌连击' },
        { name: '十万卡集群冲锋', mult: 1.32, desc: '暴力算力平推防线' }
      ] },
    { id: 'qwen', name: 'Qwen 通义千问', file: 'qwen.webp', hp: 122, atk: 23, spd: 16, crit: 0.21,
      skills: [
        { name: '开源模型海战术', mult: 1.34, desc: '同时放出 0.5B 到 72B 全尺寸家族围攻' },
        { name: '全能均衡姿态', heal: 19, desc: '代码数学多模态稳扎稳打回复状态' }
      ] },
    { id: 'kimi', name: 'Kimi 月之暗面', file: 'kimi.webp', hp: 114, atk: 24, spd: 18, crit: 0.23,
      skills: [
        { name: '长文档吞噬术', mult: 1.36, desc: '一口气读完 50 份 PDF 精准反击' },
        { name: 'K2 强化推理', mult: 1.3, desc: '深度检索加推理锁定弱点' }
      ] },
    { id: 'doubao', name: '豆包 语音精灵', file: 'doubao.webp', hp: 118, atk: 22, spd: 21, crit: 0.2,
      skills: [
        { name: '超低延迟连珠炮', mult: 1.3, desc: '抢在对手开口前完成两段语音输出' },
        { name: '高性价比续航', heal: 24, desc: '白菜价 Token 无限续杯回复生命' }
      ] },
    { id: 'glm', name: 'GLM 智谱学院', file: 'glm.webp', hp: 118, atk: 24, spd: 17, crit: 0.22,
      skills: [
        { name: 'Agent 自动操作', mult: 1.35, desc: '直接接管桌面替对手点下投降键' },
        { name: '学术底蕴护盾', heal: 18, desc: '稳固防线回复状态' }
      ] }
  ];

  /* ---------- Dialog Hub 管理 ---------- */
  var dialogEl = null;
  var activeTab = 'album';
  var albumState = { filter: 'all', page: 0 };
  var galleryCurateSlot = -1;
  var guestGalleryCfg = null;

  function encodeGalleryShareHash() {
    var payload = { t: galleryCfg.theme, s: galleryCfg.spot, w: galleryCfg.warm ? 1 : 0, l: galleryCfg.slots };
    var json = JSON.stringify(payload);
    var b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return location.origin + location.pathname + '#v16-gallery=' + b64;
  }

  function decodeGalleryShareHash(hashStr) {
    var m = String(hashStr || '').match(/v16-gallery=([A-Za-z0-9_-]+)/);
    if (!m) return null;
    try {
      var b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
      var parsed = JSON.parse(decodeURIComponent(escape(atob(b64))));
      var validSet = new Set(DATA.artworks.map(function (a) { return a.id; }));
      if (!parsed || !Array.isArray(parsed.l) || !parsed.l.length) return null;
      var slots = parsed.l.filter(function (id) { return validSet.has(id); }).slice(0, 6);
      while (slots.length < 6) slots.push(defaultSlots[slots.length % defaultSlots.length]);
      return {
        theme: ['night', 'wood', 'neon'].indexOf(parsed.t) !== -1 ? parsed.t : 'night',
        spot: typeof parsed.s === 'number' ? Math.max(25, Math.min(100, parsed.s)) : 65,
        warm: parsed.w !== 0,
        slots: slots
      };
    } catch (e) {
      return null;
    }
  }

  function computeLuckProfile() {
    var st = getCoreState();
    var unlocked = new Set(st.unlocked || []);
    var counts = st.counts || {};
    var sp = 0, ssr = 0, sr = 0;
    DATA.artworks.forEach(function (a) {
      var c = counts[a.id] || (unlocked.has(a.id) ? 1 : 0);
      if (a.rarity === 'SP') sp += c;
      else if (a.rarity === 'SSR') ssr += c;
      else if (a.rarity === 'SR') sr += c;
    });
    var pulls = Math.max(0, Number(st.pulls || 0));
    var score = Math.min(999, Math.round(sp * 65 + ssr * 28 + sr * 8 + unlocked.size * 5 - Math.max(0, pulls - 60) * 0.5));
    if (score < 0) score = 0;
    return { sp: sp, ssr: ssr, sr: sr, unlocked: unlocked.size, pulls: pulls, score: score };
  }

  function encodeLuckPKCode() {
    var p = computeLuckProfile();
    var raw = [p.score, p.sp, p.ssr, p.unlocked, p.pulls].join('|');
    return 'ZE16PK:' + btoa(raw).replace(/=+$/, '');
  }

  function decodeLuckPKCode(code) {
    var s = String(code || '').trim();
    if (s.indexOf('ZE16PK:') !== 0) return null;
    try {
      var parts = atob(s.slice(7)).split('|').map(Number);
      if (parts.length !== 5 || parts.some(function (n) { return !Number.isFinite(n) || n < 0; })) return null;
      return { score: parts[0], sp: parts[1], ssr: parts[2], unlocked: parts[3], pulls: parts[4] };
    } catch (e) {
      return null;
    }
  }
  var arenaState = {
    mode: '1v1',
    teamA: ['gpt'],
    teamB: ['claude'],
    running: false,
    speed: 1,
    timer: null
  };

  function ensureDialog() {
    if (dialogEl) return dialogEl;
    dialogEl = document.createElement('dialog');
    dialogEl.className = 'v15-hub-dialog';
    dialogEl.id = 'v15-hub-dialog';
    dialogEl.innerHTML =
      '<div class="v15-hub-head">' +
        '<div class="v15-hub-brand">' +
          '<span class="v15-hub-badge">典藏</span>' +
          '<h2 class="v15-hub-title" id="v161-hub-title">' + t('title') + '</h2>' +
        '</div>' +
        '<div class="v15-hub-tabs" role="tablist">' +
          '<button type="button" class="v15-tab-btn" data-v15-tab="album">📖 典藏收藏册</button>' +
          '<button type="button" class="v15-tab-btn" data-v15-tab="gallery">🏛️ 个人虚拟画廊</button>' +
          '<button type="button" class="v15-tab-btn" data-v15-tab="arena">⚔️ AI 演武场</button>' +
          '<button type="button" class="v15-tab-btn" data-v15-tab="recap">' + t('tabRecap') + '</button>' +
          '<button type="button" class="v15-tab-btn" data-v15-tab="archive">' + t('tabArchive') + '</button>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:6px">' +
          '<button type="button" class="v161-lang-btn" id="v161-lang-toggle">' + t('nextBtn') + '</button>' +
          '<button type="button" class="v15-close-btn" aria-label="关闭馆藏">×</button>' +
        '</div>' +
      '</div>' +
      '<div class="v15-event-bar" id="v15-event-bar"></div>' +
      '<div class="v15-hub-body" id="v15-hub-body"></div>';

    document.body.appendChild(dialogEl);

    dialogEl.querySelector('.v15-close-btn').addEventListener('click', closeHub);
    dialogEl.addEventListener('click', function (e) {
      if (e.target === dialogEl) closeHub();
    });
    dialogEl.addEventListener('close', function () {
      stopArenaTimer();
    });
    function syncHubLangUI() {
      var titleEl = dialogEl.querySelector('#v161-hub-title');
      if (titleEl) titleEl.textContent = t('title');
      var map = { album: 'tabAlbum', gallery: 'tabGallery', arena: 'tabArena', recap: 'tabRecap', archive: 'tabArchive' };
      dialogEl.querySelectorAll('[data-v15-tab]').forEach(function (b) {
        var key = map[b.dataset.v15Tab];
        if (key) b.textContent = t(key);
      });
      var lbtn = dialogEl.querySelector('#v161-lang-toggle');
      if (lbtn) lbtn.textContent = t('nextBtn');
    }
    var langBtn = dialogEl.querySelector('#v161-lang-toggle');
    if (langBtn) {
      langBtn.addEventListener('click', function () {
        hubLang = hubLang === 'zh' ? 'en' : (hubLang === 'en' ? 'ja' : 'zh');
        try { localStorage.setItem('zezeze_hub_lang', hubLang); } catch (e) {}
        syncHubLangUI();
        applySiteNavLang();
        switchTab(activeTab);
      });
    }
    dialogEl.querySelectorAll('[data-v15-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.dataset.v15Tab);
      });
    });

    // 收藏册键盘翻页
    dialogEl.addEventListener('keydown', function (e) {
      if (activeTab !== 'album') return;
      if (e.key === 'ArrowLeft') {
        if (albumState.page > 0) { albumState.page--; renderAlbum(); }
      } else if (e.key === 'ArrowRight') {
        var list = getAlbumList();
        var perPage = window.innerWidth <= 860 ? 2 : 4;
        var maxP = Math.max(0, Math.ceil(list.length / perPage) - 1);
        if (albumState.page < maxP) { albumState.page++; renderAlbum(); }
      }
    });

    return dialogEl;
  }

  function openHub(tab) {
    ensureDialog();
    activeTab = tab || activeTab || 'album';
    if (!dialogEl.open) dialogEl.showModal();
    renderEventBar();
    switchTab(activeTab);
  }

  function closeHub() {
    stopArenaTimer();
    if (dialogEl && dialogEl.open) dialogEl.close();
  }

  function renderEventBar() {
    if (!dialogEl) return;
    var bar = dialogEl.querySelector('#v15-event-bar');
    if (!bar) return;
    var doneCount = ['album', 'gallery', 'arena', 'poster'].filter(function (k) { return eventState[k]; }).length;
    bar.innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><strong>✦ 星轨织梦季 · 馆藏任务</strong>（' + doneCount + '/4）<span class="v161-season-pill" title="' + esc(getSeasonalMood().note) + '">' + getSeasonalMood().icon + ' ' + esc(getSeasonalMood().label) + '</span>' +
        (doneCount === 4 ? ' <span style="color:#34d399;font-weight:700">· 已获得「星穹策展人」</span>' : '') +
      '</div>' +
      '<div class="v15-event-tasks">' +
        '<span class="v15-ev-pill' + (eventState.album ? ' done' : '') + '">' + (eventState.album ? '✓ ' : '') + '翻阅收藏册</span>' +
        '<span class="v15-ev-pill' + (eventState.gallery ? ' done' : '') + '">' + (eventState.gallery ? '✓ ' : '') + '参观虚拟画廊</span>' +
        '<span class="v15-ev-pill' + (eventState.arena ? ' done' : '') + '">' + (eventState.arena ? '✓ ' : '') + '演武场对战</span>' +
        '<span class="v15-ev-pill' + (eventState.poster ? ' done' : '') + '">' + (eventState.poster ? '✓ ' : '') + '生成总结海报</span>' +
      '</div>';
  }

  function switchTab(tab) {
    stopArenaTimer();
    activeTab = tab;
    dialogEl.querySelectorAll('[data-v15-tab]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.v15Tab === tab);
    });
    if (tab === 'album') {
      markEventDone('album');
      renderAlbum();
    } else if (tab === 'gallery') {
      markEventDone('gallery');
      renderVirtualGallery();
    } else if (tab === 'arena') {
      renderArena();
    } else if (tab === 'recap') {
      renderRecap();
    } else if (tab === 'archive') {
      renderMaterialArchive();
    }
  }

  /* ==================== V16.1 材质标本库 & 创作者版本博物馆 ==================== */
  function renderMaterialArchive() {
    unlockClue('archive');
    var body = dialogEl.querySelector('#v15-hub-body');
    var season = getSeasonalMood();
    body.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">' +
        '<div><h3 style="margin:0">🧪 跨媒介材质标本库</h3><small style="opacity:.78">点击任意标本卡直接查看高清细节与纤维/像素肌理</small></div>' +
        '<span class="v161-season-pill">' + season.icon + ' ' + esc(season.label) + ' · ' + esc(season.note) + '</span>' +
      '</div>' +
      '<div class="v161-specimen-grid">' +
        MATERIAL_SPECIMENS.map(function (sp) {
          var art = DATA.artworks.find(function (a) { return a.id === sp.id; });
          if (!art) return '';
          return '<div class="v161-specimen-card" data-spec-id="' + esc(art.id) + '">' +
            '<img src="' + imgBase + esc(art.file) + '" alt="' + esc(art.title) + '" loading="lazy">' +
            '<div class="v161-specimen-body">' +
              '<strong>' + esc(sp.mat) + ' · ' + esc(art.title) + '</strong>' +
              '<div style="opacity:.8;margin-top:4px">' + esc(sp.desc) + '</div>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>' +
      '<h3 style="margin:18px 0 10px">🗓️ 2026 年度版本博物馆</h3>' +
      '<div class="v161-timeline">' +
        VERSION_MUSEUM.map(function (v) {
          return '<div class="v161-tl-item"><span class="v161-tl-ver">' + esc(v.ver) + '</span><strong>' + esc(v.title) + '</strong><div style="opacity:.82;margin-top:3px">' + esc(v.desc) + '</div></div>';
        }).join('') +
      '</div>' +
      (function () {
        var cnt = ['brand', 'archive', 'specimen'].filter(function (k) { return clueState[k]; }).length;
        return '<div class="v162-clue-box">' +
          '<strong>🗝️ 夜航解谜档案（线索进度：' + cnt + '/3）</strong>' +
          '<div class="v162-clue-pills">' +
            '<span class="v15-ev-pill' + (clueState.brand ? ' done' : '') + '">' + (clueState.brand ? '✓ ' : '? ') + '轻点左上角星月头像 3 次</span>' +
            '<span class="v15-ev-pill' + (clueState.archive ? ' done' : '') + '">' + (clueState.archive ? '✓ ' : '? ') + '踏入材质 & 年鉴档案室</span>' +
            '<span class="v15-ev-pill' + (clueState.specimen ? ' done' : '') + '">' + (clueState.specimen ? '✓ ' : '? ') + '放大查看任意材质标本</span>' +
          '</div>' +
          (cnt === 3 ? '<div class="v162-clue-secret"><strong>✦ 机密手记已解密：</strong>能一路找到这里的人，一定是认真逛过每一面墙的细节控。不管以后 AI 圈怎么卷，谢谢你陪夜航画廊把这一刻的好玩留下来。</div>' : '') +
        '</div>';
      })() +
      (function () {
        var gc = (DATA.siteConfig && Array.isArray(DATA.siteConfig.guestCollaborators)) ? DATA.siteConfig.guestCollaborators : [];
        var sp = (DATA.siteConfig && Array.isArray(DATA.siteConfig.supporters)) ? DATA.siteConfig.supporters : [];
        var html = '';
        if (gc.length) {
          html += '<h3 style="margin:18px 0 6px">🤝 联名客串展区</h3><div class="v162-collab-grid">' +
            gc.map(function (item) {
              return '<div class="v162-collab-card"><a href="' + esc(item.url || '#') + '" target="_blank" rel="noopener">' + esc(item.name) + '</a> · ' + esc(item.workTitle || '') + '<div style="opacity:.8;margin-top:4px">' + esc(item.note || '') + '</div></div>';
            }).join('') + '</div>';
        }
        if (sp.length) {
          html += '<h3 style="margin:18px 0 6px">☕ 特邀星轨燃料致谢</h3><div class="v162-clue-pills">' +
            sp.map(function (s) { return '<span class="v161-taste-tag">' + esc(s.name) + (s.tag ? ' · ' + esc(s.tag) : '') + '</span>'; }).join('') + '</div>';
        }
        return html;
      })();

    body.querySelectorAll('[data-spec-id]').forEach(function (card) {
      card.addEventListener('click', function () {
        unlockClue('specimen');
        closeHub();
        if (window.ZEZEZE_CARD_CONTROLLER) window.ZEZEZE_CARD_CONTROLLER.openLightbox(card.dataset.specId);
      });
    });
  }

  /* ==================== 1. 典藏翻页收藏册 ==================== */
  function getAlbumList() {
    var st = getCoreState();
    var unlockedSet = new Set(st.unlocked || []);
    return DATA.artworks.filter(function (a) {
      if (albumState.filter === 'all') return true;
      if (albumState.filter === 'unlocked') return unlockedSet.has(a.id);
      return a.rarity === albumState.filter;
    });
  }

  function renderAlbum() {
    var body = dialogEl.querySelector('#v15-hub-body');
    var st = getCoreState();
    var unlockedSet = new Set(st.unlocked || []);
    var counts = st.counts || {};
    var free = isFreeBrowse();
    var list = getAlbumList();
    var perPage = window.innerWidth <= 860 ? 2 : 4;
    var totalPages = Math.max(1, Math.ceil(list.length / perPage));
    if (albumState.page >= totalPages) albumState.page = totalPages - 1;
    var slice = list.slice(albumState.page * perPage, (albumState.page + 1) * perPage);
    var leftItems = slice.slice(0, Math.ceil(slice.length / 2));
    var rightItems = slice.slice(Math.ceil(slice.length / 2));

    function renderSlot(art) {
      var isUnlocked = free || unlockedSet.has(art.id);
      var cnt = counts[art.id] || (unlockedSet.has(art.id) ? 1 : 0);
      var cLabel = cnt >= 6 ? '✦ MAX' : (cnt > 1 ? 'C' + (cnt - 1) : (unlockedSet.has(art.id) ? '已收录' : '未解锁'));
      return (
        '<div class="v15-album-slot' + (isUnlocked ? '' : ' locked') + '" data-rarity="' + esc(art.rarity) + '" data-album-id="' + esc(art.id) + '" tabindex="0" role="button">' +
          '<div class="v15-album-img-wrap">' +
            '<img src="' + imgBase + esc(art.file) + '" alt="' + esc(art.title) + '" loading="lazy">' +
            (isUnlocked ? '' : '<div class="v15-album-lock-tag"><span>🔒 尚未祈愿解锁</span><small>切换自由赏画可直接预览</small></div>') +
          '</div>' +
          '<div class="v15-album-meta">' +
            '<div class="v15-album-meta-top">' +
              '<span>' + esc(art.rarity) + ' · ' + esc(art.title) + '</span>' +
              '<small style="opacity:.75">' + esc(cLabel) + '</small>' +
            '</div>' +
            '<div class="v15-album-note">' + esc(isUnlocked ? (art.note || art.desc) : '抽中该画作后解锁画师手记与高光档案。') + '</div>' +
          '</div>' +
        '</div>'
      );
    }

    var filters = [
      ['all', '全部 (' + DATA.artworks.length + ')'],
      ['unlocked', '已收藏 (' + unlockedSet.size + ')'],
      ['SP', 'SP 炫彩'],
      ['SSR', 'SSR 鎏金'],
      ['SR', 'SR 紫晶'],
      ['R', 'R 湛蓝']
    ];

    body.innerHTML =
      '<div class="v15-toolbar">' +
        '<div class="v15-toolbar-group">' +
          filters.map(function (f) {
            return '<button type="button" class="v15-btn' + (albumState.filter === f[0] ? ' active' : '') + '" data-album-filter="' + f[0] + '">' + f[1] + '</button>';
          }).join('') +
        '</div>' +
        '<div style="font-size:.8rem;opacity:.78">支持键盘 ← / → 翻页 · 点击画作开高清灯箱</div>' +
      '</div>' +
      '<div class="v162-theme-strip">' +
        THEME_ALBUMS.map(function (ta) {
          var got = ta.ids.filter(function (id) { return unlockedSet.has(id); }).length;
          var pct = Math.round((got / ta.ids.length) * 100);
          return '<div class="v162-theme-card">' +
            '<div class="v162-theme-top"><span>' + esc(ta.name) + '</span><span>' + got + ' / ' + ta.ids.length + '</span></div>' +
            '<div class="v162-theme-bar"><div class="v162-theme-fill" style="width:' + pct + '%"></div></div>' +
          '</div>';
        }).join('') +
      '</div>' +
      (list.length ? (
        '<div class="v15-album-book">' +
          '<div class="v15-album-page">' + leftItems.map(renderSlot).join('') + '</div>' +
          '<div class="v15-album-page">' + rightItems.map(renderSlot).join('') + '</div>' +
        '</div>'
      ) : '<p style="text-align:center;padding:40px 0;opacity:.7">当前筛选下还没有已收藏画作，快去抽一发十连吧 ✦</p>') +
      '<div class="v15-album-pager">' +
        '<button type="button" class="v15-btn" id="v15-alb-prev"' + (albumState.page <= 0 ? ' disabled' : '') + '>← 上一页</button>' +
        '<span>第 <strong>' + (albumState.page + 1) + '</strong> / ' + totalPages + ' 页</span>' +
        '<button type="button" class="v15-btn" id="v15-alb-next"' + (albumState.page >= totalPages - 1 ? ' disabled' : '') + '>下一页 →</button>' +
      '</div>';

    body.querySelectorAll('[data-album-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        albumState.filter = btn.dataset.albumFilter;
        albumState.page = 0;
        renderAlbum();
      });
    });
    body.querySelector('#v15-alb-prev').addEventListener('click', function () {
      if (albumState.page > 0) { albumState.page--; renderAlbum(); }
    });
    body.querySelector('#v15-alb-next').addEventListener('click', function () {
      if (albumState.page < totalPages - 1) { albumState.page++; renderAlbum(); }
    });
    body.querySelectorAll('[data-album-id]').forEach(function (slot) {
      function openCard() {
        var id = slot.dataset.albumId;
        if (slot.classList.contains('locked')) {
          toast('🔒 尚未解锁', '去祈愿大厅抽卡，或开启「自由赏画」模式即可预览');
          return;
        }
        closeHub();
        if (window.ZEZEZE_CARD_CONTROLLER) window.ZEZEZE_CARD_CONTROLLER.openLightbox(id);
      }
      slot.addEventListener('click', openCard);
      slot.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCard(); }
      });
    });
  }

  /* ==================== 2. 个人虚拟画廊 ==================== */
  function renderVirtualGallery() {
    var body = dialogEl.querySelector('#v15-hub-body');
    var activeG = guestGalleryCfg || galleryCfg;
    var isGuestView = !!guestGalleryCfg;
    var st = getCoreState();
    var unlockedSet = new Set(st.unlocked || []);
    var free = isFreeBrowse();
    var availableArts = (free || unlockedSet.size === 0)
      ? DATA.artworks
      : DATA.artworks.filter(function (a) { return unlockedSet.has(a.id); });

    function getArt(id) {
      return DATA.artworks.find(function (a) { return a.id === id; }) || DATA.artworks[0];
    }

    var themes = [
      ['night', '🌌 夜航星空馆'],
      ['wood', '🪵 暖木白昼馆'],
      ['neon', '⚡ 赛博霓虹暗房']
    ];

    var spotRGB = activeG.warm ? '253, 224, 71' : '125, 211, 252';
    var spotOp = (activeG.spot / 100 * 0.75).toFixed(2);

    body.innerHTML =
      '<div class="v15-toolbar">' +
        '<div class="v15-toolbar-group">' +
          themes.map(function (t) {
            return '<button type="button" class="v15-btn' + (activeG.theme === t[0] ? ' active' : '') + '" data-gtheme="' + t[0] + '">' + t[1] + '</button>';
          }).join('') +
        '</div>' +
        '<div class="v15-toolbar-group">' +
          '<label style="font-size:.8rem;display:inline-flex;align-items:center;gap:6px">💡 聚光 <input type="range" id="v15-spot-range" min="25" max="100" value="' + activeG.spot + '"></label>' +
          '<button type="button" class="v15-btn" id="v15-spot-temp">' + (activeG.warm ? '☀️ 暖光' : '❄️ 冷光') + '</button>' +
          '<button type="button" class="v15-btn" id="v16-share-gallery">🔗 分享串门链接</button>' +
          (isGuestView ? '' : '<button type="button" class="v15-btn' + (galleryCurateSlot >= 0 ? ' primary' : '') + '" id="v15-curate-toggle">' + (galleryCurateSlot >= 0 ? '✓ 完成换画' : '🖼️ 更换挂画') + '</button>') +
        '</div>' +
      '</div>' +
      (isGuestView ? '<div class="v16-guest-banner"><div>✨ 你正在串门参观好友布置的专属画廊（不会覆盖你的原布置）</div><div style="display:flex;gap:8px"><button type="button" class="v15-btn primary" id="v16-adopt-guest">套用到我的画廊</button><button type="button" class="v15-btn" id="v16-exit-guest">返回我的画廊</button></div></div>' : '') +
      (function () {
        var syns = getActiveSynergies(activeG.slots);
        if (!syns.length) return '';
        return '<div class="v161-synergy-strip">' + syns.map(function (sy) {
          return '<div class="v161-synergy-card"><strong>' + esc(sy.badge) + '</strong><span>' + esc(sy.text) + '</span></div>';
        }).join('') + '</div>';
      })() +
      '<div class="v15-gallery-stage theme-' + activeG.theme + '" id="v15-gallery-stage" style="--spot-opacity:' + spotOp + ';--spot-color:' + spotRGB + '">' +
        '<div class="v15-gallery-wall">' +
          activeG.slots.map(function (id, idx) {
            var art = getArt(id);
            var activeSlot = galleryCurateSlot === idx;
            return (
              '<div class="v15-frame-unit">' +
                '<div class="v15-painting-frame" data-slot-idx="' + idx + '" data-art-id="' + esc(art.id) + '" style="' + (activeSlot ? 'outline:3px solid #fbbf24;outline-offset:4px;' : '') + '">' +
                  '<div class="v15-painting-mat">' +
                    '<img src="' + imgBase + esc(art.file) + '" alt="' + esc(art.title) + '" loading="lazy">' +
                  '</div>' +
                '</div>' +
                '<div class="v15-plaque"><strong>' + esc(art.title) + '</strong> · ' + esc(art.rarity) + (galleryCurateSlot >= 0 ? ' · 点画框替换' : '') + '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</div>' +
      (galleryCurateSlot >= 0 ? (
        '<div class="v15-picker-drawer">' +
          '<div style="display:flex;justify-content:space-between;align-items:center">' +
            '<strong>正在为第 ' + (galleryCurateSlot + 1) + ' 号展位挑选挂画</strong>' +
            '<small style="opacity:.75">' + (unlockedSet.size ? '可选范围：' + availableArts.length + ' 幅作品' : '尚未抽卡，默认开放全部 35 幅试挂') + '</small>' +
          '</div>' +
          '<div class="v15-picker-grid">' +
            availableArts.map(function (a) {
              var isSel = galleryCfg.slots[galleryCurateSlot] === a.id;
              return '<button type="button" class="v15-pick-item' + (isSel ? ' selected' : '') + '" data-pick-art="' + esc(a.id) + '"><img src="' + imgBase + esc(a.file) + '" alt="" loading="lazy"><span>' + esc(a.title) + '</span></button>';
            }).join('') +
          '</div>' +
        '</div>'
      ) : '<p style="font-size:.8rem;opacity:.72;margin:12px 0 0;text-align:center">点击任意画框即可走近细看高清原图；点击上方「🖼️ 更换挂画」可自由策展你的 6 幅专属墙面。</p>');

    body.querySelectorAll('[data-gtheme]').forEach(function (b) {
      b.addEventListener('click', function () {
        galleryCfg.theme = b.dataset.gtheme;
        saveGalleryCfg();
        renderVirtualGallery();
      });
    });
    body.querySelector('#v15-spot-range').addEventListener('input', function (e) {
      galleryCfg.spot = Number(e.target.value);
      saveGalleryCfg();
      var stg = body.querySelector('#v15-gallery-stage');
      if (stg) stg.style.setProperty('--spot-opacity', (galleryCfg.spot / 100 * 0.75).toFixed(2));
    });
    body.querySelector('#v15-spot-temp').addEventListener('click', function () {
      galleryCfg.warm = !galleryCfg.warm;
      saveGalleryCfg();
      renderVirtualGallery();
    });
    var curateBtn = body.querySelector('#v15-curate-toggle');
    if (curateBtn) {
      curateBtn.addEventListener('click', function () {
        galleryCurateSlot = galleryCurateSlot >= 0 ? -1 : 0;
        renderVirtualGallery();
      });
    }
    var shareGBtn = body.querySelector('#v16-share-gallery');
    if (shareGBtn) {
      shareGBtn.addEventListener('click', function () {
        var url = encodeGalleryShareHash();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            toast('🔗 串门展厅链接已复制', '发给朋友点开即可直接逛你的专属画廊');
          }).catch(function () {
            window.prompt('复制下方串门链接发给朋友：', url);
          });
        } else {
          window.prompt('复制下方串门链接发给朋友：', url);
        }
      });
    }
    var adoptBtn = body.querySelector('#v16-adopt-guest');
    if (adoptBtn) {
      adoptBtn.addEventListener('click', function () {
        if (!guestGalleryCfg) return;
        galleryCfg = JSON.parse(JSON.stringify(guestGalleryCfg));
        saveGalleryCfg();
        guestGalleryCfg = null;
        toast('✓ 已套用好友展厅布置', '已保存为你的专属虚拟画廊');
        renderVirtualGallery();
      });
    }
    var exitGuestBtn = body.querySelector('#v16-exit-guest');
    if (exitGuestBtn) {
      exitGuestBtn.addEventListener('click', function () {
        guestGalleryCfg = null;
        renderVirtualGallery();
      });
    }
    body.querySelectorAll('[data-slot-idx]').forEach(function (el) {
      el.addEventListener('click', function () {
        var idx = Number(el.dataset.slotIdx);
        if (galleryCurateSlot >= 0) {
          galleryCurateSlot = idx;
          renderVirtualGallery();
        } else {
          closeHub();
          if (window.ZEZEZE_CARD_CONTROLLER) window.ZEZEZE_CARD_CONTROLLER.openLightbox(el.dataset.artId);
        }
      });
    });
    body.querySelectorAll('[data-pick-art]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (galleryCurateSlot < 0) return;
        galleryCfg.slots[galleryCurateSlot] = btn.dataset.pickArt;
        saveGalleryCfg();
        toast('🖼️ 展位 #' + (galleryCurateSlot + 1) + ' 已更换', '专属虚拟画廊配置已保存');
        renderVirtualGallery();
      });
    });
  }

  /* ==================== 3. AI 角色轻量化演武场 ==================== */
  function stopArenaTimer() {
    if (arenaState.timer) {
      clearInterval(arenaState.timer);
      arenaState.timer = null;
    }
    arenaState.running = false;
  }

  function findFighter(id) {
    return AI_FIGHTERS.find(function (f) { return f.id === id; }) || AI_FIGHTERS[0];
  }

  function renderArena() {
    var body = dialogEl.querySelector('#v15-hub-body');
    var maxPerTeam = arenaState.mode === '3v3' ? 3 : 1;
    if (arenaState.teamA.length > maxPerTeam) arenaState.teamA = arenaState.teamA.slice(0, maxPerTeam);
    if (arenaState.teamB.length > maxPerTeam) arenaState.teamB = arenaState.teamB.slice(0, maxPerTeam);
    while (arenaState.teamA.length < maxPerTeam) {
      var candA = AI_FIGHTERS.find(function (f) { return arenaState.teamA.indexOf(f.id) === -1 && arenaState.teamB.indexOf(f.id) === -1; });
      if (candA) arenaState.teamA.push(candA.id); else break;
    }
    while (arenaState.teamB.length < maxPerTeam) {
      var candB = AI_FIGHTERS.find(function (f) { return arenaState.teamA.indexOf(f.id) === -1 && arenaState.teamB.indexOf(f.id) === -1; });
      if (candB) arenaState.teamB.push(candB.id); else break;
    }

    function fighterCard(id, side) {
      var f = findFighter(id);
      return (
        '<div class="v15-fighter" data-side="' + side + '" data-fid="' + esc(f.id) + '">' +
          '<img src="' + aiBase + esc(f.file) + '" alt="' + esc(f.name) + '">' +
          '<div class="v15-fighter-info">' +
            '<div class="v15-fighter-name"><span>' + esc(f.name) + '</span><span class="v15-hp-text">' + f.hp + '/' + f.hp + '</span></div>' +
            '<div class="v15-hp-track"><div class="v15-hp-fill" style="width:100%"></div></div>' +
          '</div>' +
        '</div>'
      );
    }

    body.innerHTML =
      '<div class="v15-toolbar">' +
        '<div class="v15-toolbar-group">' +
          '<button type="button" class="v15-btn' + (arenaState.mode === '1v1' ? ' active' : '') + '" data-amode="1v1">1v1 宿命单挑</button>' +
          '<button type="button" class="v15-btn' + (arenaState.mode === '3v3' ? ' active' : '') + '" data-amode="3v3">3v3 小队乱斗</button>' +
          '<button type="button" class="v15-btn" data-apreset="classic">🔥 GPT vs Claude</button>' +
          '<button type="button" class="v15-btn" data-apreset="open">🐋 开源 vs 闭源三巨头</button>' +
          '<button type="button" class="v15-btn" data-apreset="random">🎲 随机乱斗</button>' +
        '</div>' +
        '<div class="v15-toolbar-group">' +
          '<button type="button" class="v15-btn" id="v15-arena-speed">倍速：' + arenaState.speed + 'x</button>' +
          '<button type="button" class="v15-btn primary" id="v15-arena-start">⚔️ 开始对战</button>' +
        '</div>' +
      '</div>' +
      '<div class="v15-arena-wrap">' +
        '<div class="v15-arena-stage">' +
          '<div style="font-size:.78rem;opacity:.78">点选下方角色可轮换蓝方/红方阵容：</div>' +
          '<div class="v15-roster-bar">' +
            AI_FIGHTERS.map(function (f) {
              var cls = arenaState.teamA.indexOf(f.id) !== -1 ? ' in-a' : (arenaState.teamB.indexOf(f.id) !== -1 ? ' in-b' : '');
              return '<button type="button" class="v15-roster-chip' + cls + '" data-pick-fighter="' + esc(f.id) + '"><img src="' + aiBase + esc(f.file) + '" alt="">' + esc(f.name.split(' ')[0]) + '</button>';
            }).join('') +
          '</div>' +
          '<div class="v15-arena-teams">' +
            '<div class="v15-team-col" id="v15-team-a">' + arenaState.teamA.map(function (id) { return fighterCard(id, 'a'); }).join('') + '</div>' +
            '<div class="v15-vs-badge">VS</div>' +
            '<div class="v15-team-col" id="v15-team-b">' + arenaState.teamB.map(function (id) { return fighterCard(id, 'b'); }).join('') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v15-battle-log" id="v15-battle-log">' +
          '<div class="v15-log-entry">✦ 演武场已就绪！选好阵容后点击「⚔️ 开始对战」，看看谁才是今晚的 AI 圈版本答案。</div>' +
        '</div>' +
      '</div>';

    body.querySelectorAll('[data-amode]').forEach(function (b) {
      b.addEventListener('click', function () {
        stopArenaTimer();
        arenaState.mode = b.dataset.amode;
        renderArena();
      });
    });
    body.querySelectorAll('[data-apreset]').forEach(function (b) {
      b.addEventListener('click', function () {
        stopArenaTimer();
        var p = b.dataset.apreset;
        if (p === 'classic') {
          arenaState.mode = '1v1';
          arenaState.teamA = ['gpt'];
          arenaState.teamB = ['claude'];
        } else if (p === 'open') {
          arenaState.mode = '3v3';
          arenaState.teamA = ['deepseek', 'qwen', 'glm'];
          arenaState.teamB = ['gpt', 'claude', 'gemini'];
        } else {
          var pool = AI_FIGHTERS.map(function (f) { return f.id; }).sort(function () { return Math.random() - 0.5; });
          var n = arenaState.mode === '3v3' ? 3 : 1;
          arenaState.teamA = pool.slice(0, n);
          arenaState.teamB = pool.slice(n, n * 2);
        }
        renderArena();
      });
    });
    body.querySelectorAll('[data-pick-fighter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (arenaState.running) return;
        var id = btn.dataset.pickFighter;
        if (arenaState.teamA.indexOf(id) !== -1 || arenaState.teamB.indexOf(id) !== -1) return;
        if (Math.random() < 0.5) {
          arenaState.teamA.shift();
          arenaState.teamA.push(id);
        } else {
          arenaState.teamB.shift();
          arenaState.teamB.push(id);
        }
        renderArena();
      });
    });
    body.querySelector('#v15-arena-speed').addEventListener('click', function () {
      arenaState.speed = arenaState.speed === 1 ? 2 : 1;
      body.querySelector('#v15-arena-speed').textContent = '倍速：' + arenaState.speed + 'x';
    });
    body.querySelector('#v15-arena-start').addEventListener('click', startArenaBattle);
  }

  function startArenaBattle() {
    stopArenaTimer();
    var body = dialogEl.querySelector('#v15-hub-body');
    var logEl = body.querySelector('#v15-battle-log');
    logEl.innerHTML = '';

    var unitsA = arenaState.teamA.map(function (id) {
      var base = findFighter(id);
      return Object.assign({}, base, { side: 'a', curHp: base.hp });
    });
    var unitsB = arenaState.teamB.map(function (id) {
      var base = findFighter(id);
      return Object.assign({}, base, { side: 'b', curHp: base.hp });
    });

    function appendLog(html, cls) {
      var div = document.createElement('div');
      div.className = 'v15-log-entry' + (cls ? ' ' + cls : '');
      div.innerHTML = html;
      logEl.appendChild(div);
      logEl.scrollTop = logEl.scrollHeight;
    }

    function syncUnitUI(u, animCls) {
      var el = body.querySelector('.v15-fighter[data-side="' + u.side + '"][data-fid="' + u.id + '"]');
      if (!el) return;
      el.classList.toggle('ko', u.curHp <= 0);
      var pct = Math.max(0, Math.round((u.curHp / u.hp) * 100));
      var fill = el.querySelector('.v15-hp-fill');
      var txt = el.querySelector('.v15-hp-text');
      if (fill) {
        fill.style.width = pct + '%';
        fill.classList.toggle('low', pct <= 30);
      }
      if (txt) txt.textContent = Math.max(0, u.curHp) + '/' + u.hp;
      if (animCls) {
        el.classList.remove('hit', 'atk');
        void el.offsetWidth;
        el.classList.add(animCls);
        setTimeout(function () { el.classList.remove(animCls); }, 360);
      }
    }

    unitsA.concat(unitsB).forEach(function (u) { syncUnitUI(u); });
    arenaState.running = true;
    var round = 0;
    appendLog('⚔️ 对战开始！<strong>蓝方</strong> vs <strong>红方</strong> 正式交锋！');

    arenaState.timer = setInterval(function () {
      var aliveA = unitsA.filter(function (u) { return u.curHp > 0; });
      var aliveB = unitsB.filter(function (u) { return u.curHp > 0; });
      if (!aliveA.length || !aliveB.length) {
        stopArenaTimer();
        var winText = aliveA.length ? '🏆 蓝方获胜！' : '🏆 红方获胜！';
          if (window.ZEZEZE_ECONOMY) window.ZEZEZE_ECONOMY.addTickets(4, '完成 AI 角色演武场对战', true);
        appendLog(winText + ' 经过 ' + round + ' 回合激战分出胜负。', 'win');
        markEventDone('arena');
        return;
      }

      round++;
      var order = aliveA.concat(aliveB).sort(function (x, y) { return (y.spd + Math.random() * 6) - (x.spd + Math.random() * 6); });
      var actor = order[0];
      var enemies = (actor.side === 'a' ? aliveB : aliveA);
      var target = enemies[Math.floor(Math.random() * enemies.length)];
      var skill = actor.skills[Math.floor(Math.random() * actor.skills.length)];

      syncUnitUI(actor, 'atk');
      if (skill.heal && actor.curHp < actor.hp * 0.85) {
        var healVal = Math.min(actor.hp - actor.curHp, skill.heal + Math.floor(Math.random() * 8));
        actor.curHp += healVal;
        syncUnitUI(actor);
        appendLog('R' + round + ' · <strong>' + esc(actor.name) + '</strong> 发动【' + esc(skill.name) + '】，回复 <span style="color:#34d399">+' + healVal + ' HP</span>（' + esc(skill.desc) + '）');
      } else {
        var isCrit = Math.random() < actor.crit;
        var dmg = Math.round(actor.atk * (skill.mult || 1.2) * (0.9 + Math.random() * 0.22) * (isCrit ? 1.45 : 1));
        target.curHp = Math.max(0, target.curHp - dmg);
        syncUnitUI(target, 'hit');
        appendLog(
          'R' + round + ' · <strong>' + esc(actor.name) + '</strong> 使出【' + esc(skill.name) + '】击中 <strong>' + esc(target.name) + '</strong>，造成 <span style="color:#f43f5e">-' + dmg + '</span> 伤害' + (isCrit ? ' <strong>⚡暴击！</strong>' : '') + (target.curHp === 0 ? ' 💥 退场！' : ''),
          isCrit ? 'crit' : ''
        );
      }
    }, Math.round(820 / arenaState.speed));
  }

  /* ==================== 4. 月度收藏总结海报 & Schema v15 存档中心 ==================== */
  function getCollectorTitle(pct) {
    if (pct >= 100) return '星穹全图鉴大收藏家';
    if (pct >= 75) return '夜航典藏策展人';
    if (pct >= 40) return '星轨赏画旅人';
    return '初航见习收藏家';
  }

  function renderRecap() {
    var body = dialogEl.querySelector('#v15-hub-body');
    var st = getCoreState();
    var unlockedSet = new Set(st.unlocked || []);
    var total = DATA.artworks.length;
    var pct = Math.round((unlockedSet.size / Math.max(1, total)) * 100);
    var rarityKeys = ['SP', 'SSR', 'SR', 'R'];
    var colors = { SP: 'linear-gradient(90deg,#f472b6,#fbbf24,#38bdf8)', SSR: '#fbbf24', SR: '#c084fc', R: '#60a5fa' };
    var showcase = getShowcaseIds().map(function (id) {
      return DATA.artworks.find(function (a) { return a.id === id; }) || DATA.artworks[0];
    });
    var nowMonth = new Date().toISOString().slice(0, 7);

    var rarityBars = rarityKeys.map(function (rk) {
      var allR = DATA.artworks.filter(function (a) { return a.rarity === rk; });
      var gotR = allR.filter(function (a) { return unlockedSet.has(a.id); });
      var w = Math.round((gotR.length / Math.max(1, allR.length)) * 100);
      return (
        '<div class="v15-bar-row">' +
          '<strong style="width:42px">' + rk + '</strong>' +
          '<div class="v15-bar-track"><div class="v15-bar-fill" style="width:' + w + '%;background:' + colors[rk] + '"></div></div>' +
          '<span style="width:52px;text-align:right">' + gotR.length + ' / ' + allR.length + '</span>' +
        '</div>'
      );
    }).join('');

    body.innerHTML =
      '<div class="v15-recap-grid">' +
        '<div class="v15-recap-card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
            '<div><small style="opacity:.7">' + nowMonth + ' · 月度夜航馆藏报告</small><h3 style="margin:2px 0 0">' + esc(getCollectorTitle(pct)) + '</h3></div>' +
            '<button type="button" class="v15-btn primary" id="v15-export-poster">📸 生成月度总结海报 PNG</button>' +
          '</div>' +
          '<div class="v15-kpi-row">' +
            '<div class="v15-kpi-box"><strong>' + unlockedSet.size + '/' + total + '</strong><span>图鉴收录</span></div>' +
            '<div class="v15-kpi-box"><strong>' + pct + '%</strong><span>完成进度</span></div>' +
            '<div class="v15-kpi-box"><strong>' + (st.pulls || 0) + '</strong><span>累计祈愿</span></div>' +
            '<div class="v15-kpi-box"><strong>' + Math.max(1, (DATA.gachaConfig.pityMax || 10) - (st.pity || 0)) + '</strong><span>距保底还差</span></div>' +
          '</div>' +
          rarityBars +
          '<div style="margin-top:14px;font-size:.82rem;opacity:.8">本命三卡展柜代表作：</div>' +
          '<div class="v15-showcase-mini">' +
            showcase.map(function (a) {
              return '<div><img src="' + imgBase + esc(a.file) + '" alt="' + esc(a.title) + '"><div style="font-size:.74rem;text-align:center;margin-top:4px">' + esc(a.title) + '</div></div>';
            }).join('') +
          '</div>' +
          (function () {
            var tp = computeTasteProfile();
            return '<div class="v161-taste-box">' +
              '<strong>🎨 夜航审美成分表：' + esc(tp.persona) + '</strong>' +
              '<div class="v161-taste-tags">' +
                '<span class="v161-taste-tag">展厅偏好：' + esc(tp.galleryMood) + '</span>' +
                '<span class="v161-taste-tag">光影：' + esc(tp.lightStyle) + '</span>' +
                tp.topCats.map(function (c) { return '<span class="v161-taste-tag">偏爱：' + esc(c) + '</span>'; }).join('') +
              '</div>' +
              '<button type="button" class="v15-btn primary" id="v161-export-taste">' + t('tasteBtn') + '</button>' +
            '</div>';
          })() +
        '</div>' +
        '<div class="v15-vault-card">' +
          '<h3 style="margin:0 0 6px">🗄️ 存档保险箱</h3>' +
          '<div class="v15-vault-note">' +
            '提示：当前站点为纯静态架构，抽卡图鉴、本命展柜与虚拟画廊配置均保存在浏览器本地 <code>localStorage</code>，并非云端同步。跨设备仅迁移图鉴可用短码（ZE1:），完整迁移全站 28 项记录与虚拟画廊请使用下方 JSON 备份。' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:10px">' +
            '<button type="button" class="v15-btn primary" id="v15-export-json">⬇ 导出完整 JSON 存档备份</button>' +
            '<label class="v15-btn" style="text-align:center;cursor:pointer">⬆ 导入 JSON 备份恢复存档<input type="file" id="v15-import-json" accept="application/json,.json" style="display:none"></label>' +
          '</div>' +
          '<div id="v15-vault-status" style="margin-top:12px;font-size:.8rem;opacity:.82"></div>' +
          '<div class="v16-pk-card">' +
            '<strong>⚔️ 群友欧气 PK 码（纯前端比欧气）</strong>' +
            '<div style="font-size:.78rem;opacity:.8;margin-top:4px">你的当前欧气指数：<strong>' + computeLuckProfile().score + '</strong> 分（复制战绩码发群里，或粘贴好友的 PK 码开战）</div>' +
            '<div class="v16-pk-row">' +
              '<button type="button" class="v15-btn primary" id="v16-copy-pk">📋 复制我的 PK 码</button>' +
              '<input type="text" class="v16-pk-input" id="v16-pk-input" placeholder="粘贴好友的 ZE16PK:... 战绩码">' +
              '<button type="button" class="v15-btn" id="v16-run-pk">开战</button>' +
              '<button type="button" class="v15-btn" id="v162-duo-card">📸 双人纪念卡</button>' +
            '</div>' +
            '<div id="v16-pk-result"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    body.querySelector('#v15-export-poster').addEventListener('click', exportMonthlyPosterPNG);
    var tasteBtn = body.querySelector('#v161-export-taste');
    if (tasteBtn) tasteBtn.addEventListener('click', exportTasteCardPNG);
    body.querySelector('#v15-export-json').addEventListener('click', function () {
      if (!window.ZEZEZE_CORE || !window.ZEZEZE_CORE.exportBackupJSON) return;
      var json = window.ZEZEZE_CORE.exportBackupJSON();
      var blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'zezeze-backup-v' + APP_VER + '-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
      toast('⬇ 存档备份已导出', '已保存为 JSON 文件，可随时导入恢复');
    });
    body.querySelector('#v15-import-json').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var statusEl = body.querySelector('#v15-vault-status');
        if (!window.confirm('确认导入该存档备份？\n导入将覆盖当前浏览器的图鉴收集、抽卡历史、成就与虚拟画廊配置（若文件校验失败会自动回滚，不会损坏现有数据）。')) {
          e.target.value = '';
          return;
        }
        try {
          var res = window.ZEZEZE_CORE.importBackupJSON(reader.result);
          if (statusEl) statusEl.textContent = '✓ 恢复成功：已加载 ' + res.unlockedCount + ' 张图鉴、' + res.pulls + ' 次祈愿及 ' + res.restoredKeys + ' 项全站数据（建议刷新页面同步全部模块状态）。';
          toast('✓ 完整存档已恢复', '共恢复 ' + res.restoredKeys + ' 项全站数据');
          renderRecap();
        } catch (err) {
          var msg = (err && err.name === 'QuotaExceededError') ? '浏览器存储空间不足，已自动回滚原存档' : (err && err.message ? err.message : '文件格式无效');
          if (statusEl) statusEl.textContent = '⚠️ 导入失败：' + msg;
          toast('⚠️ 存档导入失败', msg);
        } finally {
          e.target.value = '';
        }
      };
      reader.readAsText(file);
    });
    var copyPkBtn = body.querySelector('#v16-copy-pk');
    if (copyPkBtn) {
      copyPkBtn.addEventListener('click', function () {
        var code = encodeLuckPKCode();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(function () {
            toast('📋 欧气 PK 码已复制', code);
          }).catch(function () { window.prompt('复制你的欧气 PK 码：', code); });
        } else {
          window.prompt('复制你的欧气 PK 码：', code);
        }
      });
    }
    var runPkBtn = body.querySelector('#v16-run-pk');
    if (runPkBtn) {
      runPkBtn.addEventListener('click', function () {
        var inp = body.querySelector('#v16-pk-input');
        var out = body.querySelector('#v16-pk-result');
        var foe = decodeLuckPKCode(inp ? inp.value : '');
        if (!foe) {
          if (out) out.innerHTML = '<div class="v16-pk-result">⚠️ 无效的 PK 码，请确认以 <code>ZE16PK:</code> 开头。</div>';
          return;
        }
        var me = computeLuckProfile();
        var verdict = me.score > foe.score
          ? '🏆 你赢了！欧皇认证，建议去发个红包压压惊。'
          : (me.score < foe.score ? '🌧️ 好友更欧一点，快去抽一发十连翻盘！' : '🤝 势均力敌！你们俩今晚的星轨频率完全同步。');
        if (out) {
          out.innerHTML =
            '<div class="v16-pk-result">' +
              '<strong>' + verdict + '</strong><br>' +
              '你：<strong>' + me.score + ' 分</strong>（SP ' + me.sp + ' / SSR ' + me.ssr + ' / 图鉴 ' + me.unlocked + ' / ' + me.pulls + ' 抽）<br>' +
              '好友：<strong>' + foe.score + ' 分</strong>（SP ' + foe.sp + ' / SSR ' + foe.ssr + ' / 图鉴 ' + foe.unlocked + ' / ' + foe.pulls + ' 抽）' +
            '</div>';
        }
      });
    }
    var duoBtn = body.querySelector('#v162-duo-card');
    if (duoBtn) {
      duoBtn.addEventListener('click', function () {
        var inp = body.querySelector('#v16-pk-input');
        var foe = decodeLuckPKCode(inp ? inp.value : '') || { score: 188, sp: 1, ssr: 3, unlocked: 12, pulls: 30 };
        exportDuoKeepsakePNG(foe);
      });
    }
  }

  function exportDuoKeepsakePNG(foe) {
    var me = computeLuckProfile();
    var c = document.createElement('canvas');
    c.width = 960; c.height = 540;
    var g = c.getContext('2d');
    var bg = g.createLinearGradient(0, 0, 960, 540);
    bg.addColorStop(0, '#090d1a'); bg.addColorStop(0.5, '#1e1b4b'); bg.addColorStop(1, '#3b0764');
    g.fillStyle = bg; g.fillRect(0, 0, 960, 540);
    g.strokeStyle = 'rgba(251,191,36,0.5)'; g.lineWidth = 4; g.strokeRect(24, 24, 912, 492);
    g.fillStyle = '#fbbf24'; g.font = 'bold 26px sans-serif';
    g.fillText('ZEZEZE · 夜航双人欧气纪念卡', 60, 82);

    // Left card (Me)
    g.fillStyle = 'rgba(56,189,248,0.14)'; g.fillRect(60, 124, 370, 310);
    g.strokeStyle = '#38bdf8'; g.lineWidth = 2; g.strokeRect(60, 124, 370, 310);
    g.fillStyle = '#e0f2fe'; g.font = 'bold 30px sans-serif'; g.fillText('我方馆长', 90, 180);
    g.fillStyle = '#fbbf24'; g.font = 'bold 64px sans-serif'; g.fillText(String(me.score), 90, 268);
    g.fillStyle = '#cbd5e1'; g.font = '22px sans-serif';
    g.fillText('SP ' + me.sp + '  ·  SSR ' + me.ssr, 90, 330);
    g.fillText('图鉴 ' + me.unlocked + '  ·  ' + me.pulls + ' 抽', 90, 372);

    // VS badge
    g.fillStyle = '#fbbf24'; g.font = 'bold 48px sans-serif'; g.fillText('VS', 446, 294);

    // Right card (Friend)
    g.fillStyle = 'rgba(244,114,182,0.14)'; g.fillRect(530, 124, 370, 310);
    g.strokeStyle = '#f472b6'; g.lineWidth = 2; g.strokeRect(530, 124, 370, 310);
    g.fillStyle = '#fce7f3'; g.font = 'bold 30px sans-serif'; g.fillText('好友访客', 560, 180);
    g.fillStyle = '#fbbf24'; g.font = 'bold 64px sans-serif'; g.fillText(String(foe.score), 560, 268);
    g.fillStyle = '#cbd5e1'; g.font = '22px sans-serif';
    g.fillText('SP ' + foe.sp + '  ·  SSR ' + foe.ssr, 560, 330);
    g.fillText('图鉴 ' + foe.unlocked + '  ·  ' + foe.pulls + ' 抽', 560, 372);

    g.fillStyle = '#94a3b8'; g.font = '20px sans-serif';
    g.fillText('zezeze.bbroot.com · 粘贴好友 PK 码即可生成真实对战合影', 60, 480);
    try {
      var a = document.createElement('a');
      a.download = 'zezeze-duo-pk-v' + APP_VER + '.png';
      a.href = c.toDataURL('image/png');
      a.click();
      toast('📸 双人纪念卡已导出', '快发到群里晒一下欧气！');
    } catch (e) {
      toast('⚠️ 本地协议限制导出', '上线后即可一键生成纪念卡');
    }
  }

  function exportTasteCardPNG() {
    var tp = computeTasteProfile();
    var c = document.createElement('canvas');
    c.width = 900; c.height = 560;
    var g = c.getContext('2d');
    var bg = g.createLinearGradient(0, 0, 900, 560);
    bg.addColorStop(0, '#0b1020');
    bg.addColorStop(0.6, '#1e1b4b');
    bg.addColorStop(1, '#31123a');
    g.fillStyle = bg; g.fillRect(0, 0, 900, 560);
    g.strokeStyle = 'rgba(251,191,36,0.55)'; g.lineWidth = 4; g.strokeRect(24, 24, 852, 512);
    g.fillStyle = '#fbbf24'; g.font = 'bold 26px sans-serif';
    g.fillText('ZEZEZE · 夜航审美成分表', 60, 88);
    g.fillStyle = '#f8fafc'; g.font = 'bold 52px sans-serif';
    g.fillText(tp.persona, 60, 172);
    g.fillStyle = '#cbd5e1'; g.font = '26px sans-serif';
    g.fillText('展厅氛围：' + tp.galleryMood + '  ·  布光：' + tp.lightStyle, 60, 236);
    g.fillText('高频题材：' + (tp.topCats.join(' / ') || '全图鉴漫游'), 60, 286);
    g.fillText('参考样本：' + tp.sampleCount + ' 幅画作' + (tp.isPreview ? '（未抽卡预览）' : '（已收藏）'), 60, 336);
    g.fillStyle = '#94a3b8'; g.font = '22px sans-serif';
    g.fillText('zezeze.bbroot.com · 星穹馆藏宇宙', 60, 488);
    try {
      var a = document.createElement('a');
      a.download = 'zezeze-taste-card-v' + APP_VER + '.png';
      a.href = c.toDataURL('image/png');
      a.click();
      toast('🎨 审美成分表已导出', '已保存为高清 PNG');
    } catch (e) {
      toast('⚠️ 导出受本地协议限制', '上线后即可一键下载');
    }
  }

  function exportMonthlyPosterPNG() {
    var st = getCoreState();
    var unlockedSet = new Set(st.unlocked || []);
    var total = DATA.artworks.length;
    var pct = Math.round((unlockedSet.size / Math.max(1, total)) * 100);
    var showcase = getShowcaseIds().map(function (id) {
      return DATA.artworks.find(function (a) { return a.id === id; }) || DATA.artworks[0];
    });

    var W = 1080, H = 1520;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var g = c.getContext('2d');

    var bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#090d1a');
    bg.addColorStop(0.55, '#131b35');
    bg.addColorStop(1, '#1e1330');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Subtle border
    g.strokeStyle = 'rgba(251,191,36,0.45)';
    g.lineWidth = 4;
    g.strokeRect(36, 36, W - 72, H - 72);

    g.fillStyle = '#fbbf24';
    g.font = 'bold 28px sans-serif';
    g.fillText('ZEZEZE · 夜航祈愿画廊', 76, 112);

    g.fillStyle = '#f8fafc';
    g.font = 'bold 54px sans-serif';
    g.fillText(new Date().toISOString().slice(0, 7) + ' 馆藏月报', 76, 184);

    g.fillStyle = '#cbd5e1';
    g.font = '30px sans-serif';
    g.fillText('称号：' + getCollectorTitle(pct), 76, 238);

    // KPI boxes
    var kpis = [
      ['图鉴收录', unlockedSet.size + ' / ' + total],
      ['完成进度', pct + '%'],
      ['累计祈愿', String(st.pulls || 0) + ' 次']
    ];
    kpis.forEach(function (k, idx) {
      var x = 76 + idx * 316;
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.fillRect(x, 280, 290, 128);
      g.strokeStyle = 'rgba(148,163,184,0.28)';
      g.lineWidth = 2;
      g.strokeRect(x, 280, 290, 128);
      g.fillStyle = '#fbbf24';
      g.font = 'bold 44px sans-serif';
      g.fillText(k[1], x + 24, 348);
      g.fillStyle = '#94a3b8';
      g.font = '24px sans-serif';
      g.fillText(k[0], x + 24, 388);
    });

    // Rarity bars
    var rKeys = ['SP', 'SSR', 'SR', 'R'];
    var rCol = { SP: '#f472b6', SSR: '#fbbf24', SR: '#c084fc', R: '#60a5fa' };
    rKeys.forEach(function (rk, idx) {
      var y = 472 + idx * 62;
      var allR = DATA.artworks.filter(function (a) { return a.rarity === rk; });
      var gotR = allR.filter(function (a) { return unlockedSet.has(a.id); });
      g.fillStyle = '#f1f5f9';
      g.font = 'bold 26px sans-serif';
      g.fillText(rk, 76, y + 22);
      g.fillStyle = 'rgba(148,163,184,0.2)';
      g.fillRect(160, y, 720, 24);
      g.fillStyle = rCol[rk];
      g.fillRect(160, y, Math.round(720 * (gotR.length / Math.max(1, allR.length))), 24);
      g.fillStyle = '#cbd5e1';
      g.font = '24px sans-serif';
      g.fillText(gotR.length + '/' + allR.length, 906, y + 21);
    });

    g.fillStyle = '#f8fafc';
    g.font = 'bold 30px sans-serif';
    g.fillText('✦ 本命三卡展柜', 76, 772);

    // Load 3 showcase images and draw
    var loaded = 0;
    function finishPoster() {
      g.fillStyle = 'rgba(148,163,184,0.75)';
      g.font = '22px sans-serif';
      g.fillText('zezeze.bbroot.com · 星穹馆藏宇宙', 76, H - 72);
      try {
        var a = document.createElement('a');
        a.download = 'zezeze-monthly-recap-v' + APP_VER + '.png';
        a.href = c.toDataURL('image/png');
        a.click();
        markEventDone('poster');
        toast('📸 月度收藏总结海报已生成', '已保存高清 PNG');
      } catch (err) {
        toast('⚠️ 本地文件协议限制导出', '部署到网页服务后可一键导出高清海报');
      }
    }

    showcase.forEach(function (art, idx) {
      var im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = function () {
        var x = 76 + idx * 316, y = 805, w = 290, h = 420;
        var sc = Math.max(w / im.naturalWidth, h / im.naturalHeight);
        var sw = w / sc, sh = h / sc;
        var sx = (im.naturalWidth - sw) / 2, sy = (im.naturalHeight - sh) / 2;
        g.save();
        g.beginPath();
        g.rect(x, y, w, h);
        g.clip();
        g.drawImage(im, sx, sy, sw, sh, x, y, w, h);
        g.restore();
        g.strokeStyle = 'rgba(251,191,36,0.55)';
        g.lineWidth = 3;
        g.strokeRect(x, y, w, h);
        g.fillStyle = '#f1f5f9';
        g.font = 'bold 24px sans-serif';
        g.fillText(art.title, x + 8, y + h + 38);
        loaded++;
        if (loaded === showcase.length) finishPoster();
      };
      im.onerror = function () {
        loaded++;
        if (loaded === showcase.length) finishPoster();
      };
      im.src = imgBase + art.file;
    });
  }

  /* ---------- 挂载统一入口（Dock + 页面快捷条）---------- */
  function mountDockEntry() {
    var dock = document.querySelector('.v7-dock');
    if (!dock || document.getElementById('v15-dock-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'v15-dock-btn';
    btn.className = 'v7-dock-btn';
    btn.textContent = '🌌 星穹馆藏';
    btn.title = '打开星穹馆藏宇宙（收藏册 / 虚拟画廊 / AI 演武场 / 总结海报）';
    btn.addEventListener('click', function () { openHub('album'); });
    dock.prepend(btn);
  }

  function mountPageBanner() {
    var anchor = document.querySelector('.v13-journey-strip') || document.querySelector('footer');
    if (!anchor || document.getElementById('v15-universe-banner')) return;
    var wrap = document.createElement('section');
    wrap.id = 'v15-universe-banner';
    wrap.className = 'wrap';
    wrap.innerHTML =
      '<div class="v15-universe-banner">' +
        '<div>' +
          '<h3>🌌 星穹馆藏宇宙</h3>' +
          '<p>翻阅典藏画册、布置你的 6 展位个人虚拟画廊、去 AI 演武场来一局乱斗，或导出月度收藏总结海报。</p>' +
        '</div>' +
        '<div class="v15-universe-actions">' +
          '<button type="button" class="v15-btn primary" data-v15-open="album">📖 收藏册</button>' +
          '<button type="button" class="v15-btn" data-v15-open="gallery">🏛️ 虚拟画廊</button>' +
          '<button type="button" class="v15-btn" data-v15-open="arena">⚔️ AI 演武场</button>' +
          '<button type="button" class="v15-btn" data-v15-open="recap">📊 总结 & 存档</button>' +
          '<button type="button" class="v15-btn" data-v15-open="archive">🧪 材质 & 年鉴</button>' +
        '</div>' +
      '</div>';
    anchor.parentNode.insertBefore(wrap, anchor);
    wrap.querySelectorAll('[data-v15-open]').forEach(function (b) {
      b.addEventListener('click', function () { openHub(b.dataset.v15Open); });
    });
  }

  window.ZEZEZE_V15 = { open: openHub, close: closeHub };
  window.ZEZEZE_V16 = { open: openHub, close: closeHub, encodeGalleryShareHash: encodeGalleryShareHash, decodeGalleryShareHash: decodeGalleryShareHash, encodeLuckPKCode: encodeLuckPKCode, decodeLuckPKCode: decodeLuckPKCode, getActiveSynergies: getActiveSynergies, getSeasonalMood: getSeasonalMood, computeTasteProfile: computeTasteProfile, unlockClue: unlockClue };

  function checkGuestGalleryHash() {
    var parsed = decodeGalleryShareHash(location.hash);
    if (parsed) {
      guestGalleryCfg = parsed;
      openHub('gallery');
    }
  }

  function bindBrandClue() {
    var brandImg = document.querySelector('.brand-mark');
    if (!brandImg || brandImg.dataset.clueBound) return;
    brandImg.dataset.clueBound = '1';
    var taps = 0, timer = null;
    brandImg.addEventListener('click', function () {
      taps++;
      clearTimeout(timer);
      if (taps >= 3) {
        taps = 0;
        unlockClue('brand');
      } else {
        timer = setTimeout(function () { taps = 0; }, 1600);
      }
    });
  }

  function init() {
    mountDockEntry();
    mountPageBanner();
    bindBrandClue();
    if (hubLang !== 'zh') applySiteNavLang();
    setTimeout(mountDockEntry, 600);
    setTimeout(checkGuestGalleryHash, 320);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
