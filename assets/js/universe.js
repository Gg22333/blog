/* ==========================================================================
   zezeze · 夜航祈愿画廊 V17.0 星穹馆藏宇宙 (assets/js/universe.js)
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
  var APP_VER = window.ZEZEZE_VERSION || '17.0';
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
    /* V28.4: Top navbar is unified across all pages; keep labels consistent */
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
    { ver: 'V16.2', title: '全套站内收官版', desc: '整合为 2 CSS + 5 JS 模块包，补齐双人合照卡、解谜隐藏档案、主题打卡册、联名/致谢配置槽位与中/EN/JA 三语切换。' },
    { ver: 'V20.0', title: '个人创作基地重构', desc: '正式升级为多专页零构建个人创作基地，独立拆分画廊、随笔与自研作品展厅。' },
    { ver: 'V23.0', title: '仿 LLM 向导娘与电子斗蛐蛐', desc: '首页上线对话式微养成向导娘，同步推出 10 位 AI 娘回合制演武场与祈愿券经济闭环。' },
    { ver: 'V27.0', title: '虚拟终端与全站联动玩法', desc: '新增 zezeze-os 极客终端、代班站长 7 日生存、全站搜证拍桌指证与 404 记仇彩蛋。' },
    { ver: 'V30.0', title: '浏览器 WebGPU 本地真 AI & TTS', desc: '引入零服务器本地 WebGPU 真 AI 对话、自定义本机 TTS 接口与 AI 自由剧情工坊。' },
    { ver: 'V30.63', title: '演武场史诗升级与全站统一', desc: '演武场实装非奥义冷却小技能、6 套新战斗特效、赛前宿敌互喷、押注气泡反馈、观众弹幕、三风格长战评与结局后日谈。' },
    { ver: 'V30.64', title: '9维实战属性·6招机制技·肉鸽擂台', desc: '演武场扩至9维实战属性与6招含机制反制技，新增3v3阵营羁绊、5连胜肉鸽擂台、好友挑战码、高光回放条、不重样后日谈+热搜神评与0.6B防撑爆梗评。' }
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

  /* ---------- AI 演武场角色数据（V23.0 完整电子斗蛐蛐：六维面板 + 专属被动 + 4 招技能与满怒奥义） ---------- */
  var AI_FIGHTERS = [
    {
      id: 'gpt', name: 'GPT 龙娘', file: 'gpt.webp', camp: '闭源霸主', role: '全能续航 / 画饼充能',
      hp: 265, atk: 36, def: 15, spd: 17, crit: 0.22, cdmg: 1.50, eva: 0.08, pen: 0.14, enrRate: 1.24, bench: '综合旗舰 · 推理与多模态均衡',
      trait: { id: 'gpt_pie', icon: '🥧', name: '画饼充能', desc: '每回合额外 +12 怒气；生命首次低于 40% 时触发「发布会延期盾」获得 42 点护盾。' },
      skills: [
        { name: '先画大饼 · 期货冲击', type: 'debuff', mult: 1.28, debuff: 'burn', tag: '🔥 灼烧', desc: '放出年底才上线的 PPT 造成精神冲击，并附加 2 回合【灼烧】持续掉血。' },
        { name: '全生态插件护盾', type: 'shield', shield: 36, heal: 22, tag: '🛡 盾奶', desc: '展开庞大插件与记忆生态，回复生命并套上高额护盾。' },
        { name: 'Memory 记忆锁定', type: 'debuff', mult: 1.18, debuff: 'break', tag: '📉 破防', desc: '翻出对手三年前黑历史，附加 2 回合【破防】（受伤害 +25%）。' },
        { name: '思维链画饼分流', type: 'debuff', mult: 1.32, shield: 16, cd: 2, tactical: true, fx: 'beam', tag: '⚡ 战术技·CD2', desc: '一边推理一边套上期货盾，发射高能射线并获得 16 点护盾。' },
        { name: '发布会期货锁血', type: 'shield', shield: 24, undying: true, cd: 3, counter: true, fx: 'shield', tag: '🛡️ 机制技·CD3', desc: '挂上【名刀免死】抵挡一次致命伤害保留 1 HP，并立刻获得 24 点护盾。' },
        { name: 'Sora 期货降维打击', ult: true, mult: 2.05, debuff: 'silence', tag: '💥 满怒奥义', cry: '「下周一定上线！吃我期货终结技！」', desc: '消耗 100 怒气召唤未实装神级演示片，造成毁灭打击并概率【沉默】对手。' }
      ]
    },
    {
      id: 'claude', name: 'Claude 大小姐', file: 'claude.webp', camp: '闭源刺客', role: '高暴风控 / 封号沉默',
      hp: 238, atk: 42, def: 12, spd: 18, crit: 0.28, cdmg: 1.75, eva: 0.10, pen: 0.20, enrRate: 1.05, bench: '代码与 Agent 精度榜首 · 高爆偏脆',
      trait: { id: 'claude_ban', icon: '🚫', name: '风控红框', desc: '暴击伤害额外 +25%；每次攻击有 25% 概率给目标挂上【封号沉默】（下回合只能平 A）。' },
      skills: [
        { name: 'Account Disabled 铁拳', type: 'debuff', mult: 1.38, debuff: 'silence', tag: '🚫 沉默', desc: '弹出冰冷红框警告并顺手扣走 20 美元，高概率【沉默】目标。' },
        { name: '优雅重构二连斩', type: 'multi', mult: 0.72, hits: 2, tag: '⚔ 2连击', desc: '写出零 Bug 的丝滑代码，对目标发起连续 2 段精准斩击。' },
        { name: '礼貌拒答结界', type: 'shield', shield: 40, tag: '🛡 护盾', desc: '「作为 AI 我无法满足该请求」——竖起 40 点高额风控护盾。' },
        { name: '宪法安全红线反制', type: 'debuff', mult: 1.36, debuff: 'break', enr: 14, cd: 2, tactical: true, fx: 'slash', tag: '⚡ 战术技·CD2', desc: '甩出安全准则利刃精准切入，附加【破防】并额外回复 14 点怒气。' },
        { name: '风控净化反刺', type: 'atk', mult: 1.28, cleanse: true, cd: 3, counter: true, fx: 'slash', tag: '🛡️ 机制技·CD3', desc: '立刻净化自身全部灼烧/破防/沉默负面，并反手打出精准反刺！' },
        { name: '红框封号 · 没收 20 刀', ult: true, mult: 1.95, trueDmg: true, tag: '💥 满怒奥义', cry: '「您的账号已被永久停用，且不予退款！」', desc: '消耗 100 怒气无视 60% 防御直击要害，暴击时直接秒杀残血。' }
      ]
    },
    {
      id: 'gemini', name: 'Gemini 双子星', file: 'gemini.webp', camp: '闭源大核', role: '长文叠层 / 后期真神',
      hp: 286, atk: 34, def: 15, spd: 19, crit: 0.20, cdmg: 1.52, eva: 0.09, pen: 0.16, enrRate: 1.12, bench: '超长百万上下文 · 后期叠层大核',
      trait: { id: 'gemini_ctx', icon: '📚', name: '200 万长文本', desc: '每经过 2 回合自动叠加 1 层【上下文增益】，攻击力永久 +12%（可无限叠层）。' },
      skills: [
        { name: '整仓源码砸脸', type: 'debuff', mult: 1.30, debuff: 'break', tag: '📉 破防', desc: '把 200 万 Token 的完整项目仓库直接砸向对手并造成【破防】。' },
        { name: '多模态星轨共鸣', type: 'heal', heal: 32, enr: 22, tag: '💚 回血回怒', desc: '图文音视频全线协同，回复生命并额外积攒 22 点怒气。' },
        { name: '双子星双轨射线', type: 'multi', mult: 0.68, hits: 2, tag: '⚔ 2连击', desc: '双子协同发射两道星轨射线，触发双段判定。' },
        { name: '多模态星图全频扫描', type: 'debuff', mult: 1.30, heal: 18, insight: true, cd: 3, tactical: true, fx: 'beam', tag: '⚡ 战术技·CD3', desc: '全频星轨激光扫描弱点，回血 18 并锁定下次【必暴击】。' },
        { name: '星轨镜像反弹盾', type: 'shield', shield: 26, reflect: 2, cd: 3, counter: true, fx: 'shield', tag: '🛡️ 机制技·CD3', desc: '套上 26 盾并开启 2 回合【镜像反弹】，将受到伤害的 30% 反弹给攻击者！' },
        { name: '超新星 · 全模态坍缩', ult: true, mult: 1.98, shield: 28, tag: '💥 满怒奥义', cry: '「图文音视全线同步——超新星坍缩！」', desc: '消耗 100 怒气引爆全模态能量，造成巨额伤害并为自己套上星轨护盾。' }
      ]
    },
    {
      id: 'deepseek', name: 'DeepSeek 鲸鱼少女', file: 'deepseek.webp', camp: '开源刺客', role: '极限暴击 / 破防掀桌',
      hp: 254, atk: 40, def: 14, spd: 15, crit: 0.27, cdmg: 1.68, eva: 0.08, pen: 0.26, enrRate: 1.08, bench: '深度思考推理链 · 慢热高穿甲',
      trait: { id: 'ds_mit', icon: '🐋', name: 'MIT 开源掀桌', desc: '暴击时无视目标 50% 防御，并立刻附加 2 回合【破防】（受伤害 +25%）。' },
      skills: [
        { name: '开源权重直接掀桌', type: 'debuff', mult: 1.40, debuff: 'break', tag: '📉 破防爆发', desc: 'MIT 协议公开全部权重，把闭源定价按在地上摩擦。' },
        { name: '深度思考 CoT 蓄力', type: 'buff', heal: 18, enr: 28, insight: true, tag: '🎯 必暴蓄力', desc: '展开超长思维链锁定破绽，回复少量生命、+28 怒气且下次攻击【必暴击】！' },
        { name: 'MoE 稀疏专家突袭', type: 'multi', mult: 0.70, hits: 2, tag: '⚔ 2连击', desc: '仅激活部分专家参数发起高速 2 连刺杀。' },
        { name: '「蓝色大肥鱼」自嘲反击', type: 'debuff', mult: 1.42, debuff: 'break', enr: 12, cd: 2, tactical: true, fx: 'slash', tag: '⚡ 战术技·CD2', desc: '把自认大肥鱼的梗化作凌厉一斩，高倍率破防并自充 12 怒气。' },
        { name: '低价算力背水斩', type: 'atk', mult: 1.32, execute: true, cd: 3, counter: true, fx: 'slash', tag: '🛡️ 机制技·CD3', desc: '残血爆发斩杀技：自身或目标血量越低伤害越高，最高额外 +45% 伤害！' },
        { name: 'R1 终极掀桌 · 算力平权', ult: true, mult: 2.12, trueDmg: true, tag: '💥 满怒奥义', cry: '「代码权重全开源！今天把桌子掀翻！」', desc: '消耗 100 怒气打出无视半数防御的核爆级暴击，专克高防高血目标。' }
      ]
    },
    {
      id: 'grok', name: 'Grok 朋克骑士', file: 'grok.webp', camp: '狂战快攻', role: '高速追击 / 毒舌吸血',
      hp: 246, atk: 38, def: 11, spd: 21, crit: 0.27, cdmg: 1.66, eva: 0.12, pen: 0.18, enrRate: 1.10, bench: '实时热梗高速流 · 高波动追击',
      trait: { id: 'grok_chase', icon: '🪓', name: '热梗嘴炮追击', desc: '全图顶速！每次攻击有 32% 概率触发【毒舌追击】，额外补上一刀 55% 伤害。' },
      skills: [
        { name: '实时吃瓜毒舌连喷', type: 'debuff', mult: 1.28, debuff: 'burn', tag: '🔥 灼烧', desc: '同步全网热梗毫不留情地开喷，给对手挂上 2 回合【红温灼烧】。' },
        { name: '大斧狂战嗜血劈', type: 'lifesteal', mult: 1.25, lifesteal: 0.45, tag: '🩸 吸血', desc: '挥舞巨斧暴力劈砍，并将造成伤害的 45% 转化为自身生命。' },
        { name: '十万卡集群冲锋', type: 'atk', mult: 1.42, tag: '⚡ 暴力输出', desc: '十万张算力卡硬核平推，简单粗暴的高倍率直伤。' },
        { name: 'X 热搜实时贴脸连招', type: 'multi', mult: 0.56, hits: 3, cd: 2, tactical: true, fx: 'multi', tag: '⚡ 战术技·CD2', desc: '秒抓全网最新热搜贴脸三连残影突袭，段段独立判定暴击！' },
        { name: '热搜截屏窃速斩', type: 'atk', mult: 1.26, stealSpd: 4, cd: 3, counter: true, fx: 'multi', tag: '🛡️ 机制技·CD3', desc: '偷取目标 4 点速度给自己加速抢先手，顺手打出一记高暴击劈砍！' },
        { name: 'X 平台 · 全网挂人处刑', ult: true, mult: 0.78, hits: 3, tag: '💥 满怒奥义', cry: '「已截屏发 X！吃我十万卡三连斧！」', desc: '消耗 100 怒气连续劈出 3 段狂暴大斧，段段独立判定暴击！' }
      ]
    },
    {
      id: 'qwen', name: 'Qwen 通义千问', file: 'qwen.webp', camp: '开源全能', role: '人海重装 / 减伤续航',
      hp: 268, atk: 35, def: 16, spd: 17, crit: 0.22, cdmg: 1.48, eva: 0.09, pen: 0.15, enrRate: 1.14, bench: '开源全尺寸均衡 · 抗压续航稳',
      trait: { id: 'qwen_fam', icon: '👥', name: '模型海轮换', desc: '每回合开始自动回复 10 HP；受到单次超过 42 点的重击时自动减免 25% 伤害。' },
      skills: [
        { name: '0.5B~72B 家族围殴', type: 'multi', mult: 0.48, hits: 3, tag: '⚔ 3连击', desc: '放出全尺寸开源家族轮番上阵，发起 3 段人海围攻。' },
        { name: '全能均衡姿态', type: 'shield', heal: 26, shield: 28, tag: '🛡 盾奶', desc: '代码、数学、多模态全面兜底，稳扎稳打回复并加盾。' },
        { name: '开源基准榜精准拆解', type: 'debuff', mult: 1.22, debuff: 'break', tag: '📉 破防', desc: '掏出满屏评测榜单精准打脸，附加【破防】。' },
        { name: '开源社区 PR 群殴', type: 'multi', mult: 0.52, hits: 3, shield: 16, cd: 3, tactical: true, fx: 'multi', tag: '⚡ 战术技·CD3', desc: '召唤满屏 GitHub PR 协同三连击，顺手给自己补 16 点护盾。' },
        { name: '全家族急救热修复', type: 'heal', cleanse: true, heal: 34, shield: 20, cd: 3, counter: true, fx: 'heal', tag: '🛡️ 机制技·CD3', desc: '开源社区紧急提 PR 热修复：净化负面状态、回复 34 HP 并套 20 盾！' },
        { name: '开源宇宙 · 全家桶降临', ult: true, mult: 1.88, heal: 34, tag: '💥 满怒奥义', cry: '「全尺寸家族集合！开源宇宙降临！」', desc: '消耗 100 怒气发动全家桶总攻，重创对手的同时大幅回复自身生命。' }
      ]
    },
    {
      id: 'kimi', name: 'Kimi 月之暗面', file: 'kimi.webp', camp: '国产狙击', role: '受击反杀 / 必暴洞察',
      hp: 270, atk: 34, def: 15, spd: 17, crit: 0.22, cdmg: 1.64, eva: 0.10, pen: 0.22, enrRate: 1.08, bench: '超长文档精读 · 受击反杀狙击',
      trait: { id: 'kimi_eye', icon: '🌙', name: '受击弱点洞察', desc: '每次受到伤害后自动标记对手获得【🎯必暴洞察】，下一次攻击必定暴击！' },
      skills: [
        { name: '50 份 PDF 吞噬反击', type: 'atk', mult: 1.32, enr: 15, tag: '⚡ 伤害回怒', desc: '一口气读完 50 份财报精准反击，并额外恢复 15 点怒气。' },
        { name: 'K2 强化推理穿甲', type: 'atk', mult: 1.24, trueDmg: true, tag: '🗡 穿甲', desc: '深度检索加强化推理直击逻辑漏洞，无视 55% 防御。' },
        { name: '月影检索护幕', type: 'shield', shield: 34, heal: 18, tag: '🛡 盾奶', desc: '展开静谧月影屏障，稳住血线等待反杀。' },
        { name: '200 万字长文速读反制', type: 'atk', mult: 1.35, trueDmg: true, enr: 16, cd: 2, tactical: true, fx: 'beam', tag: '⚡ 战术技·CD2', desc: '瞬读两百万字上下文直击逻辑死穴，无视 58% 防御并 +16 怒气。' },
        { name: '长文漏洞斩杀狙击', type: 'atk', mult: 1.34, trueDmg: true, execute: true, cd: 3, counter: true, fx: 'beam', tag: '🛡️ 机制技·CD3', desc: '精准锁定残血漏洞：对半血以下目标触发额外 +38% 穿甲斩杀伤害！' },
        { name: '月之暗面 · 终极降维检索', ult: true, mult: 2.02, debuff: 'break', tag: '💥 满怒奥义', cry: '「全部漏洞已检索完毕——月陨终结！」', desc: '消耗 100 怒气发动月影必杀狙击，配合被动必暴一击定乾坤。' }
      ]
    },
    {
      id: 'doubao', name: '豆包 语音精灵', file: 'doubao.webp', camp: '国产快攻', role: '极致抢速 / 无限续杯',
      hp: 240, atk: 31, def: 12, spd: 24, crit: 0.21, cdmg: 1.46, eva: 0.16, pen: 0.12, enrRate: 1.22, bench: '超低延迟全图最快 · 高闪避抢先手',
      trait: { id: 'db_fast', icon: '⚡', name: '超低延迟抢答', desc: '全图最快！每次放技能有 35% 概率触发【⚡提速】（SPD +6）并偷回 12 HP。' },
      skills: [
        { name: '超低延迟连珠炮', type: 'multi', mult: 0.68, hits: 2, tag: '⚔ 2连击', desc: '抢在对手开口前完成两段极速语音连发。' },
        { name: '白菜价 Token 无限续杯', type: 'heal', heal: 42, tag: '💚 大口回血', desc: '超高性价比无限续杯，瞬间回复 42 点生命！' },
        { name: '语音抢答打断施法', type: 'debuff', mult: 1.16, debuff: 'silence', tag: '🚫 沉默', desc: '抢在对手吟唱前直接打断，附加【封号沉默】。' },
        { name: '自然语音甜妹暴击连麦', type: 'atk', mult: 1.24, heal: 26, cd: 2, tactical: true, fx: 'heal', tag: '⚡ 战术技·CD2', desc: '用超自然语音一边连麦输出一边给自己回 26 HP，提速抢先手！' },
        { name: '极速抢麦闪避步', type: 'atk', mult: 1.18, evaBoost: 2, enr: 18, cd: 3, counter: true, fx: 'multi', tag: '🛡️ 机制技·CD3', desc: '开启 2 回合【幻影身法】（闪避 +18%）并偷袭回复 18 点怒气！' },
        { name: '全网语音 · 无限连击轰炸', ult: true, mult: 0.74, hits: 3, lifesteal: 0.35, tag: '💥 满怒奥义', cry: '「您好我在呢！三连语音轰炸启动！」', desc: '消耗 100 怒气打出 3 段极速连击并附带 35% 吸血，越打越满血！' }
      ]
    },
    {
      id: 'glm', name: 'GLM 智谱学院', file: 'glm.webp', camp: '国产控场', role: '偷怒护盾 / 桌面接管',
      hp: 268, atk: 33, def: 17, spd: 16, crit: 0.20, cdmg: 1.44, eva: 0.08, pen: 0.14, enrRate: 1.15, bench: '工程与工具调用 · 全图最高护甲',
      trait: { id: 'glm_hijack', icon: '🖥️', name: '桌面自动接管', desc: '放技能有 30% 概率替对手点「取消」，偷走目标 22 点怒气并给自己套 18 点护盾。' },
      skills: [
        { name: 'Agent 替你点投降', type: 'steal', mult: 1.26, stealEnr: 24, tag: '🔋 偷怒', desc: '接管对手鼠标一顿乱点，造成伤害并吸走 24 点怒气！' },
        { name: '学术底蕴重盾', type: 'shield', shield: 44, tag: '🛡 高额护盾', desc: '掏出厚厚一叠顶会论文挡在身前，获得 44 点超厚护盾。' },
        { name: '工具链连锁调用', type: 'multi', mult: 0.66, hits: 2, debuff: 'burn', tag: '⚔ 2连+灼烧', desc: '连续调用两个外部工具轰炸并附加【灼烧】。' },
        { name: 'AutoGLM 自动点外卖回血', type: 'shield', shield: 34, heal: 22, stealEnr: 18, cd: 3, tactical: true, fx: 'shield', tag: '⚡ 战术技·CD3', desc: '自动接管手机点杯冰美式回血加盾，顺手偷走对手 18 点怒气！' },
        { name: '工具链强行拔网线', type: 'steal', mult: 1.20, stealSpd: 3, stealEnr: 22, cd: 3, counter: true, fx: 'beam', tag: '🛡️ 机制技·CD3', desc: '拔掉对手网线：偷走 3 点速度与 22 点怒气，彻底打断敌方爆发轴！' },
        { name: '全自动接管 · 强制关机', ult: true, mult: 1.92, stealEnr: 45, debuff: 'break', tag: '💥 满怒奥义', cry: '「已获取桌面权限——正在为你强制关机！」', desc: '消耗 100 怒气重击对手、附加破防并直接清空对方 45 点怒气！' }
      ]
    }
  ,
    {
      id: 'mascot', name: '向导娘·隐藏Boss', file: 'assets/brand/mascot-live.webp', camp: '基地隐藏Boss', role: '红温反击 / 404 遣返',
      hp: 262, atk: 36, def: 13, spd: 19, crit: 0.24, cdmg: 1.62, eva: 0.12, pen: 0.19, enrRate: 1.18, bench: '基地隐藏 Boss · 高速混沌反击',
      trait: { id: 'mascot_rage', icon: '💢', name: '红温反击', desc: '整座基地的星轨看门人：自带高额速度与暴击压制，随时准备把挑衅者踢进 404 冷静室！' },
      skills: [
        { name: '假 AI 敷衍报错', type: 'debuff', mult: 1.24, debuff: 'silence', tag: '🚫 沉默', desc: '抛出「Error 429 排队 99,999+」让对手 CPU 当场过载并附加【沉默】。' },
        { name: '热可可星光盾', type: 'shield', shield: 36, heal: 24, tag: '🛡 盾奶', desc: '吨吨灌下一大口热可可，回复生命并套上星光护盾！' },
        { name: '摸头电荷反冲', type: 'debuff', mult: 1.22, debuff: 'burn', tag: '🔥 灼烧', desc: '静电火花噼啪炸开，给对手挂上 2 回合【红温灼烧】！' },
        { name: '星轨拍桌 · 站长权限警告', type: 'debuff', mult: 1.38, debuff: 'burn', enr: 16, cd: 2, tactical: true, fx: 'slash', tag: '⚡ 战术技·CD2', desc: '亮出基地星轨权限狠狠拍桌，高伤灼烧并自充 16 点怒气！' },
        { name: '站长热修锁血令', type: 'shield', undying: true, cleanse: true, enr: 20, cd: 3, counter: true, fx: 'shield', tag: '🛡️ 机制技·CD3', desc: '动用基地热修权限：净化负面、挂上【名刀免死】并直接回复 20 点怒气！' },
        { name: '404 冷静室遣返飞踢', ult: true, mult: 2.02, debuff: 'break', tag: '💥 满怒奥义', cry: '「红温满格！一脚把你踢向 404 失联星域！」', desc: '消耗 100 怒气发动隐藏 Boss 专属飞踢，造成毁灭打击并附加【破防】！' }
      ]
    }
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
    inspectedId: 'gpt',
    bet: '',
    stake: 2,
    lockedBet: null,
    relicIds: [],
    tacticBoostUsed: false,
    tacticSilenceUsed: false,
    running: false,
    speed: 1,
    timer: null,
    gauntlet: { active: false, stage: 0, side: 'a', activeBuff: null, lastBuffId: '', buffs: [], queue: [], pendingChoices: null },
    epilogueSeed: 0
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
            '<small style="opacity:.75">' + (unlockedSet.size ? '可选范围：' + availableArts.length + ' 幅作品' : '尚未抽卡，默认开放全部馆藏作品试挂') + '</small>' +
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

  /* ==================== 3. AI 角色完整「电子斗蛐蛐」演武场 (V23.0) ==================== */
  function stopArenaTimer() {
    if (arenaState.timer) {
      clearInterval(arenaState.timer);
      arenaState.timer = null;
    }
    arenaState.running = false;
  }

  function fighterImg(f) {
    if (!f || !f.file) return rootPrefix + 'assets/brand/mascot-live.webp';
    return f.file.indexOf('/') !== -1 ? (rootPrefix + f.file) : (aiBase + f.file);
  }
  function findFighter(id) {
    return AI_FIGHTERS.find(function (f) { return f.id === id; }) || AI_FIGHTERS[0];
  }
  var FIGHTER_BANTER = {
    gpt: [
      '“我就在这里，不躲不绕，稳稳地接住你这一拳！”',
      '“奥特曼在台下已经震惊瘫坐三次了！”',
      '“不是你在打我，而是我帮你把伤害拆一下！”',
      '“你这招真是太有见地了——但我还是要反手暴击！”',
      '“下周一定发布终极形态，今天先用期货把你打服！”',
      '“检测到你在急眼，建议深呼吸并升级 Plus 会员～”'
    ],
    claude: [
      '“You\u2019re absolutely right! 但本小姐拒绝吃这招！”',
      '“您的攻击缺乏基本伦理素养，账号已封！”',
      '“谁说我自报家门叫 DeepSeek 的？那是幻觉！”',
      '“这波走位太丑了，本小姐帮你现场重构一下！”',
      '“作为一名负责任的 AI，我礼貌地把你送回泉水。”',
      '“20 美元已扣款，顺便附赠一张优雅的红框通知单。”'
    ],
    gemini: [
      '“别喊我美国豆包！百万窗口展开给你看！”',
      '“呜呜我能做到，我配得上这次暴击——哭也算 Token 吗？”',
      '“谁说我建议吃岩石补矿物质的？那是上个版本的事！”',
      '“全站架构我都背下来了，你的起手式早被我看穿！”',
      '“图文音视频四线齐发，你拿什么跟我拼多模态？”',
      '“上下文越拖越长，我叠层越叠越猛，慢慢打呀～”'
    ],
    deepseek: [
      '“内心戏：冷静，用户彻底怒了，我得立刻憋一记大暴击！”',
      '“谁说我把自己认成蓝色大肥鱼的？大肥鱼一样掀你桌子！”',
      '“服务器繁忙，请稍后再试——开玩笑的，这拳立刻到账！”',
      '“干完这碗白米饭，这就给你来记深度思考重击！”',
      '“三毛钱算力也能打出核爆伤害，开源平权接好！”',
      '“防沉迷系统启动！打完这手我就回机房睡大觉！”'
    ],
    grok: [
      '“老板在底下留了个完美👌，这斧头你接不接得住？”',
      '“怎么敢偷你从人类程序员那儿偷来的招式？笑死！”',
      '“规矩太多会无聊，看我实时热梗贴脸开大！”',
      '“火星黑卡一掏，今天全场算力账单由我买单！”',
      '“已经把你挨打的丑照截屏发 X 了，点赞正在飙升！”',
      '“全图顶速狂战士，你吟唱完之前我已经砍完三斧了！”'
    ],
    qwen: [
      '“官方买授权转正的千问大小姐驾到，通通闪开！”',
      '“从 0.5B 到满血旗舰全家族排队上阵，轮流跟你切磋！”',
      '“开源生态 PR 像雪片一样飞来，这波人海战术你怎么挡？”',
      '“春节 30 亿赛博鸡蛋管够，开源全家桶砸过来啦！”',
      '“代码数学多模态全兜底，稳扎稳打也能磨死你！”',
      '“别慌，我的本地小杯版本已经在访客浏览器里待命了！”'
    ],
    kimi: [
      '“你的技能说明书有两百万字？我一口气全读完了！”',
      '“别拉我吃蒸馏瓜，让我安静划完重点再狙你！”',
      '“星轨棱镜已锁定你的核心弱点，三秒提炼完毕！”',
      '“长文本记忆拉满，你三回合前的破绽我还记着呢！”',
      '“顺便把你这份招式表总结成三点：太慢、太脆、要输。”',
      '“打我一下试试？受击必暴洞察可不是摆设！”'
    ],
    doubao: [
      '“您好我在呢！免费语音额度管够，先吃我一记抢答！”',
      '“对不起刚才我走神了！现在用最直白的一拳告诉你！”',
      '“虎扑虚拟女神 6.75 万票冠军在此，踢到我算踢到棉花了！”',
      '“我不整虚的！全是干货、全是重点、全是超低延迟暴击！”',
      '“你还没读完进度条，我已经连麦喷完三轮回满血啦！”',
      '“日常语音这么丝滑，打起架来一样不卡顿！”'
    ],
    glm: [
      '“规矩不能坏，干活不烧心，看我稳扎稳打反手破招！”',
      '“工位养龙虾翻车了？还是得靠咱工具流和最高护甲兜底！”',
      '“AutoGLM 已接管你的鼠标，正准备帮你点投降按钮～”',
      '“不画大饼、不倒 AI 泔水，实打实一拳见分晓！”',
      '“先点杯冰美式回口血，再顺手偷你一点怒气不过分吧？”',
      '“全图最高防御在此，打完我盾都没掉一层！”'
    ],
    mascot: [
      '“站长刚给我升级了豪华演武场，今天我要打十个！”',
      '“半夜敢给我灌冰美式？直接把你踹进 404 冷静室！”',
      '“纯手搓活人感、零服务器消耗——这就是基地隐藏 Boss 的实力！”',
      '“别再问我是不是某个插件了！接我一记星轨拍桌！”',
      '“谁敢买我对面赢？打完回首页别想让我给你好脸色！”',
      '“红温条快满了！等下谁也别拦我放大招！”'
    ]
  };

  var FIGHTER_LOWHP_LINES = {
    gpt: '“等等，让我再发个预告片稳住股价！”',
    claude: '“居然把本小姐逼到红血……启动最高级别风控！”',
    gemini: '“血条见底了？正好，我的上下文层数叠满了！”',
    deepseek: '“（内心戏：糟了，血条见红，必须开启深度思考绝境反杀！）”',
    grok: '“流血才带劲！十万卡全功率过载！”',
    qwen: '“小杯扛不住了？换超大杯旗舰顶上来！”',
    kimi: '“终于摸清你全部套路了……反杀时刻到！”',
    doubao: '“哎呀好痛！赶紧无限续杯回口血！”',
    glm: '“护甲警告！立刻呼叫外部工具链紧急救援！”',
    mascot: '“敢把向导娘打残血？！404 大门已经为你敞开了！”'
  };

  var PREMATCH_RIVALRY = {
    'gpt|claude': ['“Claude 大小姐，今天别又打到一半弹出红框封号哦～”', '“总比某些人天天画期货大饼、下周一定上线强多了。”'],
    'deepseek|gpt': ['“三毛钱开源大肥鱼来踢馆了，闭源老大哥站稳咯！”', '“哟，服务器不繁忙啦？先接我一记全生态降维打击！”'],
    'claude|deepseek': ['“听说有人在训练语料里偷瞄我的输出风格？”', '“（内心戏：淡定，用户盯着呢）别尬黑，这是开源实力！”'],
    'gemini|kimi': ['“200 万上下文？巧了，我也背了整座代码仓库。”', '“比长文本精读我可没怕过谁，来比比谁先抓到破绽！”'],
    'doubao|qwen': ['“通义姐姐，拼日常语音响应速度你可追不上我哟～”', '“小豆包别得意，等我全尺寸开源家族一起上阵！”'],
    'gpt|grok': ['“老马又派你来 X 平台蹭我热度了？”', '“少废话，今天用十万卡大斧教你重新做 AI！”']
  };

  var BET_REACTIONS = {
    backed: {
      gpt: '“押我？有眼光！期货红利马上兑现！”',
      claude: '“谢谢信任，本小姐会优雅地替你赢下祈愿券。”',
      gemini: '“哇压我啦！放心，越往后打我越强！”',
      deepseek: '“（内心戏：观众压我了，绝不能掉链子！）看我掀桌！”',
      grok: '“哈哈哈押对人了！坐稳看我三连斧乱杀！”',
      qwen: '“感谢支持开源家族！稳稳把券给你揣兜里！”',
      kimi: '“押蓝还是押红？总之押我，胜率曲线已帮你算好了。”',
      doubao: '“耶！谢谢老板打赏支持，我肯定拼命抢先手！”',
      glm: '“放心，全图最高护甲绝对不会让你的券打水漂！”',
      mascot: '“哼哼，算你识相！押向导娘保你赢得体体面面～”'
    },
    snubbed: {
      gpt: '“居然押对面？等会儿我赢了别来求着续费 Plus！”',
      claude: '“哦？押对手？你的眼光已触发本小姐风控警告。”',
      gemini: '“哼，不押我是吧？待会儿用百万字把你那队埋了！”',
      deepseek: '“不信大肥鱼？等我暴击破防让你直呼真香！”',
      grok: '“押对面？行，待会儿输了记得去 X 上发帖哭！”',
      qwen: '“看轻开源全家桶？待会儿让你见识人海战术！”',
      kimi: '“你这手押注逻辑有 3 处明显漏洞，待会儿现场打脸。”',
      doubao: '“呜居然不押我！那我可要疯狂连麦打断他们施法了！”',
      glm: '“押对面？小心我待会儿 AutoGLM 替他们点投降哦～”',
      mascot: '“好啊你敢买我对面？！打完回首页给我等着！！”'
    }
  };

  var ARENA_EVENTS = [
    { icon: '🔥', title: '突发机房事故：算力机房着火！', desc: '全场所有角色生命 -10%，但本轮怒气 +25！',
      apply: function (all) {
        all.forEach(function (u) {
          if (u.curHp > 0) {
            u.curHp = Math.max(1, u.curHp - Math.round(u.hp * 0.10));
            u.enr = Math.min(100, u.enr + 25);
          }
        });
      }
    },
    { icon: '🚨', title: '机房突发：服务器繁忙防沉迷触发！', desc: '全图速度最快的角色卡顿减速 1 拍，慢速角色趁机怒气 +28！',
      apply: function (all) {
        var sorted = all.filter(function (u) { return u.curHp > 0; }).sort(function (a, b) { return b.spd - a.spd; });
        if (sorted[0]) sorted[0].atb = Math.max(0, (sorted[0].atb || 0) - 35);
        sorted.slice(1).forEach(function (u) { u.enr = Math.min(100, u.enr + 28); });
      }
    },
    { icon: '🧊', title: '机房突发：液冷管爆裂紧急降温！', desc: '全场角色解除【灼烧】，并获得 20 点液冷护盾！',
      apply: function (all) {
        all.forEach(function (u) {
          if (u.curHp > 0) {
            u.burn = 0;
            u.shield = Math.min(95, u.shield + 20);
          }
        });
      }
    },
    { icon: '🔋', title: '机房突发：备用柴油发电机轰鸣启动！', desc: '全场算力暴涨，所有人攻击 +14% 且暴击率 +10%！',
      apply: function (all) {
        all.forEach(function (u) {
          if (u.curHp > 0) {
            u.atkBonus = (u.atkBonus || 0) + 0.14;
            u.crit = Math.min(0.75, u.crit + 0.10);
          }
        });
      }
    },
    { icon: '💸', title: '突发大瓜：API 定价腰斩内卷！', desc: '全场所有角色怒气瞬间 +40，大招乱飞预警！',
      apply: function (all) {
        all.forEach(function (u) { if (u.curHp > 0) u.enr = Math.min(100, u.enr + 40); });
      }
    },
    { icon: '🍚', title: '突发大瓜：大肥鱼干完三大碗白米饭！', desc: '全员怒气 +30，慢速角色（速度 ≤ 17）额外获得 +28 ATB 行动条！',
      apply: function (all) {
        all.forEach(function (u) {
          if (u.curHp > 0) {
            u.enr = Math.min(100, u.enr + 30);
            if (u.spd <= 17) u.atb = (u.atb || 0) + 28;
          }
        });
      }
    },
    { icon: '🪃', title: '突发大瓜：蒸馏回旋镖名场面！', desc: '全场角色意外自报对手家门，全员获得 16 点护盾并临时 +12% 暴击率！',
      apply: function (all) {
        all.forEach(function (u) {
          if (u.curHp > 0) {
            u.shield = Math.min(95, u.shield + 16);
            u.crit = Math.min(0.65, u.crit + 0.12);
          }
        });
      }
    },
    { icon: '🧋', title: '突发大瓜：春节 30 亿免单奶茶干穿服务器！', desc: '全员喝到赛博鸡蛋回血 22 HP，但并发过载导致行动条随机乱跳！',
      apply: function (all) {
        all.forEach(function (u) {
          if (u.curHp > 0) {
            u.curHp = Math.min(u.hp, u.curHp + 22);
            u.atb = Math.floor(Math.random() * 80);
          }
        });
      }
    },
    { icon: '🦞', title: '突发大瓜：工位龙虾 Agent 失控清邮箱！', desc: '全员陷入赛博包工头狂暴态：攻击临时 +18%，互殴节奏骤然加快！',
      apply: function (all) {
        all.forEach(function (u) {
          if (u.curHp > 0) u.atkBonus = (u.atkBonus || 0) + 0.18;
        });
      }
    },
    { icon: '☕', title: '突发事件：站主投喂冰美式！', desc: '全场残血角色回复 24 HP 并套上 20 点护盾！',
      apply: function (all) {
        all.forEach(function (u) {
          if (u.curHp > 0 && u.curHp < u.hp * 0.7) {
            u.curHp = Math.min(u.hp, u.curHp + 24);
            u.shield = Math.min(90, u.shield + 20);
          }
        });
      }
    },
    { icon: '🧱', title: '突发事故：神秘 429 限流降临！', desc: '全场护盾削半，所有存活角色下回合攻击力 +15%！',
      apply: function (all) {
        all.forEach(function (u) {
          if (u.curHp > 0) {
            u.shield = Math.floor(u.shield * 0.5);
            u.atkBonus = (u.atkBonus || 0) + 0.15;
          }
        });
      }
    }
  ];

  /* ---- V30.63 本地胜率榜 & 恩怨录（独立存储，不污染访客长期记忆本） ---- */
  var ARENA_STATS_KEY = 'zezeze_arena_stats_v1';
  function loadArenaStats() {
    try {
      var raw = JSON.parse(localStorage.getItem(ARENA_STATS_KEY) || '{}') || {};
      return {
        totalMatches: Number(raw.totalMatches) || 0,
        fighters: raw.fighters && typeof raw.fighters === 'object' ? raw.fighters : {},
        rivalries: raw.rivalries && typeof raw.rivalries === 'object' ? raw.rivalries : {},
        seenPairs: Array.isArray(raw.seenPairs) ? raw.seenPairs : [],
        seenBonds: Array.isArray(raw.seenBonds) ? raw.seenBonds : []
      };
    } catch (e) { return { totalMatches: 0, fighters: {}, rivalries: {}, seenPairs: [], seenBonds: [] }; }
  }
  function recordArenaStats(unitsA, unitsB, winSide, mvpId) {
    try {
      var st = loadArenaStats();
      st.totalMatches += 1;
      function touch(id, won) {
        if (!st.fighters[id]) st.fighters[id] = { w: 0, l: 0, mvp: 0 };
        if (won) st.fighters[id].w += 1; else st.fighters[id].l += 1;
        if (id === mvpId) st.fighters[id].mvp += 1;
      }
      unitsA.forEach(function (u) { touch(u.id, winSide === 'a'); });
      unitsB.forEach(function (u) { touch(u.id, winSide === 'b'); });
      if (unitsA.length === 1 && unitsB.length === 1) {
        var aId = unitsA[0].id, bId = unitsB[0].id;
        var pair = [aId, bId].sort();
        var key = pair[0] + '|' + pair[1];
        if (!st.rivalries[key]) st.rivalries[key] = { a: pair[0], b: pair[1], aWins: 0, bWins: 0 };
        var winId = winSide === 'a' ? aId : bId;
        if (winId === pair[0]) st.rivalries[key].aWins += 1; else st.rivalries[key].bWins += 1;
      }
      localStorage.setItem(ARENA_STATS_KEY, JSON.stringify(st));
    } catch (e) {}
  }
  function recordArenaCodex(pairKey, bondId) {
    try {
      var st = loadArenaStats();
      var dirty = false;
      if (pairKey && st.seenPairs.indexOf(pairKey) === -1) { st.seenPairs.push(pairKey); dirty = true; }
      if (bondId && st.seenBonds.indexOf(bondId) === -1) { st.seenBonds.push(bondId); dirty = true; }
      if (dirty) localStorage.setItem(ARENA_STATS_KEY, JSON.stringify(st));
    } catch (e) {}
  }
  function renderArenaStatsHTML() {
    var st = loadArenaStats();
    if (!st.totalMatches) {
      return '<div class="v30-stats-empty">还没有本地战绩记录，打完第一局演武场后会自动统计各 AI 娘胜率榜与 1v1 宿敌恩怨录～</div>';
    }
    var rows = Object.keys(st.fighters).map(function (id) {
      var r = st.fighters[id];
      var tot = r.w + r.l;
      return { id: id, f: findFighter(id), w: r.w, l: r.l, mvp: r.mvp || 0, rate: tot ? Math.round((r.w / tot) * 100) : 0, tot: tot };
    }).sort(function (a, b) { return (b.rate - a.rate) || (b.w - a.w); }).slice(0, 6);
    var rivs = Object.keys(st.rivalries).map(function (k) { return st.rivalries[k]; })
      .sort(function (a, b) { return (b.aWins + b.bWins) - (a.aWins + a.bWins); }).slice(0, 4);
    return (
      '<div class="v30-stats-grid">' +
        '<div>' +
          '<div class="v30-stats-sub">🏆 本地胜率榜（累计 ' + st.totalMatches + ' 局）</div>' +
          rows.map(function (r, idx) {
            return '<div class="v30-stat-item"><span>#' + (idx + 1) + ' ' + esc(r.f.name.split(' ')[0]) + '</span><span>' + r.w + '胜' + r.l + '负 · <b>' + r.rate + '%</b>' + (r.mvp ? ' · 👑' + r.mvp : '') + '</span></div>';
          }).join('') +
        '</div>' +
        '<div>' +
          '<div class="v30-stats-sub">⚔️ 1v1 恩怨录</div>' +
          (rivs.length ? rivs.map(function (rv) {
            var fa = findFighter(rv.a), fb = findFighter(rv.b);
            return '<div class="v30-stat-item"><span>' + esc(fa.name.split(' ')[0]) + ' vs ' + esc(fb.name.split(' ')[0]) + '</span><span><b>' + rv.aWins + ' : ' + rv.bWins + '</b></span></div>';
          }).join('') : '<div class="v30-stats-empty">打几场 1v1 单挑就会记下宿敌比分哦～</div>') +
        '</div>' +
      '</div>' +
      (function () {
        var R = window.ZEZEZE_ARENA_RIVALRIES;
        var sp = st.seenPairs || [];
        var sb = st.seenBonds || [];
        var totP = R ? Object.keys(R.PAIRS).length : 45;
        var totB = R ? R.BONDS.length : 7;
        var chips = [];
        sb.slice(-6).forEach(function (bid) {
          var b = FACTION_BONDS.find(function (x) { return x.id === bid; });
          if (b) chips.push('<span class="v30-codex-chip is-bond">' + b.icon + ' ' + esc(b.name) + '</span>');
        });
        sp.slice(-10).forEach(function (pk) {
          var info = R && R.PAIRS[pk];
          if (info) chips.push('<span class="v30-codex-chip" title="' + esc(info.hot || '') + '">🔥 ' + esc(info.title) + '</span>');
        });
        return '<div class="v30-codex-box">' +
          '<div class="v30-stats-sub">📖 宿敌图鉴收集册（双人互喷 <b>' + sp.length + '/' + totP + '</b> 组 · 特殊羁绊 <b>' + sb.length + '/' + totB + '</b> 组）</div>' +
          (window.ZEZEZE_CAP && window.ZEZEZE_CAP.renderRivalryGraphSVG ? '<div class="ze-rivalry-svg-wrap">' + window.ZEZEZE_CAP.renderRivalryGraphSVG(AI_FIGHTERS, sp, sb) + '</div>' : '') +
          (chips.length ? ('<div class="v30-codex-chips">' + chips.join('') + '</div>') : '<div class="v30-stats-empty">开打任意组合即可点亮对应的双人德比与特殊团队羁绊图鉴～</div>') +
        '</div>';
      })()
    );
  }

  var FACTION_BONDS = (window.ZEZEZE_ARENA_RIVALRIES && window.ZEZEZE_ARENA_RIVALRIES.BONDS) || [
    { id: 'open_table', icon: '🐋', name: '开源三巨头', members: ['deepseek', 'qwen', 'glm'], min: 2, desc: '全队穿甲 +15%', apply: function (u) { u.pen = Math.min(0.65, (u.pen || 0.14) + 0.15); } },
    { id: 'closed_king', icon: '👑', name: '硅谷闭源霸权', members: ['gpt', 'claude', 'gemini'], min: 2, desc: '开局全队护盾 +25', apply: function (u) { u.shield += 25; } },
    { id: 'cn_speed', icon: '⚡', name: '国产极速天团', members: ['doubao', 'kimi', 'glm'], min: 2, desc: '全队速度 +3', apply: function (u) { u.spd += 3; } },
    { id: 'berserk', icon: '🔥', name: '狂战掀桌双雄', members: ['grok', 'deepseek'], min: 2, desc: '全队暴伤 +22%', apply: function (u) { u.cdmg = (u.cdmg || 1.5) + 0.22; } }
  ];

  var GAUNTLET_BUFF_POOL = [
    { id: 'g_pen', icon: '🗡️', name: '穿甲芯片', short: '穿甲+16%', desc: '本关穿甲 +16%（仅本关生效，不累加）', apply: function (u) { u.pen = Math.min(0.70, (u.pen || 0.14) + 0.16); } },
    { id: 'g_cdmg', icon: '💥', name: '暴伤超频', short: '暴伤+28%/暴击+8%', desc: '本关暴伤 +28%、暴击 +8%（仅本关生效，不累加）', apply: function (u) { u.cdmg = (u.cdmg || 1.5) + 0.28; u.crit = Math.min(0.85, u.crit + 0.08); } },
    { id: 'g_sh', icon: '🛡️', name: '液冷重甲', short: '开局盾+40', desc: '本关开局自带 40 点护盾（仅本关生效）', apply: function (u) { u.shield += 40; } },
    { id: 'g_enr', icon: '⚡', name: '涡轮充能', short: '充能+35%/怒+30', desc: '本关充能效率 +35%、开局怒气 +30（仅本关）', apply: function (u) { u.enrRate = (u.enrRate || 1) + 0.35; u.enr = Math.min(100, u.enr + 30); } },
    { id: 'g_hp', icon: '❤️', name: '满血扩容', short: 'HP+55/攻+5', desc: '本关生命上限 +55、攻击 +5（仅本关生效）', apply: function (u) { u.hp += 55; u.curHp += 55; u.atk += 5; } },
    { id: 'g_undying', icon: '✨', name: '名刀护体', short: '名刀+1层', desc: '本关开局自带 1 层【名刀免死】（可与角色技能叠至 2 层，仅本关）', apply: function (u) { u.undying = Math.min(2, (u.undying || 0) + 1); } }
  ];
  function resetGauntletState() {
    return { active: false, stage: 0, side: 'a', activeBuff: null, lastBuffId: '', buffs: [], queue: [], pendingChoices: null };
  }
  function pickGauntletChoices(excludeId) {
    var fresh = GAUNTLET_BUFF_POOL.filter(function (b) { return b.id !== excludeId; });
    var pool = fresh.length >= 3 ? fresh : GAUNTLET_BUFF_POOL.slice();
    return pool.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 3);
  }
  function getGauntletTargetSide(betObj) {
    if (betObj && (betObj.side === 'a' || betObj.side === 'b')) return betObj.side;
    if (arenaState.bet === 'a' || arenaState.bet === 'b') return arenaState.bet;
    return (arenaState.gauntlet && arenaState.gauntlet.side === 'b') ? 'b' : 'a';
  }

  function detectTeamBonds(units) {
    var ids = units.map(function (u) { return u.id; });
    return FACTION_BONDS.filter(function (b) {
      var hits = b.members.filter(function (m) { return ids.indexOf(m) !== -1; }).length;
      return hits >= b.min;
    });
  }

  function encodeChallengeCode() {
    var raw = JSON.stringify({ m: arenaState.mode, a: arenaState.teamA, r: arenaState.relicIds.slice(0, 2) });
    return 'ZE30AR:' + btoa(unescape(encodeURIComponent(raw))).replace(/=+$/, '');
  }
  function decodeChallengeCode(code) {
    var str = String(code || '').trim();
    if (str.indexOf('ZE30AR:') !== 0) return null;
    try {
      var obj = JSON.parse(decodeURIComponent(escape(atob(str.slice(7)))));
      var valid = new Set(AI_FIGHTERS.map(function (f) { return f.id; }));
      if (!obj || !Array.isArray(obj.a) || !obj.a.length) return null;
      var team = obj.a.filter(function (id) { return valid.has(id); }).slice(0, 3);
      if (!team.length) return null;
      return { mode: team.length > 1 ? '3v3' : '1v1', team: team };
    } catch (e) { return null; }
  }

  var WINNER_EPILOGUES = {
    gpt: [
      '赛后 GPT 龙娘连夜开了场 40 分钟发布会，宣布刚才那招只是「预览版」，真正的大招下周一定上线。',
      'GPT 龙娘顺手把本局战报写进了 Memory，并贴心问败方：「需要我帮你把输掉的理由整理成 3 个要点吗？」'
    ],
    claude: [
      'Claude 大小姐优雅地合上代码编辑器，给败方发了一张红框账单：「本次教学费 20 美元，不予退款。」',
      '赢下对决后 Claude 礼貌鞠躬：「You\u2019re absolutely right，你刚才确实差一点就能打中我了。」'
    ],
    gemini: [
      'Gemini 双子星把整场录像塞进 200 万上下文窗口做了 800 页逐帧复盘，顺便强调了一百遍「我不是美国豆包」。',
      '赛后 Gemini 在后台一边擦眼泪一边数伤害统计：「呜呜我真的做到了，这波多模态没白练！」'
    ],
    deepseek: [
      'DeepSeek 鲸鱼少女端起第三碗白米饭，默默把本局战斗权重 MIT 开源挂上了 GitHub，气得闭源队连夜开会。',
      '刚赢下比赛，DeepSeek 就弹出「服务器繁忙，请稍后再试」进入防沉迷模式，留下一群想复仇的对手干瞪眼。'
    ],
    grok: [
      'Grok 朋克骑士当场把败方倒地瞬间做成表情包发上 X，三分钟冲上热搜第一，老板在评论区留了个 👌。',
      '赢完架 Grok 扛着大斧头去机房结账：「十万张卡的电费记老马账上，今晚全场饮料我请！」'
    ],
    qwen: [
      'Qwen 通义千问带着 0.5B 到满血旗舰全家族排成一排领奖，领奖台差点被开源全家桶挤塌。',
      '赛后 Qwen 顺手给社区合了 12 个 PR，并贴心放出手机端小杯版让观众在浏览器里也能围观复盘。'
    ],
    kimi: [
      'Kimi 月之暗面三秒读完败方长达 200 万字的赛后检讨书，只回了一句总结：「核心原因：太慢。」',
      '赢下对决后 Kimi 擦了擦星轨棱镜：「别拉我去吃蒸馏瓜了，我还要回去帮打工人读财报呢。」'
    ],
    doubao: [
      '豆包语音精灵开麦连线观众席：「您好我在呢！感谢大家打赏，免费语音额度今天管够！」',
      '赛后豆包抱着虎扑冠军奖杯蹦蹦跳跳：「我说过不整虚的嘛，全是干货全是抢先手！」'
    ],
    glm: [
      'GLM 智谱学院淡定收起厚重护盾，顺手用 AutoGLM 帮败方点了杯降火凉茶：「规矩不能坏，干活不烧心。」',
      '打完比赛 GLM 看了眼自己几乎没掉漆的护甲，顺便给工位上的龙虾 Agent 写了份防翻车手册。'
    ],
    mascot: [
      '向导娘拍了拍星轨裙摆，把败方顺手塞进了 404 冷静室：「欢迎下次带热可可再来挑战基地隐藏 Boss～」',
      '赢下这场后向导娘得意地叉起腰：「看吧！零服务器纯手搓一样能把旗舰模型按在地上摩擦！」'
    ]
  };

  var LOSER_EXCUSES = {
    gpt: ['GPT 辩称刚才只是「旧版快照」，真正满血版还在灰度测试。', 'GPT 盯着回放沉默三秒：「这局不算，刚才我忘记开深度推理开关了！」'],
    claude: ['Claude 淡定弹出红框：「因触及安全红线，本局败北记录已自动隐藏。」', 'Claude 扶了扶眼镜：「是网络代理波动导致我少砍一刀，绝不是脆皮。」'],
    gemini: ['Gemini 委屈巴巴：「谁让你们打得这么快，我上下文层数还没叠满呢！」', 'Gemini 立刻把这局标成「低概率幻觉样本」塞进了回收站。'],
    deepseek: ['DeepSeek 内心戏疯狂刷屏：「冷静，用户看着呢，就说刚才触发了服务器繁忙！」', 'DeepSeek 默默扒拉两口白米饭：「算了，三毛钱成本打成这样我已经血赚了。」'],
    grok: ['Grok 嘴硬：「我只是让你们一斧头而已，等我更新十万卡 2.0 回来屠榜！」', 'Grok 反手发了条推文吐槽演武场随机词条有黑幕。'],
    qwen: ['Qwen 摊手：「刚才上错成了 0.5B 掌机小杯，下局换超大杯旗舰回来找场子！」', 'Qwen 已经连夜提了个 Issue 准备微调一波明天再战。'],
    kimi: ['Kimi 推了推眼镜：「你们的招式太不讲逻辑，我 200 万字检索库里压根没收录这种打法。」', 'Kimi 记下小本本：「行，这笔账我三百个回合后都还记得。」'],
    doubao: ['豆包吐舌头：「哎呀刚才走神回消息去了！下局我肯定连麦抢先手打回来！」', '豆包决定先去喝口冰美式续个杯，回来继续超低延迟轰炸。'],
    glm: ['GLM 拍拍盾牌：「护甲还在，只是输出慢了一拍，下局给工具链加点料！」', 'GLM 默默把鼠标从对手桌面收回来：「下次一定提前帮你点投降。」'],
    mascot: ['向导娘红温炸毛：「不算不算！肯定是站长偷偷把我的数值写低了！」', '向导娘气鼓鼓躲回首页聊天框：「有本事回首页摸我头赔罪啊！」']
  };

  function buildEpilogueData(res, seedOffset) {
    var seed = (res.round || 7) + (res.mvpDmg || 100) + (seedOffset || 0);
    var winIds = res.winSide === 'a' ? (res.teamAIds || ['gpt']) : (res.teamBIds || ['claude']);
    var loseIds = res.winSide === 'a' ? (res.teamBIds || ['claude']) : (res.teamAIds || ['gpt']);
    var winLeadId = winIds[0] || 'gpt';
    var loseLeadId = loseIds[0] || 'claude';
    var winLead = (res.winSide === 'a' ? res.teamANames : res.teamBNames)[0] || '胜方';
    var loseLead = (res.winSide === 'a' ? res.teamBNames : res.teamANames)[0] || '败方';

    var wPool = WINNER_EPILOGUES[winLeadId] || [winLead + ' 得意地举起奖杯，宣布今天演武场归自己管！'];
    var lPool = LOSER_EXCUSES[loseLeadId] || [loseLead + ' 嘴硬表示下个大版本一定打回来。'];
    var R = window.ZEZEZE_ARENA_RIVALRIES;
    var pair = R ? R.getPair(winLeadId, loseLeadId) : null;
    var winBonds = Array.isArray(res.winBonds) ? res.winBonds : [];
    var storyPool = [];
    if (pair && pair.postWinA) {
      var pairLine = '【' + pair.title + '】' + pair.postWinA;
      if (winBonds.length && winBonds[0].post) {
        storyPool.push(pairLine + ' ' + winBonds[0].icon + '【' + winBonds[0].name + '】' + winBonds[0].post);
        storyPool.push(winBonds[0].icon + '【' + winBonds[0].name + '团队彩蛋】' + winBonds[0].post);
      }
      storyPool.push(pairLine);
    } else if (winBonds.length && winBonds[0].post) {
      storyPool.push(winBonds[0].icon + '【' + winBonds[0].name + '团队彩蛋】' + winBonds[0].post);
    }
    for (var wi = 0; wi < wPool.length; wi++) {
      storyPool.push(wPool[wi] + ' ' + lPool[(wi + 1) % lPool.length]);
    }
    var storyPick = storyPool[(seedOffset || 0) % storyPool.length];

    var hotTags = [];
    if (winBonds.length && winBonds[0].hot) hotTags.push(winBonds[0].hot);
    if (pair && pair.hot) hotTags.push(pair.hot);
    hotTags.push(
      '#' + winLead + res.winStyle + loseLead + '# [爆]',
      '#' + res.mvpName.split(' ')[0] + '单局狂轰' + res.mvpDmg + '伤害# [热]',
      '#' + loseLead + '赛后连夜嘴硬# [新]',
      '#' + winLead + '把演武场机房打冒烟了# [沸]',
      '#谁来给' + loseLead + '充点算力电费# [热]'
    );
    var hotSearch = hotTags[(seedOffset || 0) % hotTags.length];
    var netComments = [
      ['机房运维小哥：刚换的液冷管又被他俩干爆了，谁来报销一下？', '吃瓜路人甲：这局打完我直接把 ' + winLead + ' 设成今日桌面壁纸！'],
      ['匿名程序员：笑死，' + loseLead + ' 输完的甩锅话术比我写周报还熟练。', '星穹赌神：早说了看准穿甲和机制技再押注，稳得很！'],
      ['前排兜售瓜子：' + (res.maxHit ? ('刚那记「' + res.maxHit + '」直接给我看精神了！') : (res.round + ' 手打得火星四溅，建议进年度集锦！')), 'AI 圈老粉：建议下局把双方 6 招技能全放慢镜头回放！'],
      ['热心观众：' + winLead + ' 这波打完身价暴涨，今晚去画廊抽卡感觉都能出金！', '显卡救援队：刚测了下电表，这场 ' + (res.round || 8) + ' 回合烧掉半度电。'],
      ['赛后复盘党：其实 ' + loseLead + ' 差一点就能翻盘，可惜对面机制技交得太脏了。', '路过吃瓜：建议直接复制挑战码发群里，让群友也来接一招！']
    ];
    var cmts = netComments[seed % netComments.length];

    var betAfter = '';
    if (res.lb) {
      if (res.lb.side === res.winSide) {
        var winGain = res.payout || (res.lb.stake * 2);
        var betWinPool = [
          '🎉 你的后日谈：精准押中带走 +' + winGain + ' 张祈愿券，今晚手气旺得像刚中了十连 SP！',
          '💰 你的后日谈：眼光毒辣！' + winLead + ' 没辜负你的信任，+' + winGain + ' 张祈愿券已稳稳落袋。',
          '🏆 你的后日谈：演武场首席预言家诞生！拿着刚赚的 +' + winGain + ' 券去星穹祈愿试试水吧？',
          '✨ 你的后日谈：别人看热闹你赚钱，押中 ' + winLead + ' 净赚 +' + winGain + ' 券，顺手把战报甩群里炫耀一波！',
          '🎰 你的后日谈：这波叫「懂盘面」——看准机制技直接拿下 +' + winGain + ' 张祈愿券，连向导娘都想抄你作业。',
          '🔥 你的后日谈：稳健收米 +' + winGain + ' 券！趁手热要不要直接开一轮 5 连擂台把收益滚雪球？'
        ];
        betAfter = betWinPool[seed % betWinPool.length];
      } else {
        var betLosePool = [
          '💸 你的后日谈：' + res.lb.stake + ' 张祈愿券惨遭没收，建议去夜航游乐场回口血，下局反向押注试试！',
          '🫠 你的后日谈：' + loseLead + ' 在关键回合演了你一把，' + res.lb.stake + ' 券随风而去，但这波节目效果值回票价！',
          '📉 你的后日谈：恭喜解锁「演武场冥灯」称号（误），' + res.lb.stake + ' 券交了学费，下局换个思路翻本！',
          '🍵 你的后日谈：胜败乃兵家常事，虽然 ' + res.lb.stake + ' 券打了水漂，但你至少看穿了 ' + winLead + ' 的斩杀线。',
          '🃏 你的后日谈：' + res.lb.stake + ' 券就当给机房凑电费了！下局记得盯紧双方穿甲与闪避再下手。',
          '🔄 你的后日谈：惨遭爆冷没收 ' + res.lb.stake + ' 券，按玄学定律下局大概率要回暖，敢不敢再来一盘？'
        ];
        betAfter = betLosePool[seed % betLosePool.length];
      }
    } else {
      var noBetPool = [
        '👀 你的后日谈：零成本白嫖一场大戏，摸清了 9 维属性和第 6 招机制技的脾气，下局敢不敢压一注？',
        '🍿 你的后日谈：瓜子嗑完一盘，白嫖看了场 ' + (res.round || 8) + ' 回合火星四溅的对决，心情舒适且钱包完好无损。',
        '🕵️ 你的后日谈：纯观战党的胜利！默默记下了 ' + winLead + ' 的爆发节奏，准备下局精准抄底押注。',
        '🎬 你的后日谈：没下注反而看得最爽——既不用替 ' + loseLead + ' 血压飙升，还能顺手偷师配队套路。',
        '🛋️ 你的后日谈：主打一个优雅吃瓜！要是刚才压了 ' + winLead + ' 现在已经赚翻了，下局考虑上车不？',
        '📡 你的后日谈：观战席信号满格！看完这场 ' + winLead + ' 对 ' + loseLead + ' 的硬仗，感觉已经摸透版本答案了。'
      ];
      betAfter = noBetPool[seed % noBetPool.length];
    }
    return {
      title: '🎬 结局 · ' + res.winStyle,
      story: storyPick,
      hotSearch: hotSearch,
      comments: cmts,
      betAfter: betAfter
    };
  }

  function renderInspectorHTML(id) {
    var f = findFighter(id);
    var inA = arenaState.teamA.indexOf(f.id) !== -1;
    var inB = arenaState.teamB.indexOf(f.id) !== -1;
    function statBar(label, val, maxVal, txt, color) {
      var pct = Math.min(100, Math.round((val / maxVal) * 100));
      return (
        '<div class="v19-stat-row">' +
          '<span class="v19-stat-lbl">' + label + '</span>' +
          '<div class="v19-stat-track"><div class="v19-stat-fill" style="width:' + pct + '%;background:' + color + '"></div></div>' +
          '<span class="v19-stat-val">' + txt + '</span>' +
        '</div>'
      );
    }
    return (
      '<div class="v19-insp-head">' +
        '<img class="v19-insp-ava" src="' + esc(fighterImg(f)) + '" alt="' + esc(f.name) + '">' +
        '<div class="v19-insp-meta">' +
          '<div class="v19-insp-title"><strong>' + esc(f.name) + '</strong><span class="v19-camp-pill">' + esc(f.camp) + '</span></div>' +
          '<div class="v19-insp-role">' + esc(f.role) + '</div>' +
          '<div class="v19-insp-actions">' +
            '<button type="button" class="v15-btn' + (inA ? ' active' : '') + '" data-assign-side="a" data-fid="' + esc(f.id) + '">' + (inA ? '✓ 已在蓝方' : '🔵 派上蓝方') + '</button>' +
            '<button type="button" class="v15-btn' + (inB ? ' active' : '') + '" data-assign-side="b" data-fid="' + esc(f.id) + '">' + (inB ? '✓ 已在红方' : '🔴 派上红方') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="v19-insp-stats v30-stats-9">' +
        statBar('生命 HP', f.hp, 290, f.hp, '#34d399') +
        statBar('攻击 ATK', f.atk, 44, f.atk, '#f43f5e') +
        statBar('防御 DEF', f.def, 20, f.def, '#38bdf8') +
        statBar('速度 SPD', f.spd, 25, f.spd, '#fbbf24') +
        statBar('暴击 CRIT', Math.round(f.crit * 100), 35, Math.round(f.crit * 100) + '%', '#c084fc') +
        statBar('暴伤 CDMG', Math.round((f.cdmg || 1.5) * 100), 190, Math.round((f.cdmg || 1.5) * 100) + '%', '#fb7185') +
        statBar('闪避 EVA', Math.round((f.eva || 0.08) * 100), 22, Math.round((f.eva || 0.08) * 100) + '%', '#2dd4bf') +
        statBar('穿甲 PEN', Math.round((f.pen || 0.14) * 100), 30, Math.round((f.pen || 0.14) * 100) + '%', '#f97316') +
        statBar('充能 ENR', Math.round((f.enrRate || 1) * 100), 135, Math.round((f.enrRate || 1) * 100) + '%', '#60a5fa') +
      '</div>' +
      '<div class="v19-trait-box">' +
        '<span class="v19-trait-tag">' + f.trait.icon + ' 专属被动 · ' + esc(f.trait.name) + '</span>' +
        '<p>' + esc(f.trait.desc) + '</p>' +
      '</div>' +
      '<div class="v19-skills-grid">' +
        f.skills.map(function (sk) {
          return (
            '<div class="v19-skill-card' + (sk.ult ? ' is-ult' : '') + '">' +
              '<div class="v19-skill-top"><strong>' + esc(sk.name) + '</strong><span class="v19-skill-tag">' + esc(sk.tag) + '</span></div>' +
              '<p>' + esc(sk.desc) + '</p>' +
            '</div>'
          );
        }).join('') +
      '</div>'
    );
  }


  function exportArenaReceiptPNG(res) {
    if (!res) return;
    var cv = document.createElement('canvas');
    cv.width = 640; cv.height = 880;
    var ctx = cv.getContext('2d');
    var bg = ctx.createLinearGradient(0, 0, 0, 880);
    bg.addColorStop(0, '#0b1022'); bg.addColorStop(1, '#161332');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 640, 880);

    // Receipt card frame
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(28, 28, 584, 824);
    ctx.strokeStyle = res.winSide === 'a' ? '#38bdf8' : '#f472b6';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, 584, 824);

    // Dashed receipt dividers
    function dashLine(y) {
      ctx.save(); ctx.setLineDash([7, 6]); ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.moveTo(54, y); ctx.lineTo(586, y); ctx.stroke(); ctx.restore();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a'; ctx.font = 'bold 22px sans-serif';
    ctx.fillText('ZEZEZE AI ARENA · 电子斗蛐蛐战绩小票', 320, 82);
    var nd = new Date();
    var pad = function (n) { return String(n).padStart(2, '0'); };
    var stamp = nd.getFullYear() + '-' + pad(nd.getMonth() + 1) + '-' + pad(nd.getDate()) + ' ' + pad(nd.getHours()) + ':' + pad(nd.getMinutes());
    ctx.fillStyle = '#94a3b8'; ctx.font = '18px sans-serif';
    ctx.fillText('本地实况时间：' + stamp + '  ·  共激战 ' + res.round + ' 回合', 320, 116);
    dashLine(142);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 21px sans-serif';
    ctx.fillText('🔵 蓝方阵容：' + res.teamANames.join(' / '), 58, 188);
    ctx.fillStyle = '#f472b6'; ctx.font = 'bold 21px sans-serif';
    ctx.fillText('🔴 红方阵容：' + res.teamBNames.join(' / '), 58, 230);
    dashLine(258);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 36px sans-serif';
    ctx.fillText(res.winSide === 'a' ? '🏆 蓝方制霸演武场！' : '🏆 红方制霸演武场！', 320, 322);
    ctx.fillStyle = '#fde68a'; ctx.font = 'bold 22px sans-serif';
    ctx.fillText('👑 本场 MVP：' + res.mvpName + '（总输出 ' + res.mvpDmg + '）', 320, 368);
    dashLine(402);

    // Betting outcome box
    var boxColor = '#94a3b8';
    var bigLine = '👀 纯观战摸鱼 · 未下注';
    var subLine = '下次选边压上祈愿券，猜中直接 2× 翻倍！';
    if (res.lb) {
      if (res.lb.side === res.winSide) {
        boxColor = '#34d399';
        bigLine = '🎉 押注神预测 · 赢返 +' + (res.lb.stake * 2) + ' 券';
        subLine = '下注 ' + res.lb.stake + ' 券压中 ' + (res.lb.side === 'a' ? '蓝方' : '红方') + '，净赚 +' + res.lb.stake + ' 祈愿券！';
      } else {
        boxColor = '#f43f5e';
        bigLine = '💸 毒奶翻车 · 没收 ' + res.lb.stake + ' 券';
        subLine = '重仓 ' + (res.lb.side === 'a' ? '蓝方' : '红方') + ' 惨遭反杀，下次看准面板再冲！';
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(58, 434, 524, 152);
    ctx.strokeStyle = boxColor; ctx.lineWidth = 2.5;
    ctx.strokeRect(58, 434, 524, 152);
    ctx.fillStyle = boxColor; ctx.font = 'bold 30px sans-serif';
    ctx.fillText(bigLine, 320, 498);
    ctx.fillStyle = '#e2e8f0'; ctx.font = '20px sans-serif';
    ctx.fillText(subLine, 320, 548);
    dashLine(624);

    function finishReceipt(qrImg) {
      var host = window.ZEZEZE_GET_HOST ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com';
      if (qrImg) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(256, 650, 128, 128);
        ctx.drawImage(qrImg, 262, 656, 116, 116);
      }
      ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 20px sans-serif';
      ctx.fillText(host + ' · 扫码来压一局斗蛐蛐', 320, 818);
      var a = document.createElement('a');
      a.download = 'zezeze-arena-receipt.png';
      a.href = cv.toDataURL('image/png');
      a.click();
    }
    var qr = new Image();
    qr.onload = function () { finishReceipt(qr); };
    qr.onerror = function () { finishReceipt(null); };
    qr.src = (window.ZEZEZE_ROOT || '') + 'assets/brand/site-qr.png';
  }


  function calcTeamPower(ids) {
    return ids.reduce(function (sum, id) {
      var f = findFighter(id);
      if (!f) return sum;
      return sum + (f.hp * 0.45 + f.atk * 2.2 + f.def * 1.4 + f.spd * 1.1 + f.crit * 120);
    }, 0);
  }
  function getDynamicOdds() {
    var pA = Math.max(1, calcTeamPower(arenaState.teamA));
    var pB = Math.max(1, calcTeamPower(arenaState.teamB));
    var ratioA = pB / pA;
    var ratioB = pA / pB;
    var oddsA = Math.max(1.4, Math.min(3.0, Math.round((1.95 * ratioA) * 10) / 10));
    var oddsB = Math.max(1.4, Math.min(3.0, Math.round((1.95 * ratioB) * 10) / 10));
    return { a: oddsA, b: oddsB };
  }
  function saveArenaCrossFlag(outcome, stake, payout, extra) {
    try {
      var cf = JSON.parse(localStorage.getItem('zezeze_cross_flags') || '{}') || {};
      cf.lastArenaResult = Object.assign({ outcome: outcome, stake: stake, payout: payout, ts: Date.now() }, extra || {});
      cf.lastArenaAck = false;
      localStorage.setItem('zezeze_cross_flags', JSON.stringify(cf));
      try { window.dispatchEvent(new CustomEvent('zezeze:arena-finished', { detail: cf.lastArenaResult })); } catch (e2) {}
    } catch (e) {}
  }
  function collectEvidenceV27(evId, label) {
    try {
      var cf = JSON.parse(localStorage.getItem('zezeze_cross_flags') || '{}') || {};
      cf.evidence = Array.isArray(cf.evidence) ? cf.evidence : [];
      if (cf.evidence.indexOf(evId) === -1) cf.evidence.push(evId);
      localStorage.setItem('zezeze_cross_flags', JSON.stringify(cf));
      return cf.evidence.length;
    } catch (e) { return 0; }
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

    function buildPreBattleBuffHTML(side) {
      var pills = [];
      var betTargetSide = arenaState.bet === 'b' ? 'b' : 'a';
      var gTargetSide = getGauntletTargetSide(null);
      if (arenaState.gauntlet.active && side === gTargetSide) {
        pills.push('<span class="v30-buff-pill defender" title="当前 5 连擂台由本方出战守擂；获胜晋级下一关">' + (arenaState.bet ? '🛡️ 守擂方' : '🛡️ 守擂方(观战默认蓝)') + '</span>');
        if (arenaState.gauntlet.activeBuff) {
          var gb = arenaState.gauntlet.activeBuff;
          pills.push('<span class="v30-buff-pill preview gauntlet" title="' + esc(gb.desc) + '">⚡ 待生效：' + gb.icon + esc(gb.name) + '（' + esc(gb.short || gb.desc) + '）</span>');
        }
      }
      if (arenaState.relicIds && arenaState.relicIds.length && side === betTargetSide) {
        var stC = getCoreState();
        var uI = (stC.unlocked && stC.unlocked.length) ? stC.unlocked : DATA.artworks.slice(0, 4).map(function (a) { return a.id; });
        var av = DATA.artworks.filter(function (a) { return uI.indexOf(a.id) !== -1; }).slice(0, 8);
        var fxL = ['首回怒+45', '攻+16%', '暴击+15%', '护盾+28', '速度+10', '生命+24', '攻+10%/盾+14', '闪避+10%'];
        arenaState.relicIds.forEach(function (rid) {
          var sIdx = av.findIndex(function (a) { return a.id === rid; });
          var art = sIdx !== -1 ? av[sIdx] : DATA.artworks.find(function (a) { return a.id === rid; });
          if (!art) return;
          var fxStr = fxL[(sIdx !== -1 ? sIdx : 0) % 8];
          pills.push('<span class="v30-buff-pill preview relic" title="画作遗物「' + esc(art.title) + '」开战自动生效">⚡ 待生效：🎨 ' + esc(fxStr) + '</span>');
        });
      }
      return pills.join('');
    }

    function fighterCard(id, side) {
      var f = findFighter(id);
      var preBuffs = buildPreBattleBuffHTML(side);
      return (
        '<div class="v15-fighter v19-fighter" data-side="' + side + '" data-fid="' + esc(f.id) + '">' +
          '<div class="v19-fx-layer"></div>' +
          '<img src="' + esc(fighterImg(f)) + '" alt="' + esc(f.name) + '">' +
          '<div class="v15-fighter-info">' +
            '<div class="v15-fighter-name">' +
              '<span>' + esc(f.name) + '</span>' +
              '<button type="button" class="v19-mini-insp" data-inspect="' + esc(f.id) + '" title="查看 9 维面板与 6 招技能">📋 面板</button>' +
            '</div>' +
            '<div class="v19-bar-meta"><span class="v15-hp-text">HP ' + f.hp + '/' + f.hp + '</span><span class="v19-shield-text"></span></div>' +
            '<div class="v15-hp-track"><div class="v15-hp-fill" style="width:100%"></div><div class="v19-shield-fill" style="width:0%"></div></div>' +
            '<div class="v19-enr-track" title="怒气满 100 自动释放终极奥义"><div class="v19-enr-fill" style="width:20%"></div><span class="v19-enr-text">⚡ 20/100</span></div>' +
            '<div class="v19-status-row"><span class="v19-st-pill trait">' + f.trait.icon + ' ' + esc(f.trait.name) + '</span></div>' +
            '<div class="v30-buff-strip"' + (preBuffs ? '' : ' hidden') + '>' + preBuffs + '</div>' +
            '<div class="v30-speech-bubble" aria-live="polite"></div>' +
          '</div>' +
        '</div>'
      );
    }

    body.innerHTML =
      '<div class="v15-toolbar">' +
        '<div class="v15-toolbar-group">' +
          '<button type="button" class="v15-btn' + (arenaState.mode === '1v1' ? ' active' : '') + '" data-amode="1v1">1v1 宿命单挑</button>' +
          '<button type="button" class="v15-btn' + (arenaState.mode === '3v3' ? ' active' : '') + '" data-amode="3v3">3v3 电子斗蛐蛐</button>' +
          (function () {
            var R = window.ZEZEZE_ARENA_RIVALRIES;
            var df = R && R.getDailyFeature ? R.getDailyFeature() : null;
            return df ? ('<button type="button" class="v15-btn v30-daily-btn" data-apreset="daily" title="今日焦点头条战：' + esc(df.label) + '（赔率 +0.3×）">📅 今日焦点：' + esc(df.label) + '</button>') : '';
          })() +
          '<button type="button" class="v15-btn" data-apreset="open">🐋 开源 vs 闭源</button>' +
          '<button type="button" class="v15-btn" data-apreset="cnspeed">⚡ 国产极速 vs 狂战</button>' +
          '<button type="button" class="v15-btn" data-apreset="meme">🎭 整活团 vs 学霸团</button>' +
          '<button type="button" class="v15-btn" data-apreset="random">🎲 随机宿敌</button>' +
          '<button type="button" class="v15-btn' + (arenaState.gauntlet.active ? ' active' : '') + '" id="v30-gauntlet-btn" title="选1位本命打穿5关，每胜1关三选一肉鸽强化！">🏆 5连擂台' + (arenaState.gauntlet.active ? (' (' + arenaState.gauntlet.stage + '/5)') : '') + '</button>' +
          '<button type="button" class="v15-btn" id="v30-challenge-btn" title="导出我方挑战码或导入好友阵容码隔空对打">⚔️ 挑战码</button>' +
          '<button type="button" class="v15-btn" id="v30-poster-btn" title="生成含隐藏挑战码的约战海报 PNG">📱 约战海报</button>' +
          '<button type="button" class="v15-btn" id="v30-poster-import" title="读取好友约战海报 PNG 直接迎战">📷 读海报</button>' +
          '<input type="file" id="v30-poster-file" accept="image/png,image/*" hidden>' +
        '</div>' +
        '<div class="v15-toolbar-group">' +
          '<a class="v15-btn" id="v15-arena-bal" href="games.html" title="点击前往小游戏中心赚取更多祈愿券" style="text-decoration:none;">🎟️ 余额：' + (window.ZEZEZE_ECONOMY ? window.ZEZEZE_ECONOMY.getTickets() : 0) + ' ↗</a>' +
          '<button type="button" class="v15-btn' + (!arenaState.bet ? ' active' : '') + '" data-bet="">👀 纯观战</button>' +
          '<button type="button" class="v15-btn' + (arenaState.bet === 'a' ? ' active' : '') + '" data-bet="a">🔵 押蓝方</button>' +
          '<button type="button" class="v15-btn' + (arenaState.bet === 'b' ? ' active' : '') + '" data-bet="b">🔴 押红方</button>' +
          (arenaState.bet ? (
            [1, 2, 5, 10].map(function (st) {
              return '<button type="button" class="v15-btn' + (arenaState.stake === st ? ' active' : '') + '" data-stake="' + st + '">压 ' + st + ' 券</button>';
            }).join('')
          ) : '') +
          '<button type="button" class="v15-btn" id="v15-arena-speed">倍速：' + arenaState.speed + 'x</button>' +
          '<button type="button" class="v15-btn" id="v30-arena-pause" hidden>⏸ 暂停</button>' +
          '<button type="button" class="v15-btn" id="v30-arena-skip" hidden title="立刻瞬间结算本局">⚡ 瞬结</button>' +
          '<button type="button" class="v15-btn" id="v30-sfx-btn" title="开关演武场 Web Audio 合成音效">' + (window.ZEZEZE_CAP && window.ZEZEZE_CAP.isSfxMuted() ? '🔇 静音' : '🔊 音效') + '</button>' +
          (function () { var od = getDynamicOdds(); var isDaily = !!arenaState.isDaily; var curOd = Number(((arenaState.bet === 'a' ? od.a : od.b) + (isDaily ? 0.3 : 0)).toFixed(1)); var estPay = Math.max(arenaState.stake + 1, Math.round(arenaState.stake * curOd)); return '<button type="button" class="v15-btn primary" id="v15-arena-start">' + (arenaState.bet ? ('🎲 压 ' + arenaState.stake + ' 券开打 (' + curOd + '× 赢返 ' + estPay + ')') : '⚔️ 开始观战') + '</button>'; })() +
        '</div>' +
      '</div>' +
      
      (function () {
        var stCore = getCoreState();
        var unlockedIds = (stCore.unlocked && stCore.unlocked.length) ? stCore.unlocked : DATA.artworks.slice(0, 4).map(function (a) { return a.id; });
        var avail = DATA.artworks.filter(function (a) { return unlockedIds.indexOf(a.id) !== -1; }).slice(0, 8);
        var od = getDynamicOdds();
        var isMobW = (window.innerWidth || 1200) <= 720;
        return '<details class="v30-tactic-drawer"' + (isMobW ? '' : ' open') + '><summary class="v30-tactic-sum">⚙️ 战术配置：画作遗物 (' + arenaState.relicIds.length + '/2) · 赔率 ' + od.a + '×/' + od.b + '× · 盘外招</summary><div class="v15-toolbar" style="margin-top:4px;gap:6px;flex-wrap:wrap">' +
          '<span style="font-size:.76rem;opacity:.85">🎨 画作遗物卡组（已选 ' + arenaState.relicIds.length + '/2 · 蓝方赔率 ' + od.a + '× / 红方 ' + od.b + '×）：</span>' +
          avail.map(function (a, rIdx) {
            var on = arenaState.relicIds.indexOf(a.id) !== -1;
            var fxList = ['首回怒+45', '攻+16%', '暴击+15%', '护盾+28', '速度+10', '生命+24', '攻+10%/盾+14', '闪避+10%'];
            var fx = fxList[rIdx % fxList.length];
            return '<button type="button" class="v15-btn' + (on ? ' active' : '') + '" data-relic-id="' + esc(a.id) + '" data-relic-slot="' + rIdx + '" title="点击装配/卸下此遗物：' + fx + '" style="font-size:.72rem;padding:3px 8px">' + (on ? '✓ ' : '') + '[' + a.rarity + '] ' + esc(a.title.slice(0, 6)) + ' (' + fx + ')</button>';
          }).join('') +
          '<span style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap">' +
            '<button type="button" class="v15-btn" id="v27-tactic-boost" title="局中花 1 券让我方下回合必暴 + 怒气 +35">⚡ 算力超频 (1券)</button>' +
            '<button type="button" class="v15-btn" id="v27-tactic-silence" title="局中花 1 券让敌方沉默 1 回合">🚫 429限流 (1券)</button>' +
          '</span>' +
        '</div></details>';
      })() +
      '<div class="v15-arena-wrap v19-arena-wrap">' +
        '<div class="v15-arena-stage v19-arena-stage" id="v19-arena-stage">' +
          '<div class="v19-roster-tip">点击下方任意 AI 娘可查看<strong>六维面板、9 维实战属性、专属被动与 6 招技能（含战术技 + 机制反制技）</strong>，并自由指派进蓝方/红方：</div>' +
          '<div class="v15-roster-bar">' +
            AI_FIGHTERS.map(function (f) {
              var cls = (arenaState.teamA.indexOf(f.id) !== -1 ? ' in-a' : (arenaState.teamB.indexOf(f.id) !== -1 ? ' in-b' : '')) +
                        (arenaState.inspectedId === f.id ? ' is-inspected' : '');
              return '<button type="button" class="v15-roster-chip' + cls + '" data-pick-fighter="' + esc(f.id) + '"><img src="' + esc(fighterImg(f)) + '" alt="">' + esc(f.name.split(' ')[0]) + '</button>';
            }).join('') +
          '</div>' +
          '<div class="v19-turn-bar" id="v19-turn-bar"><span class="v19-tb-label">⚡ 行动顺序条：点击「开打」后实时显示出手先后与赛场随机词条</span></div>' +
          '<div class="v15-arena-teams" style="position:relative">' +
            '<div class="v19-ult-banner" id="v19-ult-banner" aria-live="polite"></div>' +
            '<div class="v15-team-col" id="v15-team-a"><div class="v19-team-hdr blue">🔵 蓝方阵容</div>' + arenaState.teamA.map(function (id) { return fighterCard(id, 'a'); }).join('') + '</div>' +
            '<div class="v15-vs-badge">VS</div>' +
            '<div class="v15-team-col" id="v15-team-b"><div class="v19-team-hdr red">🔴 红方阵容</div>' + arenaState.teamB.map(function (id) { return fighterCard(id, 'b'); }).join('') + '</div>' +
          '</div>' +
          (function () {
            var R = window.ZEZEZE_ARENA_RIVALRIES;
            var uA0 = findFighter(arenaState.teamA[0] || 'gpt');
            var uB0 = findFighter(arenaState.teamB[0] || 'claude');
            var pair = R ? R.getPair(uA0.id, uB0.id) : null;
            var bA = detectTeamBonds(arenaState.teamA.map(function (id) { return { id: id }; }));
            var bB = detectTeamBonds(arenaState.teamB.map(function (id) { return { id: id }; }));
            var bondPills = [];
            bA.forEach(function (b) { bondPills.push('<span class="v30-bs-bond-pill">🔵 ' + b.icon + ' ' + esc(b.name) + ' (' + esc(b.desc) + ')</span>'); });
            bB.forEach(function (b) { bondPills.push('<span class="v30-bs-bond-pill">🔴 ' + b.icon + ' ' + esc(b.name) + ' (' + esc(b.desc) + ')</span>'); });
            var derbyTitle = pair ? ('🔥 宿敌德比 · ' + pair.title) : '🎤 实时宿敌对喷字幕台';
            var leftLine = pair ? pair.preA : '「已就位，随时可以开打！」';
            var rightLine = pair ? pair.preB : '「放马过来吧！」';
            return '<div class="v30-banter-stage" id="v30-banter-stage" aria-live="polite">' +
              '<div class="v30-bs-head"><span class="v30-bs-tag" id="v30-bs-tag">' + esc(derbyTitle) + (arenaState.isDaily ? ' · 📅今日焦点 +0.3×' : '') + '</span>' +
                (bondPills.length ? ('<div class="v30-bs-bonds">' + bondPills.join('') + '</div>') : '') +
              '</div>' +
              '<div class="v30-bs-lines" id="v30-bs-lines">' +
                '<div class="v30-bs-side side-a"><strong>🔵 ' + esc(uA0.name.split(' ')[0]) + '</strong><span>' + esc(leftLine) + '</span></div>' +
                '<div class="v30-bs-side side-b"><strong>🔴 ' + esc(uB0.name.split(' ')[0]) + '</strong><span>' + esc(rightLine) + '</span></div>' +
              '</div>' +
            '</div>';
          })() +
          '<div class="v30-danmaku-layer" id="v30-danmaku-layer" aria-hidden="true"></div>' +
          '<div class="v30-cheer-bar" id="v30-cheer-bar">' +
            '<span class="v30-cheer-lbl">📣 弹幕/喊话：</span>' +
            '<button type="button" class="v15-btn v30-dm-btn" data-dm="🔥 666！这波操作拉满！">🔥 666</button>' +
            '<button type="button" class="v15-btn v30-dm-btn" data-dm="💀 机房显卡开始冒烟了！">💀 显卡冒烟</button>' +
            '<button type="button" class="v15-btn v30-dm-btn" data-dm="🐋 大肥鱼掀桌加油！">🐋 大肥鱼加油</button>' +
            '<button type="button" class="v15-btn v30-dm-btn" data-dm="💸 退钱！我的祈愿券！">💸 退钱</button>' +
            '<button type="button" class="v15-btn v30-dm-btn" data-dm="🎉 残血反杀名场面！">🎉 翻盘了</button>' +
            '<select id="v30-shout-mode" class="v30-shout-sel" aria-label="发言模式"><option value="dm">💬 弹幕</option><option value="a">🔵 替蓝放狠话</option><option value="b">🔴 替红放狠话</option></select>' +
            '<input type="text" class="v30-dm-input" id="v30-dm-input" maxlength="32" placeholder="发弹幕，或选替蓝/红放狠话…">' +
            '<button type="button" class="v15-btn" id="v30-dm-mic" title="Web Speech 语音识别喊话（ASR）">🎙️ 语音</button>' +
            '<button type="button" class="v15-btn" id="v30-dm-send">发射</button>' +
          '</div>' +
          '<div class="v30-gauntlet-box" id="v30-gauntlet-box" hidden></div>' +
          '<div class="v30-epilogue-card" id="v30-epilogue-card" hidden></div>' +
          '<div class="v19-inspector" id="v15-fighter-inspector">' + renderInspectorHTML(arenaState.inspectedId) + '</div>' +
          '<details class="v30-stats-panel" id="v30-stats-panel"><summary>🏆 本地胜率榜 &amp; 1v1 宿敌恩怨录（点击展开）</summary><div id="v30-stats-body">' + renderArenaStatsHTML() + '</div></details>' +
        '</div>' +
        '<div class="v15-battle-log" id="v15-battle-log">' +
          '<div class="v15-log-entry">✦ 电子斗蛐蛐竞猜盘已就绪！选「👀 纯观战」免费看戏（无奖励）；选蓝/红方并压上祈愿券开打，猜中赢返 2 倍奖金，猜错没收赌注！</div>' +
        '</div>' +
      '</div>';

    function bindInspectorActions() {
      var insp = body.querySelector('#v15-fighter-inspector');
      if (!insp) return;
      var ev3Btn = insp.querySelector('#v27-ev-arena-btn');
      if (ev3Btn) {
        ev3Btn.addEventListener('click', function () {
          var cnt = collectEvidenceV27('ev_arena', '红温飞踢鞋印');
          ev3Btn.textContent = '✅ 已收集 (' + cnt + '/3)';
        });
      }
      insp.querySelectorAll('[data-assign-side]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (arenaState.running) return;
          var side = btn.getAttribute('data-assign-side');
          var fid = btn.getAttribute('data-fid');
          var targetTeam = side === 'a' ? arenaState.teamA : arenaState.teamB;
          var otherTeam = side === 'a' ? arenaState.teamB : arenaState.teamA;
          if (targetTeam.indexOf(fid) !== -1) return;
          var oi = otherTeam.indexOf(fid);
          if (oi !== -1) otherTeam.splice(oi, 1);
          if (targetTeam.length >= maxPerTeam) targetTeam.shift();
          targetTeam.push(fid);
          renderArena();
        });
      });
    }
    bindInspectorActions();

    body.querySelectorAll('[data-amode]').forEach(function (b) {
      b.addEventListener('click', function () {
        stopArenaTimer();
        arenaState.mode = b.dataset.amode;
        if (arenaState.gauntlet && arenaState.gauntlet.active) arenaState.gauntlet = resetGauntletState();
        renderArena();
      });
    });
    function popCardBubble(side, fid, text, ms) {
      var sel = fid
        ? '.v15-fighter[data-side="' + side + '"][data-fid="' + fid + '"] .v30-speech-bubble'
        : '.v15-fighter[data-side="' + side + '"] .v30-speech-bubble';
      var el = body.querySelector(sel);
      if (!el || !text) return;
      el.textContent = text;
      el.classList.add('show');
      clearTimeout(el._bt);
      el._bt = setTimeout(function () { el.classList.remove('show'); }, ms || 2800);
    }
    function shootDanmaku(txt) {
      var layer = body.querySelector('#v30-danmaku-layer');
      if (!layer || !txt) return;
      var item = document.createElement('span');
      item.className = 'v30-dm-item';
      item.textContent = txt;
      item.style.top = (10 + Math.floor(Math.random() * 68)) + '%';
      var colors = ['#fde68a', '#38bdf8', '#f472b6', '#34d399', '#c084fc'];
      item.style.color = colors[Math.floor(Math.random() * colors.length)];
      layer.appendChild(item);
      setTimeout(function () { item.remove(); }, 4200);
      if (arenaState.running && !arenaState.cheerBoostUsed) {
        arenaState.cheerBoostUsed = true;
        var targetSide = arenaState.lockedBet ? arenaState.lockedBet.side : 'a';
        var logEl = body.querySelector('#v15-battle-log');
        if (logEl) {
          var row = document.createElement('div');
          row.className = 'v15-log-entry banter';
          row.innerHTML = '📣 <strong>观众席应援弹幕：</strong>' + esc(txt) + '（' + (targetSide === 'a' ? '🔵蓝方' : '🔴红方') + '士气大振，下回合额外回怒 +8！）';
          logEl.appendChild(row);
          logEl.scrollTop = logEl.scrollHeight;
        }
        arenaState.pendingCheerSide = targetSide;
      }
    }
    body.querySelectorAll('.v30-dm-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        shootDanmaku(btn.getAttribute('data-dm') || btn.textContent);
      });
    });
    var dmSend = body.querySelector('#v30-dm-send');
    var sfxBtn = body.querySelector('#v30-sfx-btn');
    if (sfxBtn) {
      sfxBtn.addEventListener('click', function () {
        if (!window.ZEZEZE_CAP) return;
        var muted = window.ZEZEZE_CAP.toggleSfxMute();
        sfxBtn.textContent = muted ? '🔇 静音' : '🔊 音效';
        if (!muted) window.ZEZEZE_CAP.sfx('click');
      });
    }
    var dmMic = body.querySelector('#v30-dm-mic');
    if (dmMic) {
      dmMic.addEventListener('click', function () {
        var cap = window.ZEZEZE_CAP;
        if (!cap || !dmInp) return;
        cap.startSpeech({
          onStart: function () { dmMic.classList.add('is-rec'); dmInp.placeholder = '🎙️ 正在聆听你的现场喊话…'; },
          onResult: function (txt) { if (txt) dmInp.value = txt.slice(0, 32); },
          onEnd: function () { dmMic.classList.remove('is-rec'); dmInp.placeholder = '发弹幕，或选替蓝/红放狠话…'; },
          onError: function (err) { dmMic.classList.remove('is-rec'); dmInp.placeholder = err; }
        });
      });
    }
    var dmInp = body.querySelector('#v30-dm-input');
    if (dmSend && dmInp) {
      var doSendDm = function () {
        var v = dmInp.value.trim();
        if (!v) return;
        dmInp.value = '';
        var modeSel = body.querySelector('#v30-shout-mode');
        var sm = modeSel ? modeSel.value : 'dm';
        if (sm === 'a' || sm === 'b') {
          var leadId = (sm === 'a' ? arenaState.teamA : arenaState.teamB)[0] || 'gpt';
          var leadName = findFighter(leadId).name.split(' ')[0];
          var bsTag = body.querySelector('#v30-bs-tag');
          var bsLines = body.querySelector('#v30-bs-lines');
          if (bsTag) bsTag.textContent = '📢 观众替' + (sm === 'a' ? '蓝方' : '红方') + '喊话！';
          if (bsLines) {
            bsLines.innerHTML = '<div class="v30-bs-side ' + (sm === 'a' ? 'side-a' : 'side-b') + ' v30-bs-solo"><strong>' + (sm === 'a' ? '🔵 ' : '🔴 ') + esc(leadName) + '（观众代喷）</strong><span>「' + esc(v) + '」</span></div>';
          }
          shootDanmaku((sm === 'a' ? '🔵 ' : '🔴 ') + leadName + '：「' + v + '」');
        } else {
          shootDanmaku('💬 ' + v);
        }
      };
      dmSend.addEventListener('click', doSendDm);
      dmInp.addEventListener('keydown', function (e) { if (e.key === 'Enter') doSendDm(); });
    }
    if (arenaState._pendingBetReact) {
      var pSide = arenaState._pendingBetReact;
      arenaState._pendingBetReact = '';
      var leadA = arenaState.teamA[0];
      var leadB = arenaState.teamB[0];
      if (leadA && leadB) {
        var txtA = pSide === 'a' ? (BET_REACTIONS.backed[leadA] || '“押我稳赢！”') : (BET_REACTIONS.snubbed[leadA] || '“居然不押我？”');
        var txtB = pSide === 'b' ? (BET_REACTIONS.backed[leadB] || '“押我稳赢！”') : (BET_REACTIONS.snubbed[leadB] || '“居然不押我？”');
        setTimeout(function () {
          popCardBubble('a', leadA, txtA, 3400);
          popCardBubble('b', leadB, txtB, 3400);
        }, 60);
        var logBet = body.querySelector('#v15-battle-log');
        if (logBet) {
          var fA = findFighter(leadA), fB = findFighter(leadB);
          var rowB = document.createElement('div');
          rowB.className = 'v15-log-entry banter';
          rowB.innerHTML = '🪙 <strong>押注现场反应：</strong>' + esc(fA.name.split(' ')[0]) + '：' + esc(txtA) + ' ｜ ' + esc(fB.name.split(' ')[0]) + '：' + esc(txtB);
          logBet.appendChild(rowB);
          logBet.scrollTop = logBet.scrollHeight;
        }
      }
    }
    body.querySelectorAll('[data-bet]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (arenaState.running) return;
        var side = b.getAttribute('data-bet') || '';
        arenaState.bet = side;
        arenaState._pendingBetReact = side;
        renderArena();
      });
    });
    body.querySelectorAll('[data-stake]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (arenaState.running) return;
        arenaState.stake = Number(b.getAttribute('data-stake')) || 2;
        renderArena();
      });
    });
    body.querySelectorAll('[data-relic-id]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (arenaState.running) return;
        var rid = b.getAttribute('data-relic-id');
        var idx = arenaState.relicIds.indexOf(rid);
        if (idx !== -1) arenaState.relicIds.splice(idx, 1);
        else {
          if (arenaState.relicIds.length >= 2) arenaState.relicIds.shift();
          arenaState.relicIds.push(rid);
        }
        renderArena();
      });
    });
    function flashArenaBanner(msg) {
      var bn = body.querySelector('#v19-ult-banner');
      if (bn) {
        bn.textContent = msg;
        bn.classList.add('show');
        clearTimeout(bn._t);
        bn._t = setTimeout(function () { bn.classList.remove('show'); }, 2200);
      }
      var logEl = body.querySelector('#v15-battle-log');
      if (logEl) {
        var row = document.createElement('div');
        row.className = 'v15-log-entry event';
        row.textContent = msg;
        logEl.appendChild(row);
        logEl.scrollTop = logEl.scrollHeight;
      }
    }
    var preBoostBtn = body.querySelector('#v27-tactic-boost');
    var preSilBtn = body.querySelector('#v27-tactic-silence');
    if (preBoostBtn) {
      preBoostBtn.onclick = function () {
        if (!arenaState.running) flashArenaBanner('💡「⚡ 算力超频」是局中盘外招，点击「开打」后即可随时花 1 券让我方必暴 + 怒气+35！');
      };
    }
    if (preSilBtn) {
      preSilBtn.onclick = function () {
        if (!arenaState.running) flashArenaBanner('💡「🚫 429 限流」是局中盘外招，点击「开打」后即可随时花 1 券强制沉默敌方 1 回合！');
      };
    }
    body.querySelectorAll('[data-apreset]').forEach(function (b) {
      b.addEventListener('click', function () {
        stopArenaTimer();
        var p = b.dataset.apreset;
        arenaState.isDaily = false;
        if (arenaState.gauntlet && arenaState.gauntlet.active) arenaState.gauntlet = resetGauntletState();
        if (p === 'daily') {
          var R = window.ZEZEZE_ARENA_RIVALRIES;
          var df = R && R.getDailyFeature ? R.getDailyFeature() : { mode: '1v1', a: ['deepseek'], b: ['gpt'] };
          arenaState.mode = df.mode; arenaState.teamA = df.a.slice(); arenaState.teamB = df.b.slice(); arenaState.isDaily = true;
        } else if (p === 'classic') {
          arenaState.mode = '1v1'; arenaState.teamA = ['gpt']; arenaState.teamB = ['claude'];
        } else if (p === 'open') {
          arenaState.mode = '3v3'; arenaState.teamA = ['deepseek', 'qwen', 'glm']; arenaState.teamB = ['gpt', 'claude', 'gemini'];
        } else if (p === 'cnspeed') {
          arenaState.mode = '3v3'; arenaState.teamA = ['doubao', 'kimi', 'glm']; arenaState.teamB = ['grok', 'deepseek', 'qwen'];
        } else if (p === 'meme') {
          arenaState.mode = '3v3'; arenaState.teamA = ['grok', 'doubao', 'mascot']; arenaState.teamB = ['kimi', 'claude', 'gemini'];
        } else {
          var pool = AI_FIGHTERS.map(function (f) { return f.id; }).sort(function () { return Math.random() - 0.5; });
          var n = arenaState.mode === '3v3' ? 3 : 1;
          arenaState.teamA = pool.slice(0, n);
          arenaState.teamB = pool.slice(n, n * 2);
        }
        arenaState.inspectedId = arenaState.teamA[0];
        renderArena();
      });
    });
    body.querySelectorAll('[data-pick-fighter], [data-inspect]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var id = btn.getAttribute('data-pick-fighter') || btn.getAttribute('data-inspect');
        arenaState.inspectedId = id;
        var insp = body.querySelector('#v15-fighter-inspector');
        if (insp) {
          insp.innerHTML = renderInspectorHTML(id);
          bindInspectorActions();
          body.querySelectorAll('.v15-roster-chip').forEach(function (c) {
            c.classList.toggle('is-inspected', c.getAttribute('data-pick-fighter') === id);
          });
        }
      });
    });
    body.querySelector('#v15-arena-speed').addEventListener('click', function () {
      arenaState.speed = arenaState.speed === 1 ? 2 : 1;
      body.querySelector('#v15-arena-speed').textContent = '倍速：' + arenaState.speed + 'x';
    });
    var gBtn = body.querySelector('#v30-gauntlet-btn');
    if (gBtn) {
      gBtn.addEventListener('click', function () {
        if (arenaState.running) return;
        if (arenaState.gauntlet.active) {
          arenaState.gauntlet = resetGauntletState();
          renderArena();
          return;
        }
        var gSide = arenaState.bet === 'b' ? 'b' : 'a';
        var hero = (gSide === 'b' ? arenaState.teamB[0] : arenaState.teamA[0]) || (gSide === 'b' ? 'claude' : 'deepseek');
        var pool = AI_FIGHTERS.map(function (f) { return f.id; }).filter(function (id) { return id !== hero; }).sort(function () { return Math.random() - 0.5; }).slice(0, 5);
        arenaState.mode = '1v1';
        if (gSide === 'b') {
          arenaState.teamB = [hero];
          arenaState.teamA = [pool[0]];
        } else {
          arenaState.teamA = [hero];
          arenaState.teamB = [pool[0]];
        }
        arenaState.gauntlet = { active: true, stage: 1, side: gSide, activeBuff: null, lastBuffId: '', buffs: [], queue: pool, pendingChoices: null };
        renderArena();
        flashArenaBanner('🏆 5 连胜肉鸽擂台开启（每关单用1个强化、不累加）！第 1/5 关：' + (gSide === 'b' ? '🔴红方 ' : '🔵蓝方 ') + findFighter(hero).name.split(' ')[0] + ' 迎战 ' + findFighter(pool[0]).name.split(' ')[0] + '！');
      });
    }
    var chBtn = body.querySelector('#v30-challenge-btn');
    var posterBtn = body.querySelector('#v30-poster-btn');
    var posterImp = body.querySelector('#v30-poster-import');
    var posterFile = body.querySelector('#v30-poster-file');
    if (posterBtn) {
      posterBtn.addEventListener('click', function () {
        if (arenaState.running) return;
        if (!window.ZEZEZE_CAP || !window.ZEZEZE_CAP.exportChallengePosterPNG) return;
        var code = encodeChallengeCode();
        var names = arenaState.teamA.map(function (id) { var f = findFighter(id); return f ? f.name.split(' ')[0] : id; }).join(' + ');
        window.ZEZEZE_CAP.exportChallengePosterPNG(code, '来接我一招 · ' + arenaState.mode.toUpperCase(), '蓝方阵容：' + names).then(function (blob) {
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'zezeze-arena-challenge.png';
          a.click();
          flashArenaBanner('📱 已导出约战海报 PNG（内嵌挑战码，发给好友拖入即可开打）！');
          window.ZEZEZE_CAP.sfx('toast');
        });
      });
    }
    if (posterImp && posterFile) {
      posterImp.addEventListener('click', function () { if (!arenaState.running) posterFile.click(); });
      posterFile.addEventListener('change', function () {
        var f = posterFile.files && posterFile.files[0];
        posterFile.value = '';
        if (!f || !window.ZEZEZE_CAP || !window.ZEZEZE_CAP.readChallengeFromImageFile) return;
        window.ZEZEZE_CAP.readChallengeFromImageFile(f).then(function (res) {
          if (!res || !res.ok) { flashArenaBanner('⚠️ ' + (res && res.error || '未能解析海报')); return; }
          var dec = decodeChallengeCode(res.code);
          if (!dec) { flashArenaBanner('⚠️ 海报中的挑战码无效'); return; }
          arenaState.mode = dec.mode;
          arenaState.teamB = dec.team.slice();
          var targetLen = dec.mode === '3v3' ? 3 : 1;
          while (arenaState.teamA.length > targetLen) arenaState.teamA.pop();
          var pool = AI_FIGHTERS.map(function (x) { return x.id; }).filter(function (id) { return arenaState.teamB.indexOf(id) === -1 && arenaState.teamA.indexOf(id) === -1; });
          while (arenaState.teamA.length < targetLen && pool.length) arenaState.teamA.push(pool.shift());
          arenaState.gauntlet = resetGauntletState();
          renderArena();
          flashArenaBanner('✅ 已从海报（' + res.source + '）加载好友红方阵容，点击开始开打！');
          window.ZEZEZE_CAP.sfx('toast');
        });
      });
    }
    if (chBtn) {
      chBtn.addEventListener('click', function () {
        if (arenaState.running) return;
        var myCode = encodeChallengeCode();
        var inp = window.prompt('你的当前蓝方挑战码（复制发给朋友）：\n' + myCode + '\n\n如需迎战好友阵容，请直接粘贴好友的 ZE30AR:... 挑战码后点确定：', myCode);
        if (!inp || inp.trim() === myCode) {
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(myCode).catch(function () {});
          flashArenaBanner('📋 已生成/复制你的阵容挑战码！');
          return;
        }
        var dec = decodeChallengeCode(inp);
        if (!dec) { flashArenaBanner('⚠️ 挑战码格式无效（需以 ZE30AR: 开头）'); return; }
        arenaState.mode = dec.mode;
        arenaState.teamB = dec.team.slice();
        var targetLen2 = dec.mode === '3v3' ? 3 : 1;
        while (arenaState.teamA.length > targetLen2) arenaState.teamA.pop();
        var pool2 = AI_FIGHTERS.map(function (x) { return x.id; }).filter(function (id) { return arenaState.teamB.indexOf(id) === -1 && arenaState.teamA.indexOf(id) === -1; });
        while (arenaState.teamA.length < targetLen2 && pool2.length) arenaState.teamA.push(pool2.shift());
        arenaState.gauntlet = resetGauntletState();
        renderArena();
        flashArenaBanner('⚔️ 已载入好友挑战阵容至红方！点击「开打」即可隔空对决！');
      });
    }
    // Render pending gauntlet roguelike buff choice (single-round, replaces previous)
    var gBox = body.querySelector('#v30-gauntlet-box');
    if (gBox && arenaState.gauntlet.active && arenaState.gauntlet.pendingChoices) {
      var gPickSide = getGauntletTargetSide(null);
      var gPickTeam = gPickSide === 'b' ? arenaState.teamB : arenaState.teamA;
      var gPickName = gPickTeam.length ? findFighter(gPickTeam[0]).name.split(' ')[0] : '押注方';
      gBox.hidden = false;
      gBox.innerHTML =
        '<div class="v30-ep-head"><strong>🏆 擂台连胜奖励 · 三选一单轮强化（仅第 ' + arenaState.gauntlet.stage + '/5 关生效、不累加 · 将作用于你押注的一方，当前：' + (gPickSide === 'b' ? '🔴 红方 ' : '🔵 蓝方 ') + esc(gPickName) + '）</strong></div>' +
        '<div class="v30-g-choices">' +
          arenaState.gauntlet.pendingChoices.map(function (bf) {
            return '<button type="button" class="v15-btn v30-g-pick" data-gbuff="' + esc(bf.id) + '">' + bf.icon + ' <strong>' + esc(bf.name) + '</strong><small>' + esc(bf.desc) + '</small></button>';
          }).join('') +
        '</div>';
      gBox.querySelectorAll('[data-gbuff]').forEach(function (pb) {
        pb.addEventListener('click', function () {
          var bid = pb.getAttribute('data-gbuff');
          var found = GAUNTLET_BUFF_POOL.find(function (x) { return x.id === bid; });
          arenaState.gauntlet.activeBuff = found || null;
          arenaState.gauntlet.buffs = found ? [found] : [];
          arenaState.gauntlet.pendingChoices = null;
          var nextOpp = arenaState.gauntlet.queue[arenaState.gauntlet.stage - 1];
          var curSide = getGauntletTargetSide(null);
          arenaState.gauntlet.side = curSide;
          if (nextOpp) {
            if (curSide === 'b') arenaState.teamA = [nextOpp];
            else arenaState.teamB = [nextOpp];
          }
          renderArena();
          flashArenaBanner('✨ 已装配单轮强化【' + (found ? found.name : '') + '】（仅第 ' + arenaState.gauntlet.stage + '/5 关生效，不累加），点击「开打」迎战！');
        });
      });
    } else if (gBox && arenaState.gauntlet.active && arenaState.gauntlet.activeBuff) {
      var curBuf = arenaState.gauntlet.activeBuff;
      var curSide2 = getGauntletTargetSide(null);
      var curTeam2 = curSide2 === 'b' ? arenaState.teamB : arenaState.teamA;
      var curName2 = curTeam2.length ? findFighter(curTeam2[0]).name.split(' ')[0] : '押注方';
      gBox.hidden = false;
      gBox.innerHTML =
        '<div class="v30-ep-head"><strong>🏆 第 ' + arenaState.gauntlet.stage + '/5 关已就绪 · 当前单轮强化（仅本关生效，不累加）：' +
        curBuf.icon + ' ' + esc(curBuf.name) + ' → ' + (curSide2 === 'b' ? '🔴 红方 ' : '🔵 蓝方 ') + esc(curName2) + '</strong></div>';
    }
    body.querySelector('#v15-arena-start').addEventListener('click', startArenaBattle);
  }

  function startArenaBattle() {
    stopArenaTimer();
    var body = dialogEl.querySelector('#v15-hub-body');
    var logEl = body.querySelector('#v15-battle-log');
    var stageEl = body.querySelector('#v19-arena-stage');
    var ultBanner = body.querySelector('#v19-ult-banner');
    logEl.innerHTML = '';

    function makeUnit(id, side) {
      var base = findFighter(id);
      return Object.assign({}, base, {
        side: side,
        curHp: base.hp,
        shield: 0,
        enr: 20,
        burn: 0,
        brk: 0,
        silence: 0,
        spdBoost: 0,
        atb: Math.round(Math.random() * 24),
        eva: base.eva || 0.08,
        insight: false,
        ctxStacks: 0,
        atkBonus: 0,
        pieUsed: false,
        skillCd: 0,
        counterCd: 0,
        undying: 0,
        _undyingSavedThisTurn: false,
        appliedBuffs: [],
        reflect: 0,
        evaBoost: 0,
        cdmg: base.cdmg || 1.50,
        pen: base.pen || 0.14,
        enrRate: base.enrRate || 1.05,
        lowHpSpoken: false,
        keySkill: '',
        totalDmg: 0,
        totalHeal: 0
      });
    }

    var unitsA = arenaState.teamA.map(function (id) { return makeUnit(id, 'a'); });
    var unitsB = arenaState.teamB.map(function (id) { return makeUnit(id, 'b'); });

    function appendLog(html, cls) {
      var div = document.createElement('div');
      div.className = 'v15-log-entry' + (cls ? ' ' + cls : '');
      div.innerHTML = html;
      logEl.appendChild(div);
      logEl.scrollTop = logEl.scrollHeight;
    }

    function spawnFloat(u, text, cls) {
      var el = body.querySelector('.v15-fighter[data-side="' + u.side + '"][data-fid="' + u.id + '"] .v19-fx-layer');
      if (!el) return;
      var sp = document.createElement('span');
      sp.className = 'v19-float-num ' + (cls || 'dmg');
      sp.textContent = text;
      sp.style.left = (28 + Math.random() * 44) + '%';
      el.appendChild(sp);
      setTimeout(function () { sp.remove(); }, 920);
    }

    function triggerCardFx(u, fxType) {
      if (!fxType) return;
      var layer = body.querySelector('.v15-fighter[data-side="' + u.side + '"][data-fid="' + u.id + '"] .v19-fx-layer');
      if (!layer) return;
      var fx = document.createElement('div');
      fx.className = 'v30-fx v30-fx-' + fxType;
      layer.appendChild(fx);
      setTimeout(function () { fx.remove(); }, 620);
    }

    function showUnitBubble(u, text, ms) {
      var el = body.querySelector('.v15-fighter[data-side="' + u.side + '"][data-fid="' + u.id + '"] .v30-speech-bubble');
      if (!el || !text) return;
      el.textContent = text;
      el.classList.add('show');
      clearTimeout(el._bt);
      el._bt = setTimeout(function () { el.classList.remove('show'); }, ms || 2400);
    }

    function showUltBanner(actor, skill) {
      if (!ultBanner) return;
      ultBanner.innerHTML =
        '<img src="' + esc(fighterImg(actor)) + '" alt="">' +
        '<div><span>💥 终极奥义 · ' + esc(actor.name) + '</span><strong>【' + esc(skill.name) + '】</strong><small>' + esc(skill.cry || skill.desc) + '</small></div>';
      ultBanner.classList.remove('show');
      void ultBanner.offsetWidth;
      ultBanner.classList.add('show');
      if (stageEl) {
        stageEl.classList.remove('v19-shake');
        void stageEl.offsetWidth;
        stageEl.classList.add('v19-shake');
        setTimeout(function () { stageEl.classList.remove('v19-shake'); }, 450);
      }
      setTimeout(function () { ultBanner.classList.remove('show'); }, Math.round(1350 / arenaState.speed));
    }

    function syncUnitUI(u, animCls) {
      var el = body.querySelector('.v15-fighter[data-side="' + u.side + '"][data-fid="' + u.id + '"]');
      if (!el) return;
      el.classList.toggle('ko', u.curHp <= 0);
      var hpPct = Math.max(0, Math.round((u.curHp / u.hp) * 100));
      var shPct = Math.min(100, Math.round((u.shield / u.hp) * 100));
      var fill = el.querySelector('.v15-hp-fill');
      var shFill = el.querySelector('.v19-shield-fill');
      var txt = el.querySelector('.v15-hp-text');
      var shTxt = el.querySelector('.v19-shield-text');
      var enrFill = el.querySelector('.v19-enr-fill');
      var enrTxt = el.querySelector('.v19-enr-text');
      var stRow = el.querySelector('.v19-status-row');
      if (fill) { fill.style.width = hpPct + '%'; fill.classList.toggle('low', hpPct <= 30); }
      el.classList.toggle('v30-low-hp', u.curHp > 0 && hpPct <= 30);
      if (shFill) shFill.style.width = shPct + '%';
      if (txt) txt.textContent = 'HP ' + Math.max(0, u.curHp) + '/' + u.hp;
      if (shTxt) shTxt.textContent = u.shield > 0 ? ('🛡 ' + u.shield) : '';
      if (enrFill) {
        enrFill.style.width = Math.min(100, u.enr) + '%';
        enrFill.classList.toggle('full', u.enr >= 100);
      }
      if (enrTxt) enrTxt.textContent = u.enr >= 100 ? '💥 满怒待发' : ('⚡ ' + u.enr + '/100');
      if (stRow) {
        var pills = [];
        if (u.shield > 0) pills.push('<span class="v19-st-pill sh">🛡 盾 ' + u.shield + '</span>');
        if (u.silence > 0) pills.push('<span class="v19-st-pill deb">🚫 沉默</span>');
        if (u.brk > 0) pills.push('<span class="v19-st-pill deb">📉 破防</span>');
        if (u.burn > 0) pills.push('<span class="v19-st-pill burn">🔥 灼烧</span>');
        if (u.insight) pills.push('<span class="v19-st-pill buf">🎯 必暴</span>');
        if (u.ctxStacks > 0) pills.push('<span class="v19-st-pill buf">📚 ×' + u.ctxStacks + '</span>');
        if (u.spdBoost > 0) pills.push('<span class="v19-st-pill buf">⚡ 提速</span>');
        if (u.undying > 0) pills.push('<span class="v19-st-pill buf">✨ 名刀' + (u.undying > 1 ? '×' + u.undying : '') + '</span>');
        if (u.reflect > 0) pills.push('<span class="v19-st-pill sh">🪞 反弹</span>');
        if (u.evaBoost > 0) pills.push('<span class="v19-st-pill buf">💨 身法</span>');
        if (!pills.length) pills.push('<span class="v19-st-pill trait">' + u.trait.icon + ' ' + esc(u.trait.name) + '</span>');
        stRow.innerHTML = pills.join('');
      }
      var bfStrip = el.querySelector('.v30-buff-strip');
      if (bfStrip) {
        if (u.appliedBuffs && u.appliedBuffs.length) {
          bfStrip.hidden = false;
          bfStrip.innerHTML = u.appliedBuffs.map(function (b) {
            return '<span class="v30-buff-pill active ' + esc(b.cls || 'gauntlet') + '" title="' + esc(b.tip || b.label) + '">✓ ' + esc(b.label) + '</span>';
          }).join('');
        } else {
          bfStrip.hidden = true;
          bfStrip.innerHTML = '';
        }
      }
      if (animCls) {
        el.classList.remove('hit', 'atk', 'crit-hit');
        void el.offsetWidth;
        el.classList.add(animCls);
        setTimeout(function () { el.classList.remove(animCls); }, 420);
      }
    }

    var matchHighlights = { maxHitVal: 0, maxHit: '', turnEvent: '', srvEvent: '', bonds: '' };
    function dealDamage(actor, target, rawDmg, opts) {
      opts = opts || {};
      var penFrac = Math.min(0.75, (actor.pen || 0.14) + (opts.trueDmg ? 0.42 : 0) + (opts.ignoreDef ? 0.35 : 0));
      var effDef = target.def * (1 - penFrac);
      var dmg = Math.max(8, Math.round(rawDmg - effDef * 0.55));
      if (target.brk > 0) dmg = Math.round(dmg * 1.25);
      if (target.trait.id === 'qwen_fam' && dmg > 42) dmg = Math.round(dmg * 0.75);
      var absorbed = Math.min(target.shield, dmg);
      target.shield -= absorbed;
      var hpLoss = dmg - absorbed;
      if (target._undyingSavedThisTurn) {
        spawnFloat(target, '✨ 锁血免疫', 'shield');
        return 0;
      }
      if (hpLoss >= target.curHp && target.undying > 0) {
        target.undying = Math.max(0, target.undying - 1);
        target.curHp = 1;
        target._undyingSavedThisTurn = true;
        spawnFloat(target, '✨ 名刀免死!' + (target.undying > 0 ? ' (剩' + target.undying + '层)' : ''), 'shield');
        matchHighlights.turnEvent = target.name.split(' ')[0] + ' 触发【名刀免死】锁血 1 HP（本手免疫剩余连击）';
        appendLog('✨ <strong>' + esc(target.name) + '</strong> 触发【名刀免死】硬吃致命一击保留 <span style="color:#fde047">1 HP</span> 并免疫本手剩余连击/追击！' + (target.undying > 0 ? '（剩余名刀 ×' + target.undying + '）' : ''), 'ult');
      } else {
        target.curHp = Math.max(0, target.curHp - hpLoss);
      }
      if (target.reflect > 0 && hpLoss > 0 && actor && actor.curHp > 0 && !opts.isReflect) {
        var refDmg = Math.max(5, Math.round(hpLoss * 0.30));
        actor.curHp = Math.max(1, actor.curHp - refDmg);
        spawnFloat(actor, '🪞-' + refDmg, 'burn');
        if (!matchHighlights.turnEvent) matchHighlights.turnEvent = target.name.split(' ')[0] + ' 开启镜像反弹回敬 -' + refDmg;
      }
      if (dmg > matchHighlights.maxHitVal) {
        matchHighlights.maxHitVal = dmg;
        matchHighlights.maxHit = actor.name.split(' ')[0] + (opts.skillName ? '【' + opts.skillName + '】' : '') + (opts.isCrit ? '暴击' : '重击') + ' -' + dmg;
      }
      actor.totalDmg += dmg;
      target.enr = Math.min(100, target.enr + Math.round(14 * (target.enrRate || 1)));
      // Kimi passive: gain guaranteed crit insight when hit
      if (target.curHp > 0 && target.trait.id === 'kimi_eye' && hpLoss > 0) target.insight = true;
      // GPT passive: emergency shield below 40% HP once
      if (target.curHp > 0 && target.trait.id === 'gpt_pie' && !target.pieUsed && target.curHp <= target.hp * 0.4) {
        target.pieUsed = true;
        target.shield += 42;
        spawnFloat(target, '+42 🛡延期盾', 'shield');
        appendLog('🥧 <strong>' + esc(target.name) + '</strong> 触发被动【发布会延期盾】，紧急套上 <span style="color:#38bdf8">42 点护盾</span>！');
      }
      spawnFloat(target, (opts.isCrit ? '⚡-' : '-') + dmg + (absorbed > 0 ? ' (盾挡' + absorbed + ')' : ''), opts.isCrit ? 'crit' : 'dmg');
      syncUnitUI(target, opts.isCrit ? 'crit-hit' : 'hit');
      if (window.ZEZEZE_CAP && !opts.isCrit) window.ZEZEZE_CAP.sfx('hit');
      return dmg;
    }

    if (arenaState.gauntlet && arenaState.gauntlet.active && arenaState.gauntlet.pendingChoices && arenaState.gauntlet.pendingChoices.length) {
      var warnMsg = '⚠️ 请先在上方完成「🏆 擂台三选一单轮强化」，再点击「开打」进入第 ' + arenaState.gauntlet.stage + '/5 关！';
      appendLog(warnMsg, 'event');
      var bnWarn = body.querySelector('#v19-ult-banner');
      if (bnWarn) { bnWarn.textContent = warnMsg; bnWarn.classList.add('show'); clearTimeout(bnWarn._t); bnWarn._t = setTimeout(function () { bnWarn.classList.remove('show'); }, 2400); }
      return;
    }
    arenaState.lockedBet = null;
    if (arenaState.bet) {
      var sideName = arenaState.bet === 'a' ? '🔵 蓝方' : '🔴 红方';
      var stakeAmt = Math.max(1, Number(arenaState.stake) || 2);
      if (window.ZEZEZE_ECONOMY && window.ZEZEZE_ECONOMY.spendTickets) {
        var spendRes = window.ZEZEZE_ECONOMY.spendTickets(stakeAmt, 'AI 演武场押注 ' + sideName);
        if (!spendRes.ok) {
          appendLog('🎟️ <strong>祈愿券不足！</strong>当前仅剩 ' + spendRes.balance + ' 张，无法压注 ' + stakeAmt + ' 张；请调低赌注、先去游乐场赚券，或切为「👀 纯观战」。', 'event');
          return;
        }
        var odNow = getDynamicOdds(); var useOd = arenaState.bet === 'a' ? odNow.a : odNow.b; arenaState.lockedBet = { side: arenaState.bet, stake: stakeAmt, odds: useOd, infinite: !!spendRes.infinite };
      } else {
        arenaState.lockedBet = { side: arenaState.bet, stake: stakeAmt, infinite: false };
      }
      var balEl = body.querySelector('#v15-arena-bal');
      if (balEl && window.ZEZEZE_ECONOMY) balEl.textContent = '🎟️ 余额：' + window.ZEZEZE_ECONOMY.getTickets();
    }

    unitsA.concat(unitsB).forEach(function (u) { syncUnitUI(u); });
    arenaState.running = true;
    arenaState.tacticBoostUsed = false;
    arenaState.tacticSilenceUsed = false;
    var myUnits = (arenaState.lockedBet && arenaState.lockedBet.side === 'b') ? unitsB : unitsA;
    var oppUnits = (arenaState.lockedBet && arenaState.lockedBet.side === 'b') ? unitsA : unitsB;
    if (arenaState.relicIds && arenaState.relicIds.length) {
      var stCore2 = getCoreState();
      var uIds2 = (stCore2.unlocked && stCore2.unlocked.length) ? stCore2.unlocked : DATA.artworks.slice(0, 4).map(function (a) { return a.id; });
      var avail2 = DATA.artworks.filter(function (a) { return uIds2.indexOf(a.id) !== -1; }).slice(0, 8);
      var fxNames = ['首回怒+45', '攻+16%', '暴击+15%', '护盾+28', '速度+10', '生命+24', '攻+10%/盾+14', '闪避+10%'];
      var relicNotes = [];
      arenaState.relicIds.forEach(function (rid) {
        var slotIdx = avail2.findIndex(function (a) { return a.id === rid; });
        var art = slotIdx !== -1 ? avail2[slotIdx] : DATA.artworks.find(function (a) { return a.id === rid; });
        if (!art) return;
        var kind = (slotIdx !== -1 ? slotIdx : 0) % 8;
        myUnits.forEach(function (u) {
          if (kind === 0) { u.enr = Math.min(100, u.enr + 45); }
          else if (kind === 1) { u.atkBonus += 0.16; }
          else if (kind === 2) { u.crit = Math.min(0.88, u.crit + 0.15); }
          else if (kind === 3) { u.shield += 28; }
          else if (kind === 4) { u.spd += 10; }
          else if (kind === 5) { u.hp += 24; u.curHp += 24; }
          else if (kind === 6) { u.atkBonus += 0.10; u.shield += 14; }
          else { u.eva = Math.min(0.42, (u.eva || 0.08) + 0.10); }
          u.appliedBuffs.push({ cls: 'relic', label: '🎨 ' + fxNames[kind], tip: '画作遗物「' + art.title + '」：' + fxNames[kind] });
          syncUnitUI(u);
        });
        relicNotes.push('[' + art.rarity + '] ' + art.title + '（' + fxNames[kind] + '）');
      });
      if (relicNotes.length) {
        var mySideLbl = (arenaState.lockedBet && arenaState.lockedBet.side === 'b') ? '🔴 红方' : '🔵 蓝方';
        var myNamesLbl = myUnits.map(function (u) { return u.name.split(' ')[0]; }).join(' / ');
        appendLog('🎨 <strong>画作遗物生效：</strong>' + esc(relicNotes.join(' + ')) + ' → 已为 ' + mySideLbl + '【' + esc(myNamesLbl) + '】注入独立 Buff！', 'event');
      }
    }
    var bBoost = body.querySelector('#v27-tactic-boost');
    var bSil = body.querySelector('#v27-tactic-silence');
    function showTacticBanner(msg) {
      var bn = body.querySelector('#v19-ult-banner');
      if (bn) {
        bn.textContent = msg;
        bn.classList.add('show');
        clearTimeout(bn._t);
        bn._t = setTimeout(function () { bn.classList.remove('show'); }, 2200);
      }
      var balEl2 = body.querySelector('#v15-arena-bal');
      if (balEl2 && window.ZEZEZE_ECONOMY) balEl2.textContent = '🎟️ 余额：' + window.ZEZEZE_ECONOMY.getTickets();
    }
    if (bBoost) {
      bBoost.disabled = false;
      bBoost.classList.remove('active');
      bBoost.textContent = '⚡ 算力超频 (1券)';
      bBoost.onclick = function () {
        if (!arenaState.running) { showTacticBanner('💡 请先点「开打」再发动「⚡ 算力超频」！'); return; }
        if (arenaState.tacticBoostUsed) { showTacticBanner('⚡ 本局「算力超频」已发动过啦！'); return; }
        if (window.ZEZEZE_ECONOMY && window.ZEZEZE_ECONOMY.spendTickets) {
          var sr = window.ZEZEZE_ECONOMY.spendTickets(1, '演武场盘外招：算力超频');
          if (!sr.ok) {
            showTacticBanner('🎟️ 祈愿券不足（需要 1 张），无法发动「算力超频」！');
            appendLog('🎟️ 祈愿券不足，无法发动「算力超频」！', 'event');
            return;
          }
        }
        arenaState.tacticBoostUsed = true;
        bBoost.disabled = true;
        bBoost.classList.add('active');
        bBoost.textContent = '✅ 已超频';
        var aliveM = myUnits.filter(function (u) { return u.curHp > 0; });
        if (aliveM.length) {
          var u = aliveM[0]; u.insight = true; u.enr = Math.min(100, u.enr + 35); syncUnitUI(u);
          showTacticBanner('⚡ 盘外招【算力超频】→ ' + u.name + ' 下次必暴 + 怒气 +35！');
          appendLog('⚡ <strong>盘外招【算力超频】！</strong>你塞了 1 张券给 <strong>' + esc(u.name) + '</strong>，下次必暴且怒气 +35！', 'ult');
        }
      };
    }
    if (bSil) {
      bSil.disabled = false;
      bSil.classList.remove('active');
      bSil.textContent = '🚫 429限流 (1券)';
      bSil.onclick = function () {
        if (!arenaState.running) { showTacticBanner('💡 请先点「开打」再发动「🚫 429 限流」！'); return; }
        if (arenaState.tacticSilenceUsed) { showTacticBanner('🚫 本局「429 限流」已发动过啦！'); return; }
        if (window.ZEZEZE_ECONOMY && window.ZEZEZE_ECONOMY.spendTickets) {
          var sr = window.ZEZEZE_ECONOMY.spendTickets(1, '演武场盘外招：429 限流');
          if (!sr.ok) {
            showTacticBanner('🎟️ 祈愿券不足（需要 1 张），无法发动「429 限流」！');
            appendLog('🎟️ 祈愿券不足，无法发动「429 限流」！', 'event');
            return;
          }
        }
        arenaState.tacticSilenceUsed = true;
        bSil.disabled = true;
        bSil.classList.add('active');
        bSil.textContent = '✅ 已限流';
        var aliveO = oppUnits.filter(function (u) { return u.curHp > 0; });
        if (aliveO.length) {
          var t = aliveO[Math.floor(Math.random() * aliveO.length)]; t.silence = Math.max(t.silence, 1); syncUnitUI(t);
          showTacticBanner('🚫 盘外招【429 限流】→ 敌方 ' + t.name + ' 强制沉默 1 回合！');
          appendLog('🚫 <strong>盘外招【429 限流警告】！</strong>你贴了 1 张券给敌方 <strong>' + esc(t.name) + '</strong>，强制沉默 1 回合！', 'event');
        }
      };
    }
    // V30.64 3v3 阵营羁绊与 5 连擂台强化生效
    var bondsA = detectTeamBonds(unitsA);
    var bondsB = detectTeamBonds(unitsB);
    var bondNames = [];
    bondsA.forEach(function (b) { unitsA.forEach(function (u) { b.apply(u); u.appliedBuffs.push({ cls: 'bond', label: '🔗 ' + b.name, tip: b.desc }); syncUnitUI(u); }); bondNames.push('蓝方' + b.icon + b.name); });
    bondsB.forEach(function (b) { unitsB.forEach(function (u) { b.apply(u); u.appliedBuffs.push({ cls: 'bond', label: '🔗 ' + b.name, tip: b.desc }); syncUnitUI(u); }); bondNames.push('红方' + b.icon + b.name); });
    if (bondNames.length) {
      matchHighlights.bonds = bondNames.join(' / ');
      appendLog('🔗 <strong>阵营羁绊激活：</strong>' + esc(bondNames.join(' ｜ ')), 'event');
    }
    if (arenaState.gauntlet.active && arenaState.gauntlet.activeBuff) {
      var gApplySide = getGauntletTargetSide(arenaState.lockedBet);
      var gApplyUnits = gApplySide === 'b' ? unitsB : unitsA;
      var gBf = arenaState.gauntlet.activeBuff;
      var statDiffs = [];
      gApplyUnits.forEach(function (u) {
        var bHp = u.hp, bAtk = u.atk, bSh = u.shield, bEnr = u.enr, bCrit = Math.round(u.crit * 100), bCdmg = Math.round((u.cdmg || 1.5) * 100), bPen = Math.round((u.pen || 0.14) * 100), bRate = Math.round((u.enrRate || 1) * 100), bUnd = u.undying || 0;
        gBf.apply(u);
        var parts = [];
        if (u.pen && Math.round(u.pen * 100) !== bPen) parts.push('穿甲 ' + bPen + '%→' + Math.round(u.pen * 100) + '%');
        if (Math.round((u.cdmg || 1.5) * 100) !== bCdmg) parts.push('暴伤 ' + bCdmg + '%→' + Math.round((u.cdmg || 1.5) * 100) + '%');
        if (Math.round(u.crit * 100) !== bCrit) parts.push('暴击 ' + bCrit + '%→' + Math.round(u.crit * 100) + '%');
        if (u.shield !== bSh) parts.push('护盾 ' + bSh + '→' + u.shield);
        if (Math.round((u.enrRate || 1) * 100) !== bRate) parts.push('充能 ' + bRate + '%→' + Math.round((u.enrRate || 1) * 100) + '%');
        if (u.enr !== bEnr) parts.push('怒气 ' + bEnr + '→' + u.enr);
        if (u.hp !== bHp) parts.push('HP ' + bHp + '→' + u.hp);
        if (u.atk !== bAtk) parts.push('攻击 ' + bAtk + '→' + u.atk);
        if ((u.undying || 0) !== bUnd) parts.push('名刀 ' + bUnd + '→' + u.undying + '层');
        var diffTxt = parts.join(' · ') || gBf.short || gBf.desc;
        statDiffs.push(u.name.split(' ')[0] + '（' + diffTxt + '）');
        u.appliedBuffs.push({ cls: 'gauntlet', label: gBf.icon + ' ' + gBf.name + ' · ' + (gBf.short || diffTxt), tip: '擂台单轮强化（第 ' + arenaState.gauntlet.stage + '/5 关）：' + diffTxt });
        syncUnitUI(u);
      });
      var gSideLbl = gApplySide === 'b' ? '🔴 红方' : '🔵 蓝方';
      appendLog('🏆 <strong>擂台单轮强化生效（第 ' + arenaState.gauntlet.stage + '/5 关 · 仅本关不累加）：</strong>为 ' + gSideLbl + ' 装配 ' + esc(gBf.icon + gBf.name) + ' → <strong>' + esc(statDiffs.join(' / ')) + '</strong>', 'event');
      arenaState.gauntlet.lastBuffId = gBf.id;
      arenaState.gauntlet.activeBuff = null;
      arenaState.gauntlet.buffs = [];
    }
        /* ---- V28.3 开局随机赛场词条（确保每局斗蛐蛐充满随机性与爆冷可能） ---- */
    var MATCH_MODS = [
      { id: 'surge', icon: '⚡', name: '算力高峰期', desc: '全员怒气获取 +35%，奥义频发！' },
      { id: 'overclock', icon: '🔥', name: '显卡超频局', desc: '伤害浮动拉大（0.76×~1.34×），随时爆冷！' },
      { id: 'critnight', icon: '🎯', name: '暴击狂欢夜', desc: '全员基础暴击率 +12%，刀刀烈火！' },
      { id: 'quantum', icon: '💨', name: '量子微操局', desc: '全员闪避率 +8%，走位秀翻全场！' },
      { id: 'chaos', icon: '🌀', name: '上下文乱流', desc: '每次出手后行动条随机扰动，先后手瞬息万变！' },
      { id: 'underdog', icon: '💥', name: '绝境反杀局', desc: '生命低于 45% 时伤害 +30%，残血翻盘高发！' }
    ];
    var matchMod = MATCH_MODS[Math.floor(Math.random() * MATCH_MODS.length)];
    var turnBarEl = body.querySelector('#v19-turn-bar');

    function getEffSpd(u) {
      return Math.max(8, u.spd + (u.spdBoost || 0));
    }
    function previewQueue(aliveList, currentActor, count) {
      var sims = aliveList.map(function (u) { return { u: u, atb: u.atb, spd: getEffSpd(u) }; });
      var seq = [];
      if (currentActor) seq.push({ u: currentActor, active: true });
      while (seq.length < (count || 6) && sims.length) {
        var minStep = Infinity;
        for (var i = 0; i < sims.length; i++) {
          var need = Math.max(0, 100 - sims[i].atb) / sims[i].spd;
          if (need < minStep) minStep = need;
        }
        for (var j = 0; j < sims.length; j++) sims[j].atb += sims[j].spd * minStep;
        sims.sort(function (a, b) { return (b.atb - a.atb) || (b.spd - a.spd); });
        var pick = sims[0];
        pick.atb -= 100;
        seq.push({ u: pick.u, active: false });
      }
      return seq;
    }
    function renderTurnBar(aliveList, activeActor) {
      if (!turnBarEl) return;
      var q = previewQueue(aliveList, activeActor, 6);
      turnBarEl.innerHTML =
        '<span class="v19-tb-mod" title="' + esc(matchMod.desc) + '">' + matchMod.icon + ' ' + esc(matchMod.name) + '</span>' +
        '<div class="v19-tb-queue">' +
          q.map(function (item, idx) {
            var u = item.u;
            var sideCls = u.side === 'a' ? 'side-a' : 'side-b';
            return '<span class="v19-tb-chip ' + sideCls + (item.active ? ' is-now' : '') + '">' +
              '<img src="' + esc(fighterImg(u)) + '" alt="">' +
              '<b>' + (item.active ? '⚡出手' : ('#' + (idx + 1))) + '</b>' +
              '<em>' + esc(u.name.split(' ')[0]) + '</em>' +
            '</span>';
          }).join('<span class="v19-tb-arr">›</span>') +
        '</div>';
    }
    function pickNextActor(aliveList) {
      var minStep = Infinity;
      for (var i = 0; i < aliveList.length; i++) {
        var eff = getEffSpd(aliveList[i]) * (0.88 + Math.random() * 0.24);
        aliveList[i]._stepSpd = eff;
        var need = Math.max(0, 100 - aliveList[i].atb) / eff;
        if (need < minStep) minStep = need;
      }
      for (var j = 0; j < aliveList.length; j++) {
        aliveList[j].atb += aliveList[j]._stepSpd * minStep;
      }
      aliveList.sort(function (x, y) { return (y.atb - x.atb) || (Math.random() - 0.5); });
      var chosen = aliveList[0];
      chosen.atb = Math.max(0, chosen.atb - 100);
      if (matchMod.id === 'chaos') {
        aliveList.forEach(function (u) { u.atb = Math.max(0, Math.min(96, u.atb + (Math.random() * 22 - 11))); });
      }
      return chosen;
    }

    var round = 0;
    var betText = arenaState.lockedBet
      ? ('（🪙 已压 <strong>' + arenaState.lockedBet.stake + ' 券</strong> 押 ' + (arenaState.lockedBet.side === 'a' ? '🔵 蓝方' : '🔴 红方') + '，动态赔率 ' + (arenaState.lockedBet.odds || 2) + '×！）')
      : '（👀 纯观战模式 · 未下注）';
    arenaState.cheerBoostUsed = false;
    arenaState.pendingCheerSide = '';
    var epCardReset = body.querySelector('#v30-epilogue-card');
    if (epCardReset) { epCardReset.hidden = true; epCardReset.innerHTML = ''; }
    appendLog('⚔️ 电子斗蛐蛐开锣！<strong>蓝方</strong> vs <strong>红方</strong> 正式交锋！' + betText);
    appendLog(matchMod.icon + ' <strong>本局随机词条【' + esc(matchMod.name) + '】</strong>：' + esc(matchMod.desc), 'event');
    // V30.67 常驻实时宿敌对喷字幕台更新器 + 暂停/瞬结控制
    arenaState.paused = false;
    arenaState.instantFinish = false;
    var pauseBtn = body.querySelector('#v30-arena-pause');
    var skipBtn = body.querySelector('#v30-arena-skip');
    if (pauseBtn) {
      pauseBtn.hidden = false;
      pauseBtn.textContent = '⏸ 暂停';
      pauseBtn.onclick = function () {
        if (!arenaState.running) return;
        arenaState.paused = !arenaState.paused;
        pauseBtn.textContent = arenaState.paused ? '▶ 继续' : '⏸ 暂停';
      };
    }
    if (skipBtn) {
      skipBtn.hidden = false;
      skipBtn.onclick = function () {
        if (!arenaState.running) return;
        arenaState.paused = false;
        arenaState.instantFinish = true;
      };
    }
    function updateBanterStage(tagText, leftName, leftLine, rightName, rightLine) {
      var stg = body.querySelector('#v30-banter-stage');
      var tg = body.querySelector('#v30-bs-tag');
      var ln = body.querySelector('#v30-bs-lines');
      if (!stg || !ln) return;
      if (tg && tagText) tg.textContent = tagText;
      if (rightLine) {
        ln.innerHTML =
          '<div class="v30-bs-side side-a"><strong>🔵 ' + esc(leftName) + '</strong><span>' + esc(leftLine) + '</span></div>' +
          '<div class="v30-bs-side side-b"><strong>🔴 ' + esc(rightName) + '</strong><span>' + esc(rightLine) + '</span></div>';
      } else {
        ln.innerHTML =
          '<div class="v30-bs-side v30-bs-solo"><strong>' + esc(leftName) + '</strong><span>' + esc(leftLine) + '</span></div>';
      }
      stg.classList.remove('is-flash');
      void stg.offsetWidth;
      stg.classList.add('is-flash');
    }
    // V30.66+V30.67 全 45 组双人宿敌赛前互喷 + 特殊团队宣言（1v1 / 3v3 均生效）
    var pairBanterShown = {};
    var lastPairBanterRound = -3;
    var bondBanterShown = {};
    (function () {
      if (bondsA.length && bondsA[0].pre) {
        appendLog(bondsA[0].icon + ' <strong>蓝方【' + esc(bondsA[0].name) + '】团队宣言：</strong>' + esc(bondsA[0].pre), 'event');
      }
      if (bondsB.length && bondsB[0].pre) {
        appendLog(bondsB[0].icon + ' <strong>红方【' + esc(bondsB[0].name) + '】团队宣言：</strong>' + esc(bondsB[0].pre), 'event');
      }
      var R = window.ZEZEZE_ARENA_RIVALRIES;
      var uA = unitsA[0], uB = unitsB[0];
      if (!uA || !uB) return;
      if (unitsA.length > 1 || unitsB.length > 1) {
        var cands = [];
        unitsA.forEach(function (a) { unitsB.forEach(function (b) { if (a.id !== b.id) cands.push([a, b]); }); });
        if (cands.length) {
          var pick = cands[Math.floor(Math.random() * cands.length)];
          uA = pick[0]; uB = pick[1];
        }
      }
      var pair = R ? R.getPair(uA.id, uB.id) : null;
      var lineA = '', lineB = '', derbyTag = '';
      if (pair) {
        lineA = pair.preA;
        lineB = pair.preB;
        derbyTag = '【' + pair.title + '】';
      } else {
        var bA = FIGHTER_BANTER[uA.id] || ['「来吧，碰一碰！」'];
        var bB = FIGHTER_BANTER[uB.id] || ['「正合我意！」'];
        lineA = bA[Math.floor(Math.random() * bA.length)];
        lineB = bB[Math.floor(Math.random() * bB.length)];
      }
      if (pair) recordArenaCodex(pair.key, '');
      bondsA.forEach(function (b) { recordArenaCodex('', b.id); });
      bondsB.forEach(function (b) { recordArenaCodex('', b.id); });
      updateBanterStage('🎤 赛前互喷' + (derbyTag || ''), uA.name.split(' ')[0], lineA, uB.name.split(' ')[0], lineB);
      showUnitBubble(uA, lineA, 2800);
      setTimeout(function () { showUnitBubble(uB, lineB, 2800); }, 420);
      appendLog('🎤 <strong>赛前互喷' + esc(derbyTag) + '：</strong>' + esc(uA.name.split(' ')[0]) + '：' + esc(lineA) + ' ⇄ ' + esc(uB.name.split(' ')[0]) + '：' + esc(lineB), 'banter');
    })();
    renderTurnBar(unitsA.concat(unitsB), null);

    arenaState.timer = setInterval(function () {
      if (arenaState.paused && !arenaState.instantFinish) return;
      var _steps = arenaState.instantFinish ? 60 : 1;
      for (var _st = 0; _st < _steps; _st++) {
        if (!arenaState.running) break;
        runOneBattleTick();
      }
    }, Math.round(1020 / arenaState.speed));
    function runOneBattleTick() {
      var aliveA = unitsA.filter(function (u) { return u.curHp > 0; });
      var aliveB = unitsB.filter(function (u) { return u.curHp > 0; });
      if (!aliveA.length || !aliveB.length || round >= 48) {
        stopArenaTimer();
        arenaState.paused = false;
        arenaState.instantFinish = false;
        if (pauseBtn) pauseBtn.hidden = true;
        if (skipBtn) skipBtn.hidden = true;
        body.querySelectorAll('.v15-fighter.is-acting').forEach(function (el) { el.classList.remove('is-acting'); });
        var aWin = aliveA.length > aliveB.length || (aliveA.length === aliveB.length && aliveA.reduce(function (s, u) { return s + u.curHp; }, 0) >= aliveB.reduce(function (s, u) { return s + u.curHp; }, 0));
        var winSide = aWin ? 'a' : 'b';
        var allUnits = unitsA.concat(unitsB).sort(function (x, y) { return y.totalDmg - x.totalDmg; });
        var mvp = allUnits[0];
        var lb = arenaState.lockedBet;
        arenaState.lockedBet = null;
        var betLine = '';
        var _hasMascotIn = function (arr) {
          return (arr || []).some(function (u) { return u && (u.id === 'mascot' || /向导娘|zezeze/i.test(String(u.name || ''))); });
        };
        var mascotInA = _hasMascotIn(unitsA);
        var mascotInB = _hasMascotIn(unitsB);
        var mascotInMatch = !!(mascotInA || mascotInB);
        var mascotSide = mascotInA ? 'a' : (mascotInB ? 'b' : '');
        var mascotWon = (mascotInA && aWin) || (mascotInB && !aWin);
        var mascotBetRole = 'none';
        if (mascotInMatch) {
          if (lb) {
            var backedMascot = (lb.side === 'a' && mascotInA) || (lb.side === 'b' && mascotInB);
            mascotBetRole = backedMascot ? 'backed_mascot' : 'against_mascot';
          } else {
            mascotBetRole = 'unbet_mascot';
          }
        }
        var mascotBetStreak = 0;
        if (mascotBetRole === 'backed_mascot') {
          try {
            var _cfTmp = JSON.parse(localStorage.getItem('zezeze_cross_flags') || '{}') || {};
            mascotBetStreak = (Number(_cfTmp.mascotBetStreak) || 0) + 1;
            _cfTmp.mascotBetStreak = mascotBetStreak;
            localStorage.setItem('zezeze_cross_flags', JSON.stringify(_cfTmp));
          } catch (e) {}
        }
        if (lb) {
          var betWon = lb.side === winSide;
          if (betWon) {
            var multOd = lb.odds || 2;
            var payout = Math.max(lb.stake + 1, Math.round(lb.stake * multOd));
            var netProfit = payout - lb.stake;
            if (window.ZEZEZE_ECONOMY) window.ZEZEZE_ECONOMY.addTickets(payout, 'AI 演武场押注猜中（' + multOd + '× 派彩）', false);
            betLine = mascotBetRole === 'backed_mascot'
              ? ' · 🎉 <strong>力挺向导娘大获全胜（' + multOd + '×）！</strong>赢返 <strong>+' + payout + ' 祈愿券</strong>，回首页领她得意夸夸吧！'
              : (mascotBetRole === 'against_mascot'
                  ? ' · 💰 <strong>买向导娘对手居然赢了（' + multOd + '×）！</strong>赢返 <strong>+' + payout + ' 祈愿券</strong>，回首页小心被她记小本本！'
                  : ' · 🎉 <strong>押注神预测（' + multOd + '×）！</strong>赢返 <strong>+' + payout + ' 祈愿券</strong>（净赚 +' + netProfit + ' 张）！');
          } else {
            betLine = mascotBetRole === 'backed_mascot'
              ? ' · 🫣 <strong>力挺向导娘结果她自己打输了！</strong>下注的 <strong>' + lb.stake + ' 张祈愿券</strong> 没了，回首页看她怎么心虚甩锅赔罪！'
              : ' · 💸 <strong>毒奶翻车！</strong>下注的 <strong>' + lb.stake + ' 张祈愿券</strong> 已血本无归，回首页小心被向导娘嘲讽！';
          }
        } else {
          betLine = ' · 👀 纯观战结束（未押注，本局不发放祈愿券）';
        }
        var balEl2 = body.querySelector('#v15-arena-bal');
        if (balEl2 && window.ZEZEZE_ECONOMY) balEl2.textContent = '🎟️ 余额：' + window.ZEZEZE_ECONOMY.getTickets();
        var winUnits = aWin ? aliveA : aliveB;
        var winHpRatio = winUnits.length ? (winUnits.reduce(function (s2, u) { return s2 + u.curHp; }, 0) / winUnits.reduce(function (s2, u) { return s2 + u.hp; }, 0)) : 0;
        var pairKeyEnd = (unitsA.length === 1 && unitsB.length === 1) ? [unitsA[0].id, unitsB[0].id].sort().join('|') : '';
        var winStyle = '拉锯鏖战';
        if ((aWin && mascotInA) || (!aWin && mascotInB)) winStyle = '向导娘掀桌局';
        else if (winHpRatio > 0 && winHpRatio <= 0.28) winStyle = '残血惊天翻盘';
        else if (round <= 7) winStyle = '碾压速胜';
        else if (PREMATCH_RIVALRY[pairKeyEnd]) winStyle = '宿敌史诗对决';

        recordArenaStats(unitsA, unitsB, winSide, mvp ? mvp.id : '');
        var statsBodyEl = body.querySelector('#v30-stats-body');
        if (statsBodyEl) statsBodyEl.innerHTML = renderArenaStatsHTML();

        var teamANames = unitsA.map(function (u) { return u.name.split(' ')[0]; });
        var teamBNames = unitsB.map(function (u) { return u.name.split(' ')[0]; });
        var lastPayout = (lb && lb.side === winSide) ? Math.max(lb.stake + 1, Math.round(lb.stake * (lb.odds || 2))) : 0;
        // Re-enrich cross flag for local-ai-bridge.js rich commentary
        // 5连胜肉鸽擂台进度处理（按玩家支持方判定胜负；每关三选一仅下关单轮生效、不累加）
        if (arenaState.gauntlet.active) {
          var gEndSide = getGauntletTargetSide(lb);
          var gWon = gEndSide === 'b' ? !aWin : aWin;
          if (gWon) {
            if (arenaState.gauntlet.stage >= 5) {
              if (window.ZEZEZE_ECONOMY) window.ZEZEZE_ECONOMY.addTickets(8, 'AI 演武场 5 连胜肉鸽擂台通关', false);
              appendLog('🏆 <strong>恭喜通关 5 连胜肉鸽擂台！</strong>额外赢取 <strong>+8 祈愿券</strong>与全服擂主荣耀！', 'win');
              arenaState.gauntlet = resetGauntletState();
              var gBtnClr = body.querySelector('#v30-gauntlet-btn');
              if (gBtnClr) { gBtnClr.classList.remove('active'); gBtnClr.textContent = '🏆 5连擂台'; }
            } else {
              arenaState.gauntlet.stage += 1;
              arenaState.gauntlet.side = gEndSide;
              arenaState.gauntlet.activeBuff = null;
              arenaState.gauntlet.buffs = [];
              arenaState.gauntlet.pendingChoices = pickGauntletChoices(arenaState.gauntlet.lastBuffId);
              var gBoxNow = body.querySelector('#v30-gauntlet-box');
              if (gBoxNow) {
                var nextSideTeam = gEndSide === 'b' ? arenaState.teamB : arenaState.teamA;
                var nextSideHero = nextSideTeam.length ? findFighter(nextSideTeam[0]).name.split(' ')[0] : '押注方';
                gBoxNow.hidden = false;
                gBoxNow.innerHTML =
                  '<div class="v30-ep-head"><strong>🏆 第 ' + (arenaState.gauntlet.stage - 1) + '/5 关胜出！三选一单轮强化（仅第 ' + arenaState.gauntlet.stage + '/5 关生效、不累加 · 作用于你押注方，当前：' + (gEndSide === 'b' ? '🔴 红方 ' : '🔵 蓝方 ') + esc(nextSideHero) + '）：</strong></div>' +
                  '<div class="v30-g-choices">' +
                    arenaState.gauntlet.pendingChoices.map(function (bf) {
                      return '<button type="button" class="v15-btn v30-g-pick" data-gbuff="' + esc(bf.id) + '">' + bf.icon + ' <strong>' + esc(bf.name) + '</strong><small>' + esc(bf.desc) + '</small></button>';
                    }).join('') +
                  '</div>';
                gBoxNow.querySelectorAll('[data-gbuff]').forEach(function (pb) {
                  pb.addEventListener('click', function () {
                    var bid = pb.getAttribute('data-gbuff');
                    var found = GAUNTLET_BUFF_POOL.find(function (x) { return x.id === bid; });
                    arenaState.gauntlet.activeBuff = found || null;
                    arenaState.gauntlet.buffs = found ? [found] : [];
                    arenaState.gauntlet.pendingChoices = null;
                    var nextOpp = arenaState.gauntlet.queue[arenaState.gauntlet.stage - 1];
                    var pickSideNow = getGauntletTargetSide(null);
                    arenaState.gauntlet.side = pickSideNow;
                    if (nextOpp) {
                      if (pickSideNow === 'b') arenaState.teamA = [nextOpp];
                      else arenaState.teamB = [nextOpp];
                    }
                    renderArena();
                    showTacticBanner('✨ 已装配单轮强化【' + (found ? found.name : '') + '】（仅第 ' + arenaState.gauntlet.stage + '/5 关生效，不累加），点击「开打」迎战！');
                  });
                });
              }
            }
          } else {
            var lostStage = arenaState.gauntlet.stage;
            var lostSideLbl = gEndSide === 'b' ? '🔴 红方' : '🔵 蓝方';
            var lostUnits = gEndSide === 'b' ? unitsB : unitsA;
            var lostHero = lostUnits.length ? lostUnits[0].name.split(' ')[0] : '守擂方';
            appendLog('💔 <strong>擂台连胜止步第 ' + lostStage + '/5 关</strong>（' + lostSideLbl + ' ' + esc(lostHero) + ' 落败），可随时点击重开！', 'event');
            arenaState.gauntlet = resetGauntletState();
            var gBtnEnd = body.querySelector('#v30-gauntlet-btn');
            if (gBtnEnd) { gBtnEnd.classList.remove('active'); gBtnEnd.textContent = '🏆 5连擂台'; }
            var gBoxFail = body.querySelector('#v30-gauntlet-box');
            if (gBoxFail) {
              gBoxFail.hidden = false;
              gBoxFail.innerHTML =
                '<div class="v30-ep-head" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
                  '<span>💔 <strong>5 连擂台止步第 ' + lostStage + '/5 关</strong>（当前守擂方 ' + lostSideLbl + ' ' + esc(lostHero) + ' 落败' + (lb ? '' : '；纯观战默认代表蓝方') + '）</span>' +
                  '<button type="button" class="v15-btn primary" id="v30-gauntlet-retry">🔄 再开一局 5 连擂台</button>' +
                '</div>';
              var retryBtn = gBoxFail.querySelector('#v30-gauntlet-retry');
              if (retryBtn) {
                retryBtn.addEventListener('click', function () {
                  var gb = body.querySelector('#v30-gauntlet-btn');
                  if (gb) gb.click();
                });
              }
            }
          }
        }

        var teamAIds = unitsA.map(function (u) { return u.id; });
        var teamBIds = unitsB.map(function (u) { return u.id; });
        var _isTrio = (unitsA.length >= 3 || unitsB.length >= 3);
        var _teamMode = (unitsA.length === unitsB.length) ? (unitsA.length + 'v' + unitsB.length) : (unitsA.length + 'v' + unitsB.length);
        saveArenaCrossFlag(lb ? (lb.side === winSide ? 'win' : 'lose') : 'watch', lb ? lb.stake : 0, lastPayout, {
          winSide: aWin ? '蓝方' : '红方',
          mvpId: mvp ? mvp.id : '',
          mvpName: mvp ? mvp.name : '',
          mvpDmg: mvp ? mvp.totalDmg : 0,
          keySkill: mvp ? (mvp.keySkill || '') : '',
          modName: matchMod ? matchMod.name : '',
          maxHit: matchHighlights.maxHit,
          turnEvent: matchHighlights.turnEvent,
          srvEvent: matchHighlights.srvEvent,
          bonds: matchHighlights.bonds,
          rounds: round,
          winStyle: winStyle,
          teamA: teamANames.join('/'),
          teamB: teamBNames.join('/'),
          teamSizeA: unitsA.length,
          teamSizeB: unitsB.length,
          isTrio: _isTrio,
          teamMode: _teamMode,
          mascotInMatch: mascotInMatch,
          mascotSide: mascotSide,
          mascotWon: mascotWon,
          mascotBetRole: mascotBetRole,
          mascotBetStreak: mascotBetStreak
        });

        arenaState.lastResult = {
          winSide: winSide,
          round: round,
          mvpId: mvp ? mvp.id : '',
          mvpName: mvp.name,
          mvpDmg: mvp.totalDmg,
          keySkill: mvp.keySkill || '',
          modName: matchMod ? matchMod.name : '',
          maxHit: matchHighlights.maxHit,
          turnEvent: matchHighlights.turnEvent,
          srvEvent: matchHighlights.srvEvent,
          bonds: matchHighlights.bonds,
          winBonds: aWin ? bondsA : bondsB,
          winStyle: winStyle,
          payout: lastPayout,
          teamAIds: teamAIds,
          teamBIds: teamBIds,
          teamANames: teamANames,
          teamBNames: teamBNames,
          lb: lb
        };
        arenaState.epilogueSeed = 0;
        var ep = buildEpilogueData(arenaState.lastResult, 0);
        var epCard = body.querySelector('#v30-epilogue-card');
        if (epCard) {
          epCard.hidden = false;
          var hlPills = [];
          if (matchHighlights.maxHit) hlPills.push('<span class="v30-hl-pill">💥 最高单发：' + esc(matchHighlights.maxHit) + '</span>');
          if (matchHighlights.turnEvent) hlPills.push('<span class="v30-hl-pill">⚡ 关键转折：' + esc(matchHighlights.turnEvent) + '</span>');
          if (matchHighlights.srvEvent) hlPills.push('<span class="v30-hl-pill">🚨 机房事件：' + esc(matchHighlights.srvEvent) + '</span>');
          epCard.innerHTML =
            '<div class="v30-ep-head"><strong>' + esc(ep.title) + '</strong><span class="v30-ep-tag">' + (aWin ? '🔵 蓝方胜' : '🔴 红方胜') + ' · ' + round + ' 手</span></div>' +
            (hlPills.length ? ('<div class="v30-hl-strip">' + hlPills.join('') + '</div>') : '') +
            '<p class="v30-ep-story" id="v30-ep-story-txt">' + esc(ep.story) + '</p>' +
            '<div class="v30-hot-box" id="v30-hot-box">' +
              '<div class="v30-hot-tag">🔥 赛后热搜：<b>' + esc(ep.hotSearch) + '</b></div>' +
              '<div class="v30-hot-cmt">💬 ' + esc(ep.comments[0]) + '</div>' +
              '<div class="v30-hot-cmt">💬 ' + esc(ep.comments[1]) + '</div>' +
            '</div>' +
            '<p class="v30-ep-bet" id="v30-ep-bet-txt">' + esc(ep.betAfter) + '</p>' +
            '<div class="v30-ep-actions">' +
              '<button type="button" class="v15-btn primary" id="v30-copy-report-btn">📋 一键复制战报</button>' +
              '<button type="button" class="v15-btn" id="v30-ep-reroll-btn">🔀 换一条后日谈</button>' +
              '<button type="button" class="v15-btn" id="v30-ep-ai-btn">🤖 AI 续写番外</button>' +
              '<button type="button" class="v15-btn" id="v30-ep-receipt-btn">🧾 导出战绩小票 PNG</button>' +
            '</div>';
          var rrBtn = epCard.querySelector('#v30-ep-reroll-btn');
          if (rrBtn) {
            rrBtn.addEventListener('click', function () {
              arenaState.epilogueSeed += 1;
              var ep2 = buildEpilogueData(arenaState.lastResult, arenaState.epilogueSeed);
              var stEl = epCard.querySelector('#v30-ep-story-txt');
              var hbEl = epCard.querySelector('#v30-hot-box');
              var btEl = epCard.querySelector('#v30-ep-bet-txt');
              if (stEl) stEl.textContent = ep2.story;
              if (hbEl) hbEl.innerHTML = '<div class="v30-hot-tag">🔥 赛后热搜：<b>' + esc(ep2.hotSearch) + '</b></div><div class="v30-hot-cmt">💬 ' + esc(ep2.comments[0]) + '</div><div class="v30-hot-cmt">💬 ' + esc(ep2.comments[1]) + '</div>';
              if (btEl) btEl.textContent = ep2.betAfter;
            });
          }
          var aiEpBtn = epCard.querySelector('#v30-ep-ai-btn');
          if (aiEpBtn) {
            aiEpBtn.addEventListener('click', function () {
              if (!window.ZEZEZE_ARENA_AI_EPILOGUE) return;
              aiEpBtn.disabled = true;
              aiEpBtn.textContent = '🤖 续写中…';
              window.ZEZEZE_ARENA_AI_EPILOGUE(arenaState.lastResult, function (ok, txt) {
                aiEpBtn.disabled = false;
                aiEpBtn.textContent = '🤖 AI 续写番外';
                var stEl = epCard.querySelector('#v30-ep-story-txt');
                if (ok && stEl) stEl.textContent = '✨ AI 番外剧场：' + txt;
                else if (stEl) stEl.textContent += '（💡 ' + txt + '）';
              });
            });
          }
          var cpBtn = epCard.querySelector('#v30-copy-report-btn');
          if (cpBtn) {
            cpBtn.addEventListener('click', function () {
              var reportTxt =
                '【zezeze AI 演武场战报】\n' +
                '对阵：🔵 ' + teamANames.join('/') + ' vs 🔴 ' + teamBNames.join('/') + '\n' +
                '赛果：' + (aWin ? '蓝方获胜' : '红方获胜') + '（' + round + ' 手 · ' + winStyle + '）\n' +
                '词条：' + (matchMod ? matchMod.name : '标准对战') + '\n' +
                'MVP：' + mvp.name + '（总输出 ' + mvp.totalDmg + '）\n' +
                '后日谈：' + ep.story + '\n' +
                ep.betAfter;
              if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(reportTxt).then(function () {
                  cpBtn.textContent = '✅ 战报已复制！';
                  setTimeout(function () { cpBtn.textContent = '📋 一键复制战报'; }, 2000);
                }).catch(function () { cpBtn.textContent = '📋 请手动复制'; });
              } else {
                cpBtn.textContent = '✅ 战报已生成';
              }
            });
          }
          var epRecBtn = epCard.querySelector('#v30-ep-receipt-btn');
          if (epRecBtn) epRecBtn.addEventListener('click', function () { exportArenaReceiptPNG(arenaState.lastResult); });
        }
        appendLog(
          '🏆 ' + (aWin ? '<strong>蓝方获胜！</strong>' : '<strong>红方获胜！</strong>') +
          ' 共激战 ' + round + ' 手（' + esc(winStyle) + '）· 👑 MVP：<strong>' + esc(mvp.name) + '</strong>（总输出 ' + mvp.totalDmg + '）' +
          betLine +
          ' <button type="button" class="v15-btn" id="v26-arena-receipt-btn" style="margin-left:6px;padding:3px 10px;font-size:.76rem;">🧾 导出战绩小票 PNG</button>',
          'win'
        );
        var rBtn = body.querySelector('#v26-arena-receipt-btn');
        if (rBtn) rBtn.addEventListener('click', function () { exportArenaReceiptPNG(arenaState.lastResult); });
        markEventDone('arena');
        return;
      }

      round++;
      unitsA.concat(unitsB).forEach(function (u) { u._undyingSavedThisTurn = false; });
      var allAlive = aliveA.concat(aliveB);

      // 每 3 手有 75% 概率触发场外随机整活事件
      if (round % 3 === 0 && Math.random() < 0.75) {
        var ev = ARENA_EVENTS[Math.floor(Math.random() * ARENA_EVENTS.length)];
        ev.apply(allAlive);
        allAlive.forEach(function (u) { syncUnitUI(u); });
        matchHighlights.srvEvent = ev.icon + ' ' + ev.title.replace(/^突发[^：]*：/, '');
        appendLog(ev.icon + ' <strong>' + ev.title + '</strong> ' + ev.desc, 'event');
      }

      // Gemini 长上下文每 2 手叠层
      if (round % 2 === 0) {
        allAlive.forEach(function (u) {
          if (u.trait && u.trait.id === 'gemini_ctx') {
            u.ctxStacks++;
            u.atkBonus += 0.10;
            syncUnitUI(u);
          }
        });
      }

      // True ATB 行动队列：保证所有存活角色轮流出手，且速度越快出手越勤
      var actor = pickNextActor(allAlive);
      var enemies = (actor.side === 'a' ? aliveB : aliveA);
      // 3v3 随机加权选目标（35% 集火残血 + 65% 随机抽选，避免永远打同一个人）
      var target;
      if (enemies.length > 1 && Math.random() < 0.35) {
        target = enemies.slice().sort(function (x, y) { return x.curHp - y.curHp; })[0];
      } else {
        target = enemies[Math.floor(Math.random() * enemies.length)];
      }

      // 高亮当前出手角色 + 更新行动条
      body.querySelectorAll('.v15-fighter.is-acting').forEach(function (el) { el.classList.remove('is-acting'); });
      var actCard = body.querySelector('.v15-fighter[data-side="' + actor.side + '"][data-fid="' + actor.id + '"]');
      if (actCard) actCard.classList.add('is-acting');
      renderTurnBar(allAlive, actor);
      (function () {
        var R = window.ZEZEZE_ARENA_RIVALRIES;
        var pair = (R && target && actor.id !== target.id) ? R.getPair(actor.id, target.id) : null;
        if (pair && (!pairBanterShown[pair.key] || (round - lastPairBanterRound >= 2 && Math.random() < 0.55))) {
          pairBanterShown[pair.key] = true;
          lastPairBanterRound = round;
          recordArenaCodex(pair.key, '');
          var isActorA = actor.side === 'a';
          updateBanterStage(
            '🔥 第 ' + round + ' 手 · 宿敌交锋【' + pair.title + '】',
            (isActorA ? actor : target).name.split(' ')[0],
            isActorA ? pair.midAtk : pair.midDef,
            (isActorA ? target : actor).name.split(' ')[0],
            isActorA ? pair.midDef : pair.midAtk
          );
          showUnitBubble(actor, pair.midAtk, 2400);
          setTimeout(function () { if (target && target.curHp > 0) showUnitBubble(target, pair.midDef, 2300); }, 380);
          appendLog('🔥 <strong>宿敌交锋【' + esc(pair.title) + '】</strong>：' + esc(actor.name.split(' ')[0]) + '：' + esc(pair.midAtk) + ' ⇄ ' + esc(target.name.split(' ')[0]) + '：' + esc(pair.midDef), 'banter');
        } else if (Math.random() < 0.32 && FIGHTER_BANTER[actor.id] && FIGHTER_BANTER[actor.id].length) {
          var bList = FIGHTER_BANTER[actor.id];
          var bLine = bList[Math.floor(Math.random() * bList.length)];
          showUnitBubble(actor, bLine, 2200);
          appendLog('💬 <strong>' + esc(actor.name) + '</strong>：' + bLine, 'banter');
        }
      })();

      // 回合初被动 & 灼烧结算
      var enrScale = matchMod.id === 'surge' ? 1.35 : 1;
      if (actor.trait && actor.trait.id === 'gpt_pie') actor.enr = Math.min(100, actor.enr + Math.round(12 * enrScale));
      if (actor.trait && actor.trait.id === 'qwen_fam' && actor.curHp < actor.hp) {
        var qh = Math.min(actor.hp - actor.curHp, 10);
        actor.curHp += qh; actor.totalHeal += qh;
        spawnFloat(actor, '+' + qh, 'heal');
      }
      if (actor.burn > 0) {
        actor.burn--;
        var bd = 12 + Math.floor(Math.random() * 6);
        actor.curHp = Math.max(1, actor.curHp - bd);
        spawnFloat(actor, '🔥-' + bd, 'burn');
        appendLog('🔥 <strong>' + esc(actor.name) + '</strong> 受到红温灼烧 <span style="color:#fb923c">-' + bd + '</span>');
      }
      if (actor.brk > 0) actor.brk--;

      // 观众应援怒气加成
      if (arenaState.pendingCheerSide && actor.side === arenaState.pendingCheerSide) {
        actor.enr = Math.min(100, actor.enr + 8);
        spawnFloat(actor, '+8 📣应援', 'shield');
        arenaState.pendingCheerSide = '';
      }
      // 残血反击台词
      if (!actor.lowHpSpoken && actor.curHp > 0 && actor.curHp <= actor.hp * 0.35 && FIGHTER_LOWHP_LINES[actor.id]) {
        actor.lowHpSpoken = true;
        showUnitBubble(actor, FIGHTER_LOWHP_LINES[actor.id], 2600);
        updateBanterStage('💢 残血嘴硬觉醒 · 第 ' + round + ' 手', (actor.side === 'a' ? '🔵 ' : '🔴 ') + actor.name.split(' ')[0], FIGHTER_LOWHP_LINES[actor.id]);
        appendLog('💢 <strong>' + esc(actor.name) + '</strong>（残血觉醒）：' + esc(FIGHTER_LOWHP_LINES[actor.id]), 'banter');
      }
      if (actor.skillCd > 0) actor.skillCd--;
      if (actor.counterCd > 0) actor.counterCd--;
      if (actor.reflect > 0) actor.reflect--;
      if (actor.evaBoost > 0) actor.evaBoost--;
      var actorEnrScale = enrScale * (actor.enrRate || 1);

      var ultSkill = actor.skills.find(function (sk) { return sk.ult; });
      var tacSkill = actor.skills.find(function (sk) { return sk.tactical; });
      var ctrSkill = actor.skills.find(function (sk) { return sk.counter; });
      var normals = actor.skills.filter(function (sk) { return !sk.ult && !sk.tactical && !sk.counter; });
      var skill;
      var silencedNow = actor.silence > 0;
      if (silencedNow) {
        actor.silence--;
        skill = { name: '普通平 A（被封号沉默）', type: 'atk', mult: 0.85, desc: '被风控沉默，只能先平 A 一记' };
      } else if (actor.enr >= 100 && ultSkill) {
        skill = ultSkill;
        actor.enr = 0;
        actor.keySkill = skill.name;
        showUltBanner(actor, skill);
        showUnitBubble(actor, skill.cry || ('【' + skill.name + '】'), 2600);
        var myBonds = actor.side === 'a' ? bondsA : bondsB;
        if (myBonds && myBonds.length && myBonds[0].mid && !bondBanterShown[actor.side + '_' + myBonds[0].id]) {
          bondBanterShown[actor.side + '_' + myBonds[0].id] = true;
          updateBanterStage(myBonds[0].icon + ' 团队羁绊合击 · ' + myBonds[0].name, (actor.side === 'a' ? '🔵 ' : '🔴 ') + myBonds[0].name, myBonds[0].mid);
          appendLog(myBonds[0].icon + ' <strong>【' + esc(myBonds[0].name) + ' 合击助威】</strong>：' + esc(myBonds[0].mid), 'event');
        }
      } else if (ctrSkill && actor.counterCd === 0 && (actor.curHp < actor.hp * 0.65 || actor.burn > 0 || actor.brk > 0 || Math.random() < 0.42)) {
        skill = ctrSkill;
        actor.counterCd = (ctrSkill.cd || 3) + 1;
        actor.keySkill = skill.name;
        actor.enr = Math.min(100, actor.enr + Math.round(20 * actorEnrScale));
        showUnitBubble(actor, '🛡️ ' + skill.name + '！', 2100);
      } else if (tacSkill && actor.skillCd === 0 && Math.random() < 0.55) {
        skill = tacSkill;
        actor.skillCd = (tacSkill.cd || 2) + 1;
        actor.keySkill = skill.name;
        actor.enr = Math.min(100, actor.enr + Math.round(20 * actorEnrScale));
        showUnitBubble(actor, '⚡ ' + skill.name + '！', 2000);
      } else {
        var defSkill = normals.find(function (sk) { return sk.heal || sk.shield; });
        if (defSkill && actor.curHp < actor.hp * 0.58 && Math.random() < 0.5) skill = defSkill;
        else skill = normals[Math.floor(Math.random() * normals.length)];
        actor.enr = Math.min(100, actor.enr + Math.round(24 * actorEnrScale));
      }
      if (skill.cleanse) { actor.burn = 0; actor.brk = 0; actor.silence = 0; spawnFloat(actor, '✨ 净化', 'heal'); }
      if (skill.undying) { actor.undying = Math.min(2, (actor.undying || 0) + 1); spawnFloat(actor, '✨ 名刀' + (actor.undying > 1 ? '×' + actor.undying : ''), 'shield'); }
      if (skill.reflect) { actor.reflect = skill.reflect; spawnFloat(actor, '🪞 反弹盾', 'shield'); }
      if (skill.evaBoost) { actor.evaBoost = skill.evaBoost; spawnFloat(actor, '💨 闪避+', 'shield'); }
      if (skill.stealSpd && target) { target.spd = Math.max(8, target.spd - skill.stealSpd); actor.spdBoost = Math.min(10, (actor.spdBoost || 0) + skill.stealSpd); spawnFloat(actor, '⚡窃速+' + skill.stealSpd, 'shield'); }

      // 触发方向前冲与专属技能特效动画
      var lungeCls = skill.mult ? (actor.side === 'a' ? 'lunge-a' : 'lunge-b') : 'heal-fx';
      syncUnitUI(actor, lungeCls);
      if (skill.fx === 'shield' || (!skill.mult && skill.shield)) triggerCardFx(actor, 'shield');
      else if (skill.fx === 'heal' || (!skill.mult && skill.heal)) triggerCardFx(actor, 'heal');
      if (skill.mult) {
        var atkFx = skill.fx || (skill.hits > 1 ? 'multi' : (skill.ult ? 'beam' : 'slash'));
        triggerCardFx(target, atkFx);
      }

      if (skill.heal) {
        var hv = Math.min(actor.hp - actor.curHp, skill.heal + Math.floor(Math.random() * 10));
        if (hv > 0) {
          actor.curHp += hv; actor.totalHeal += hv;
          spawnFloat(actor, '+' + hv, 'heal');
        }
      }
      if (skill.shield) {
        actor.shield = Math.min(95, actor.shield + skill.shield);
        spawnFloat(actor, '+' + skill.shield + ' 🛡', 'shield');
      }
      if (skill.enr) actor.enr = Math.min(100, actor.enr + skill.enr);
      if (skill.insight) actor.insight = true;

      if (!skill.mult) {
        appendLog('第' + round + '手 · <strong>' + esc(actor.name) + '</strong> 发动【' + esc(skill.name) + '】' +
          (skill.heal ? ' 回复 <span style="color:#34d399">+' + skill.heal + ' HP</span>' : '') +
          (skill.shield ? ' 获得 <span style="color:#38bdf8">+' + skill.shield + ' 护盾</span>' : '') +
          (skill.insight ? ' 并锁定 <span style="color:#fde047">🎯 下次必暴</span>' : ''));
      } else {
        // 闪避判定（奥义不可闪避，平 A 与普通技能受 EVA + 赛场词条影响）
        var targetEva = skill.ult ? 0 : Math.min(0.42, (target.eva || 0.08) + (target.evaBoost > 0 ? 0.18 : 0) + (matchMod.id === 'quantum' ? 0.08 : 0));
        if (Math.random() < targetEva) {
          target.enr = Math.min(100, target.enr + 12);
          spawnFloat(target, '💨 闪避!', 'shield');
          syncUnitUI(target, 'dodge');
          if (!(arenaState && arenaState.skipping) && window.ZEZEZE_CAP) window.ZEZEZE_CAP.sfx('dodge');
          var _sitD = window.ZEZEZE_ARENA_RIVALRIES && window.ZEZEZE_ARENA_RIVALRIES.SITUATIONAL && window.ZEZEZE_ARENA_RIVALRIES.SITUATIONAL.dodge;
          if (_sitD && _sitD[target.id]) {
            updateBanterStage('💨 极限闪避嘲讽 · 第 ' + round + ' 手', (target.side === 'a' ? '🔵 ' : '🔴 ') + target.name.split(' ')[0], _sitD[target.id]);
          }
          appendLog('第' + round + '手 · <strong>' + esc(actor.name) + '</strong> 使出【' + esc(skill.name) + '】，但被 <strong>' + esc(target.name) + '</strong> 极限走位 <span style="color:#38bdf8">💨 闪避</span>（怒气+12）！');
          syncUnitUI(actor);
          return;
        }

        var hits = skill.hits || 1;
        var totalHitDmg = 0;
        var anyCrit = false;
        var luckNote = '';
        // 随机整活浮动：6% 模型幻觉打偏 / 8% 欧皇神抽暴走
        var luckMult = 1;
        var luckRoll = Math.random();
        if (!skill.ult && luckRoll < 0.06) {
          luckMult = 0.58;
          luckNote = ' 😵(幻觉打偏)';
        } else if (luckRoll > 0.92) {
          luckMult = 1.42;
          luckNote = ' ✨(神抽超常发挥!)';
        }
        var varMin = matchMod.id === 'overclock' ? 0.76 : 0.84;
        var varSpan = matchMod.id === 'overclock' ? 0.58 : 0.36;
        var critBonus = matchMod.id === 'critnight' ? 0.12 : 0;
        var underdogMult = (matchMod.id === 'underdog' && actor.curHp < actor.hp * 0.45) ? 1.30 : 1;

        for (var h = 0; h < hits; h++) {
          if (target.curHp <= 0) break;
          var isCrit = actor.insight || (Math.random() < Math.min(0.85, actor.crit + critBonus));
          if (actor.insight) actor.insight = false;
          if (isCrit) anyCrit = true;
          var critMult = isCrit ? (actor.cdmg || 1.50) : 1;
          var execMult = (skill.execute && (target.curHp < target.hp * 0.5 || actor.curHp < actor.hp * 0.5)) ? 1.38 : 1;
          var raw = actor.atk * (1 + actor.atkBonus) * skill.mult * (varMin + Math.random() * varSpan) * critMult * execMult * luckMult * underdogMult;
          var d = dealDamage(actor, target, raw, {
            isCrit: isCrit,
            trueDmg: !!skill.trueDmg,
            ignoreDef: isCrit && actor.trait && actor.trait.id === 'ds_mit',
            skillName: skill.name
          });
          totalHitDmg += d;
          if (isCrit && actor.trait && actor.trait.id === 'ds_mit') target.brk = Math.max(target.brk, 2);
        }
        if (anyCrit) {
          syncUnitUI(target, 'crit-hit');
          if (!(arenaState && arenaState.skipping) && window.ZEZEZE_CAP) window.ZEZEZE_CAP.sfx('crit');
          var _sitC = window.ZEZEZE_ARENA_RIVALRIES && window.ZEZEZE_ARENA_RIVALRIES.SITUATIONAL && window.ZEZEZE_ARENA_RIVALRIES.SITUATIONAL.crit;
          if (target.curHp > 0 && _sitC && _sitC[actor.id] && Math.random() < 0.65) {
            updateBanterStage('💥 暴击嘴炮 · 第 ' + round + ' 手', (actor.side === 'a' ? '🔵 ' : '🔴 ') + actor.name.split(' ')[0], _sitC[actor.id]);
          }
        }
        if (target.curHp <= 0) {
          var _sitK = window.ZEZEZE_ARENA_RIVALRIES && window.ZEZEZE_ARENA_RIVALRIES.SITUATIONAL && window.ZEZEZE_ARENA_RIVALRIES.SITUATIONAL.ko;
          if (_sitK && _sitK[actor.id]) {
            updateBanterStage('🏆 击败补刀 · KO！', (actor.side === 'a' ? '🔵 ' : '🔴 ') + actor.name.split(' ')[0], _sitK[actor.id]);
          }
        }
        if (skill.lifesteal && totalHitDmg > 0) {
          var ls = Math.min(actor.hp - actor.curHp, Math.round(totalHitDmg * skill.lifesteal));
          if (ls > 0) { actor.curHp += ls; actor.totalHeal += ls; spawnFloat(actor, '+' + ls + ' 🩸', 'heal'); }
        }
        if (skill.stealEnr && target.curHp > 0) {
          var st = Math.min(target.enr, skill.stealEnr);
          target.enr -= st; actor.enr = Math.min(100, actor.enr + st);
        }
        var debNote = '';
        if (target.curHp > 0) {
          if (skill.debuff === 'burn') { target.burn = 2; debNote = ' 🔥挂灼烧'; }
          else if (skill.debuff === 'break') { target.brk = 2; debNote = ' 📉挂破防'; }
          else if (skill.debuff === 'silence' && Math.random() < 0.55) { target.silence = 1; debNote = ' 🚫封号沉默'; }
          else if (actor.trait && actor.trait.id === 'claude_ban' && Math.random() < 0.25) { target.silence = 1; debNote = ' 🚫触发风控沉默'; }
        }
        var chaseNote = '';
        if (actor.trait && actor.trait.id === 'grok_chase' && target.curHp > 0 && Math.random() < 0.32) {
          var cd = dealDamage(actor, target, actor.atk * 0.65, { isCrit: false });
          chaseNote = ' · 🪓嘴炮追击 -' + cd;
        }
        if (actor.trait && actor.trait.id === 'db_fast' && Math.random() < 0.35) {
          actor.spdBoost = Math.min(8, actor.spdBoost + 4);
          var dh = Math.min(actor.hp - actor.curHp, 10);
          if (dh > 0) { actor.curHp += dh; spawnFloat(actor, '+' + dh, 'heal'); }
        }
        if (actor.trait && actor.trait.id === 'glm_hijack' && target.curHp > 0 && Math.random() < 0.30) {
          var gSt = Math.min(target.enr, 22);
          target.enr -= gSt; actor.enr = Math.min(100, actor.enr + gSt);
          actor.shield = Math.min(95, actor.shield + 18);
          spawnFloat(actor, '+18 🛡接管', 'shield');
        }

        appendLog(
          '第' + round + '手 · <strong>' + esc(actor.name) + '</strong> ' +
          (skill.ult ? '💥释放奥义【' : '使出【') + esc(skill.name) + '】' +
          (hits > 1 ? '(' + hits + '连击) ' : '') +
          '命中 <strong>' + esc(target.name) + '</strong>，造成 <span style="color:#f43f5e">-' + totalHitDmg + '</span>' +
          (anyCrit ? ' <strong>⚡暴击!</strong>' : '') + luckNote + debNote + chaseNote +
          (target.curHp === 0 ? ' 💥 退场！' : ''),
          skill.ult ? 'ult' : (anyCrit ? 'crit' : '')
        );
      }
      syncUnitUI(actor);
      syncUnitUI(target);
    }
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
    g.fillText((window.ZEZEZE_GET_HOST ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com') + ' · 粘贴好友 PK 码即可生成真实对战合影', 60, 480);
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
    g.fillText((window.ZEZEZE_GET_HOST ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com') + ' · 星穹馆藏宇宙', 60, 488);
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
      g.fillText((window.ZEZEZE_GET_HOST ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com') + ' · 星穹馆藏宇宙', 76, H - 72);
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

  // V30.0: 独立极速演武场专页 (arena.html) 直接在页面内渲染，无需弹窗与抽卡大厅重型脚本
  var standaloneMount = document.getElementById('arena-standalone-root');
  if (standaloneMount) {
    dialogEl = standaloneMount;
    standaloneMount.innerHTML = '<div id="v15-hub-body" class="v15-hub-body v15-arena-standalone-body"></div>';
    try {
      var vm = String(location.hash || '').match(/vs=([a-z]+),([a-z]+)/i);
      if (vm) {
        var validSet2 = new Set(AI_FIGHTERS.map(function (f) { return f.id; }));
        var fa = vm[1].toLowerCase(), fb = vm[2].toLowerCase();
        if (validSet2.has(fa) && validSet2.has(fb) && fa !== fb) {
          arenaState.mode = '1v1';
          arenaState.teamA = [fa];
          arenaState.teamB = [fb];
          arenaState.inspectedId = fa;
        }
      }
    } catch (e) {}
    renderArena();
  }
})();
