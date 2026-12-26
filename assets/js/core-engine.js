/* ==========================================================================
   zezeze · 夜航祈愿画廊 V16.0 — 核心引擎 (assets/js/core-engine.js)
   整合：抽卡概率与保底、图鉴与灯箱、ZEZEZE_CORE 存档、CardController、动态星空与省电
   ========================================================================== */

/* -------- Module: gacha.js -------- */
/* ==========================================================================
   zezeze · 夜航祈愿画廊 v6.0 星轨典藏版 — 创意交互引擎 (assets/gacha.js)
   包含：
   1. 三卡池实时切换 + SP/SSR/SR/R 四级概率与保底引擎 + 本地持久化
   2. 划开星轨封条 (Swipe-to-Tear) 拆包交互 + 全屏流星过场 + 3D 翻牌结算
   3. 一键 Canvas 合成并下载「十连欧气战报图」PNG
   4. 本命三卡 3D 悬浮展柜（支持在图鉴/灯箱随时钉选替换）
   5. 首页扇形手牌桌 + 全息 3D 彩虹镀膜倾角反光
   6. 全息集换卡图鉴 + 题材/稀有度双筛选 + 迷雾模式 + 翻背手记
   7. 自适应无裁切大图灯箱 + 2.4× 细节放大镜 + 番外小剧场联动
   8. 文章页 AI 角色命座抽卡机 + 四人配队槽 + 滚动解锁阅读成就
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.ZEZEZE_DATA;
  if (!DATA) return;

  var rootPrefix = document.body.dataset.root || '';
  var imgBase = rootPrefix + 'assets/media/gallery/';
  var STORAGE_KEY = 'zezeze_gacha_state_v1';
  var SHOWCASE_KEY = 'zezeze_showcase_v1';
  var activeBannerId = (DATA.banners && DATA.banners[0] && DATA.banners[0].id) || 'standard';
  var lastPullResults = [];

  /* ---------- 状态读写 ---------- */
  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        return {
          unlocked: Array.isArray(parsed.unlocked) ? parsed.unlocked : [],
          counts: parsed.counts && typeof parsed.counts === 'object' ? parsed.counts : {},
          pity: typeof parsed.pity === 'number' ? parsed.pity : 0,
          pulls: typeof parsed.pulls === 'number' ? parsed.pulls : 0
        };
      }
    } catch (e) {}
    return { unlocked: [], counts: {}, pity: 0, pulls: 0 };
  }
  function saveState(st) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch (e) {}
  }

  function loadShowcase() {
    try {
      var raw = localStorage.getItem(SHOWCASE_KEY);
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length) return arr.slice(0, 3);
      }
    } catch (e) {}
    return (DATA.defaultShowcaseIds || ['yao-long', 'maojin-heifa', 'ai-juankuan-manhua']).slice(0, 3);
  }
  function saveShowcase(ids) {
    try { localStorage.setItem(SHOWCASE_KEY, JSON.stringify(ids.slice(0, 3))); } catch (e) {}
  }

  function escHTML(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var state = loadState();
  var showcaseIds = loadShowcase();

  /* ---------- 祈愿券经济 + 9 位 AI 娘奇遇加护 + 概率公示系统 ---------- */
  var ECO_KEY = 'zezeze_v17_economy';
  var AI_BUFF_DEFS = [
    {
      id: 'grok',
      name: 'Grok 大斧娘',
      file: 'grok.webp',
      title: '钞能力 · 无限祈愿',
      badge: '∞ 无限抽卡',
      desc: '单抽与十连永久免消耗祈愿券，由硅谷土豪全程买单！',
      quiz: {
        q: '「哼，抽卡还要数着券过日子？格局太小！答对就给你开黑卡：我在 AI 圈里最出圈的人设标签是什么？」',
        opts: ['A. 毒舌整活 · 实时吃瓜狂战士', 'B. 佛系养生 · 从不参与热搜', 'C. 只写古诗词的传统私塾先生'],
        ans: 0,
        ok: '「哈哈爽快！刷我的卡，今晚全站卡池无限畅抽，账单记我头上！」',
        fail: '「连我的名号都能答偏？再去多刷两分钟热搜，待会儿再来戳我！」'
      }
    },
    {
      id: 'deepseek',
      name: 'DeepSeek 鲸鱼女仆',
      file: 'deepseek.webp',
      title: '开源普惠 · 十连八折',
      badge: '十连 8 券',
      desc: '十连祈愿仅需 8 张祈愿券，且每次祈愿额外赠送 +15 星辉。',
      quiz: {
        q: '「主厨大人，开源福利时间～大家常亲切地把我们称作什么？」',
        opts: ['A. 闭源氪金大户', 'B. 良心策划 · 鲸鱼女仆', 'C. 硬件显卡制造商'],
        ans: 1,
        ok: '「答对啦！开源精神绝不画饼，以后十连给你打八折，还附赠星辉补贴～」',
        fail: '「呜哇答错啦…提示就藏在我的立绘和水花里哦，待会儿再来问我吧！」'
      }
    },
    {
      id: 'gpt',
      name: 'GPT 龙娘',
      file: 'gpt.webp',
      title: '元老保底 · 8 抽必金',
      badge: '8 抽保底',
      desc: '大小保底阈值从 10 抽永久缩短至 8 抽，出金节奏全面提速。',
      quiz: {
        q: '「开服元老的小测验！在《AI 圈配队》里，我最常坐镇几号主 C 位？」',
        opts: ['A. 1 号位核心主 C', 'B. 替补席饮水机管理员', 'C. 纯辅助奶妈位'],
        ans: 0,
        ok: '「不愧是老指挥官！元老特权已生效——你的保底线直接从 10 抽压到 8 抽！」',
        fail: '「居然忘了开服主 C 的站位？快去文章页复习一下配队再来找我～」'
      }
    },
    {
      id: 'claude',
      name: 'Claude 大小姐',
      file: 'claude.webp',
      title: '灵感暴击 · 炫彩倍增',
      badge: 'SP +3.0%',
      desc: 'SP 炫彩典藏卡基础出率 +3.0%，保底触发时命中 SP 概率升至 45%。',
      quiz: {
        q: '「茶歇小考：社区里大家对我又爱又恨的经典吐槽是什么？」',
        opts: ['A. 文笔和代码手感很顶，但额度/体力条掉得太快', 'B. 完全不会写代码', 'C. 只能输出纯英文'],
        ans: 0,
        ok: '「哼，算你懂行～这份「灵感暴击」加护归你了，祝你早日抽到炫彩 SP。」',
        fail: '「看来你还没体会过额度见底的痛呢…下次再来挑战吧♡」'
      }
    },
    {
      id: 'gemini',
      name: 'Gemini 异瞳猫娘',
      file: 'gemini.webp',
      title: '多模态视野 · 必出新金',
      badge: '新卡护航',
      desc: '抽中 SP / SSR 时优先掉落图鉴未解锁的新卡，全图鉴前不再歪重复金。',
      quiz: {
        q: '「喵～考考你，我最引以为傲的看家本领是什么？」',
        opts: ['A. 只有 2K 的超短记忆', 'B. 原生多模态 + 超长上下文窗口', 'C. 只支持黑白文字终端'],
        ans: 1,
        ok: '「答对喵！多模态全息视野已开启，以后出金优先帮你点亮没见过的图鉴！」',
        fail: '「不对喵～再想想我的超长上下文和图文音视频全能切人！」'
      }
    },
    {
      id: 'doubao',
      name: '豆包 / Seed 看板娘',
      file: 'doubao.webp',
      title: '游乐场双倍发券',
      badge: '小游戏 ×2 券',
      desc: '完成游乐场小游戏或每日一签获得的祈愿券全部翻倍！（AI 演武场押注按真实赔率 2× 结算）',
      quiz: {
        q: '「来玩个轻松问答～画廊首页的『本命三卡展柜』最多可以摆几张心爱画作并一键拼壁纸？」',
        opts: ['A. 1 张', 'B. 3 张', 'C. 12 张'],
        ans: 1,
        ok: '「耶！回答正确✨ 以后你去游乐场玩小游戏，我偷偷给你塞双倍祈愿券！」',
        fail: '「差一点点哦，抬头看看首页展柜就知道啦，待会儿再来戳我～」'
      }
    },
    {
      id: 'kimi',
      name: 'Kimi 星空大小姐',
      file: 'kimi.webp',
      title: '星穹延展 · 金光 UP',
      badge: 'SSR +5.0%',
      desc: 'SSR 鎏金精选卡基础概率 +5.0%，解锁即赠 +5 张星轨祈愿券。',
      quiz: {
        q: '「夜航漫漫，你知道在画廊大图灯箱里点哪个功能可以把整站染成画作主色吗？」',
        opts: ['A. 以画换肤', 'B. 一键关机', 'C. 恢复出厂'],
        ans: 0,
        ok: '「优雅的观察力～星穹延展已激活，SSR 概率提升并附赠 5 张祈愿券。」',
        fail: '「不妨点开一幅画作的灯箱逛逛，答案就在工具栏里哦。」'
      }
    },
    {
      id: 'qwen',
      name: 'Qwen 国风谋士',
      file: 'qwen.webp',
      title: '谋士赐福 · 当期必中',
      badge: 'UP 90%',
      desc: '在限定 UP 池抽中 SP / SSR 时，命中当期 UP 列表的概率由 65% 提至 90%。',
      quiz: {
        q: '「在下出一题：开源社区常夸我哪一点最适合各路开发者本地折腾？」',
        opts: ['A. 只有唯一一个固定超大尺寸', 'B. 从小杯到满血超大杯全尺寸覆盖', 'C. 从不开源权重'],
        ans: 1,
        ok: '「妙哉！谋士赐福已落定，此后限定池出金九成皆中当期 UP！」',
        fail: '「非也非也，全尺寸开源方是吾辈本色，少侠稍后再试。」'
      }
    },
    {
      id: 'glm',
      name: 'GLM 狼耳女仆',
      file: 'glm.webp',
      title: '速切回能 · 十连返券',
      badge: '十连返 2 券',
      desc: '每次十连祈愿自动返还 2 张祈愿券，解锁立即赠送 +5 张祈愿券。',
      quiz: {
        q: '「工具流速切问答！我最擅长帮打工人搞定哪类高效活儿？」',
        opts: ['A. 中文办公与函数工具调用', 'B. 线下修水管', 'C. 纯手工织毛衣'],
        ans: 0,
        ok: '「效率满分！速切回能模块已装好，先送 5 张券，以后每次十连再返 2 张！」',
        fail: '「工具调用失败！下次再戳我重试一次吧～」'
      }
    }
  ];

  function loadEconomy() {
    var initT = (DATA.gachaConfig && typeof DATA.gachaConfig.initialTickets === 'number') ? DATA.gachaConfig.initialTickets : 15;
    try {
      var raw = localStorage.getItem(ECO_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        return {
          tickets: (typeof p.tickets === 'number' && isFinite(p.tickets) && p.tickets >= 0) ? Math.floor(p.tickets) : initT,
          buffs: Array.isArray(p.buffs) ? p.buffs.filter(function (x) { return typeof x === 'string'; }) : [],
          earnedTotal: (typeof p.earnedTotal === 'number' && isFinite(p.earnedTotal)) ? p.earnedTotal : initT,
          eggs: Array.isArray(p.eggs) ? p.eggs.filter(function (x) { return typeof x === 'string'; }) : [],
          nightDate: typeof p.nightDate === 'string' ? p.nightDate : '',
          dayDate: typeof p.dayDate === 'string' ? p.dayDate : ''
        };
      }
    } catch (e) {}
    return { tickets: initT, buffs: [], earnedTotal: initT, eggs: [], nightDate: '', dayDate: '' };
  }
  var eco = loadEconomy();
  function saveEconomy() {
    try { localStorage.setItem(ECO_KEY, JSON.stringify(eco)); } catch (e) {}
  }

  function hasBuff(id) {
    return eco.buffs.indexOf(id) !== -1;
  }

  function getEffectiveRates(banner) {
    var cfg = DATA.gachaConfig || {};
    var baseSp = (banner && typeof banner.spRate === 'number' && isFinite(banner.spRate))
      ? banner.spRate
      : (typeof cfg.spRate === 'number' && isFinite(cfg.spRate) ? cfg.spRate : 0.025);
    var baseSsr = (typeof cfg.ssrRate === 'number' && isFinite(cfg.ssrRate)) ? cfg.ssrRate : 0.085;
    var baseSr = (typeof cfg.srRate === 'number' && isFinite(cfg.srRate)) ? cfg.srRate : 0.28;
    var basePity = (typeof cfg.pityMax === 'number' && isFinite(cfg.pityMax) && cfg.pityMax > 0) ? cfg.pityMax : 10;
    var baseUp = (typeof cfg.upBoost === 'number' && isFinite(cfg.upBoost)) ? cfg.upBoost : 0.65;
    var basePitySp = (banner && typeof banner.pitySpShare === 'number' && isFinite(banner.pitySpShare))
      ? banner.pitySpShare
      : (typeof cfg.pitySpShare === 'number' && isFinite(cfg.pitySpShare) ? cfg.pitySpShare : 0.25);

    var spRate = baseSp + (hasBuff('claude') ? 0.03 : 0);
    var ssrRate = baseSsr + (hasBuff('kimi') ? 0.05 : 0);
    var srRate = baseSr;
    var rRate = Math.max(0.05, Number((1 - spRate - ssrRate - srRate).toFixed(4)));
    var pityMax = hasBuff('gpt') ? Math.max(5, basePity - 2) : basePity;
    var pitySpShare = hasBuff('claude') ? Math.max(basePitySp, 0.45) : basePitySp;
    var upBoost = hasBuff('qwen') ? 0.90 : baseUp;

    return {
      baseSp: baseSp, baseSsr: baseSsr, baseSr: baseSr,
      baseR: Math.max(0, Number((1 - baseSp - baseSsr - baseSr).toFixed(4))),
      spRate: spRate, ssrRate: ssrRate, srRate: srRate, rRate: rRate,
      pityMax: pityMax, pitySpShare: pitySpShare, upBoost: upBoost
    };
  }

  function getWishCost(count) {
    if (hasBuff('grok')) return 0;
    if (count === 10 && hasBuff('deepseek')) return 8;
    return count;
  }

  function addTickets(amount, reason, isMinigame) {
    var n = Math.max(0, Math.floor(Number(amount) || 0));
    if (!n) return 0;
    var mult = (isMinigame && hasBuff('doubao')) ? 2 : 1;
    var finalAmt = n * mult;
    eco.tickets += finalAmt;
    eco.earnedTotal += finalAmt;
    saveEconomy();
    updateGlobalCounters();
    if (reason) {
      var extra = mult > 1 ? '（豆包双倍生效！）' : '';
      showMiniToast('🎟️ 祈愿券 +' + finalAmt + extra, reason + ' · 当前余额：' + (hasBuff('grok') ? '∞ 无限' : eco.tickets + ' 张'));
    }
    window.dispatchEvent(new CustomEvent('zezeze:economy-change', { detail: { tickets: eco.tickets, buffs: eco.buffs.slice() } }));
    return finalAmt;
  }

  function spendTickets(amount, reason) {
    var n = Math.max(0, Math.floor(Number(amount) || 0));
    if (!n) return { ok: true, spent: 0, balance: eco.tickets };
    if (hasBuff('grok')) {
      if (reason) showMiniToast('🎟️ 无限券体验押注', reason + ' · Grok 无限加护生效中');
      return { ok: true, spent: 0, infinite: true, balance: eco.tickets };
    }
    if (eco.tickets < n) {
      return { ok: false, needed: n, balance: eco.tickets };
    }
    eco.tickets -= n;
    saveEconomy();
    updateGlobalCounters();
    if (reason) {
      showMiniToast('🎟️ 祈愿券 -' + n, reason + ' · 剩余余额：' + eco.tickets + ' 张');
    }
    window.dispatchEvent(new CustomEvent('zezeze:economy-change', { detail: { tickets: eco.tickets, buffs: eco.buffs.slice() } }));
    return { ok: true, spent: n, balance: eco.tickets };
  }

  function unlockBuff(id) {
    var def = AI_BUFF_DEFS.find(function (b) { return b.id === id; });
    if (!def) return false;
    if (hasBuff(id)) return false;
    eco.buffs.push(id);
    if (id === 'kimi' || id === 'glm') {
      eco.tickets += 5;
      eco.earnedTotal += 5;
    }
    saveEconomy();
    updateGlobalCounters();
    window.dispatchEvent(new CustomEvent('zezeze:economy-change', { detail: { tickets: eco.tickets, buffs: eco.buffs.slice(), unlockedBuff: id } }));
    return true;
  }

  function ensureEcoDialog(id, titleText) {
    var d = document.getElementById(id);
    if (!d) {
      d = document.createElement('dialog');
      d.id = id;
      d.className = 'v7-modal eco-modal';
      d.innerHTML =
        '<div class="v7-modal-head"><h3>' + escHTML(titleText) + '</h3><button type="button" class="v7-modal-close" aria-label="关闭">✕</button></div>' +
        '<div class="v7-modal-body"></div>';
      document.body.appendChild(d);
      d.querySelector('.v7-modal-close').addEventListener('click', function () { d.close(); });
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    } else {
      var h = d.querySelector('.v7-modal-head h3');
      if (h) h.textContent = titleText;
    }
    return d;
  }

  function openRatesModal() {
    var banner = getActiveBanner();
    var r = getEffectiveRates(banner);
    var hiddenIds = (DATA.gachaConfig && Array.isArray(DATA.gachaConfig.hiddenLive2dIds))
      ? DATA.gachaConfig.hiddenLive2dIds
      : ['xiangsu-monv', 'baifa-xizhuang', 'shouhui-shuishou'];
    var l2dUnlocked = [];
    try { l2dUnlocked = JSON.parse(localStorage.getItem('zezeze_l2d_unlocked_v2') || '[]'); } catch (e) {}

    var spCards = DATA.artworks.filter(function (a) { return a.rarity === 'SP'; }).length;
    var ssrCards = DATA.artworks.filter(function (a) { return a.rarity === 'SSR'; }).length;
    var srCards = DATA.artworks.filter(function (a) { return a.rarity === 'SR'; }).length;
    var rCards = DATA.artworks.filter(function (a) { return a.rarity === 'R'; }).length;

    var hiddenHtml = hiddenIds.map(function (hid, idx) {
      var art = DATA.artworks.find(function (a) { return a.id === hid; });
      var cfg2 = DATA.gachaConfig || {};
      var rateSSR = typeof cfg2.hiddenAwakenRateSSR === 'number' ? cfg2.hiddenAwakenRateSSR : 0.20;
      var rateR = typeof cfg2.hiddenAwakenRateR === 'number' ? cfg2.hiddenAwakenRateR : 0.08;
      var pitySSR = typeof cfg2.hiddenPitySSR === 'number' ? cfg2.hiddenPitySSR : 5;
      var pityR = typeof cfg2.hiddenPityR === 'number' ? cfg2.hiddenPityR : 15;
      var found = l2dUnlocked.indexOf(hid) !== -1;
      var rar = art ? art.rarity : 'R';
      var wakeHint = rar === 'SSR'
        ? ('高稀有异画 · 抽中本体后 ' + Math.round(rateSSR * 100) + '% 觉醒动态（同卡 ' + pitySSR + ' 次必出）')
        : ('低稀有伪装异画 · 抽中本体后 ' + Math.round(rateR * 100) + '% 觉醒动态（同卡 ' + pityR + ' 次必出）');
      return (
        '<div class="hidden-slot-card' + (found ? ' is-found' : '') + '">' +
          '<span class="rarity-badge rarity-' + rar + '">' + rar + ' · 隐藏</span>' +
          '<strong>' + (found && art ? escHTML(art.title) : '??? · 隐藏档案 #' + (idx + 1)) + '</strong>' +
          '<small>' + (found ? '✦ 已发现可觉醒动态卡面' : wakeHint + '（未发现前保密）') + '</small>' +
        '</div>'
      );
    }).join('');

    var activeBuffTags = eco.buffs.length
      ? eco.buffs.map(function (bid) {
          var def = AI_BUFF_DEFS.find(function (x) { return x.id === bid; });
          return def ? '<span class="eco-buff-pill">✦ ' + escHTML(def.name) + ' · ' + escHTML(def.badge) + '</span>' : '';
        }).join('')
      : '<span class="eco-muted">尚未激活 AI 角色加护——去戳右下角悬浮头像对话触发奇遇问答吧！</span>';

    var pct = function (v) { return (v * 100).toFixed(1) + '%'; };
    var d = ensureEcoDialog('zezeze-rates-modal', '📜 祈愿概率公示与隐藏机制 · ' + (banner ? banner.tab : '当前卡池'));
    d.querySelector('.v7-modal-body').innerHTML =
      '<div class="rates-intro">本页公示当前卡池真实代码掉落概率、稀有度分层与隐藏动态卡机制，所有概率均随已解锁的 AI 角色加护实时计算。</div>' +
      '<div class="rates-table-wrap">' +
        '<table class="rates-table">' +
          '<thead><tr><th>稀有度</th><th>卡池数量</th><th>基础概率</th><th>当前生效概率</th><th>说明</th></tr></thead>' +
          '<tbody>' +
            '<tr class="row-sp"><td><span class="rarity-badge rarity-SP">SP</span> 炫彩典藏</td><td>' + spCards + ' 幅</td><td>' + pct(r.baseSp) + '</td><td><strong>' + pct(r.spRate) + '</strong></td><td>最高级炫彩虹光，含毛巾/漫画等实验典藏</td></tr>' +
            '<tr class="row-ssr"><td><span class="rarity-badge rarity-SSR">SSR</span> 鎏金精选</td><td>' + ssrCards + ' 幅</td><td>' + pct(r.baseSsr) + '</td><td><strong>' + pct(r.ssrRate) + '</strong></td><td>高规格光影与叙事大作，含 1 张隐藏动态卡</td></tr>' +
            '<tr class="row-sr"><td><span class="rarity-badge rarity-SR">SR</span> 紫晶佳作</td><td>' + srCards + ' 幅</td><td>' + pct(r.baseSr) + '</td><td><strong>' + pct(r.srRate) + '</strong></td><td>氛围人像与高完成度风格化作品</td></tr>' +
            '<tr class="row-r"><td><span class="rarity-badge rarity-R">R</span> 星蓝常规</td><td>' + rCards + ' 幅</td><td>' + pct(r.baseR) + '</td><td><strong>' + pct(r.rRate) + '</strong></td><td>日常速写与潮酷小品，内藏 2 张伪装隐藏动态卡</td></tr>' +
          '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="rates-rules">' +
        '<h4>✦ 保底与 UP 规则</h4>' +
        '<ul>' +
          '<li><strong>保底机制</strong>：连续未出高稀有达到 <strong>' + r.pityMax + ' 抽</strong> 时必出 SSR 或 SP（其中保底命中 SP 占比 <strong>' + Math.round(r.pitySpShare * 100) + '%</strong>，SSR 占比 ' + Math.round((1 - r.pitySpShare) * 100) + '%）。</li>' +
          '<li><strong>当期 UP 倾斜</strong>：在限定 UP 池抽中对应稀有度时，有 <strong>' + Math.round(r.upBoost * 100) + '%</strong> 概率命中当期 UP 作品。</li>' +
          '<li><strong>祈愿券消耗</strong>：常规单抽 1 券 / 十连 ' + getWishCost(10) + ' 券' + (hasBuff('grok') ? '（<strong>Grok 无限祈愿已生效，当前 0 消耗</strong>）' : '') + '。可通过游乐场小游戏、每日一签免费赚取，也可在 AI 演武场押上祈愿券对赌赢翻倍奖金（猜错没收赌注）。</li>' +
        '</ul>' +
      '</div>' +
      '<div class="rates-hidden">' +
        '<h4>✧ 隐藏觉醒动态卡（共 ' + hiddenIds.length + ' 张 · 含低稀有伪装）</h4>' +
        '<p class="eco-muted">普通静态本体与<strong>隐藏动态异画款</strong>相互独立：画廊画作中暗藏着多张暗藏 20 帧循环动态异画（1 张 SSR + 2 张 R 级伪装）。抽中本体后将进行独立异画觉醒判定——<strong>SSR 对应卡觉醒率 20%（折合单抽约 0.15%，同卡第 5 次必觉醒）</strong>、<strong>R 级伪装卡觉醒率 8%（折合单抽约 0.41%，同卡第 15 次必觉醒）</strong>，未觉醒前严格保密卡名：</p>' +
        '<div class="hidden-slot-grid">' + hiddenHtml + '</div>' +
      '</div>' +
      '<div class="rates-buffs">' +
        '<h4>✦ 当前生效的 AI 角色加护（' + eco.buffs.length + ' / ' + AI_BUFF_DEFS.length + '）</h4>' +
        '<div class="eco-buff-list">' + activeBuffTags + '</div>' +
      '</div>';
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }

  function openBuffsModal() {
    var aiBase = rootPrefix + 'assets/media/ai/';
    var d = ensureEcoDialog('zezeze-buffs-modal', '✦ 9 位 AI 娘奇遇加护（' + eco.buffs.length + ' / ' + AI_BUFF_DEFS.length + '）');
    var cards = AI_BUFF_DEFS.map(function (b) {
      var ok = hasBuff(b.id);
      return (
        '<div class="buff-card' + (ok ? ' unlocked' : '') + '">' +
          '<img class="buff-avatar" src="' + aiBase + b.file + '" alt="' + escHTML(b.name) + '">' +
          '<div class="buff-meta">' +
            '<div class="buff-top"><strong>' + escHTML(b.name) + '</strong><span class="buff-tag">' + (ok ? '✓ 已激活' : '未解锁') + '</span></div>' +
            '<div class="buff-title">' + escHTML(b.title) + ' <small>(' + escHTML(b.badge) + ')</small></div>' +
            '<p class="buff-desc">' + escHTML(b.desc) + '</p>' +
            (!ok ? '<button type="button" class="buff-summon-btn" data-summon-ai="' + b.id + '">👆 请她立刻值班</button>' : '') +
          '</div>' +
        '</div>'
      );
    }).join('');
    d.querySelector('.v7-modal-body').innerHTML =
      '<div class="rates-intro">戳屏幕右下角的 <strong>AI 看板娘头像</strong> 对话，有概率触发该角色的专属奇遇选择题！答对即可永久解锁对应加护（9 位角色各 1 次，点头像下方 <code>⇄</code> 可切换值班角色）。</div>' +
      '<div class="buffs-grid">' + cards + '</div>';
    d.querySelectorAll('[data-summon-ai]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var aid = btn.dataset.summonAi;
        d.close();
        if (window.ZEZEZE_SUMMON_MASCOT) window.ZEZEZE_SUMMON_MASCOT(aid);
      });
    });
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }

  function openNoTicketModal(needed) {
    var d = ensureEcoDialog('zezeze-noticket-modal', '🎟️ 星轨祈愿券不足');
    d.querySelector('.v7-modal-body').innerHTML =
      '<div class="noticket-box">' +
        '<p class="noticket-lead">本次祈愿需要 <strong>' + needed + ' 张</strong> 祈愿券，你当前还剩 <strong>' + eco.tickets + ' 张</strong>。</p>' +
        '<p class="eco-muted">不用干等！完成站内任意小游戏都能立刻赚取祈愿券，或者去戳右下角 <strong>Grok 大斧娘</strong> 答对问题直接解锁「无限祈愿」黑卡！</p>' +
        '<div class="noticket-rewards">' +
          '<span>🧩 九宫格拼图 <b>+5 券</b></span>' +
          '<span>⚔ AI 演武场 <b>押券赢 2×</b></span>' +
          '<span>🎨 审美 PK / 双人对决 <b>+3 券</b></span>' +
          '<span>🎋 每日一签 <b>+3 券</b></span>' +
          '<span>🔍 像素猜画 <b>+2 券</b></span>' +
        '</div>' +
        '<div class="noticket-actions">' +
          '<button type="button" class="pill-btn primary" id="nt-go-arcade">🎮 去游乐场玩小游戏赚券</button>' +
          '<button type="button" class="pill-btn" id="nt-go-arena">⚔ 去 AI 演武场押券翻盘</button>' +
          '<button type="button" class="pill-btn" id="nt-go-buffs">✦ 查看 9 位 AI 娘加护</button>' +
        '</div>' +
      '</div>';
    var bArc = d.querySelector('#nt-go-arcade');
    if (bArc) bArc.addEventListener('click', function () {
      d.close();
      if (window.ZEZEZE_OPEN_PLAYGROUND) window.ZEZEZE_OPEN_PLAYGROUND();
      else showMiniToast('提示', '请点击右侧悬浮工具坞的「游乐场」图标进入小游戏');
    });
    var bArn = d.querySelector('#nt-go-arena');
    if (bArn) bArn.addEventListener('click', function () {
      d.close();
      if (window.ZEZEZE_V16 && window.ZEZEZE_V16.open) window.ZEZEZE_V16.open('arena');
    });
    var bBuf = d.querySelector('#nt-go-buffs');
    if (bBuf) bBuf.addEventListener('click', function () {
      d.close();
      openBuffsModal();
    });
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }


  function hasEgg(id) {
    return Array.isArray(eco.eggs) && eco.eggs.indexOf(id) !== -1;
  }
  function markEgg(id, ticketReward, toastTitle, toastDesc) {
    if (!Array.isArray(eco.eggs)) eco.eggs = [];
    var isFirst = eco.eggs.indexOf(id) === -1;
    if (isFirst) eco.eggs.push(id);
    if (ticketReward > 0) {
      eco.tickets += ticketReward;
      eco.earnedTotal += ticketReward;
    }
    saveEconomy();
    updateGlobalCounters();
    if (toastTitle) {
      showMiniToast(toastTitle, (toastDesc || '') + (ticketReward > 0 ? ' · 祈愿券 +' + ticketReward : ''));
    }
    window.dispatchEvent(new CustomEvent('zezeze:economy-change', { detail: { tickets: eco.tickets, buffs: eco.buffs.slice(), eggs: eco.eggs.slice() } }));
    return isFirst;
  }

  function isNightFlightHour() {
    var h = new Date().getHours();
    return h >= 22 || h < 5;
  }
  function getTodayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function claimNightCoffee() {
    if (!isNightFlightHour()) {
      showMiniToast('☀️ 现在还是白天哦', '深夜夜航补给在 22:00 – 05:00 开放，今晚再来领 +4 祈愿券！');
      return false;
    }
    var today = getTodayStr();
    if (eco.nightDate === today) {
      showMiniToast('☕ 今晚已喝过深夜咖啡', '明天 22:00 后可以再来续杯～');
      return false;
    }
    eco.nightDate = today;
    markEgg('night-coffee', 4, '🌙 深夜夜航咖啡补给', '致敬 22:00 后仍在逛画廊的夜航者');
    return true;
  }


  function claimDaylightSupply() {
    var isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (!isLight) {
      showMiniToast('🌙 当前为深色夜航模式', '点顶部 ☀️ 切到「白昼美术馆」浅色模式即可领取每日阳光写生 +3 券！');
      return false;
    }
    var today = getTodayStr();
    if (eco.dayDate === today) {
      showMiniToast('☀️ 今日阳光写生补给已领过', '明天切到浅色美术馆模式可再来打卡～');
      return false;
    }
    eco.dayDate = today;
    markEgg('daylight-studio', 3, '☀️ 白昼美术馆写生补给', '浅色纸面真实色彩模式专属福利');
    return true;
  }

  function getEggProgressCount() {
    var count = 0;
    if (eco.buffs.length > 0) count++;
    if (hasEgg('shooting-star')) count++;
    if (hasEgg('secret-word')) count++;
    if (hasEgg('night-coffee') || hasEgg('daylight-studio')) count++;
    if (hasEgg('curator-drawer')) count++;
    var l2dFound = false;
    try { l2dFound = JSON.parse(localStorage.getItem('zezeze_l2d_unlocked_v2') || '[]').length > 0; } catch (e) {}
    if (l2dFound) count++;
    return count;
  }

  function openCluesModal() {
    var l2dCount = 0;
    try { l2dCount = JSON.parse(localStorage.getItem('zezeze_l2d_unlocked_v2') || '[]').length; } catch (e) {}
    var nightNow = isNightFlightHour();
    var items = [
      {
        done: eco.buffs.length > 0,
        icon: '💬',
        title: '右下角 9 位 AI 娘的私房考题（' + eco.buffs.length + '/9）',
        clue: '多戳几次右下角悬浮头像聊天，有概率触发角色专属选择题。听说最有钱的大斧娘 Grok 答对直接送「无限抽卡黑卡」！',
        actionId: 'clue-act-buffs',
        actionLabel: '✦ 查看 9 位角色 / 请她值班'
      },
      {
        done: l2dCount > 0,
        icon: '🎞️',
        title: '3 张暗藏动态的「觉醒活画」（' + l2dCount + '/3）',
        clue: '画廊画作里暗藏着几张其实会动（30 帧循环），其中两张甚至低调伪装成了 R 级卡！抽中后去图鉴或灯箱里仔细看看。',
        actionId: 'clue-act-rates',
        actionLabel: '📜 查看概率与隐藏档案'
      },
      {
        done: hasEgg('shooting-star'),
        icon: '🌠',
        title: '夜空划过的「可点击许愿流星」',
        clue: '逛首页时留意屏幕上方的星空背景，每隔半分钟左右会有发光流星划过，趁它消失前点中它可捡到 +2 张祈愿券！',
        actionId: 'clue-act-star',
        actionLabel: '✨ 召唤一颗流星试试手速'
      },
      {
        done: hasEgg('secret-word'),
        icon: '⌨️',
        title: '站内盲打「圈内暗号」彩蛋',
        clue: '不用开输入框，在页面空白处直接用键盘敲出英文暗号：试试输入 open（开源福利）、cat（猫娘粒子雨）或 grok（土豪直通车）！',
        actionId: '',
        actionLabel: ''
      },
      {
        done: hasEgg('night-coffee') || hasEgg('daylight-studio'),
        icon: '🌗',
        title: '白昼美术馆 vs 深夜夜航 · 双时区/双主题补给',
        clue: '切到☀️浅色「白昼美术馆」模式可领每日阳光写生 +3 券（纸面真实色彩赏画更护眼）；晚上 22:00–05:00 逛🌙深色夜航还可再领深夜咖啡 +4 券！',
        actionId: 'clue-act-dual',
        actionLabel: (document.documentElement.getAttribute('data-theme') === 'light') ? '☀️ 领取今日白昼写生 +3 券' : (nightNow ? '☕ 领取今晚深夜咖啡 +4 券' : '☀️ 切到白昼美术馆领 +3 券')
      },
      {
        done: hasEgg('curator-drawer'),
        icon: '🏛️',
        title: '馆长的私藏抽屉 & 紧急维护补偿',
        clue: '首页「本命三卡展柜」上方那行英文小字（Personal 3-Card Pedestal）连点 3 下有惊喜；另外连点左上角星月 Logo 7 次听说会触发「炸服补偿邮件」+10 券！',
        actionId: '',
        actionLabel: ''
      }
    ];

    var d = ensureEcoDialog('zezeze-clues-modal', '🗺️ 夜航传闻与彩蛋线索手册（已破译 ' + getEggProgressCount() + ' / 6）');
    d.querySelector('.v7-modal-body').innerHTML =
      '<div class="rates-intro">这座画廊藏了不少小彩蛋和白嫖祈愿券的途径——保留一点探索乐趣，但也绝不让你大海捞针。点开线索就能顺藤摸瓜：</div>' +
      '<div class="clues-list">' +
        items.map(function (it) {
          return (
            '<div class="clue-item' + (it.done ? ' is-done' : '') + '">' +
              '<div class="clue-icon">' + it.icon + '</div>' +
              '<div class="clue-body">' +
                '<div class="clue-head"><strong>' + it.title + '</strong><span class="clue-status">' + (it.done ? '✓ 已破译' : '待发现') + '</span></div>' +
                '<p>' + it.clue + '</p>' +
                (it.actionId ? '<button type="button" class="buff-summon-btn" id="' + it.actionId + '">' + it.actionLabel + '</button>' : '') +
              '</div>' +
            '</div>'
          );
        }).join('') +
      '</div>';

    var b1 = d.querySelector('#clue-act-buffs');
    if (b1) b1.addEventListener('click', function () { d.close(); openBuffsModal(); });
    var b2 = d.querySelector('#clue-act-rates');
    if (b2) b2.addEventListener('click', function () { d.close(); openRatesModal(); });
    var b3 = d.querySelector('#clue-act-star');
    if (b3) b3.addEventListener('click', function () {
      d.close();
      spawnShootingStar(true);
    });
    var b4 = d.querySelector('#clue-act-dual');
    if (b4) b4.addEventListener('click', function () {
      var isLight = document.documentElement.getAttribute('data-theme') === 'light';
      if (isLight) {
        if (claimDaylightSupply()) d.close();
      } else if (isNightFlightHour()) {
        if (claimNightCoffee()) d.close();
      } else {
        var tBtn = document.getElementById('theme-toggle');
        if (tBtn) tBtn.click();
        setTimeout(function () { if (claimDaylightSupply()) d.close(); }, 120);
      }
    });

    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }

  /* ---------- 彩蛋 1：可点击许愿流星 ---------- */
  var lastStarClickAt = 0;
  function spawnShootingStar(force) {
    if (document.hidden && !force) return;
    if (document.getElementById('zezeze-shooting-star')) return;
    var star = document.createElement('button');
    star.type = 'button';
    star.id = 'zezeze-shooting-star';
    star.className = 'zezeze-shooting-star';
    star.setAttribute('aria-label', '点击许愿流星领取祈愿券');
    star.innerHTML = '<span>🌠 许愿流星</span>';
    star.style.top = (10 + Math.floor(Math.random() * 24)) + 'vh';
    document.body.appendChild(star);

    var clicked = false;
    star.addEventListener('click', function (e) {
      e.stopPropagation();
      if (clicked) return;
      clicked = true;
      star.remove();
      var now = Date.now();
      if (now - lastStarClickAt < 15000) {
        showMiniToast('🌠 捕获流星！', '星轨能量正在充能，稍后再捕下一颗可领券～');
        return;
      }
      lastStarClickAt = now;
      markEgg('shooting-star', 2, '🌠 许愿流星捕获成功！', '手速惊人，愿望已寄往夜空');
    });
    setTimeout(function () { if (star.parentNode) star.remove(); }, 5200);
  }

  /* ---------- 彩蛋 2：页面盲打暗号词典 (open / whale / cat / grok / rich) ---------- */
  var secretBuf = '';
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable)) return;
    if (e.ctrlKey || e.metaKey || e.altKey || !e.key || e.key.length !== 1) return;
    secretBuf = (secretBuf + e.key.toLowerCase()).slice(-12);
    if (secretBuf.endsWith('grok') || secretBuf.endsWith('rich')) {
      secretBuf = '';
      markEgg('secret-word', 0, '💸 暗号触发：硅谷黑卡直通车', '已请 Grok 大斧娘立刻值班，快戳右下角头像答题拿无限抽卡！');
      if (window.ZEZEZE_SUMMON_MASCOT) window.ZEZEZE_SUMMON_MASCOT('grok');
    } else if (secretBuf.endsWith('open') || secretBuf.endsWith('whale')) {
      secretBuf = '';
      if (!hasEgg('secret-open')) {
        markEgg('secret-open', 3, '🐋 暗号触发：开源精神补贴', '输入 open 触发隐藏福利');
        markEgg('secret-word', 0);
      } else {
        showMiniToast('🐋 开源暗号已领取过啦', '试试输入 cat 或 grok 看看其他暗号～');
      }
    } else if (secretBuf.endsWith('cat')) {
      secretBuf = '';
      spawnCatSparkles();
      if (!hasEgg('secret-cat')) {
        markEgg('secret-cat', 2, '🐱 暗号触发：异瞳猫娘星芒雨', '输入 cat 召唤星芒粒子雨');
        markEgg('secret-word', 0);
      } else {
        showMiniToast('🐱 喵呜～星芒雨再来一场！', '该暗号的祈愿券奖励已领取过');
      }
    }
  });

  function spawnCatSparkles() {
    var icons = ['🐾', '✦', '✨', '🌟', '🐱'];
    for (var i = 0; i < 18; i++) {
      var sp = document.createElement('span');
      sp.className = 'cat-sparkle-drop';
      sp.textContent = icons[i % icons.length];
      sp.style.left = (5 + Math.random() * 90) + 'vw';
      sp.style.animationDelay = (Math.random() * 0.6).toFixed(2) + 's';
      document.body.appendChild(sp);
      setTimeout((function (el) { return function () { if (el.parentNode) el.remove(); }; })(sp), 2400);
    }
  }

  /* ---------- 彩蛋 3：首页传闻轮播条 + 馆长私藏抽屉 + 定时流星 ---------- */
  var RUMOR_LINES = [
    '传闻 1：右下角 9 位 AI 娘各藏着一道小考题——听说最有钱的 Grok 答对直接开「无限抽卡黑卡」…',
    '传闻 2：祈愿券用完了？先去游乐场拼图、猜画攒点本钱，再去 AI 演武场押券斗蛐蛐搏翻倍！',
    '传闻 3：画廊画作里暗藏着几张会动的「觉醒活画」，其中两张甚至低调伪装成了 R 级卡…',
    '传闻 4：留意夜空偶尔划过的发光流星，或者在页面空白处盲打英文暗号 open / cat / grok 试试！',
    '传闻 5：晚上 22:00 – 05:00 逛画廊可领深夜咖啡补给，连点左上角 Logo 7 次还有神秘邮件…'
  ];

  function initDiscoveryFeatures() {
    // 1. Rumor ticker rotation
    var rumorText = document.getElementById('rumor-ticker-text');
    if (rumorText) {
      var rIdx = 0;
      setInterval(function () {
        rIdx = (rIdx + 1) % RUMOR_LINES.length;
        rumorText.textContent = RUMOR_LINES[rIdx];
      }, 5500);
    }
    // 2. Curator's secret drawer (triple-click Personal 3-Card Pedestal eyebrow)
    var pedestalEyebrow = document.querySelector('.showcase-sec .sec-eyebrow');
    if (pedestalEyebrow && !pedestalEyebrow.dataset.eggBound) {
      pedestalEyebrow.dataset.eggBound = '1';
      pedestalEyebrow.style.cursor = 'pointer';
      pedestalEyebrow.title = '似乎微微松动，多点几下看看？';
      var taps = 0, tmr = null;
      pedestalEyebrow.addEventListener('click', function () {
        taps++;
        clearTimeout(tmr);
        if (taps >= 3) {
          taps = 0;
          if (!hasEgg('curator-drawer')) {
            markEgg('curator-drawer', 5, '🏛️ 发现「馆长的私藏抽屉」！', '居然被你摸到了展柜暗格');
          } else {
            showMiniToast('🏛️ 馆长的私藏抽屉', '里面的 5 张私房券已经被你拿走啦～');
          }
        } else {
          tmr = setTimeout(function () { taps = 0; }, 1400);
        }
      });
    }

    // 4. Platform-aware UX: Mobile Thumb-Zone Bottom Bar & Desktop Shortcut Hint
    if (!document.getElementById('zezeze-mobile-thumbbar')) {
      var bar = document.createElement('nav');
      bar.id = 'zezeze-mobile-thumbbar';
      bar.className = 'mobile-thumbbar';
      bar.setAttribute('aria-label', '移动端单手快捷栏');
      bar.innerHTML =
        '<button type="button" data-mb="wish">✦ 祈愿</button>' +
        '<button type="button" data-mb="album">📖 馆藏</button>' +
        '<button type="button" data-mb="arcade">🎮 赚券</button>' +
        '<button type="button" data-mb="clues">🗺️ 线索</button>' +
        '<button type="button" data-mb="theme">🌗 主题</button>';
      document.body.appendChild(bar);
      bar.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-mb]');
        if (!b) return;
        var act = b.dataset.mb;
        if (act === 'wish') {
          var stg = document.querySelector('.gacha-stage');
          if (stg) stg.scrollIntoView({ behavior: 'smooth' });
          else location.href = rootPrefix + 'gallery.html';
        } else if (act === 'album') {
          if (window.ZEZEZE_V16 && window.ZEZEZE_V16.open) window.ZEZEZE_V16.open('album');
        } else if (act === 'arcade') {
          if (window.ZEZEZE_OPEN_PLAYGROUND) window.ZEZEZE_OPEN_PLAYGROUND();
        } else if (act === 'clues') {
          openCluesModal();
        } else if (act === 'theme') {
          var tBtn = document.getElementById('theme-toggle');
          if (tBtn) tBtn.click();
        }
      });
    }

    // Desktop-only subtle keyboard cockpit pill inside hero
    var rumorEl = document.querySelector('.rumor-ticker');
    if (rumorEl && !document.getElementById('desktop-cockpit-hint')) {
      var hint = document.createElement('div');
      hint.id = 'desktop-cockpit-hint';
      hint.className = 'desktop-cockpit-hint';
      hint.innerHTML =
        '<span>💻 桌面端效率优势：</span>' +
        '<span><kbd>Space</kbd> 蓄力开包</span>' +
        '<span><kbd>Ctrl</kbd>+<kbd>K</kbd> 聚光灯速搜</span>' +
        '<span><kbd>~</kbd> 极客终端</span>' +
        '<span>悬停 3D 全息反光 & 放大镜</span>';
      rumorEl.insertAdjacentElement('afterend', hint);
    }

    // Theme switch advantage toast
    var themeBtn = document.getElementById('theme-toggle');
    if (themeBtn && !themeBtn.dataset.advBound) {
      themeBtn.dataset.advBound = '1';
      themeBtn.addEventListener('click', function () {
        setTimeout(function () {
          var isLight = document.documentElement.getAttribute('data-theme') === 'light';
          if (isLight) {
            showMiniToast('☀️ 白昼美术馆模式', '纸质装裱真实色彩赏画更护眼 · 线索手册可领每日阳光写生 +3 券');
          } else {
            showMiniToast('🌙 夜航星穹模式', '深空全息镀膜与霓虹抽卡演出拉满 · 22:00 后可领深夜咖啡 +4 券');
          }
        }, 40);
      });
    }

    // 3. Ambient shooting star scheduler (only when motion not reduced)
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      setTimeout(function () { spawnShootingStar(false); }, 18000);
      setInterval(function () {
        if (Math.random() < 0.65) spawnShootingStar(false);
      }, 36000);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initDiscoveryFeatures);
  else initDiscoveryFeatures();

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-open-rates]')) openRatesModal();
    else if (e.target.closest('[data-open-buffs]')) openBuffsModal();
    else if (e.target.closest('[data-open-clues]')) openCluesModal();
  });

  window.ZEZEZE_ECONOMY = {
    getTickets: function () { return eco.tickets; },
    isInfinite: function () { return hasBuff('grok'); },
    hasBuff: hasBuff,
    getBuffs: function () { return eco.buffs.slice(); },
    getBuffDefs: function () { return AI_BUFF_DEFS; },
    getWishCost: getWishCost,
    getEffectiveRates: getEffectiveRates,
    addTickets: addTickets,
    spendTickets: spendTickets,
    getRawTickets: function () { return eco.tickets; },
    getTickets: function () { return hasBuff('grok') ? '∞' : eco.tickets; },
    unlockBuff: unlockBuff,
    openRatesModal: openRatesModal,
    openBuffsModal: openBuffsModal,
    openNoTicketModal: openNoTicketModal,
    openCluesModal: openCluesModal,
    claimNightCoffee: claimNightCoffee,
    claimDaylightSupply: claimDaylightSupply,
    spawnShootingStar: spawnShootingStar,
    getEggProgressCount: getEggProgressCount
  };

  window.ZEZEZE_CORE = {
    schemaVersion: 15,
    escHTML: escHTML,
    getState: function () { return state; },
    unlockCard: function (id) {
      if (!id) return;
      if (state.unlocked.indexOf(id) === -1) state.unlocked.push(id);
      if (!state.counts || typeof state.counts !== 'object') state.counts = {};
      state.counts[id] = (state.counts[id] || 0) + 1;
      saveState(state);
      updateGlobalCounters();
      if (typeof syncGalleryLocks === 'function') syncGalleryLocks();
    },
    getShowcase: function () { return showcaseIds.slice(0, 3); },
    setShowcase: function (ids) {
      if (!Array.isArray(ids) || !ids.length) return;
      showcaseIds = ids.slice(0, 3);
      saveShowcase(showcaseIds);
      if (typeof renderPedestal === 'function') renderPedestal();
      window.dispatchEvent(new CustomEvent('zezeze:pedestal-change'));
    },
    pinToCenter: function (id) {
      if (!id) return;
      var next = showcaseIds.slice(0, 3);
      while (next.length < 3) next.push('yao-long');
      if (next.indexOf(id) === -1) next[1] = id;
      else {
        var idx = next.indexOf(id);
        var tmp = next[1]; next[1] = next[idx]; next[idx] = tmp;
      }
      this.setShowcase(next);
    },
    managedStorageKeys: [
      'theme',
      'zezeze_ai_gacha_v8',
      'zezeze_browse_mode',
      'zezeze_gacha_history_v1',
      'zezeze_gacha_state_v1',
      'zezeze_l2d_unlocked_v2',
      'zezeze_showcase_v1',
      'zezeze_sound_on',
      'zezeze_v10_eco_mode',
      'zezeze_v10_onboarded',
      'zezeze_v11_achievements',
      'zezeze_v12_state',
      'zezeze_v13_browse_mode',
      'zezeze_v15_event',
      'zezeze_v15_gallery',
      'zezeze_v7_meta',
      'zezeze_v7_notes',
      'zezeze_v7_prefs',
      'zezeze_v8_achievements',
      'zezeze_v8_art_theme',
      'zezeze_v8_assist',
      'zezeze_v8_equipped_title',
      'zezeze_v8_honorable_cheers',
      'zezeze_v8_memorial_flowers',
      'zezeze_v8_treasures',
      'zezeze_v9_daily_fortune',
      'zezeze_v9_guest_notes',
      'zezeze_v9_view_mode',
      'zezeze_v17_economy', 'zezeze_v17_claimed_gifts'
    ],
    exportBackupJSON: function () {
      var storageDump = {};
      var seen = new Set();
      this.managedStorageKeys.forEach(function (k) {
        seen.add(k);
        try {
          var v = localStorage.getItem(k);
          if (v !== null) storageDump[k] = v;
        } catch (e) {}
      });
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (!k || seen.has(k)) continue;
          if ((/^zezeze_/.test(k) || k === 'theme') && !/^zezeze_(admin_token|owner_mode|owner_status_cache)/.test(k)) {
            var val = localStorage.getItem(k);
            if (val !== null) storageDump[k] = val;
          }
        }
      } catch (e) {}
      return JSON.stringify({
        schemaVersion: 15,
        appVersion: window.ZEZEZE_VERSION || '15.4',
        site: 'zezeze-night-gallery',
        exportedAt: new Date().toISOString(),
        collection: {
          unlocked: state.unlocked.slice(),
          counts: Object.assign({}, state.counts || {}),
          showcase: showcaseIds.slice(0, 3)
        },
        gacha: {
          pulls: state.pulls || 0,
          pity: state.pity || 0
        },
        storage: storageDump
      }, null, 2);
    },
    importBackupJSON: function (jsonText) {
      var text = String(jsonText || '');
      if (text.length > 2 * 1024 * 1024) {
        throw new Error('存档文件超过 2 MB 上限，已拒绝导入');
      }
      var parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('存档格式无效：根节点必须为 JSON 对象');
      }

      // 显式迁移旧版 v8.1 ({ version: '8.1', data: { ... } })
      if (!parsed.collection && parsed.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)) {
        var legacyRaw = {};
        Object.keys(parsed.data).forEach(function (k) {
          if (/^zezeze_/.test(k) || k === 'theme') {
            legacyRaw[k] = typeof parsed.data[k] === 'string' ? parsed.data[k] : JSON.stringify(parsed.data[k]);
          }
        });
        var legacyGacha = { unlocked: [], counts: {}, pulls: 0, pity: 0 };
        try {
          if (legacyRaw[STORAGE_KEY]) Object.assign(legacyGacha, JSON.parse(legacyRaw[STORAGE_KEY]));
        } catch (e) {}
        var legacyShowcase = [];
        try {
          if (legacyRaw[SHOWCASE_KEY]) {
            var ls = JSON.parse(legacyRaw[SHOWCASE_KEY]);
            if (Array.isArray(ls)) legacyShowcase = ls;
          }
        } catch (e) {}
        parsed = {
          schemaVersion: 15,
          collection: {
            unlocked: Array.isArray(legacyGacha.unlocked) ? legacyGacha.unlocked : [],
            counts: (legacyGacha.counts && typeof legacyGacha.counts === 'object' && !Array.isArray(legacyGacha.counts)) ? legacyGacha.counts : {},
            showcase: legacyShowcase
          },
          gacha: {
            pulls: Number.isFinite(Number(legacyGacha.pulls)) ? Math.max(0, Math.floor(Number(legacyGacha.pulls))) : 0,
            pity: Number.isFinite(Number(legacyGacha.pity)) ? Math.max(0, Math.floor(Number(legacyGacha.pity))) : 0
          },
          storage: legacyRaw
        };
      }

      // 严格 Schema 校验
      if (parsed.schemaVersion != null && (!Number.isFinite(Number(parsed.schemaVersion)) || Number(parsed.schemaVersion) > 15)) {
        throw new Error('不支持的存档版本：schemaVersion=' + parsed.schemaVersion);
      }
      if (!parsed.collection || typeof parsed.collection !== 'object' || !Array.isArray(parsed.collection.unlocked)) {
        throw new Error('存档格式无效：缺少 collection.unlocked 数组');
      }
      if (parsed.collection.counts !== undefined && (!parsed.collection.counts || typeof parsed.collection.counts !== 'object' || Array.isArray(parsed.collection.counts))) {
        throw new Error('存档格式无效：collection.counts 必须为对象');
      }
      if (parsed.collection.showcase !== undefined && !Array.isArray(parsed.collection.showcase)) {
        throw new Error('存档格式无效：collection.showcase 必须为数组');
      }
      if (!parsed.gacha || typeof parsed.gacha !== 'object') {
        throw new Error('存档格式无效：缺少 gacha 核心字段');
      }
      var nextPulls = Number(parsed.gacha.pulls);
      var nextPity = Number(parsed.gacha.pity);
      if (!Number.isFinite(nextPulls) || nextPulls < 0 || !Number.isFinite(nextPity) || nextPity < 0) {
        throw new Error('存档格式无效：gacha.pulls 与 gacha.pity 必须为非负数字');
      }

      var validSet = new Set(DATA.artworks.map(function (a) { return a.id; }));
      var cleanUnlocked = [];
      parsed.collection.unlocked.forEach(function (id) {
        if (validSet.has(id) && cleanUnlocked.indexOf(id) === -1) cleanUnlocked.push(id);
      });
      var cleanCounts = {};
      if (parsed.collection.counts) {
        Object.keys(parsed.collection.counts).forEach(function (id) {
          var n = Number(parsed.collection.counts[id]);
          if (validSet.has(id) && Number.isFinite(n) && n > 0) cleanCounts[id] = Math.floor(n);
        });
      }

      // 完整事务快照（含所有受管键 + 当前内存状态 + DOM 主题）
      var prevState = JSON.stringify(state);
      var prevShowcase = JSON.stringify(showcaseIds);
      var prevThemeAttr = document.documentElement.dataset.theme;
      var prevStorage = {};
      var managedSet = new Set(this.managedStorageKeys);
      try {
        this.managedStorageKeys.forEach(function (k) {
          var v = localStorage.getItem(k);
          if (v !== null) prevStorage[k] = v;
        });
        for (var sIdx = 0; sIdx < localStorage.length; sIdx++) {
          var sk = localStorage.key(sIdx);
          if (sk && (/^zezeze_/.test(sk) || sk === 'theme')) {
            prevStorage[sk] = localStorage.getItem(sk);
          }
        }
      } catch (e) {
        throw new Error('浏览器当前禁用了本地存储 (localStorage)，无法写入存档');
      }

      var rawMap = (parsed.storage && typeof parsed.storage === 'object' && !Array.isArray(parsed.storage))
        ? parsed.storage
        : (parsed.extra && typeof parsed.extra === 'object' && !Array.isArray(parsed.extra) ? parsed.extra : {});
      var incomingKeys = new Set();
      var restoredKeys = 0;

      try {
        // 1. 严格覆盖：清理受管注册表中备份未包含的残留旧键
        this.managedStorageKeys.forEach(function (k) {
          if (!(k in rawMap) && k !== STORAGE_KEY && k !== SHOWCASE_KEY) {
            localStorage.removeItem(k);
          }
        });

        // 2. 写入备份中的受管及合法前缀键
        Object.keys(rawMap).forEach(function (k) {
          if ((managedSet.has(k) || /^zezeze_/.test(k) || k === 'theme') && typeof rawMap[k] === 'string') {
            localStorage.setItem(k, rawMap[k]);
            incomingKeys.add(k);
            restoredKeys++;
          }
        });

        // 3. 写入经校验的核心抽卡与图鉴状态
        state.unlocked = cleanUnlocked;
        state.counts = cleanCounts;
        state.pulls = Math.floor(nextPulls);
        state.pity = Math.floor(nextPity);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

        // 4. 区分明确空数组 showcase: [] 与字段缺失
        if (Array.isArray(parsed.collection.showcase)) {
          var sc = parsed.collection.showcase.filter(function (id) { return validSet.has(id); }).slice(0, 3);
          showcaseIds = sc;
          localStorage.setItem(SHOWCASE_KEY, JSON.stringify(showcaseIds));
        } else if (rawMap[SHOWCASE_KEY]) {
          try {
            var fromRaw = JSON.parse(rawMap[SHOWCASE_KEY]);
            if (Array.isArray(fromRaw)) {
              showcaseIds = fromRaw.filter(function (id) { return validSet.has(id); }).slice(0, 3);
              localStorage.setItem(SHOWCASE_KEY, JSON.stringify(showcaseIds));
            }
          } catch (e) {}
        }

        // 5. 同步主题 DOM
        if (rawMap.theme === 'light' || rawMap.theme === 'dark') {
          document.documentElement.dataset.theme = rawMap.theme;
        } else if (DATA.siteConfig && DATA.siteConfig.defaultTheme) {
          document.documentElement.dataset.theme = DATA.siteConfig.defaultTheme;
        }

        updateGlobalCounters();
        if (typeof syncGalleryLocks === 'function') syncGalleryLocks();
        if (typeof renderPedestal === 'function') renderPedestal();
        window.dispatchEvent(new CustomEvent('zezeze:state-imported'));
        return { unlockedCount: cleanUnlocked.length, pulls: state.pulls, restoredKeys: restoredKeys };
      } catch (err) {
        // 完整原子回滚：优先恢复内存状态与 DOM 主题，再逐键恢复 localStorage（单键失败不阻断其余回滚）
        try { state = JSON.parse(prevState); } catch (e) {}
        try { showcaseIds = JSON.parse(prevShowcase); } catch (e) {}
        if (prevThemeAttr !== undefined) {
          try { document.documentElement.dataset.theme = prevThemeAttr; } catch (e) {}
        }
        incomingKeys.forEach(function (k) {
          if (!(k in prevStorage)) {
            try { localStorage.removeItem(k); } catch (e) {}
          }
        });
        Object.keys(prevStorage).forEach(function (k) {
          try { localStorage.setItem(k, prevStorage[k]); } catch (e) {}
        });
        throw err;
      }
    }
  };

  function getActiveBanner() {
    if (!DATA.banners || !DATA.banners.length) return null;
    return DATA.banners.find(function (b) { return b.id === activeBannerId; }) || DATA.banners[0];
  }

  function updateGlobalCounters() {
    var total = DATA.artworks.length;
    var validUnlocked = state.unlocked.filter(function (id) {
      return DATA.artworks.some(function (a) { return a.id === id; });
    });
    var count = validUnlocked.length;
    var eff = getEffectiveRates(getActiveBanner());
    var left = Math.max(1, eff.pityMax - state.pity);

    document.querySelectorAll('[data-dex-count]').forEach(function (el) {
      el.textContent = count + ' / ' + total;
    });
    document.querySelectorAll('[data-pity-left]').forEach(function (el) {
      el.textContent = left + ' 抽';
    });
    document.querySelectorAll('[data-total-pulls]').forEach(function (el) {
      el.textContent = state.pulls + ' 次';
    });
    document.querySelectorAll('[data-ticket-count]').forEach(function (el) {
      if (hasBuff('grok')) {
        el.textContent = '∞ 无限';
        el.classList.add('ticket-infinite');
      } else {
        el.textContent = eco.tickets + ' 张';
        el.classList.remove('ticket-infinite');
      }
    });
    document.querySelectorAll('[data-buff-count]').forEach(function (el) {
      el.textContent = eco.buffs.length + '/' + AI_BUFF_DEFS.length;
    });
    document.querySelectorAll('[data-clue-count]').forEach(function (el) {
      el.textContent = getEggProgressCount() + '/6';
    });
    var b10 = document.getElementById('wish-btn-10');
    if (b10) {
      var c10 = getWishCost(10);
      b10.textContent = c10 === 0 ? '✦ 十连祈愿（Grok 无限免费）' : '✦ 十连祈愿（消耗 ' + c10 + ' 券）';
    }
    var b1 = document.getElementById('wish-btn-1');
    if (b1) {
      var c1 = getWishCost(1);
      b1.textContent = c1 === 0 ? '✦ 单抽（免费）' : '✦ 单抽（1 券）';
    }
    var fill = document.getElementById('dex-progress-fill');
    if (fill) fill.style.width = Math.round((count / total) * 100) + '%';
    var pityBar = document.getElementById('pity-bar-fill');
    if (pityBar) pityBar.style.width = Math.min(100, Math.round((state.pity / eff.pityMax) * 100)) + '%';
  }

  function showMiniToast(title, desc) {
    var toast = document.getElementById('achieve-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'achieve-toast';
      toast.className = 'achieve-toast';
      toast.innerHTML =
        '<div class="achieve-icon" aria-hidden="true">✦</div>' +
        '<div class="achieve-body"><small class="achieve-badge">星轨提示</small><strong class="achieve-title"></strong><span class="achieve-desc"></span></div>';
      document.body.appendChild(toast);
    }
    toast.querySelector('.achieve-title').textContent = title;
    toast.querySelector('.achieve-desc').textContent = desc || '';
    toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toast.classList.remove('show'); }, 2600);
  }

  function togglePinShowcase(artId) {
    var idx = showcaseIds.indexOf(artId);
    var art = DATA.artworks.find(function (a) { return a.id === artId; });
    if (idx !== -1) {
      if (showcaseIds.length > 1) {
        showcaseIds.splice(idx, 1);
        showMiniToast('已移出本命展柜', art ? '「' + art.title + '」已取消钉选' : '');
      }
    } else {
      if (showcaseIds.length >= 3) showcaseIds.shift();
      showcaseIds.push(artId);
      showMiniToast('✦ 已钉选至本命展柜', art ? '「' + art.title + '」已陈列到首页三卡展柜' : '');
    }
    saveShowcase(showcaseIds);
    syncPinButtons();
    renderPedestal();
  }

  function syncPinButtons() {
    document.querySelectorAll('[data-pin-id]').forEach(function (btn) {
      var pinned = showcaseIds.indexOf(btn.dataset.pinId) !== -1;
      btn.classList.toggle('pinned', pinned);
      btn.textContent = pinned ? '★' : '☆';
      btn.title = pinned ? '已在本命展柜（点击移出）' : '钉选到首页本命三卡展柜';
    });
  }

  /* ---------- 深浅色（夜航深空 / 暖纸画室）切换 ---------- */
  function initTheme() {
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
      showMiniToast(next === 'light' ? '☀ 暖纸画室模式' : '☾ 夜航深空模式', next === 'light' ? '米白画纸质感，适合白天细读' : '深空星轨全息视觉已开启');
    });
  }

  /* ---------- 全息卡牌 3D 视差与斜向镭射反光 ---------- */
  function bindHoloCards(scope) {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
    (scope || document).querySelectorAll('.holo-card').forEach(function (card) {
      if (card.dataset.holoBound) return;
      card.dataset.holoBound = '1';
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--rx', ((0.5 - py) * 16).toFixed(2) + 'deg');
        card.style.setProperty('--ry', ((px - 0.5) * 16).toFixed(2) + 'deg');
        card.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', function () {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- 抽卡核心算法（支持多卡池 UP + SP 彩蛋卡 + 保底）---------- */
  function pickFromPool(rarity, banner) {
    var allOfRarity = DATA.artworks.filter(function (a) { return a.rarity === rarity; });
    var eff = getEffectiveRates(banner);
    var pool = allOfRarity;
    if (banner && Array.isArray(banner.upIds) && banner.upIds.length) {
      var upOfRarity = allOfRarity.filter(function (a) { return banner.upIds.indexOf(a.id) !== -1; });
      if (upOfRarity.length && Math.random() < eff.upBoost) {
        pool = upOfRarity;
      }
    }
    if (hasBuff('gemini') && (rarity === 'SP' || rarity === 'SSR')) {
      var unowned = pool.filter(function (a) { return state.unlocked.indexOf(a.id) === -1; });
      if (!unowned.length) unowned = allOfRarity.filter(function (a) { return state.unlocked.indexOf(a.id) === -1; });
      if (unowned.length) return unowned[Math.floor(Math.random() * unowned.length)];
    }
    return pool[Math.floor(Math.random() * pool.length)] || DATA.artworks[0];
  }

  function rollOnce() {
    var banner = getActiveBanner();
    var eff = getEffectiveRates(banner);
    state.pulls += 1;
    state.pity += 1;
    var rarity = 'R';

    if (state.pity >= eff.pityMax) {
      rarity = Math.random() < eff.pitySpShare ? 'SP' : 'SSR';
      state.pity = 0;
    } else {
      var roll = Math.random();
      if (roll < eff.spRate) {
        rarity = 'SP';
        state.pity = 0;
      } else if (roll < eff.spRate + eff.ssrRate) {
        rarity = 'SSR';
        state.pity = 0;
      } else if (roll < eff.spRate + eff.ssrRate + eff.srRate) {
        rarity = 'SR';
      }
    }
    var card = pickFromPool(rarity, banner);
    var isNew = state.unlocked.indexOf(card.id) === -1;
    if (isNew) state.unlocked.push(card.id);
    if (!state.counts || typeof state.counts !== 'object') state.counts = {};
    state.counts[card.id] = (state.counts[card.id] || 0) + 1;
    return { card: card, isNew: isNew };
  }

  /* ---------- Canvas 一键生成「十连欧气战报图」PNG ---------- */
  function downloadLuckReport() {
    if (!lastPullResults.length) return;
    var W = 1080, H = 720;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');

    // 背景深空渐变
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#070914');
    bg.addColorStop(0.55, '#121831');
    bg.addColorStop(1, '#1a102b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 星点
    for (var s = 0; s < 70; s++) {
      ctx.fillStyle = 'rgba(255,255,255,' + (0.15 + Math.random() * 0.55).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(Math.random() * W, Math.random() * H, 0.8 + Math.random() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    var spCount = lastPullResults.filter(function (r) { return r.card.rarity === 'SP'; }).length;
    var ssrCount = lastPullResults.filter(function (r) { return r.card.rarity === 'SSR'; }).length;
    var luckTitle = spCount >= 1 ? '✦ 炫彩天选欧皇 ✦' : (ssrCount >= 2 ? '✦ 双黄星轨猎手 ✦' : (ssrCount === 1 ? '✦ 金光闪耀收藏家 ✦' : '✦ 夜航稳健旅人 ✦'));
    var banner = getActiveBanner();

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('zezeze · 夜航祈愿画廊  |  ' + (banner ? banner.tab : '常驻全图鉴'), 44, 52);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(luckTitle, 44, 98);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '18px sans-serif';
    ctx.fillText('本次战果：SP × ' + spCount + '   SSR × ' + ssrCount + '   累计图鉴 ' + state.unlocked.length + ' / ' + DATA.artworks.length, 44, 130);

    var colorMap = { SP: '#f472b6', SSR: '#fbbf24', SR: '#c084fc', R: '#60a5fa' };
    var count = lastPullResults.length;
    var cols = count === 1 ? 1 : 5;
    var cw = count === 1 ? 260 : 184;
    var ch = count === 1 ? 370 : 236;
    var gapX = 18, gapY = 20;
    var startX = Math.round((W - (cols * cw + (cols - 1) * gapX)) / 2);
    var startY = 160;

    var loaded = 0;
    function finish() {
      ctx.fillStyle = 'rgba(148,163,184,0.75)';
      ctx.font = '16px sans-serif';
      ctx.fillText((window.ZEZEZE_GET_HOST ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com') + ' · ComfyUI 集换画廊战报', 44, H - 24);
      try {
        var link = document.createElement('a');
        link.download = 'zezeze-gacha-report.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
        showMiniToast('📸 欧气战报已生成', '已保存为 zezeze-gacha-report.png');
      } catch (err) {
        showMiniToast('提示', '本地文件协议下浏览器可能限制导出，部署到网页后即可一键下载 PNG');
      }
    }

    lastPullResults.forEach(function (r, i) {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = img.onerror = function () {
        var col = i % cols;
        var row = Math.floor(i / cols);
        var x = startX + col * (cw + gapX);
        var y = startY + row * (ch + gapY);

        ctx.save();
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = colorMap[r.card.rarity] || '#60a5fa';
        ctx.lineWidth = r.card.rarity === 'SP' || r.card.rarity === 'SSR' ? 4 : 2;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, cw, ch, 14);
        else ctx.rect(x, y, cw, ch);
        ctx.fill();
        ctx.clip();

        if (img.naturalWidth) {
          var scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
          var dw = img.naturalWidth * scale;
          var dh = img.naturalHeight * scale;
          ctx.drawImage(img, x + (cw - dw) / 2, y + (ch - dh) / 2, dw, dh);
        }

        var grad = ctx.createLinearGradient(0, y + ch - 68, 0, y + ch);
        grad.addColorStop(0, 'rgba(7,9,20,0)');
        grad.addColorStop(1, 'rgba(7,9,20,0.92)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y + ch - 68, cw, 68);

        ctx.fillStyle = colorMap[r.card.rarity] || '#60a5fa';
        ctx.fillRect(x + 10, y + 10, 48, 22);
        ctx.fillStyle = '#0b0d17';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(r.card.rarity, x + 18, y + 26);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 15px sans-serif';
        ctx.fillText(r.card.title, x + 12, y + ch - 14);
        ctx.restore();

        ctx.strokeStyle = colorMap[r.card.rarity] || '#60a5fa';
        ctx.lineWidth = r.card.rarity === 'SP' || r.card.rarity === 'SSR' ? 3 : 1.5;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, cw, ch, 14);
        else ctx.rect(x, y, cw, ch);
        ctx.stroke();

        loaded += 1;
        if (loaded === count) finish();
      };
      img.src = imgBase + r.card.file;
    });
  }

  /* ---------- 双端自适应开包系统（电脑端蓄力启封 / 移动端银粉刮刮乐 + 划封拆包）---------- */
  var PACK_MODE_KEY = 'zezeze_pack_mode_v1';
  function isTouchDevice() {
    return (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      ('ontouchstart' in window && window.innerWidth <= 900);
  }
  function getPreferredPackMode() {
    var touch = isTouchDevice();
    try {
      var saved = localStorage.getItem(PACK_MODE_KEY);
      if (touch && (saved === 'scratch' || saved === 'tear')) return saved;
      if (!touch && (saved === 'charge' || saved === 'tear')) return saved;
    } catch (e) {}
    return touch ? 'scratch' : 'charge';
  }
  function setPreferredPackMode(mode) {
    try { localStorage.setItem(PACK_MODE_KEY, mode); } catch (e) {}
  }
  window.ZEZEZE_PACK_MODE = {
    isTouch: isTouchDevice,
    get: getPreferredPackMode,
    set: setPreferredPackMode
  };

  function ensureGachaModal() {
    var modal = document.getElementById('gacha-modal');
    if (modal) return modal;
    modal = document.createElement('dialog');
    modal.id = 'gacha-modal';
    modal.className = 'gacha-modal';
    modal.innerHTML =
      '<div class="pack-tear-stage" id="pack-tear-stage">' +
        '<div class="pack-envelope" id="pack-envelope">' +
          '<span class="pack-envelope-badge" id="pack-badge">✦ 星轨限定卡包</span>' +
          '<div class="pack-mode-tabs" id="pack-mode-tabs" role="tablist" aria-label="切换开包方式"></div>' +
          '<h3 id="pack-title">星轨封条已就绪</h3>' +
          '<p id="pack-hint">长按下方核心或键盘 Space 键蓄力破封</p>' +
          '<div class="pack-charge-wrap" id="pack-charge-wrap">' +
            '<button type="button" class="pack-charge-btn" id="pack-charge-btn">' +
              '<span class="pack-charge-ring" id="pack-charge-ring"></span>' +
              '<span class="pack-charge-core"><strong>✦ 长按蓄力启封</strong><small id="pack-charge-pct">按住鼠标或 Space 键</small></span>' +
            '</button>' +
          '</div>' +
          '<div class="pack-scratch-wrap" id="pack-scratch-wrap">' +
            '<canvas class="pack-scratch-canvas" id="pack-scratch-canvas" width="280" height="112"></canvas>' +
            '<div class="pack-scratch-prog" id="pack-scratch-prog">手指滑动刮开银粉涂层（0%）</div>' +
          '</div>' +
          '<div class="tear-track" id="tear-track">' +
            '<div class="tear-progress" id="tear-progress"></div>' +
            '<div class="tear-label">向右滑动启封 ━━━▶</div>' +
            '<div class="tear-handle" id="tear-handle">✦</div>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="pack-quick-btn" id="pack-quick-open">直接启封 / 跳过动画 →</button>' +
      '</div>' +
      '<div class="wish-cinema" id="wish-cinema">' +
        '<div class="meteor-track" id="meteor-track"></div>' +
        '<button type="button" class="wish-skip" id="wish-skip">跳过动画 →</button>' +
      '</div>' +
      '<div class="wish-results-wrap">' +
        '<div class="wish-header">' +
          '<h2 id="wish-title">✦ 祈愿结果</h2>' +
          '<p id="wish-subtitle">点击卡牌翻开画作，翻开后可点击查看大图</p>' +
          '<div class="wish-cb-bar" id="wish-cb-bar" role="group" aria-label="切换卡背皮肤">' +
            '<span class="wish-cb-label">卡背皮肤</span>' +
            '<button type="button" class="wish-cb-pill" data-cb="cosmos">✦ 星穹星盘</button>' +
            '<button type="button" class="wish-cb-pill" data-cb="gilded">👑 鎏金塔罗</button>' +
            '<button type="button" class="wish-cb-pill" data-cb="pixel">👾 赛博像素</button>' +
            '<button type="button" class="wish-cb-pill" data-cb="sakura">🌸 樱月浮世</button>' +
          '</div>' +
        '</div>' +
        '<div class="wish-grid" id="wish-grid"></div>' +
        '<div class="wish-footer">' +
          '<button type="button" class="btn-wish btn-wish-1" id="wish-flip-all">一键全部翻开</button>' +
          '<button type="button" class="btn-wish btn-wish-ghost" id="wish-gift-btn">💌 火漆赠卡</button>' +
          '<button type="button" class="btn-wish btn-wish-ghost" id="wish-export-png">📸 保存欧气战报</button>' +
          '<button type="button" class="btn-wish btn-wish-10" id="wish-again">✦ 再来十连</button>' +
          '<button type="button" class="btn-wish btn-wish-ghost" id="wish-close">收进图鉴</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);

    var cbBar = modal.querySelector('#wish-cb-bar');
    function syncWishCbBar() {
      if (!cbBar) return;
      var cur = document.documentElement.getAttribute('data-cardback') || 'cosmos';
      cbBar.querySelectorAll('.wish-cb-pill').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-cb') === cur);
      });
    }
    if (cbBar) {
      cbBar.addEventListener('click', function (ev) {
        var btn = ev.target.closest('.wish-cb-pill');
        if (!btn) return;
        var skin = btn.getAttribute('data-cb') || 'cosmos';
        if (window.ZEZEZE_THEME_STUDIO && window.ZEZEZE_THEME_STUDIO.setCardback) {
          window.ZEZEZE_THEME_STUDIO.setCardback(skin);
        } else {
          document.documentElement.setAttribute('data-cardback', skin);
          try {
            var h = JSON.parse(localStorage.getItem('zezeze_v12_hub') || '{}');
            h.cardback = skin;
            localStorage.setItem('zezeze_v12_hub', JSON.stringify(h));
          } catch (e) {}
        }
        syncWishCbBar();
      });
      window.addEventListener('zezeze:cardback-change', syncWishCbBar);
      syncWishCbBar();
    }

    var env = modal.querySelector('#pack-envelope');
    var tearStage = modal.querySelector('#pack-tear-stage');
    var modeTabs = modal.querySelector('#pack-mode-tabs');
    var hintEl = modal.querySelector('#pack-hint');
    var chargeWrap = modal.querySelector('#pack-charge-wrap');
    var chargeBtn = modal.querySelector('#pack-charge-btn');
    var chargeRing = modal.querySelector('#pack-charge-ring');
    var chargePctEl = modal.querySelector('#pack-charge-pct');
    var scratchWrap = modal.querySelector('#pack-scratch-wrap');
    var scratchCanvas = modal.querySelector('#pack-scratch-canvas');
    var scratchProgEl = modal.querySelector('#pack-scratch-prog');
    var track = modal.querySelector('#tear-track');
    var handle = modal.querySelector('#tear-handle');
    var prog = modal.querySelector('#tear-progress');

    var activePackMode = getPreferredPackMode();
    var dragging = false;
    var charging = false;
    var chargeVal = 0;
    var chargeRaf = 0;
    var chargeLastTs = 0;
    var chargeLastSoundTs = 0;
    var scratching = false;
    var scratchDist = 0;
    var scratchLastPt = null;
    var revealed = false;

    function stopChargeLoop() {
      charging = false;
      if (chargeRaf) { cancelAnimationFrame(chargeRaf); chargeRaf = 0; }
      env.classList.remove('is-charging');
    }

    function updateChargeVisual() {
      var p = Math.max(0, Math.min(100, Math.round(chargeVal * 100)));
      chargeRing.style.setProperty('--charge-pct', p + '%');
      chargePctEl.textContent = p > 0 ? ('星轨蓄能 ' + p + '%') : '按住鼠标或 Space 键';
    }

    function stepCharge(ts) {
      if (!modal.open || tearStage.classList.contains('torn') || revealed || activePackMode !== 'charge') {
        stopChargeLoop();
        return;
      }
      if (!chargeLastTs) chargeLastTs = ts;
      var dt = Math.min(60, ts - chargeLastTs);
      chargeLastTs = ts;
      if (charging) {
        chargeVal = Math.min(1, chargeVal + dt / 820);
        if (ts - chargeLastSoundTs > 92) {
          chargeLastSoundTs = ts;
          if (window.zezezePlayChargeTick) window.zezezePlayChargeTick(chargeVal);
        }
      } else {
        chargeVal = Math.max(0, chargeVal - dt / 420);
      }
      updateChargeVisual();
      if (chargeVal >= 1) {
        revealed = true;
        stopChargeLoop();
        if (window.zezezePlayChargeBreak) window.zezezePlayChargeBreak();
        if (modal._triggerReveal) modal._triggerReveal(false);
        return;
      }
      if (charging || chargeVal > 0) {
        chargeRaf = requestAnimationFrame(stepCharge);
      } else {
        chargeRaf = 0;
      }
    }

    function startCharge() {
      if (!modal.open || tearStage.classList.contains('torn') || revealed || activePackMode !== 'charge') return;
      charging = true;
      chargeLastTs = 0;
      env.classList.add('is-charging');
      if (!chargeRaf) chargeRaf = requestAnimationFrame(stepCharge);
    }

    function endCharge() {
      if (!charging) return;
      charging = false;
      env.classList.remove('is-charging');
    }

    chargeBtn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (chargeBtn.setPointerCapture) { try { chargeBtn.setPointerCapture(e.pointerId); } catch (err) {} }
      startCharge();
    });
    chargeBtn.addEventListener('pointerup', endCharge);
    chargeBtn.addEventListener('pointercancel', endCharge);

    document.addEventListener('keydown', function (e) {
      if (e.code === 'Space' && modal.open && !tearStage.classList.contains('torn') && activePackMode === 'charge') {
        e.preventDefault();
        if (!charging) startCharge();
      }
    });
    document.addEventListener('keyup', function (e) {
      if (e.code === 'Space' && charging) endCharge();
    });

    function initScratchSurface() {
      scratchDist = 0;
      scratchLastPt = null;
      scratching = false;
      scratchProgEl.textContent = '手指滑动刮开银粉涂层（0%）';
      var ctx = scratchCanvas.getContext('2d');
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, scratchCanvas.width, scratchCanvas.height);
      var grd = ctx.createLinearGradient(0, 0, scratchCanvas.width, scratchCanvas.height);
      grd.addColorStop(0, '#94a3b8');
      grd.addColorStop(0.5, '#e2e8f0');
      grd.addColorStop(1, '#64748b');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, scratchCanvas.width, scratchCanvas.height);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (var i = 0; i < 45; i++) {
        ctx.fillRect((i * 37) % 276, (i * 23) % 108, 3, 3);
      }
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦ 滑动刮开银粉涂层揭晓结果 ✦', scratchCanvas.width / 2, 62);
    }

    function applyScratch(ev) {
      if (revealed || activePackMode !== 'scratch') return;
      var rect = scratchCanvas.getBoundingClientRect();
      var scaleX = scratchCanvas.width / (rect.width || 1);
      var scaleY = scratchCanvas.height / (rect.height || 1);
      var x = (ev.clientX - rect.left) * scaleX;
      var y = (ev.clientY - rect.top) * scaleY;
      var ctx = scratchCanvas.getContext('2d');
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
      if (scratchLastPt) {
        var dx = x - scratchLastPt.x;
        var dy = y - scratchLastPt.y;
        scratchDist += Math.hypot(dx, dy);
      } else {
        scratchDist += 28;
      }
      scratchLastPt = { x: x, y: y };
      var pct = Math.min(100, Math.round((scratchDist / 520) * 100));
      scratchProgEl.textContent = pct >= 100 ? '✦ 涂层已破开，正在揭晓…' : ('手指滑动刮开银粉涂层（' + pct + '%）');
      if (pct >= 100) {
        revealed = true;
        scratching = false;
        if (modal._triggerReveal) modal._triggerReveal(false);
      }
    }

    scratchCanvas.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      scratching = true;
      scratchLastPt = null;
      if (scratchCanvas.setPointerCapture) { try { scratchCanvas.setPointerCapture(e.pointerId); } catch (err) {} }
      applyScratch(e);
    });
    scratchCanvas.addEventListener('pointermove', function (e) {
      if (!scratching) return;
      e.preventDefault();
      applyScratch(e);
    });
    scratchCanvas.addEventListener('pointerup', function () { scratching = false; scratchLastPt = null; });
    scratchCanvas.addEventListener('pointercancel', function () { scratching = false; scratchLastPt = null; });

    function updateTear(clientX) {
      if (revealed || activePackMode !== 'tear') return;
      var rect = track.getBoundingClientRect();
      var maxX = rect.width - 50;
      var x = Math.max(0, Math.min(maxX, clientX - rect.left - 25));
      var pct = maxX > 0 ? x / maxX : 1;
      handle.style.left = (4 + x) + 'px';
      prog.style.width = Math.round(pct * 100) + '%';
      if (pct >= 0.78) {
        revealed = true;
        dragging = false;
        if (modal._triggerReveal) modal._triggerReveal(false);
      }
    }

    track.addEventListener('pointerdown', function (e) {
      dragging = true;
      if (track.setPointerCapture) { try { track.setPointerCapture(e.pointerId); } catch (err) {} }
      updateTear(e.clientX);
    });
    track.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      updateTear(e.clientX);
    });
    track.addEventListener('pointerup', function () {
      if (!dragging) return;
      dragging = false;
      handle.style.left = '4px';
      prog.style.width = '0%';
    });
    track.addEventListener('pointercancel', function () {
      dragging = false;
      handle.style.left = '4px';
      prog.style.width = '0%';
    });

    function syncPackModeUI(mode) {
      var touch = isTouchDevice();
      if (mode) {
        activePackMode = mode;
        setPreferredPackMode(mode);
      } else {
        activePackMode = getPreferredPackMode();
      }
      if (touch && activePackMode === 'charge') activePackMode = 'scratch';
      if (!touch && activePackMode === 'scratch') activePackMode = 'charge';

      revealed = false;
      dragging = false;
      stopChargeLoop();
      chargeVal = 0;
      updateChargeVisual();
      handle.style.left = '4px';
      prog.style.width = '0%';

      var tabs = touch
        ? [{ id: 'scratch', label: '🪙 银粉刮刮乐' }, { id: 'tear', label: '✂️ 划封拆包' }]
        : [{ id: 'charge', label: '⚡ 蓄力启封' }, { id: 'tear', label: '✂️ 划封拆包' }];
      modeTabs.innerHTML = tabs.map(function (t) {
        return '<button type="button" class="pack-mode-pill' + (activePackMode === t.id ? ' active' : '') + '" data-pack-mode="' + t.id + '">' + t.label + '</button>';
      }).join('');
      modeTabs.querySelectorAll('[data-pack-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          syncPackModeUI(btn.dataset.packMode);
        });
      });

      chargeWrap.style.display = activePackMode === 'charge' ? 'flex' : 'none';
      scratchWrap.style.display = activePackMode === 'scratch' ? 'flex' : 'none';
      track.style.display = activePackMode === 'tear' ? '' : 'none';

      if (activePackMode === 'charge') {
        hintEl.textContent = '长按下方星轨核心或键盘 Space 键蓄力破封（电脑端专属）';
      } else if (activePackMode === 'scratch') {
        hintEl.textContent = '用手指滑动刮开银粉涂层，揭晓本次祈愿结果（移动端专属）';
        initScratchSurface();
      } else {
        hintEl.textContent = '向右划开闪光封条，撕开本次祈愿结果';
      }
    }
    modal._syncPackMode = syncPackModeUI;

    modal.querySelector('#wish-skip').addEventListener('click', function () {
      modal.querySelector('#wish-cinema').classList.add('done');
    });
    modal.querySelector('#wish-flip-all').addEventListener('click', function () {
      modal.querySelectorAll('.pull-card').forEach(function (c, idx) {
        setTimeout(function () {
          if (!c.classList.contains('flipped')) {
            c.classList.add('flipped');
            window.dispatchEvent(new CustomEvent('zezeze:cardflip', { detail: { el: c, id: c.dataset.id, rarity: c.dataset.rarity, isNew: c.dataset.new === '1', batch: true } }));
          }
        }, idx * 55);
      });
    });
    (function(){var gb=modal.querySelector('#wish-gift-btn');if(gb){gb.addEventListener('click',function(){if(window.ZEZEZE_GIFT&&modal._lastTopArtId){window.ZEZEZE_GIFT.openComposer(modal._lastTopArtId);}});}})();
    modal.querySelector('#wish-export-png').addEventListener('click', downloadLuckReport);
    modal.querySelector('#wish-again').addEventListener('click', function () {
      runWish(10);
    });
    modal.querySelector('#wish-close').addEventListener('click', function () {
      stopChargeLoop();
      modal.close();
      syncGalleryLocks();
    });
    modal.addEventListener('close', function () {
      stopChargeLoop();
      dragging = false;
      scratching = false;
    });
    modal.querySelector('#pack-quick-open').addEventListener('click', function () {
      revealed = true;
      stopChargeLoop();
      if (modal._triggerReveal) modal._triggerReveal(true);
    });

    return modal;
  }

  function runWish(count) {
    var cost = getWishCost(count);
    if (cost > 0 && eco.tickets < cost) {
      openNoTicketModal(cost);
      return;
    }
    if (cost > 0) {
      eco.tickets -= cost;
      if (count === 10 && hasBuff('glm')) {
        eco.tickets += 2;
        eco.earnedTotal += 2;
        showMiniToast('⚡ GLM 速切回能触发', '十连自动返还 +2 张星轨祈愿券！');
      }
      saveEconomy();
    }
    var modal = ensureGachaModal();
    var results = [];
    for (var i = 0; i < count; i++) results.push(rollOnce());
    lastPullResults = results;
    saveState(state);
    updateGlobalCounters();
    try {
      var _hSet = { 'xiangsu-monv': 1, 'shouhui-shuishou': 1, 'baifa-xizhuang': 1 };
      window.dispatchEvent(new CustomEvent('zezeze:gacha-pull', {
        detail: {
          pulls: results.length,
          sp: results.filter(function (r) { return r.card && r.card.rarity === 'SP'; }).length,
          ssr: results.filter(function (r) { return r.card && r.card.rarity === 'SSR'; }).length,
          l2d: 0
        }
      }));
    } catch (e) {}

    var hasSP = results.some(function (r) { return r.card.rarity === 'SP'; });
    var hasSSR = results.some(function (r) { return r.card.rarity === 'SSR'; });
    var hasSR = results.some(function (r) { return r.card.rarity === 'SR'; });
    var beamColor = hasSP ? '#f472b6' : (hasSSR ? '#fbbf24' : (hasSR ? '#c084fc' : '#60a5fa'));

    var tearStage = modal.querySelector('#pack-tear-stage');
    var env = modal.querySelector('#pack-envelope');
    var handle = modal.querySelector('#tear-handle');
    var prog = modal.querySelector('#tear-progress');
    var banner = getActiveBanner();
    env.style.setProperty('--pack-glow', beamColor);
    env.style.setProperty('--pack-shadow', hasSP ? 'rgba(244,114,182,0.5)' : (hasSSR ? 'rgba(251,191,36,0.45)' : 'rgba(96,165,250,0.35)'));
    modal.querySelector('#pack-badge').textContent = '✦ ' + (banner ? banner.tab : '夜航卡池') + ' · ' + (count === 10 ? '十连星轨包' : '单抽星轨包');
    modal.querySelector('#pack-title').textContent = hasSP ? '卡封隐约透出炫彩虹光…' : (hasSSR ? '卡封边缘正在泛起金光！' : '星轨封条已就绪');
    if (modal._syncPackMode) modal._syncPackMode();
    tearStage.classList.remove('torn');

    var cinema = modal.querySelector('#wish-cinema');
    var track = modal.querySelector('#meteor-track');
    cinema.classList.remove('done');
    track.innerHTML = '';

    var grid = modal.querySelector('#wish-grid');
    grid.classList.toggle('single', count === 1);
    var titleEl = modal.querySelector('#wish-title');
    titleEl.textContent = hasSP ? '✦ 炫彩降临！抽出隐藏 SP 彩蛋卡！' : (hasSSR ? '✦ 金光出货！限定 SSR 降临' : (hasSR ? '✦ 紫光闪烁！获得 SR 画作' : '✦ 祈愿达成'));

    var borderMap = { SP: '#f472b6', SSR: '#fbbf24', SR: '#c084fc', R: '#60a5fa' };
    var glowMap = { SP: 'rgba(244,114,182,0.62)', SSR: 'rgba(251,191,36,0.55)', SR: 'rgba(192,132,252,0.5)', R: 'rgba(96,165,250,0.4)' };

    grid.innerHTML = results.map(function (r, idx) {
      var c = r.card;
      return (
        '<div class="pull-card" data-idx="' + idx + '" data-id="' + c.id + '" data-rarity="' + c.rarity + '" data-new="' + (r.isNew ? '1' : '0') + '" style="--stagger:' + idx + ';--card-border:' + borderMap[c.rarity] + ';--card-glow:' + glowMap[c.rarity] + '">' +
          '<div class="pull-card-inner">' +
            '<div class="pull-back">' +
              '<div class="cb-frame" aria-hidden="true"></div>' +
              '<div class="cb-emblem" aria-hidden="true">' +
                '<div class="cb-ring-outer"></div>' +
                '<div class="cb-ring-inner"></div>' +
                '<div class="star-sigil">✦</div>' +
              '</div>' +
              '<div class="cb-meta">' +
                '<span class="cb-brand">ZEZEZE</span>' +
                '<span class="cb-rarity-pill">' + c.rarity + '</span>' +
              '</div>' +
              '<div class="cb-sheen" aria-hidden="true"></div>' +
            '</div>' +
            '<div class="pull-front">' +
              '<span class="rarity-badge rarity-' + c.rarity + '">' + c.rarity + '</span>' +
              (r.isNew ? '<span class="pull-new">NEW</span>' : '') +
              '<img src="' + imgBase + c.file + '" alt="' + c.title + '">' +
              '<div class="pull-caption">' + c.title + '</div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    grid.querySelectorAll('.pull-card').forEach(function (el) {
      el.addEventListener('click', function () {
        if (!el.classList.contains('flipped')) {
          el.classList.add('flipped');
          window.dispatchEvent(new CustomEvent('zezeze:cardflip', { detail: { el: el, id: el.dataset.id, rarity: el.dataset.rarity, isNew: el.dataset.new === '1' } }));
        } else {
          var art = DATA.artworks.find(function (a) { return a.id === el.dataset.id; });
          if (art) openLightboxById(art.id);
        }
      });
    });

    var topRarity = hasSP ? 'SP' : (hasSSR ? 'SSR' : (hasSR ? 'SR' : 'R'));
    var topArt = results.find(function (r) { return r.rarity === topRarity; }) || results[0];
    modal._lastTopArtId = topArt ? topArt.id : '';
    window.dispatchEvent(new CustomEvent('zezeze:pull', { detail: { count: count, topRarity: topRarity, results: results } }));

    modal._triggerReveal = function (skipAll) {
      tearStage.classList.add('torn');
      if (window.zezezePlaySound) window.zezezePlaySound(hasSP || hasSSR ? 'SSR' : (hasSR ? 'SR' : 'R'));
      if (skipAll) {
        cinema.classList.add('done');
        grid.classList.add('v11-cascade');
        if (count === 1) {
          var first = grid.querySelector('.pull-card');
          if (first) {
            first.classList.add('flipped');
            window.dispatchEvent(new CustomEvent('zezeze:cardflip', { detail: { el: first, id: first.dataset.id, rarity: first.dataset.rarity, isNew: first.dataset.new === '1' } }));
          }
        }
        return;
      }
      // 3-Stage Cinema: 1.蓄光 (Charge) -> 2.爆闪 (Flash) -> 3.卡牌揭晓 (Cascade)
      grid.classList.remove('v11-cascade');
      cinema.setAttribute('data-top-rarity', topRarity);
      cinema.classList.remove('v11-phase-flash');
      cinema.classList.add('v11-phase-charge');
      track.innerHTML =
        '<div class="v11-charge-stage" data-rarity="' + topRarity + '">' +
          '<div class="v11-rings"><span></span><span></span><span></span></div>' +
          '<div class="v11-core"></div>' +
          '<div class="v11-charge-label">' + (hasSP ? '✦ 星穹异光汇聚中…' : (hasSSR ? '★ 鎏金星轨蓄光中…' : '· 星尘祈愿凝聚中…')) + '</div>' +
        '</div>' +
        '<div class="v11-flash-burst" data-rarity="' + topRarity + '"></div>';
      if (window.ZEZEZE_V11 && window.ZEZEZE_V11.playCharge) window.ZEZEZE_V11.playCharge(topRarity);

      setTimeout(function () {
        if (cinema.classList.contains('done')) return;
        cinema.classList.remove('v11-phase-charge');
        cinema.classList.add('v11-phase-flash');
        if (hasSP || hasSSR) {
          modal.classList.add('v11-shake');
          setTimeout(function () { modal.classList.remove('v11-shake'); }, 360);
        }
        if (window.ZEZEZE_V11 && window.ZEZEZE_V11.playFlash) window.ZEZEZE_V11.playFlash(topRarity);
      }, 620);

      setTimeout(function () {
        cinema.classList.remove('v11-phase-charge', 'v11-phase-flash');
        cinema.classList.add('done');
        grid.classList.add('v11-cascade');
        if (count === 1) {
          setTimeout(function () {
            var first = grid.querySelector('.pull-card');
            if (first && !first.classList.contains('flipped')) {
              first.classList.add('flipped');
              window.dispatchEvent(new CustomEvent('zezeze:cardflip', { detail: { el: first, id: first.dataset.id, rarity: first.dataset.rarity, isNew: first.dataset.new === '1' } }));
            }
          }, 240);
        }
      }, 1020);
    };

    if (!modal.open) {
      if (modal.showModal) modal.showModal(); else modal.setAttribute('open', '');
    }
  }

  /* ---------- 本命三卡 3D 悬浮展柜 ---------- */
  function renderPedestal() {
    var grid = document.getElementById('pedestal-grid');
    if (!grid) return;
    var items = showcaseIds.map(function (id) {
      return DATA.artworks.find(function (a) { return a.id === id; });
    }).filter(Boolean);
    while (items.length < 3) {
      var fallback = DATA.artworks.find(function (a) { return items.indexOf(a) === -1; });
      if (!fallback) break;
      items.push(fallback);
    }

    grid.innerHTML = items.map(function (art, idx) {
      var slotLabel = idx === 1 ? 'C 位主推' : (idx === 0 ? '左侧展位' : '右侧展位');
      return (
        '<div class="pedestal-slot' + (idx === 1 ? ' center-slot' : '') + '">' +
          '<div class="holo-card pedestal-card" data-rarity="' + art.rarity + '" data-id="' + art.id + '">' +
            '<div class="holo-card-inner">' +
              '<div class="holo-face">' +
                '<span class="rarity-badge rarity-' + art.rarity + '">' + art.rarity + '</span>' +
                (art.styleTag ? '<span class="style-chip">' + art.styleTag + '</span>' : '') +
                '<img src="' + imgBase + art.file + '" alt="' + art.desc + '" loading="lazy">' +
                '<div class="holo-sheen"></div>' +
                '<div class="card-meta-bar"><h3><span>' + art.title + '</span><small>#' + art.no + '</small></h3></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="pedestal-base"><strong>' + slotLabel + '</strong><span>' + (art.styleTag || art.rarity) + '</span></div>' +
        '</div>'
      );
    }).join('');

    grid.querySelectorAll('.pedestal-card').forEach(function (card) {
      card.addEventListener('click', function () { openLightboxById(card.dataset.id); });
    });
    bindHoloCards(grid);
  }

  /* ---------- 首页：多卡池祈愿台 + 扇形手牌桌 ---------- */
  function initHomePage() {
    var bannerCard = document.getElementById('banner-card');
    if (!bannerCard) return;

    var tabsWrap = document.getElementById('banner-tabs');
    var eyebrowEl = document.getElementById('banner-eyebrow');
    var titleEl = document.getElementById('banner-title');
    var subEl = document.getElementById('banner-sub');
    var thumbsWrap = document.getElementById('banner-thumbs');
    var fanDeck = document.getElementById('fan-deck');

    function mountBanner(bannerId) {
      activeBannerId = bannerId;
      var b = getActiveBanner();
      var featuredIds = (b && b.featuredIds) || DATA.featuredBannerIds;
      var featured = featuredIds.map(function (id) {
        return DATA.artworks.find(function (a) { return a.id === id; });
      }).filter(Boolean);

      if (b) {
        if (eyebrowEl) eyebrowEl.textContent = b.badge;
        if (titleEl) titleEl.innerHTML = b.title.replace(/\n/g, '<br>');
        if (subEl) subEl.textContent = b.sub;
      }

      if (tabsWrap) {
        tabsWrap.querySelectorAll('.banner-tab').forEach(function (btn) {
          btn.classList.toggle('active', btn.dataset.banner === activeBannerId);
        });
      }

      function renderBannerCard(idx) {
        var art = featured[idx] || featured[0];
        if (!art) return;
        bannerCard.dataset.rarity = art.rarity;
        bannerCard.innerHTML =
          '<div class="holo-card-inner">' +
            '<div class="holo-face">' +
              '<span class="rarity-badge rarity-' + art.rarity + '">' + art.rarity + ' · UP</span>' +
              (art.styleTag ? '<span class="style-chip">' + art.styleTag + '</span>' : '') +
              '<img src="' + imgBase + art.file + '" alt="' + art.desc + '">' +
              '<div class="holo-sheen"></div>' +
              '<div class="card-meta-bar">' +
                '<h3><span>' + art.title + '</span><small>#' + art.no + '</small></h3>' +
                '<p>' + art.note + '</p>' +
              '</div>' +
            '</div>' +
          '</div>';
        bannerCard.onclick = function () { openLightboxById(art.id); };

        if (thumbsWrap) {
          thumbsWrap.querySelectorAll('.banner-thumb').forEach(function (btn, i) {
            btn.classList.toggle('active', i === idx);
          });
        }
      }

      if (thumbsWrap) {
        thumbsWrap.innerHTML = featured.map(function (art, i) {
          return '<button type="button" class="banner-thumb' + (i === 0 ? ' active' : '') + '" title="预览：' + art.title + '"><img src="' + imgBase + art.file + '" alt="' + art.title + '"></button>';
        }).join('');
        thumbsWrap.querySelectorAll('.banner-thumb').forEach(function (btn, i) {
          btn.addEventListener('click', function () { renderBannerCard(i); });
        });
      }
      renderBannerCard(0);

      if (fanDeck) {
        var mid = (featured.length - 1) / 2;
        fanDeck.innerHTML = featured.map(function (art, i) {
          var offset = (i - mid).toFixed(1);
          var abs = Math.abs(i - mid).toFixed(1);
          return (
            '<div class="fan-card holo-card" data-rarity="' + art.rarity + '" data-id="' + art.id + '" style="--offset:' + offset + ';--abs:' + abs + '">' +
              '<div class="holo-card-inner">' +
                '<div class="holo-face">' +
                  '<span class="rarity-badge rarity-' + art.rarity + '">' + art.rarity + '</span>' +
                  '<img src="' + imgBase + art.file + '" alt="' + art.desc + '" loading="lazy">' +
                  '<div class="holo-sheen"></div>' +
                  '<div class="card-meta-bar"><h3>' + art.title + '</h3></div>' +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('');
        fanDeck.querySelectorAll('.fan-card').forEach(function (c) {
          c.addEventListener('click', function () { openLightboxById(c.dataset.id); });
        });
        bindHoloCards(fanDeck);
      }
    }

    if (tabsWrap && DATA.banners) {
      tabsWrap.innerHTML = DATA.banners.map(function (b, i) {
        return '<button type="button" class="banner-tab' + (i === 0 ? ' active' : '') + '" data-banner="' + b.id + '" role="tab">' + b.tab + '</button>';
      }).join('');
      tabsWrap.querySelectorAll('.banner-tab').forEach(function (btn) {
        btn.addEventListener('click', function () { mountBanner(btn.dataset.banner); });
      });
    }

    mountBanner(activeBannerId);
    renderPedestal();

    var w1 = document.getElementById('wish-btn-1');
    var w10 = document.getElementById('wish-btn-10');
    if (w1) w1.addEventListener('click', function () { runWish(1); });
    if (w10) w10.addEventListener('click', function () { runWish(10); });

    bindHoloCards(document);
  }

  /* ---------- 作品集页：全息集换卡 + 双筛选 + 本命钉选 ---------- */
  function syncGalleryLocks() {
    var grid = document.getElementById('dex-grid');
    if (!grid) return;
    grid.querySelectorAll('.dex-card-wrap').forEach(function (wrap) {
      var unlocked = state.unlocked.indexOf(wrap.dataset.id) !== -1;
      wrap.classList.toggle('locked', !unlocked);
    });
    updateGlobalCounters();
  }

  function initGalleryPage() {
    var grid = document.getElementById('dex-grid');
    if (!grid) return;

    grid.innerHTML = DATA.artworks.map(function (art) {
      var isUnlocked = state.unlocked.indexOf(art.id) !== -1;
      var isPinned = showcaseIds.indexOf(art.id) !== -1;
      var catName = DATA.categories[art.category] || '精选';
      return (
        '<div class="dex-card-wrap' + (isUnlocked ? '' : ' locked') + '" id="shot-' + art.id + '" data-id="' + art.id + '" data-category="' + art.category + '" data-rarity="' + art.rarity + '">' +
          '<div class="dex-flipper">' +
            '<div class="dex-front holo-card" data-rarity="' + art.rarity + '">' +
              '<div class="holo-card-inner">' +
                '<div class="holo-face">' +
                  '<span class="rarity-badge rarity-' + art.rarity + '">' + art.rarity + '</span>' +
                  '<button type="button" class="card-pin-btn' + (isPinned ? ' pinned' : '') + '" data-pin-id="' + art.id + '" title="钉选到首页本命三卡展柜" aria-label="钉选到本命展柜">' + (isPinned ? '★' : '☆') + '</button>' +
                  '<button type="button" class="card-flip-btn" title="翻转查看画作档案" aria-label="翻转查看画作档案">↻</button>' +
                  (art.styleTag ? '<span class="style-chip">' + escHTML(art.styleTag) + '</span>' : '') +
                  '<img src="' + imgBase + escHTML(art.file) + '" alt="' + escHTML(art.desc) + '" width="' + art.w + '" height="' + art.h + '" loading="lazy" decoding="async">' +
                  '<div class="holo-sheen"></div>' +
                  '<div class="card-meta-bar">' +
                    '<h3><span>' + escHTML(art.title) + '</span><small>#' + escHTML(art.no) + '</small></h3>' +
                  '</div>' +
                  '<div class="dex-lock-mask">' +
                    '<strong>? ? ?</strong>' +
                    '<span>迷雾封印中 · 抽卡解锁或切回全览</span>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="dex-back">' +
              '<div>' +
                '<span class="rarity-badge rarity-' + escHTML(art.rarity) + '" style="position:static;display:inline-block">' + escHTML(art.rarity) + ' · #' + escHTML(art.no) + '</span>' +
                '<h3>' + escHTML(art.title) + '</h3>' +
                '<p>' + escHTML(art.desc) + '</p>' +
                '<div class="dex-note"><strong>画师手记：</strong>' + escHTML(art.note) + '<br><small style="opacity:.7">分类：' + escHTML(catName) + ' · 风格：' + escHTML(art.styleTag || '精选') + ' · 尺寸：' + art.w + '×' + art.h + '</small></div>' +
              '</div>' +
              '<div class="dex-back-actions">' +
                '<button type="button" class="pill-btn gold dex-zoom-btn">查看大图</button>' +
                '<button type="button" class="pill-btn dex-unflip-btn">翻回正面</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    grid.querySelectorAll('.dex-card-wrap').forEach(function (wrap) {
      var front = wrap.querySelector('.dex-front');
      var flipBtn = wrap.querySelector('.card-flip-btn');
      var pinBtn = wrap.querySelector('.card-pin-btn');
      var unflipBtn = wrap.querySelector('.dex-unflip-btn');
      var zoomBtn = wrap.querySelector('.dex-zoom-btn');

      pinBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        togglePinShowcase(wrap.dataset.id);
      });
      flipBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        wrap.classList.add('show-back');
      });
      unflipBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        wrap.classList.remove('show-back');
      });
      zoomBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        openLightboxById(wrap.dataset.id);
      });
      front.setAttribute('tabindex', '0');
      front.setAttribute('role', 'button');
      front.setAttribute('aria-label', '查看作品大图');
      front.addEventListener('click', function () {
        if (grid.classList.contains('fog-mode') && wrap.classList.contains('locked')) {
          runWish(1);
          return;
        }
        openLightboxById(wrap.dataset.id);
      });
      front.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          front.click();
        }
      });
    });

    // 题材 + 稀有度双维度筛选
    var curCat = 'all', curRarity = 'all';
    function applyFilters() {
      grid.querySelectorAll('.dex-card-wrap').forEach(function (w) {
        var okCat = curCat === 'all' || w.dataset.category === curCat;
        var okRar = curRarity === 'all' || w.dataset.rarity === curRarity;
        w.classList.toggle('hidden', !(okCat && okRar));
      });
    }
    document.querySelectorAll('[data-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('[data-filter]').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        curCat = btn.dataset.filter;
        applyFilters();
      });
    });
    document.querySelectorAll('[data-rfilter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('[data-rfilter]').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        curRarity = btn.dataset.rfilter;
        applyFilters();
      });
    });

    var fogBtn = document.getElementById('toggle-fog');
    if (fogBtn) {
      fogBtn.addEventListener('click', function () {
        var on = grid.classList.toggle('fog-mode');
        fogBtn.classList.toggle('active', on);
        fogBtn.textContent = on ? '✦ 迷雾收集：开' : '迷雾收集：关';
      });
    }

    var dexWish = document.getElementById('dex-wish-10');
    if (dexWish) dexWish.addEventListener('click', function () { runWish(10); });

    var unlockAll = document.getElementById('dex-unlock-all');
    if (unlockAll) {
      unlockAll.addEventListener('click', function () {
        if (!window.confirm('确认一键解锁全部 ' + DATA.artworks.length + ' 幅图鉴？\n这会直接点亮所有未抽到的卡牌，若想保留抽卡收集过程请点「取消」（也可改用「自由赏画」模式无损看全图）。')) return;
        state.unlocked = DATA.artworks.map(function (a) { return a.id; });
        saveState(state);
        syncGalleryLocks();
        showMiniToast('✦ 全图鉴已解锁', DATA.artworks.length + ' 幅画作已全部点亮');
      });
    }

    bindHoloCards(grid);
  }

  /* ---------- 大图灯箱（全站通用 + 2.4× 细节放大镜 + 设为本命）---------- */
  var lbItems = [];
  var lbCur = 0;
  var loupeOn = false;

  function ensureLightbox() {
    var lb = document.getElementById('lightbox');
    if (lb) return lb;
    lb = document.createElement('dialog');
    lb.id = 'lightbox';
    lb.className = 'lightbox';
    lb.innerHTML =
      '<span class="lb-counter" id="lightbox-counter">1 / 1</span>' +
      '<div class="lb-toolbar">' +
        '<button type="button" class="lb-tool-btn" id="lb-loupe-btn">🔍 放大镜：关</button>' +
        '<button type="button" class="lb-tool-btn" id="lb-pin-btn">☆ 设为本命</button>' +
        '<button type="button" class="lb-tool-btn" id="lb-gift-btn">💌 火漆赠卡</button>' +
      '</div>' +
      '<button class="lb-close" type="button" aria-label="关闭">×</button>' +
      '<button class="lb-nav lb-prev" type="button" aria-label="上一张">‹</button>' +
      '<figure class="lb-figure">' +
        '<div class="lb-img-stage">' +
          '<img id="lightbox-img" alt="" title="点击放大/还原">' +
        '</div>' +
        '<figcaption><span id="lightbox-cap"></span><span id="lightbox-desc" class="lb-desc"></span><details class="lb-behind-note" id="lb-behind-wrap" hidden><summary>🎙️ 拆开创作者幕后小纸条</summary><p id="lb-behind-text"></p></details></figcaption>' +
      '</figure>' +
      '<button class="lb-nav lb-next" type="button" aria-label="下一张">›</button>' +
      '<div class="lb-loupe" id="lb-loupe"></div>';
    document.body.appendChild(lb);

    var img = lb.querySelector('#lightbox-img');
    var loupe = lb.querySelector('#lb-loupe');
    var loupeBtn = lb.querySelector('#lb-loupe-btn');
    var pinBtn = lb.querySelector('#lb-pin-btn');

    function setLoupe(on) {
      loupeOn = on;
      lb.classList.toggle('loupe-active', on);
      img.style.touchAction = on ? 'none' : '';
      loupeBtn.classList.toggle('active', on);
      loupeBtn.textContent = on ? '🔍 放大镜：开' : '🔍 放大镜：关';
      if (!on) loupe.classList.remove('visible');
    }

    loupeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      setLoupe(!loupeOn);
    });

    pinBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var item = lbItems[lbCur];
      if (!item || !item.id) return;
      togglePinShowcase(item.id);
      var pinned = showcaseIds.indexOf(item.id) !== -1;
      pinBtn.classList.toggle('active', pinned);
      pinBtn.textContent = pinned ? '★ 已设本命' : '☆ 设为本命';
    });

    var giftBtn = lb.querySelector('#lb-gift-btn');
    if (giftBtn) {
      giftBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var item = lbItems[lbCur];
        if (!item || !item.id) return;
        if (window.ZEZEZE_GIFT) window.ZEZEZE_GIFT.openComposer(item.id);
      });
    }

    function updateLoupeAt(clientX, clientY, isTouch) {
      if (!loupeOn) return;
      var rect = img.getBoundingClientRect();
      var x = clientX - rect.left;
      var y = clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        loupe.classList.remove('visible');
        return;
      }
      var size = isTouch ? 156 : 196;
      var half = size / 2;
      var zoom = 2.5;
      loupe.style.width = size + 'px';
      loupe.style.height = size + 'px';
      loupe.style.backgroundImage = 'url("' + img.src + '")';
      loupe.style.backgroundSize = (rect.width * zoom) + 'px ' + (rect.height * zoom) + 'px';
      loupe.style.backgroundPosition = (-(x * zoom - half)) + 'px ' + (-(y * zoom - half)) + 'px';
      var left = Math.max(8, Math.min(window.innerWidth - size - 8, clientX - half));
      var top = isTouch
        ? Math.max(58, clientY - size - 26)
        : Math.max(8, Math.min(window.innerHeight - size - 8, clientY - half));
      loupe.style.left = left + 'px';
      loupe.style.top = top + 'px';
      loupe.classList.add('visible');
    }
    img.addEventListener('pointerdown', function (e) {
      if (!loupeOn) return;
      if (e.pointerType === 'touch') e.preventDefault();
      updateLoupeAt(e.clientX, e.clientY, e.pointerType === 'touch');
    });
    img.addEventListener('pointermove', function (e) {
      if (!loupeOn) return;
      if (e.pointerType === 'touch') e.preventDefault();
      updateLoupeAt(e.clientX, e.clientY, e.pointerType === 'touch');
    });
    img.addEventListener('touchmove', function (e) {
      if (!loupeOn || !e.touches || !e.touches[0]) return;
      e.preventDefault();
      updateLoupeAt(e.touches[0].clientX, e.touches[0].clientY, true);
    }, { passive: false });
    img.addEventListener('pointerup', function () { loupe.classList.remove('visible'); });
    img.addEventListener('pointercancel', function () { loupe.classList.remove('visible'); });
    img.addEventListener('pointerleave', function () { loupe.classList.remove('visible'); });

    img.addEventListener('click', function (e) {
      e.stopPropagation();
      if (loupeOn) return;
      img.classList.toggle('zoomed');
    });
    lb.querySelector('.lb-close').addEventListener('click', function () { setLoupe(false); lb.close(); });
    lb.querySelector('.lb-prev').addEventListener('click', function (e) { e.stopPropagation(); showLb(lbCur - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function (e) { e.stopPropagation(); showLb(lbCur + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) { setLoupe(false); lb.close(); } });

    document.addEventListener('keydown', function (e) {
      if (!lb.open) return;
      if (e.key === 'ArrowLeft') showLb(lbCur - 1);
      if (e.key === 'ArrowRight') showLb(lbCur + 1);
      if (e.key === 'Escape') { setLoupe(false); lb.close(); }
    });
    return lb;
  }

  function showLb(idx) {
    var lb = ensureLightbox();
    if (!lbItems.length) return;
    lbCur = (idx + lbItems.length) % lbItems.length;
    var item = lbItems[lbCur];
    var img = lb.querySelector('#lightbox-img');
    img.classList.remove('zoomed');
    img.src = item.src;
    img.alt = item.desc || item.title;
    lb.querySelector('#lightbox-cap').textContent = item.title;
    lb.querySelector('#lightbox-desc').textContent = item.desc || '';
    lb.querySelector('#lightbox-counter').textContent = (lbCur + 1) + ' / ' + lbItems.length;
    try { window.dispatchEvent(new CustomEvent('zezeze:lightbox-show', { detail: item })); } catch (_) {}

    var pinBtn = lb.querySelector('#lb-pin-btn');
    if (pinBtn) {
      if (item.id) {
        pinBtn.style.display = '';
        var pinned = showcaseIds.indexOf(item.id) !== -1;
        pinBtn.classList.toggle('active', pinned);
        pinBtn.textContent = pinned ? '★ 已设本命' : '☆ 设为本命';
      } else {
        pinBtn.style.display = 'none';
      }
    }
    var giftBtn = lb.querySelector('#lb-gift-btn');
    if (giftBtn) {
      giftBtn.style.display = item.id ? '' : 'none';
    }
    var behindWrap = lb.querySelector('#lb-behind-wrap');
    var behindText = lb.querySelector('#lb-behind-text');
    if (behindWrap && behindText) {
      if (item.behindNote) {
        behindText.textContent = item.behindNote;
        behindWrap.hidden = false;
        behindWrap.open = false;
      } else {
        behindWrap.hidden = true;
        behindWrap.open = false;
      }
    }
  }

  function openLightboxById(id) {
    lbItems = DATA.artworks.map(function (a) {
      return {
        id: a.id,
        src: imgBase + a.file,
        title: '[' + a.rarity + '] ' + a.title + (a.styleTag ? ' · ' + a.styleTag : ''),
        desc: a.desc + ' — ' + a.note,
        behindNote: a.behindNote || ''
      };
    });
    var idx = DATA.artworks.findIndex(function (a) { return a.id === id; });
    var lb = ensureLightbox();
    showLb(idx >= 0 ? idx : 0);
    if (!lb.querySelector('#v26-lb-share-btn')) {
      var capBox = lb.querySelector('.lb-cap') || lb.querySelector('.lb-meta') || lb;
      var sBtn = document.createElement('button');
      sBtn.type = 'button';
      sBtn.id = 'v26-lb-share-btn';
      sBtn.className = 'pill-btn';
      sBtn.style.cssText = 'margin-top:8px;font-size:.78rem;';
      sBtn.textContent = '🔗 复制这幅画的安利卡';
      sBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var cur = lbItems[lbIdx] || lbItems[0];
        if (!cur) return;
        var origin = window.ZEZEZE_GET_ORIGIN ? window.ZEZEZE_GET_ORIGIN() : (location.origin || 'https://zezeze.bbroot.com');
        var url = origin + location.pathname + '#art=' + encodeURIComponent(cur.id);
        var txt = '分享一幅超喜欢的画作 ' + cur.title + '（来自 zezeze 个人画廊，点开直达无裁切原图）：' + url;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () {
            showMiniToast('🔗 已复制安利卡', '直接粘贴发给朋友，点开就能直达这幅画！');
          }).catch(function () { window.prompt('复制安利链接：', txt); });
        } else {
          window.prompt('复制安利链接：', txt);
        }
      });
      capBox.appendChild(sBtn);
      var evBtn = document.createElement('button');
      evBtn.type = 'button';
      evBtn.id = 'v27-ev-art-btn';
      evBtn.className = 'pill-btn';
      evBtn.style.cssText = 'margin-top:8px;margin-left:6px;font-size:.78rem;';
      evBtn.textContent = '🔍 收集证物 #1';
      evBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        try {
          var cf = JSON.parse(localStorage.getItem('zezeze_cross_flags') || '{}') || {};
          cf.evidence = Array.isArray(cf.evidence) ? cf.evidence : [];
          if (cf.evidence.indexOf('ev_art') === -1) cf.evidence.push('ev_art');
          localStorage.setItem('zezeze_cross_flags', JSON.stringify(cf));
          evBtn.textContent = '✅ 证物 #1 已收入 (' + cf.evidence.length + '/3)';
          showMiniToast('🔍 收集到证物 #1', '画廊匿名纸条已收入证物袋（当前 ' + cf.evidence.length + '/3），集齐回首页找向导娘拍桌指证！');
        } catch (e) {}
      });
      capBox.appendChild(evBtn);
    }
    if (!lb.open) {
      if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
    }
  }

  /* ---------- 《AI 圈》番外小剧场联动 ---------- */
  function initBonusTheater() {
    var unlockBtn = document.getElementById('bonus-unlock-sp');
    var zoomBtn = document.getElementById('bonus-zoom-sp');
    var comicImg = document.getElementById('bonus-comic-img');
    if (!unlockBtn && !comicImg) return;

    function openComic() {
      openLightboxById('ai-juankuan-manhua');
    }
    if (comicImg) comicImg.addEventListener('click', openComic);
    if (zoomBtn) zoomBtn.addEventListener('click', openComic);
    if (unlockBtn) {
      if (state.unlocked.indexOf('ai-juankuan-manhua') !== -1) {
        unlockBtn.textContent = '★ 已收录 SP 图鉴';
      }
      unlockBtn.addEventListener('click', function () {
        if (state.unlocked.indexOf('ai-juankuan-manhua') === -1) {
          state.unlocked.push('ai-juankuan-manhua');
          saveState(state);
          updateGlobalCounters();
        }
        unlockBtn.textContent = '★ 已收录 SP 图鉴';
        showMiniToast('🏆 彩蛋收录：捐款通道', 'SP 五格漫画已永久点亮至全站图鉴！');
        if (window.zezezePlaySound) window.zezezePlaySound('SSR');
      });
    }
  }

  /* ---------- 文章页：AI 角色命座抽卡机 + 四人配队 + 阅读成就 ---------- */
  function initArticlePage() {
    var prose = document.querySelector('.prose');
    if (!prose) return;

    // 进度条 + 目录
    var bar = document.getElementById('progress-bar');
    var hs = Array.prototype.slice.call(prose.querySelectorAll('h2'));
    var nav = document.getElementById('toc-nav');
    if (nav && hs.length) {
      hs.forEach(function (h2, i) {
        if (!h2.id) h2.id = 's' + (i + 1);
        var a = document.createElement('a');
        a.href = '#' + h2.id;
        a.textContent = h2.textContent;
        nav.appendChild(a);
      });
    }

    // 文章内配图点击放大
    var figs = Array.prototype.slice.call(prose.querySelectorAll('.post-fig'));
    figs.forEach(function (f, i) {
      var im = f.querySelector('img');
      if (!im) return;
      im.addEventListener('click', function () {
        lbItems = figs.map(function (fg) {
          var m = fg.querySelector('img');
          var c = fg.querySelector('figcaption');
          return { src: m.currentSrc || m.src, title: c ? c.textContent : m.alt, desc: '' };
        });
        showLb(i);
        var lb = ensureLightbox();
        if (!lb.open) { if (lb.showModal) lb.showModal(); else lb.setAttribute('open', ''); }
      });
    });

    // AI 角色卡池 v8.0：本体命座 + 纯模型异格 + 平台卡面装饰 + MCP圣遗物 + 真实API账单 + 12★深渊4关 + 角色档案 + 好友PK + 持久化存档
    var AI_STORE_KEY = 'zezeze_ai_gacha_v8';
    var chars = Array.prototype.slice.call(document.querySelectorAll('.roster .char'));
    var constellations = {};
    var unlockedAlters = {};
    var activeAlter = {};
    var unlockedFrames = {};
    var equippedMcp = 'none';
    var team = [];
    var selectedSwapIdx = -1;
    var pull1 = document.getElementById('ai-pull-1');
    var pull4 = document.getElementById('ai-pull-team');
    var logEl = document.getElementById('ai-gacha-log');
    var consoleEl = document.querySelector('.ai-gacha-console');
    var slotBoxes = Array.prototype.slice.call(document.querySelectorAll('.team-slot'));
    var slotLabels = ['1号位 · 主C', '2号位 · 副C', '3号位 · 辅助拐', '4号位 · 兜底奶'];

    function unlockGlobalAch(id) {
      if (window.ZEZEZE_ACH && window.ZEZEZE_ACH.unlock) window.ZEZEZE_ACH.unlock(id);
    }

    function saveAIState() {
      try {
        localStorage.setItem(AI_STORE_KEY, JSON.stringify({
          c: constellations, ua: unlockedAlters, aa: activeAlter, uf: unlockedFrames, mcp: equippedMcp, t: team
        }));
      } catch (e) {}
    }
    function loadAIState() {
      try {
        var d = JSON.parse(localStorage.getItem(AI_STORE_KEY) || 'null');
        if (!d) return;
        constellations = d.c || {};
        unlockedAlters = d.ua || {};
        activeAlter = d.aa || {};
        unlockedFrames = d.uf || {};
        equippedMcp = d.mcp || 'none';
        team = Array.isArray(d.t) ? d.t.slice(0, 4) : [];
      } catch (e) {}
    }
    loadAIState();

    // MCP 通用圣遗物套装（全队共享）

    var ASSIST_KEY = 'zezeze_v8_assist';
    var HONORABLE_ASSISTS = {
      none:    { id: 'none',    name: '无场外助战',             stageId: '',     stageAdd: 0,  bonus: 0,   costMult: 1.0,  desc: '仅由 4 人主队出战' },
      minimax: { id: 'minimax', name: '🤝 MiniMax M4 助战',      stageId: '12-4', stageAdd: 10, bonus: 360, costMult: 0.72, desc: 'MFlashKV 极致省流：全队 API 账单 -28%，12-4 稳压 +10' },
      kling:   { id: 'kling',   name: '🤝 可灵 Kling 4.5 助战',  stageId: '12-2', stageAdd: 14, bonus: 420, costMult: 1.0,  desc: '视频独立大魔王：45 秒直出加持，12-2 短片关 +14' },
      hunyuan: { id: 'hunyuan', name: '🤝 腾讯混元 HY3D 3.6',    stageId: '12-2', stageAdd: 12, bonus: 380, costMult: 0.95, desc: '3D 8K PBR 外援：多模态创作上限拉升，12-2 +12' },
      mistral: { id: 'mistral', name: '🤝 Mistral 5 Flash 助战', stageId: '12-1', stageAdd: 11, bonus: 390, costMult: 0.90, desc: '欧洲开源小钢炮：代码与前端重构 +11，账单 -10%' },
      meta:    { id: 'meta',    name: '🤝 Meta Muse Spark 助战', stageId: '12-3', stageAdd: 10, bonus: 350, costMult: 0.92, desc: '开源基石稳压：百万上下文审计 +10，账单 -8%' },
      stepfun: { id: 'stepfun', name: '🤝 阶跃 Step 5 助战',     stageId: '12-3', stageAdd: 11, bonus: 360, costMult: 0.92, desc: '高智低耗多模态：研报与实时语音审计 +11' },
      ernie:   { id: 'ernie',   name: '🤝 百度文心 ERNIE 5.5',   stageId: '12-4', stageAdd: 10, bonus: 320, costMult: 0.82, desc: '中文搜索长窗走量：全队 API 账单 -18%，12-4 +10' }
    };
    var equippedAssist = 'none';
    try {
      var savedAssist = localStorage.getItem(ASSIST_KEY);
      if (savedAssist && HONORABLE_ASSISTS[savedAssist]) equippedAssist = savedAssist;
    } catch (e) {}

    var OFFICIAL_LINKS = {
      'GPT':         [{ label: '🌐 OpenAI', url: 'https://openai.com/' }, { label: '⌘ Codex', url: 'https://openai.com/codex/' }],
      'Claude':      [{ label: '🌐 Claude', url: 'https://claude.ai/' }, { label: '⌘ Claude Code', url: 'https://docs.anthropic.com/en/docs/claude-code/overview' }],
      '豆包 / Seed': [{ label: '🌐 豆包 Seed', url: 'https://team.doubao.com/' }, { label: '⌘ TRAE IDE', url: 'https://www.trae.ai/' }],
      'Gemini':      [{ label: '🌐 Gemini', url: 'https://gemini.google.com/' }, { label: '⌘ Antigravity', url: 'https://antigravity.google/' }],
      'DeepSeek':    [{ label: '🌐 DeepSeek', url: 'https://www.deepseek.com/' }, { label: '⌘ DeepSeek Harness', url: 'https://github.com/deepseek-ai/deepseek-harness' }],
      'Qwen':        [{ label: '🌐 通义千问 Qwen', url: 'https://qwen.ai/' }, { label: '⌘ Qwen Code', url: 'https://qwen.ai/qwencode' }],
      'GLM / 智谱':  [{ label: '🌐 智谱 Z.ai', url: 'https://z.ai/' }, { label: '⌘ 开放平台', url: 'https://open.bigmodel.cn/' }],
      'Kimi':        [{ label: '🌐 Moonshot Kimi', url: 'https://www.moonshot.ai/' }, { label: '⌘ 开放平台', url: 'https://platform.moonshot.cn/' }],
      'Grok':        [{ label: '🌐 xAI Grok', url: 'https://grok.com/' }, { label: '⌘ xAI Docs', url: 'https://docs.x.ai/' }]
    };

    var MCP_RELICS = {
      none:         { id: 'none',       name: '不带圣遗物',             bonus: 0,   dps: 0, tool: 0,  multi: 0,  val: 0,  costMult: 1.0,  desc: '裸装进本' },
      'mcp-code':   { id: 'mcp-code',   name: '🔧 GitHub+Terminal 套', bonus: 440, dps: 4, tool: 12, multi: 0,  val: 0,  costMult: 1.05, desc: '工程与工具流 +12%，代码重构大提速' },
      'mcp-search': { id: 'mcp-search', name: '🌐 Search+Browser 套',  bonus: 400, dps: 0, tool: 6,  multi: 10, val: 0,  costMult: 1.04, desc: '全模态与实时检索 +10%，彻底告别信息过时' },
      'mcp-cache':  { id: 'mcp-cache',  name: '⚡ Cache+OpenRouter',   bonus: 360, dps: 0, tool: 4,  multi: 4,  val: 14, costMult: 0.65, desc: '上下文缓存+聚合路由，API 账单立减 35%！' }
    };

    var AI_PROFILES = {
      'GPT': {
        key: 'GPT', rarity: 'SSR', file: 'gpt.webp',
        best: [0, 1], basePower: 2650, baseCost: 1.35,
        dps: 99, tool: 96, multi: 94, value: 78,
        tag: '版本真神主C', frame: { name: 'Codex', style: 'frame-codex', color: '#fbbf24' },
        banter: ['GPT-6.3 Astra 已进入持久思考模式，把最难的活交给我。', '原生音视频 + 全栈工程，开服元老照样稳坐 1 号位。'],
        tiers: ['GPT-5 Mini', 'GPT-5.6 Sol', 'GPT-6 Luna', 'GPT-6 Sol', 'GPT-6.1 Sol', 'GPT-6.2 Astra', 'GPT-6.3 Astra'],
        alters: [
          { id: 'gpt-image-2.6', name: 'GPT Image 2.6', kind: '生图/GIF/SVG模型异格', bonus: 500, stat: 'multi', add: 6 }
        ]
      },
      'Claude': {
        key: 'Claude', rarity: 'SSR', file: 'claude.webp',
        best: [1, 0], basePower: 2560, baseCost: 1.85,
        dps: 95, tool: 99, multi: 86, value: 58,
        tag: '顶配工程副C', frame: { name: 'Claude Code', style: 'frame-claude', color: '#fb923c' },
        banter: ['代码已优雅重构完毕——顺便提醒，您的对话额度还剩 2 条♡', 'Fable 5.2 手感拉满，只要别碰我的 20 刀捐款通道就行。'],
        tiers: ['Claude Haiku 5.5', 'Claude Sonnet 4.5', 'Claude Opus 4.5', 'Claude Sonnet 5', 'Claude Sonnet 5.5', 'Claude Opus 5.5', 'Claude Fable 5.2'],
        alters: [
          { id: 'claude-mythos-5.2', name: 'Claude Mythos 5.2', kind: '科研解限模型异格', bonus: 520, stat: 'dps', add: 6 }
        ]
      },
      '豆包 / Seed': {
        key: '豆包 / Seed', rarity: 'SSR', file: 'doubao.webp',
        best: [2, 3], basePower: 2380, baseCost: 0.42,
        dps: 82, tool: 90, multi: 95, value: 94,
        tag: '全模态黄金辅助', frame: { name: 'TRAE', style: 'frame-trae', color: '#f472b6' },
        banter: ['Seed 2.2 Turbo 全模态辅助就位，需要生图还是 4K 视频直接喊我！', 'Seedance 2.6 + Seedream 5.5 双异格待命，这波增伤管够！'],
        tiers: ['Seed 1.8 Lite', 'Seed 2.0 Mini', 'Seed 2.0 Lite', 'Seed 2.0 Code', 'Seed 2.0 Pro', 'Seed 2.1', 'Seed 2.2 Turbo'],
        alters: [
          { id: 'seedance-2.6', name: 'Seedance 2.6', kind: '4K视频模型异格', bonus: 540, stat: 'multi', add: 8 },
          { id: 'seedream-5.5', name: 'Seedream 5.5', kind: '顶级生图模型异格', bonus: 460, stat: 'multi', add: 6 }
        ]
      },
      'Gemini': {
        key: 'Gemini', rarity: 'SSR', file: 'gemini.webp',
        best: [3, 2], basePower: 2520, baseCost: 0.68,
        dps: 90, tool: 92, multi: 99, value: 88,
        tag: '百万窗全能兜底奶', frame: { name: 'Antigravity', style: 'frame-aistudio', color: '#38bdf8' },
        banter: ['Gemini 4 Carbon 1M 统一窗口张开，再长的文档和视频我都能稳稳兜底。', 'Nano Banana 3 透明图层已就绪，团队下限由我来守护！'],
        tiers: ['Gemini 3.5 Flash-Lite', 'Gemini 3.8 Flash', 'Gemini 3.1 Pro', 'Gemini 4 Hydrogen', 'Gemini Helium', 'Gemini 4 Neon', 'Gemini 4 Carbon'],
        alters: [
          { id: 'nano-banana-3', name: 'Nano Banana 3', kind: '8K透明图层异格', bonus: 520, stat: 'multi', add: 7 },
          { id: 'gemini-omni-1.2', name: 'Gemini Omni 1.2', kind: '4K音画视频异格', bonus: 460, stat: 'multi', add: 6 }
        ]
      },
      'DeepSeek': {
        key: 'DeepSeek', rarity: 'SSR', file: 'deepseek.webp',
        best: [1, 2], basePower: 2220, baseCost: 0.14,
        dps: 88, tool: 84, multi: 82, value: 99,
        tag: '开源性价比副C', frame: { name: 'DeepSeek Harness (dsh)', style: 'frame-cordis', color: '#60a5fa' },
        banter: ['V4.1-Flash-1214 报到！百万输入只要几毛钱，开源大肥鱼先干为敬！', '省下来的 API 钱够请全队喝十杯冰美式了～'],
        tiers: ['DeepSeek-V3.2', 'DeepSeek-V4-Flash', 'DeepSeek-V4-Flash Vision', 'DeepSeek-V4-Pro', 'DeepSeek-V4.1-Flash', 'DeepSeek-V4.1-Flash-1017', 'DeepSeek-V4.1-Flash-1214'],
        alters: [
          { id: 'janus-pro', name: 'Janus-Pro', kind: '开源生图模型异格', bonus: 430, stat: 'multi', add: 5 }
        ]
      },
      'Qwen': {
        key: 'Qwen', rarity: 'SR', file: 'qwen.webp',
        best: [1, 3], basePower: 2180, baseCost: 0.28,
        dps: 86, tool: 88, multi: 88, value: 94,
        tag: '多尺寸全能补位', frame: { name: 'Qwen Code', style: 'frame-qwen', color: '#a855f7' },
        banter: ['Qwen4-Max 与 HappyWan 45 秒长镜头已备齐，本地私服云端通吃！', '开源多尺寸劳模，哪个位置缺人我都能顶上。'],
        tiers: ['Qwen3-8B', 'Qwen3.5-Flash', 'Qwen3.5-397B', 'Qwen3.7-Plus', 'Qwen3.8-Max (2.4T)', 'Qwen4-35B-A3B', 'Qwen4-Max'],
        alters: [
          { id: 'qwen-image-3', name: 'Qwen Image 3.0 Pro', kind: '视觉生图异格', bonus: 440, stat: 'multi', add: 5 },
          { id: 'happy-wan', name: 'HappyWan', kind: '45秒长镜视频异格', bonus: 520, stat: 'multi', add: 7 }
        ]
      },
      'GLM / 智谱': {
        key: 'GLM / 智谱', rarity: 'SR', file: 'glm.webp',
        best: [2, 1], basePower: 2140, baseCost: 0.45,
        dps: 83, tool: 91, multi: 84, value: 86,
        tag: '长程工具流辅C', frame: { name: 'ZCode', style: 'frame-zcode', color: '#34d399' },
        banter: ['GLM-5.4 Loop Transformer 深度循环启动，泛化编程交给我就行。', 'GLM-Image 中文排版精准率拉满，海报文字再也不乱码。'],
        tiers: ['GLM-4.5', 'GLM-4.7-Flash', 'GLM-5 (744B)', 'GLM-5.1', 'GLM-5.2', 'GLM-5.3', 'GLM-5.4'],
        alters: [
          { id: 'glm-image', name: 'GLM-Image', kind: 'AR+扩散生图模型异格', bonus: 450, stat: 'multi', add: 6 },
          { id: 'cogvideox', name: 'CogVideoX', kind: '视频生成模型异格', bonus: 430, stat: 'multi', add: 5 }
        ]
      },
      'Kimi': {
        key: 'Kimi', rarity: 'SR', file: 'kimi.webp',
        best: [2, 3], basePower: 2100, baseCost: 0.55,
        dps: 80, tool: 87, multi: 91, value: 85,
        tag: '纯本体长文辅助', frame: { name: 'Kimi Code', style: 'frame-kimi', color: '#c084fc' },
        banter: ['Kimi K3.1 Pro 三万亿级纯本体专精，财报、3D 与长程项目一口吞！', '不搞花里胡哨的副业，把长文本和深度研报做到极致。'],
        tiers: ['Kimi K2', 'Kimi K2.5 Instant', 'Kimi K2.5 Thinking', 'Kimi K2.5 Agent Swarm', 'Kimi K2.7 Code', 'Kimi K3', 'Kimi K3.1 Pro'],
        alters: []
      },
      'Grok': {
        key: 'Grok', rarity: 'SR', file: 'grok.webp',
        best: [1, 0], basePower: 2080, baseCost: 0.72,
        dps: 86, tool: 82, multi: 80, value: 74,
        tag: '实时吃瓜狂战副C', frame: { name: 'Grok Build', style: 'frame-grok', color: '#fb7185' },
        banter: ['Grok 4.7 提斧进场！先不说代码，让我看看 X 上今天又爆了什么瓜！', 'Grok Imagine 2.0 火力全开，生图讲究的就是一个放飞自我。'],
        tiers: ['Grok 4 Fast', 'Grok 4.1', 'Grok 4.20 Multi-Agent', 'Grok 4.3', 'Grok 4.5', 'Grok 4.6', 'Grok 4.7'],
        alters: [
          { id: 'grok-imagine-2', name: 'Grok Imagine 2.0', kind: 'Aurora生图模型异格', bonus: 460, stat: 'multi', add: 6 },
          { id: 'grok-video', name: 'Grok Video', kind: '视频生成模型异格', bonus: 440, stat: 'multi', add: 5 }
        ]
      }
    };

    var ALL_ALTERS = [];
    Object.keys(AI_PROFILES).forEach(function (charKey) {
      AI_PROFILES[charKey].alters.forEach(function (alt) {
        ALL_ALTERS.push(Object.assign({ owner: charKey }, alt));
      });
    });

    var CONSTELLATION_MULT = [0.62, 0.70, 0.77, 0.84, 0.90, 0.96, 1.04];

    // 应用 admin.html 导出的 siteConfig.aiOverrides（免改代码更新旗舰名/平台/单价）
    (function applyAdminAiOverrides() {
      var ovs = (DATA.siteConfig && DATA.siteConfig.aiOverrides) || {};
      Object.keys(ovs).forEach(function (nm) {
        var p = AI_PROFILES[nm];
        var ov = ovs[nm];
        if (!p || !ov) return;
        if (ov.c6 && p.tiers && p.tiers.length >= 7) p.tiers[6] = ov.c6;
        if (ov.frame && p.frame) p.frame.name = ov.frame;
        if (ov.baseCost && !isNaN(ov.baseCost)) p.baseCost = Number(ov.baseCost);
      });
    })();

    function getProfile(name) {
      if (AI_PROFILES[name]) return AI_PROFILES[name];
      var found = Object.keys(AI_PROFILES).find(function (k) { return name && (name.indexOf(k) !== -1 || k.indexOf(name) !== -1); });
      return AI_PROFILES[found] || {
        key: name, rarity: 'SR', file: 'gpt.webp', best: [1, 2], basePower: 1900, baseCost: 0.5,
        dps: 76, tool: 76, multi: 76, value: 80, tag: '自由位', banter: ['随时待命！'],
        tiers: ['Base', 'Lite', 'Standard', 'Plus', 'Pro', 'Max', 'Ultra'], alters: []
      };
    }
    function getModelVariant(profile, lv) {
      return profile.tiers[Math.max(0, Math.min(6, lv || 0))] || profile.tiers[profile.tiers.length - 1];
    }
    function getActiveAlterObj(name, customMap) {
      var aid = (customMap || activeAlter)[name];
      if (!aid) return null;
      var p = getProfile(name);
      return (p.alters || []).find(function (a) { return a.id === aid; }) || null;
    }
    function unlockAlterFor(name, alterId) {
      if (!unlockedAlters[name]) unlockedAlters[name] = [];
      if (unlockedAlters[name].indexOf(alterId) === -1) unlockedAlters[name].push(alterId);
      activeAlter[name] = alterId;
    }
    function cycleAlterFor(name) {
      var list = unlockedAlters[name] || [];
      if (list.length <= 1) return false;
      activeAlter[name] = list[(list.indexOf(activeAlter[name]) + 1) % list.length];
      return true;
    }
    function getSlotFit(profile, slotIdx) {
      if (profile.best[0] === slotIdx) return { level: 'perfect', mult: 1.14, label: '✦ 本命专位 +14%' };
      if (profile.best.indexOf(slotIdx) !== -1) return { level: 'good', mult: 1.03, label: '✓ 顺手适配 +3%' };
      return { level: 'meme', mult: 0.82, label: '⚠ 跨界错位 -18%' };
    }

    // 核心评估引擎（支持传入自定义 state 用于好友 PK 对比）
    function evaluateTeam(lineup, opts) {
      if (!lineup || !lineup.length) return null;
      var cMap = (opts && opts.c) || constellations;
      var aMap = (opts && opts.aa) || activeAlter;
      var mcpId = (opts && opts.mcp) || equippedMcp || 'none';
      var relic = MCP_RELICS[mcpId] || MCP_RELICS.none;
      var assistId = (opts && opts.assist) || equippedAssist || 'none';
      var assist = HONORABLE_ASSISTS[assistId] || HONORABLE_ASSISTS.none;

      var dpsSum = 0, toolSum = 0, multiSum = 0, valSum = 0;
      var fitBonus = 0, alterBonus = 0, alterCount = 0, eligibleAlterCount = 0, memeCount = 0;
      var slotWeights = [1.24, 1.08, 0.96, 0.98];
      var rawPower = 0;
      var totalCost = 0;

      lineup.forEach(function (nm, idx) {
        var p = getProfile(nm);
        var lv = cMap[nm] || 0;
        var fit = getSlotFit(p, idx);
        var alt = getActiveAlterObj(nm, aMap);
        var cMult = CONSTELLATION_MULT[Math.max(0, Math.min(6, lv))];
        var slotStat = idx === 0
          ? (p.dps * 0.68 + p.tool * 0.32)
          : (idx === 1 ? (p.tool * 0.58 + p.dps * 0.42)
          : (idx === 2 ? (p.multi * 0.48 + p.tool * 0.32 + p.value * 0.20)
          : (p.multi * 0.55 + p.value * 0.25 + p.dps * 0.20)));

        rawPower += (p.basePower + slotStat * 5.2) * fit.mult * cMult * (slotWeights[idx] / 1.06);
        totalCost += (p.baseCost || 0.5) * (0.28 + (lv / 6) * 0.92) * (alt ? 1.16 : 1.0);

        if (fit.level === 'perfect') fitBonus += 140;
        else if (fit.level === 'good') fitBonus += 40;
        else memeCount++;

        if ((p.alters || []).length > 0) eligibleAlterCount++;
        var effScale = 0.72 + (lv / 6) * 0.28;
        var addDps = (alt && alt.stat === 'dps') ? alt.add : 0;
        var addTool = (alt && alt.stat === 'tool') ? alt.add : 0;
        var addMulti = (alt && alt.stat === 'multi') ? alt.add : 0;
        if (alt) { alterBonus += alt.bonus; alterCount++; }

        dpsSum += Math.min(100, p.dps * effScale + addDps) * (idx === 0 ? 1.35 : (idx === 1 ? 1.12 : 0.76));
        toolSum += Math.min(100, p.tool * effScale + addTool) * (idx === 1 || idx === 2 ? 1.18 : 0.88);
        multiSum += Math.min(100, p.multi * effScale + addMulti) * (idx === 2 || idx === 3 ? 1.2 : 0.88);
        valSum += p.value;
      });

      var n = lineup.length;
      var has = function (k) { return lineup.indexOf(k) !== -1; };
      var bonds = [];
      var bondScore = 0;

      var isMetaExact = (lineup[0] === 'GPT' && lineup[1] === 'Claude' && lineup[2] === '豆包 / Seed' && lineup[3] === 'Gemini');
      var isMetaChars = (n === 4 && has('GPT') && has('Claude') && has('豆包 / Seed') && has('Gemini'));
      if (isMetaExact) {
        bonds.push({ name: '👑 2026 版本答案 · T0 银河舰队', bonus: 1200, desc: 'GPT 主C攻坚 + Claude 副C工程 + Seed 全模态辅助 + Gemini 百万窗兜底奶，零短板终极配队！' });
      } else if (isMetaChars) {
        bonds.push({ name: '✨ 版本答案四人组（待调轴）', bonus: 520, desc: '已集齐版本最强四巨头！点「一键智能排阵」把 GPT/Claude/Seed/Gemini 归位即可解锁 T0 银河舰队！' });
      }

      if (n === 4 && eligibleAlterCount > 0 && alterCount === eligibleAlterCount && alterCount >= 3) {
        bonds.push({ name: '🌈 全员异格觉醒', bonus: 600, desc: '所有拥有异格的角色已全部觉醒，多模态与垂直上限拉满！' });
      } else if (alterCount >= 2) {
        bonds.push({ name: '✧ 多模态异格联携', bonus: alterCount * 110, desc: '已激活 ' + alterCount + ' 个纯模型异格形态' });
      }
      if (relic.id !== 'none') {
        bonds.push({ name: relic.name, bonus: relic.bonus, desc: relic.desc });
      }
      if (assist.id !== 'none') {
        bonds.push({ name: assist.name, bonus: assist.bonus, desc: assist.desc });
      }

      if (lineup[0] === 'GPT' && lineup[1] === 'Claude') {
        bonds.push({ name: '⚔ 双核攻坚 · 主副C天花板', bonus: 420, desc: 'GPT 负责终极攻坚与持久推理，Claude 负责代码重构与工程手感' });
      } else if (has('GPT') && has('Claude')) {
        bonds.push({ name: '⚔ 御二家双核', bonus: 260, desc: 'GPT 与 Claude 同队，建议 GPT 站 1 号位主C、Claude 站 2 号位副C' });
      }
      if (lineup[3] === 'Gemini') {
        bonds.push({ name: '🛡 百万窗口全模态兜底', bonus: 360, desc: 'Gemini 坐镇 4 号位，1M 统一窗口 + 深度校验稳稳托住全场下限' });
      }
      if (lineup[2] === '豆包 / Seed') {
        bonds.push({ name: '⚡ Seed 全模态高速辅助', bonus: 320, desc: '豆包/Seed 坐镇 3 号位，多模态理解与高速检索工具流极速增伤' });
      }
      if (has('Claude') && has('DeepSeek')) {
        bonds.push({ name: '💸 捐款通道受害者联盟', bonus: 240, desc: '封号苦主遇上开源大肥鱼，成本压力瞬间减半' });
      }
      if (has('DeepSeek') && has('Qwen')) {
        bonds.push({ name: '🌟 开源双子星', bonus: 280, desc: '零氪本地私服主力组合，断网也能稳稳运行' });
      }
      if (has('Gemini') && has('Kimi')) {
        bonds.push({ name: '🌌 百万上下文双黑洞', bonus: 220, desc: '长文本与代码库吞吐量溢出，彻底告别失忆吃书' });
      }
      if (has('GLM / 智谱') && has('Qwen')) {
        bonds.push({ name: '🧰 国产长程工程双雄', bonus: 240, desc: '中文办公、SWE 工程与函数调用无缝接力' });
      }
      if (n === 4 && memeCount === 0 && !isMetaExact) {
        bonds.push({ name: '🎯 合理打轴阵型', bonus: 260, desc: '四位各司其职，Multi-Agent 协战无明显内耗' });
      } else if (n === 4 && memeCount >= 2) {
        bonds.push({ name: '🤡 跨界整活流', bonus: 80, desc: '多位角色站错定位，娱乐效果拉满但实战容易翻车' });
      }
      bonds.forEach(function (b) { bondScore += b.bonus; });

      var totalPower = Math.round(rawPower + fitBonus + alterBonus + bondScore);
      var stats = {
        dps: Math.min(99, Math.round(dpsSum / (n * 1.02) + relic.dps)),
        tool: Math.min(99, Math.round(toolSum / (n * 1.00) + relic.tool)),
        multi: Math.min(99, Math.round(multiSum / (n * 1.00) + relic.multi)),
        value: Math.min(99, Math.round(valSum / n + relic.val))
      };

      // 真实 API 账单估算（单次高难多智能体任务美元 & 冰美式杯数，按 $2.8/杯 换算）
      var costUSD = +(totalCost * relic.costMult * (assist.costMult || 1.0)).toFixed(2);
      var coffees = +(costUSD / 2.8).toFixed(1);

      // 深渊实战 4 关检定（每关 1~3★，总计 12★）
      function calcStars(score) { return score >= 91 ? 3 : (score >= 81 ? 2 : 1); }
      var hasVideoOrImgAlter = lineup.some(function (nm) {
        var a = getActiveAlterObj(nm, aMap);
        return a && a.stat === 'multi';
      });
      var stages = n < 4 ? [] : [
        {
          id: '12-1', name: '12-1 30万行祖传代码重构',
          score: Math.round(stats.dps * 0.45 + stats.tool * 0.55 - memeCount * 4),
          tip: '看重主副C攻坚 + 工程工具流'
        },
        {
          id: '12-2', name: '12-2 45秒4K音画短片制作',
          score: Math.round(stats.multi * 0.78 + (hasVideoOrImgAlter ? 16 : 2) + (alterCount >= 2 ? 6 : 0) - memeCount * 3),
          tip: '看重多模态异格（Seedance / HappyWan / Nano Banana 3）'
        },
        {
          id: '12-3', name: '12-3 百万字研报+图表审计',
          score: Math.round(stats.multi * 0.5 + stats.dps * 0.3 + (lineup[3] === 'Gemini' ? 18 : stats.tool * 0.16) - memeCount * 3),
          tip: '看重长上下文 + 4号位兜底稳健度'
        },
        {
          id: '12-4', name: '12-4 早高峰503炸服控成本',
          score: Math.round(stats.value * 0.62 + stats.tool * 0.25 + (mcpId === 'mcp-cache' ? 14 : 6) - (costUSD > 3.2 ? 8 : 0)),
          tip: '看重性价比 + OpenRouter/缓存圣遗物'
        }
      ].map(function (st) {
        if (assist.stageId && st.id === assist.stageId) st.score += assist.stageAdd;
        st.stars = calcStars(st.score);
        return st;
      });
      var totalStars = stages.reduce(function (s, st) { return s + st.stars; }, 0);

      var tier = { grade: 'B', cls: 'tier-b', title: '基础模型练手队 · 建议继续叠命座/抽异格', color: '#94a3b8' };
      if (n < 4) {
        tier = { grade: '组队中', cls: 'tier-b', title: '还差 ' + (4 - n) + ' 位队友入队', color: '#60a5fa' };
      } else if (totalPower >= 16600) {
        tier = { grade: 'SSS', cls: 'tier-sss', title: '版本答案 · 满命旗舰+异格完全体', color: '#f472b6' };
      } else if (totalPower >= 14200) {
        tier = { grade: 'SS', cls: 'tier-ss', title: '准毕业主力 · 高难深渊稳健满星', color: '#fbbf24' };
      } else if (totalPower >= 11600) {
        tier = { grade: 'S', cls: 'tier-s', title: '实用工作流队 · 日常开发/创作通吃', color: '#c084fc' };
      } else if (totalPower >= 9400) {
        tier = { grade: 'A', cls: 'tier-a', title: '过渡/轻量模型队 · 叠高命座或抽异格可大幅提分', color: '#38bdf8' };
      } else {
        tier = { grade: 'B', cls: 'tier-b', title: '低命基础/错位整活队 · 距离旗舰配队还有差距', color: '#94a3b8' };
      }

      var avgLv = lineup.reduce(function (s, nm) { return s + (cMap[nm] || 0); }, 0) / n;
      var verdict = '';
      if (n < 4) {
        verdict = '本体叠命座进化旗舰模型，再抽纯模型异格与平台卡面装饰，凑齐 4 人自动开启 12★ 深渊实战检定！';
      } else if (isMetaExact && avgLv >= 5 && alterCount >= 3) {
        verdict = '终极满配银河舰队！本体全旗舰 + 异格全武装，4 关深渊实战拿下 ' + totalStars + '★，文生图、4K 视频与工程开发全面零短板。';
      } else if (isMetaExact && alterCount < 3) {
        verdict = '已凑齐版本最强本体阵型！再点「✧ 抽异格形态」把 GPT Image 2.6 / Seedance 2.6 / Nano Banana 3 补齐即可冲击满星！';
      } else if (isMetaChars && !isMetaExact) {
        verdict = '已集齐版本最强四巨头（GPT / Claude / Seed / Gemini），点右侧「✨ 一键智能排阵」立刻归位！';
      } else if (memeCount >= 2) {
        verdict = '当前有 ' + memeCount + ' 位角色站错定位，点击任意两位换位或「一键智能排阵」即可立刻止损。';
      } else if (avgLv < 3) {
        verdict = '当前全队以低命轻量模型为主（均命 C' + avgLv.toFixed(1) + '），继续叠命座升旗舰并装备 MCP 圣遗物可大幅提星。';
      } else {
        verdict = '扎实的多智能体工作流阵型（深渊 ' + totalStars + '★ / 12★）；调整 MCP 圣遗物或向版本答案队靠拢可冲刺 SSS 满星。';
      }

      return {
        power: totalPower, tier: tier, stats: stats, bonds: bonds, verdict: verdict,
        memeCount: memeCount, costUSD: costUSD, coffees: coffees,
        stages: stages, totalStars: totalStars, isMetaExact: isMetaExact, alterCount: alterCount
      };
    }

    // 角色专属吐槽气泡
    var banterEl = null;
    if (consoleEl) {
      banterEl = document.createElement('div');
      banterEl.className = 'ai-banter-strip';
      banterEl.id = 'ai-banter-strip';
      consoleEl.insertBefore(banterEl, consoleEl.querySelector('.ai-team-slots'));
    }
    var banterTimer = null;
    function showCharBanter(charName, customText) {
      if (!banterEl) return;
      var p = getProfile(charName);
      var aiBasePath = (document.body.dataset.root || '') + 'assets/media/ai/';
      var line = customText || p.banter[Math.floor(Math.random() * p.banter.length)];
      banterEl.innerHTML = '<img src="' + aiBasePath + p.file + '" alt=""><div><strong style="color:var(--accent, #d97706)">' + charName + '：</strong>' + line + '</div>';
      banterEl.classList.add('show');
      clearTimeout(banterTimer);
      banterTimer = setTimeout(function () { banterEl.classList.remove('show'); }, 5200);
    }

    // 点击角色卡弹出「版本进化档案」弹窗
    function openCharArchiveModal(name) {
      var p = getProfile(name);
      var lv = constellations[name] || 0;
      var aiBasePath = (document.body.dataset.root || '') + 'assets/media/ai/';
      var d = document.getElementById('ai-char-archive-modal');
      if (!d) {
        d = document.createElement('dialog');
        d.id = 'ai-char-archive-modal';
        d.className = 'v7-modal';
        d.innerHTML = '<div class="v7-modal-head"><h2></h2><button type="button" class="pill-btn" data-close-arch>关闭 ×</button></div><div class="v7-modal-body"></div>';
        document.body.appendChild(d);
        d.querySelector('[data-close-arch]').addEventListener('click', function () { d.close(); });
        d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
      }
      d.querySelector('.v7-modal-head h2').textContent = '📖 角色版本进化档案 · ' + name;
      var alts = p.alters || [];
      var hasFrame = !!unlockedFrames[name];
      d.querySelector('.v7-modal-body').innerHTML =
        '<div style="display:flex;gap:1rem;align-items:center;flex-wrap:wrap;margin-bottom:1rem">' +
          '<img src="' + aiBasePath + p.file + '" style="width:76px;height:76px;border-radius:16px;object-fit:cover;border:2px solid #fbbf24" alt="">' +
          '<div style="flex:1;min-width:200px">' +
            '<div style="font-size:1.05rem;font-weight:800">' + name + ' <span style="font-size:.78rem;color:#fbbf24">[' + p.rarity + ' · ' + p.tag + ']</span></div>' +
            '<div style="font-size:.82rem;color:#94a3b8;margin-top:.25rem">本命定位：' + slotLabels[p.best[0]] + ' · 满命单任务参考成本 ≈ $' + (p.baseCost * 1.2).toFixed(2) + '</div>' +
            '<div style="font-size:.8rem;color:var(--muted);margin-top:.25rem">平台卡面装饰：' + (hasFrame ? '<strong style="color:' + p.frame.color + '">⌘ ' + p.frame.name + '（已解锁）</strong>' : '⌘ ' + p.frame.name + '（未解锁，可在卡面装饰池抽取）') + '</div>' +
          '</div>' +
        '</div>' +
        '<h3 style="margin:0 0 .45rem;font-size:.92rem;color:var(--accent, #d97706)">✦ 本体命座进化阶梯（当前：C' + lv + ' · ' + getModelVariant(p, lv) + '）</h3>' +
        '<div class="archive-ladder">' +
          p.tiers.map(function (t, i) {
            var cls = (i <= lv ? ' unlocked' : '') + (i === lv ? ' current' : '');
            return '<div class="archive-step' + cls + '"><div style="font-weight:800;color:' + (i === 6 ? '#f472b6' : '#fbbf24') + '">C' + i + (i === 6 ? ' 满命旗舰' : '') + '</div><div style="margin-top:.18rem">' + t + '</div></div>';
          }).join('') +
        '</div>' +
        '<h3 style="margin:.9rem 0 .45rem;font-size:.92rem;color:var(--pink, #db2777)">✧ 纯模型异格形态</h3>' +
        (alts.length
          ? '<div style="display:flex;gap:.5rem;flex-wrap:wrap">' + alts.map(function (a) {
              var own = (unlockedAlters[name] || []).indexOf(a.id) !== -1;
              var act = activeAlter[name] === a.id;
              return '<button type="button" class="mini-chip-btn' + (act ? ' active' : '') + '" data-arch-alt="' + a.id + '"' + (own ? '' : ' disabled style="opacity:.48;cursor:not-allowed"') + '>' +
                (own ? '✦ ' : '🔒 ') + a.name + '（' + a.kind + ' +' + a.bonus + '）</button>';
            }).join('') + '</div>'
          : '<p style="font-size:.82rem;color:#94a3b8;margin:0">该角色走纯本体专精路线，无独立多模态异格。</p>') +
        '<h3 style="margin:.95rem 0 .45rem;font-size:.92rem;color:#7dd3fc">🔗 官方直达入口</h3>' +
        '<div style="display:flex;gap:.5rem;flex-wrap:wrap">' + (OFFICIAL_LINKS[name] || []).map(function (lk) {
          return '<a class="mini-chip-btn" href="' + lk.url + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none">' + lk.label + ' ↗</a>';
        }).join('') + '</div>';

      d.querySelectorAll('[data-arch-alt]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeAlter[name] = btn.dataset.archAlt;
          saveAIState();
          chars.forEach(function (c) {
            var h3 = c.querySelector('h3');
            if (h3 && h3.textContent === name) updateConstellationUI(c, name);
          });
          renderTeamUI();
          openCharArchiveModal(name);
        });
      });
      if (!d.open) d.showModal();
    }

    function updateConstellationUI(el, name) {
      var lv = constellations[name] || 0;
      var p = getProfile(name);
      var modelName = getModelVariant(p, lv);
      var badge = el.querySelector('.char-constellation');
      if (badge) {
        badge.textContent = (lv >= 6 ? 'C6 满命 · ' : ('C' + lv + ' · ')) + modelName;
        badge.classList.toggle('is-max', lv >= 6);
      }
      var altObj = getActiveAlterObj(name);
      var altTag = el.querySelector('.char-alter-tag');
      if (altObj) {
        if (!altTag) {
          altTag = document.createElement('button');
          altTag.type = 'button';
          altTag.className = 'char-alter-tag';
          altTag.title = '点击切换该角色已解锁的异格形态';
          altTag.addEventListener('click', function (ev) {
            ev.stopPropagation();
            if (cycleAlterFor(name)) {
              saveAIState();
              updateConstellationUI(el, name);
              renderTeamUI();
              var curA = getActiveAlterObj(name);
              if (logEl && curA) logEl.textContent = '⇄ ' + name + ' 已切换异格形态：【' + curA.name + '】（' + curA.kind + '）';
            }
          });
          var info = el.querySelector('.char-info');
          if (info) info.appendChild(altTag);
        }
        var count = (unlockedAlters[name] || []).length;
        altTag.textContent = '✧ 异格 · ' + altObj.name + (count > 1 ? ' ⇄' : '');
      } else if (altTag) {
        altTag.remove();
      }
      var hasFrame = !!unlockedFrames[name];
      el.classList.toggle('has-platform-frame', hasFrame);
      if (p.frame) el.classList.toggle(p.frame.style, hasFrame);
      var fBadge = el.querySelector('.char-frame-badge');
      if (hasFrame && p.frame) {
        if (!fBadge) {
          fBadge = document.createElement('span');
          fBadge.className = 'char-frame-badge';
          el.appendChild(fBadge);
        }
        fBadge.textContent = '⌘ ' + p.frame.name;
      } else if (fBadge) {
        fBadge.remove();
      }
    }

    chars.forEach(function (c) {
      var h3 = c.querySelector('h3');
      if (!h3) return;
      var nm = h3.textContent;
      updateConstellationUI(c, nm);
      c.title = '点击查看 ' + nm + ' 的 C0→C6 版本进化档案';
      c.addEventListener('click', function () { openCharArchiveModal(nm); });
    });

    // 按钮栏：抽异格 + 抽卡面装饰 + 满命版本答案队 + 重置存档
    if (pull4 && pull4.parentElement) {
      if (!document.getElementById('ai-pull-alter')) {
        var altBtn = document.createElement('button');
        altBtn.type = 'button';
        altBtn.id = 'ai-pull-alter';
        altBtn.className = 'pill-btn prism-btn';
        altBtn.textContent = '✧ 抽异格形态';
        altBtn.title = '抽取纯模型异格（Seedance 2.6 / Nano Banana 3 / GPT Image 2.6 / HappyWan / GLM-Image 等）';
        pull4.parentElement.appendChild(altBtn);
        altBtn.addEventListener('click', function () {
          var preferred = ALL_ALTERS.filter(function (a) {
            return team.indexOf(a.owner) !== -1 && (unlockedAlters[a.owner] || []).indexOf(a.id) === -1;
          });
          var pool = preferred.length ? preferred : ALL_ALTERS.filter(function (a) {
            return (unlockedAlters[a.owner] || []).indexOf(a.id) === -1;
          });
          if (!pool.length) pool = ALL_ALTERS;
          var pick = pool[Math.floor(Math.random() * pool.length)];
          unlockAlterFor(pick.owner, pick.id);
          saveAIState();
          chars.forEach(function (c) {
            var h3 = c.querySelector('h3');
            if (h3 && h3.textContent === pick.owner) {
              chars.forEach(function (x) { x.classList.remove('hit'); });
              c.classList.add('hit');
              updateConstellationUI(c, pick.owner);
            }
          });
          renderTeamUI();
          showCharBanter(pick.owner, '异格形态【' + pick.name + '】已觉醒！（' + pick.kind + ' · 战力 +' + pick.bonus + '）');
          unlockGlobalAch('ai-alter-first');
          if (logEl) logEl.textContent = '🌈 异格出货：' + pick.owner + ' 觉醒【' + pick.name + '】（' + pick.kind + ' · 战力 +' + pick.bonus + '）！';
        });
      }

      if (!document.getElementById('ai-pull-frame')) {
        var frameBtn = document.createElement('button');
        frameBtn.type = 'button';
        frameBtn.id = 'ai-pull-frame';
        frameBtn.className = 'pill-btn frame-btn';
        frameBtn.textContent = '🎨 抽卡面装饰';
        frameBtn.title = '抽取官方平台专属卡面边框与徽章（Codex / Claude Code / Antigravity / TRAE / DeepSeek Harness (dsh) / Qwen Code / ZCode / Kimi Code / Grok Build）';
        pull4.parentElement.appendChild(frameBtn);
        frameBtn.addEventListener('click', function () {
          var allOwners = Object.keys(AI_PROFILES).filter(function (k) { return AI_PROFILES[k].frame; });
          var pref = allOwners.filter(function (k) { return team.indexOf(k) !== -1 && !unlockedFrames[k]; });
          var pool = pref.length ? pref : allOwners.filter(function (k) { return !unlockedFrames[k]; });
          if (!pool.length) pool = allOwners;
          var owner = pool[Math.floor(Math.random() * pool.length)];
          unlockedFrames[owner] = true;
          saveAIState();
          var fr = AI_PROFILES[owner].frame;
          chars.forEach(function (c) {
            var h3 = c.querySelector('h3');
            if (h3 && h3.textContent === owner) {
              chars.forEach(function (x) { x.classList.remove('hit'); });
              c.classList.add('hit');
              updateConstellationUI(c, owner);
            }
          });
          renderTeamUI();
          unlockGlobalAch('ai-frame-first');
          if (logEl) logEl.textContent = '🎨 抽到专属卡面装饰：' + owner + ' 装扮【⌘ ' + fr.name + '】限定平台边框！';
        });
      }

      if (!document.getElementById('ai-meta-demo')) {
        var metaBtn = document.createElement('button');
        metaBtn.type = 'button';
        metaBtn.id = 'ai-meta-demo';
        metaBtn.className = 'pill-btn';
        metaBtn.textContent = '👑 满命版本答案队';
        pull4.parentElement.appendChild(metaBtn);
        metaBtn.addEventListener('click', function () {
          var metaLineup = ['GPT', 'Claude', '豆包 / Seed', 'Gemini'];
          var metaAlters = {
            'GPT': ['gpt-image-2.6'],
            'Claude': ['claude-mythos-5.2'],
            '豆包 / Seed': ['seedream-5.5', 'seedance-2.6'],
            'Gemini': ['gemini-omni-1.2', 'nano-banana-3']
          };
          metaLineup.forEach(function (nm) {
            constellations[nm] = 6;
            unlockedFrames[nm] = true;
            (metaAlters[nm] || []).forEach(function (aid) { unlockAlterFor(nm, aid); });
          });
          if (equippedMcp === 'none') equippedMcp = 'mcp-code';
          team = metaLineup.slice();
          selectedSwapIdx = -1;
          saveAIState();
          chars.forEach(function (c) {
            var h3 = c.querySelector('h3');
            if (h3) {
              c.classList.toggle('hit', metaLineup.indexOf(h3.textContent) !== -1);
              updateConstellationUI(c, h3.textContent);
            }
          });
          renderTeamUI();
          showCharBanter('GPT', '2026 版本答案 T0 银河舰队集结完毕！Claude 副C、Seed 辅助、Gemini 兜底奶，全员满命+异格出击！');
          var ev = evaluateTeam(team);
          if (logEl && ev) {
            logEl.textContent = '👑 满命全异格版本答案队：GPT-6.3 Astra + Claude Fable 5.2 + Seed 2.2 Turbo + Gemini 4 Carbon（' + ev.power.toLocaleString() + ' · ' + ev.totalStars + '★）';
          }
        });
      }
    }

    // MCP 通用圣遗物选择条
    var mcpBar = null;
    if (consoleEl) {
      mcpBar = document.createElement('div');
      mcpBar.className = 'mcp-relic-bar';
      mcpBar.innerHTML = '<span class="mcp-relic-label">✦ 全队通用圣遗物 (MCP)：</span>' +
        Object.keys(MCP_RELICS).map(function (k) {
          var r = MCP_RELICS[k];
          return '<button type="button" class="mini-chip-btn' + (equippedMcp === k ? ' active' : '') + '" data-mcp="' + k + '" title="' + r.desc + '">' + r.name + '</button>';
        }).join('') +
        '<button type="button" class="mini-chip-btn" id="ai-reset-btn" style="margin-left:auto" title="清空本地保存的 AI 配队进度">↺ 重置</button>';
      consoleEl.appendChild(mcpBar);
      var assistBar = document.createElement('div');
      assistBar.className = 'mcp-relic-bar';
      assistBar.id = 'v8-assist-bar';
      assistBar.style.marginTop = '0.48rem';
      assistBar.innerHTML = '<span class="mcp-relic-label">🤝 场外助战（第5人外援）：</span>' +
        Object.keys(HONORABLE_ASSISTS).map(function (k) {
          var a = HONORABLE_ASSISTS[k];
          return '<button type="button" class="mini-chip-btn' + (equippedAssist === k ? ' active' : '') + '" data-assist="' + k + '" title="' + a.desc + '">' + a.name.replace('🤝 ', '') + '</button>';
        }).join('');
      consoleEl.appendChild(assistBar);

      function setAssist(id) {
        if (!HONORABLE_ASSISTS[id]) id = 'none';
        equippedAssist = id;
        try { localStorage.setItem(ASSIST_KEY, id); } catch (e) {}
        assistBar.querySelectorAll('[data-assist]').forEach(function (b) {
          b.classList.toggle('active', b.dataset.assist === id);
        });
        renderTeamUI();
        if (window.ZEZEZE_REFRESH_HONORABLE) window.ZEZEZE_REFRESH_HONORABLE();
      }
      assistBar.querySelectorAll('[data-assist]').forEach(function (b) {
        b.addEventListener('click', function () {
          setAssist(b.dataset.assist);
          var a = HONORABLE_ASSISTS[equippedAssist];
          if (logEl) logEl.textContent = equippedAssist === 'none' ? '已卸下场外助战外援。' : ('🤝 已委任「' + a.name + '」：' + a.desc);
        });
      });
      window.ZEZEZE_SET_ASSIST = setAssist;
      window.ZEZEZE_GET_ASSIST = function () { return equippedAssist; };
      mcpBar.querySelectorAll('[data-mcp]').forEach(function (b) {
        b.addEventListener('click', function () {
          equippedMcp = b.dataset.mcp;
          saveAIState();
          mcpBar.querySelectorAll('[data-mcp]').forEach(function (x) { x.classList.toggle('active', x.dataset.mcp === equippedMcp); });
          if (equippedMcp !== 'none') unlockGlobalAch('ai-mcp-equip');
          renderTeamUI();
        });
      });
      mcpBar.querySelector('#ai-reset-btn').addEventListener('click', function () {
        constellations = {}; unlockedAlters = {}; activeAlter = {}; unlockedFrames = {}; equippedMcp = 'none'; team = []; selectedSwapIdx = -1;
        saveAIState();
        mcpBar.querySelectorAll('[data-mcp]').forEach(function (x) { x.classList.toggle('active', x.dataset.mcp === 'none'); });
        chars.forEach(function (c) { c.classList.remove('hit'); var h3 = c.querySelector('h3'); if (h3) updateConstellationUI(c, h3.textContent); });
        renderTeamUI();
        if (logEl) logEl.textContent = '↺ 已重置本地 AI 配队存档，重新开抽吧！';
      });
    }

    var evalPanel = null;
    if (consoleEl) {
      evalPanel = document.createElement('div');
      evalPanel.id = 'ai-team-eval';
      evalPanel.className = 'ai-team-eval';
      consoleEl.appendChild(evalPanel);
    }

    // 好友配队分享码 & 深渊 PK 弹窗
    function openSharePKModal() {
      var myCode = btoa(unescape(encodeURIComponent(JSON.stringify({
        t: team, c: constellations, aa: activeAlter, mcp: equippedMcp
      }))));
      var d = document.getElementById('ai-pk-modal');
      if (!d) {
        d = document.createElement('dialog');
        d.id = 'ai-pk-modal';
        d.className = 'v7-modal';
        d.innerHTML = '<div class="v7-modal-head"><h2>⚔ 配队分享码 & 好友深渊竞速 PK</h2><button type="button" class="pill-btn" data-close-pk>关闭 ×</button></div><div class="v7-modal-body"></div>';
        document.body.appendChild(d);
        d.querySelector('[data-close-pk]').addEventListener('click', function () { d.close(); });
        d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
      }
      var body = d.querySelector('.v7-modal-body');
      body.innerHTML =
        '<div class="v7-grid-2">' +
          '<div class="v7-box"><h3 style="margin-top:0">📤 我的配队分享码</h3>' +
            '<textarea id="my-team-code" rows="3" readonly class="ze-code-ta" style="width:100%;border-radius:10px;border:1px solid var(--border);padding:.5rem;font-size:.76rem">' + myCode + '</textarea>' +
            '<button type="button" class="mini-chip-btn active" id="copy-my-code" style="margin-top:.5rem">📋 复制分享码发给好友</button>' +
          '</div>' +
          '<div class="v7-box"><h3 style="margin-top:0">📥 粘贴好友代码开打 PK</h3>' +
            '<textarea id="friend-team-code" rows="3" class="ze-code-ta" placeholder="粘贴好友的配队分享码（或点下方按钮挑战官方满命守擂队）" style="width:100%;border-radius:10px;border:1px solid var(--border);padding:.5rem;font-size:.76rem"></textarea>' +
            '<div style="display:flex;gap:.45rem;flex-wrap:wrap;margin-top:.5rem">' +
              '<button type="button" class="mini-chip-btn active" id="run-friend-pk">⚔ 开始深渊 PK</button>' +
              '<button type="button" class="mini-chip-btn" id="pk-boss-demo">🤖 挑战官方开源守擂队</button>' +
            '</div>' +
          '</div>' +
        '</div><div id="pk-result-box" style="margin-top:1rem"></div>';

      body.querySelector('#copy-my-code').addEventListener('click', function () {
        if (navigator.clipboard) navigator.clipboard.writeText(myCode).catch(function () {});
        showMiniToast('📋 配队分享码已复制', '发给好友即可直接深渊竞速 PK');
      });

      function runPK(enemy) {
        var myRes = evaluateTeam(team);
        var enRes = evaluateTeam(enemy.t, { c: enemy.c, aa: enemy.aa, mcp: enemy.mcp });
        if (!myRes || !enRes) return;
        var win = (myRes.totalStars > enRes.totalStars) || (myRes.totalStars === enRes.totalStars && myRes.power >= enRes.power);
        unlockGlobalAch('ai-pk-match');
        body.querySelector('#pk-result-box').innerHTML =
          '<div class="v7-box" style="border-color:' + (win ? '#4ade80' : '#f472b6') + '">' +
            '<h3 style="margin-top:0;color:' + (win ? '#4ade80' : '#f472b6') + '">' + (win ? '🏆 你赢下了这场深渊竞速！' : '💥 惜败！建议优化站位、叠高命座或换 MCP 圣遗物再战') + '</h3>' +
            '<div class="v7-grid-2">' +
              '<div><strong>我方阵容：</strong>' + team.join(' + ') + '<br>战力 <strong style="color:#fbbf24">' + myRes.power.toLocaleString() + '</strong> · 深渊 <strong>' + myRes.totalStars + '★</strong> · 成本 <strong>$' + myRes.costUSD + '</strong></div>' +
              '<div><strong>对手阵容：</strong>' + enemy.t.join(' + ') + '<br>战力 <strong style="color:#38bdf8">' + enRes.power.toLocaleString() + '</strong> · 深渊 <strong>' + enRes.totalStars + '★</strong> · 成本 <strong>$' + enRes.costUSD + '</strong></div>' +
            '</div>' +
          '</div>';
      }

      body.querySelector('#run-friend-pk').addEventListener('click', function () {
        try {
          var parsed = JSON.parse(decodeURIComponent(escape(atob(body.querySelector('#friend-team-code').value.trim()))));
          if (!parsed.t || parsed.t.length < 4) throw new Error('bad');
          runPK(parsed);
        } catch (err) {
          body.querySelector('#pk-result-box').innerHTML = '<p style="color:#f472b6">分享码无效，请检查是否完整复制。</p>';
        }
      });
      body.querySelector('#pk-boss-demo').addEventListener('click', function () {
        runPK({
          t: ['DeepSeek', 'Qwen', 'GLM / 智谱', 'Kimi'],
          c: { 'DeepSeek': 6, 'Qwen': 6, 'GLM / 智谱': 6, 'Kimi': 6 },
          aa: { 'DeepSeek': 'janus-pro', 'Qwen': 'happy-wan', 'GLM / 智谱': 'glm-image' },
          mcp: 'mcp-cache'
        });
      });
      d.showModal();
    }

    function renderTeamUI() {
      var aiBasePath = (document.body.dataset.root || '') + 'assets/media/ai/';
      slotBoxes.forEach(function (box, idx) {
        var nm = team[idx];
        box.classList.toggle('is-selected', selectedSwapIdx === idx);
        box.classList.toggle('is-filled', !!nm);
        ['has-platform-frame','frame-codex','frame-claude','frame-trae','frame-aistudio','frame-cordis','frame-qwen','frame-zcode','frame-kimi','frame-grok'].forEach(function (cl) {
          box.classList.remove(cl);
        });
        if (!nm) {
          box.innerHTML = '<span>' + slotLabels[idx] + '</span><strong>空位</strong><em class="slot-fit-tag muted">等待入队</em>';
          return;
        }
        var p = getProfile(nm);
        var lv = constellations[nm] || 0;
        var modelName = getModelVariant(p, lv);
        var fit = getSlotFit(p, idx);
        var altObj = getActiveAlterObj(nm);
        var altCount = (unlockedAlters[nm] || []).length;
        var hasFrame = !!(unlockedFrames[nm] && p.frame);
        if (hasFrame) box.classList.add('has-platform-frame', p.frame.style);
        var hasAnyAlter = (p.alters || []).length > 0;
        box.innerHTML =
          '<div class="slot-top-row"><span>' + slotLabels[idx] + '</span>' +
            (hasFrame ? '<b class="slot-frame-tag">⌘ ' + p.frame.name + '</b>' : '') +
          '</div>' +
          '<div class="slot-char-row">' +
            '<img class="slot-avatar" src="' + aiBasePath + p.file + '" alt="' + nm + '">' +
            '<div class="slot-char-meta">' +
              '<strong>' + nm + '</strong>' +
              '<small class="slot-c-badge' + (lv >= 6 ? ' is-max' : '') + '">' + (lv >= 6 ? 'C6 满命' : 'C' + lv) + ' · ' + modelName + '</small>' +
            '</div>' +
          '</div>' +
          (altObj
            ? '<button type="button" class="slot-alter-pill" data-swap-alter="' + nm + '" title="' + (altCount > 1 ? '点击切换已解锁的异格形态' : altObj.kind) + '">✧ 异格 · ' + altObj.name + (altCount > 1 ? ' ⇄' : '') + '</button>'
            : '<small class="slot-alter-empty">' + (hasAnyAlter ? '未装备异格（点上方抽异格）' : '纯本体专精路线') + '</small>') +
          '<em class="slot-fit-tag fit-' + fit.level + '">' + fit.label + '</em>';

        var altPill = box.querySelector('[data-swap-alter]');
        if (altPill) {
          altPill.addEventListener('click', function (ev) {
            ev.stopPropagation();
            if (cycleAlterFor(nm)) {
              saveAIState();
              chars.forEach(function (c) {
                var h3 = c.querySelector('h3');
                if (h3 && h3.textContent === nm) updateConstellationUI(c, nm);
              });
              renderTeamUI();
              var curA = getActiveAlterObj(nm);
              if (logEl && curA) logEl.textContent = '⇄ ' + nm + ' 已切换异格：【' + curA.name + '】（' + curA.kind + '）';
            }
          });
        }
      });

      if (!evalPanel) return;
      var res = evaluateTeam(team);
      window.ZEZEZE_AI_STATE = { team: team, evalRes: res, constellations: constellations, activeAlter: activeAlter, equippedMcp: equippedMcp, equippedAssist: equippedAssist, assistName: (HONORABLE_ASSISTS[equippedAssist] || {}).name || '' };

      if (!res) {
        evalPanel.innerHTML = '<div class="eval-empty">✦ <strong>本体叠命座</strong>（低命基础→满命旗舰）+ <strong>纯模型异格</strong> + <strong>平台卡面装饰</strong> + <strong>MCP 圣遗物</strong>（自动本地存档）。点击下方任意角色卡可查看完整版本进化档案！</div>';
        return;
      }

      if (res.isMetaExact) unlockGlobalAch('ai-meta-team');
      if (res.totalStars === 12) unlockGlobalAch('ai-abyss-12');

      var dims = [
        { label: '核心攻坚 DPS', val: res.stats.dps, color: '#f472b6' },
        { label: '工程与工具流', val: res.stats.tool, color: '#c084fc' },
        { label: '全模态与上下文', val: res.stats.multi, color: '#38bdf8' },
        { label: '省Token性价比', val: res.stats.value, color: '#4ade80' }
      ];

      evalPanel.innerHTML =
        '<div class="eval-head">' +
          '<div class="eval-score-wrap">' +
            '<span class="eval-grade ' + res.tier.cls + '">' + res.tier.grade + '</span>' +
            '<div>' +
              '<div class="eval-power-line">实战战力 <strong>' + res.power.toLocaleString() + '</strong> <small>' + res.tier.title + '</small>' +
                '<button type="button" class="eval-cost-pill' + (res.costUSD >= 3.0 ? ' cost-high' : '') + '" id="ai-cost-toggle-pill" data-usd="' + res.costUSD + '" data-coffees="' + res.coffees + '" data-mode="once" title="点击切换：单次重度多智能体任务 / 月度高频估算">☕ 单次重度任务 ≈ ¥' + Math.round(res.costUSD * 7.2) + '（$' + res.costUSD + ' · ' + res.coffees + ' 杯冰美式）⇄</button>' +
              '</div>' +
              '<p class="eval-verdict">' + res.verdict + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="eval-actions">' +
            (team.length === 4 ? '<button type="button" class="mini-chip-btn active" id="btn-smart-sort">✨ 智能排阵</button>' : '') +
            (team.length === 4 ? '<button type="button" class="mini-chip-btn" id="btn-share-pk">⚔ 分享码/PK</button>' : '') +
            (team.length === 4 ? '<button type="button" class="mini-chip-btn" id="btn-export-team">📸 战报卡</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="eval-bars">' +
          dims.map(function (d) {
            return '<div class="eval-bar-item"><div class="eval-bar-label"><span>' + d.label + '</span><strong>' + d.val + '</strong></div>' +
              '<div class="eval-bar-track"><div class="eval-bar-fill" style="width:' + d.val + '%;background:' + d.color + '"></div></div></div>';
          }).join('') +
        '</div>' +
        '<div class="eval-bonds">' +
          (res.bonds.length
            ? res.bonds.map(function (b) {
                return '<span class="eval-bond-chip" title="' + b.desc + '"><strong>' + b.name + '</strong> +' + b.bonus + '</span>';
              }).join('')
            : '<span class="eval-bond-chip muted">暂无核心羁绊 · 版本最强：1号位 GPT + 2号位 Claude + 3号位 Seed + 4号位 Gemini</span>') +
        '</div>' +
        (res.stages.length
          ? '<div class="abyss-stages-box">' +
              '<div class="abyss-stages-head"><span>⚔ 深渊 12 层真实场景检定</span><span class="abyss-total-stars">总星数：' + res.totalStars + ' ★ / 12 ★</span></div>' +
              '<div class="abyss-stage-grid">' +
                res.stages.map(function (st) {
                  var starsStr = '★'.repeat(st.stars) + '☆'.repeat(3 - st.stars);
                  return '<div class="abyss-stage-card' + (st.stars === 3 ? ' full-star' : '') + '">' +
                    '<div class="abyss-stage-top"><span>' + st.name + '</span><span class="abyss-stars">' + starsStr + '</span></div>' +
                    '<p class="abyss-stage-note">' + st.tip + '</p></div>';
                }).join('') +
              '</div>' +
            '</div>'
          : '');

      var costToggleBtn = evalPanel.querySelector('#ai-cost-toggle-pill');
      if (costToggleBtn) {
        costToggleBtn.addEventListener('click', function () {
          var usd = Number(costToggleBtn.dataset.usd || 0);
          var c = Number(costToggleBtn.dataset.coffees || 0);
          var isOnce = costToggleBtn.dataset.mode === 'once';
          costToggleBtn.dataset.mode = isOnce ? 'month' : 'once';
          if (isOnce) {
            var mUsd = (usd * 60).toFixed(0);
            var mCny = Math.round(usd * 60 * 7.2);
            costToggleBtn.textContent = '📅 月度高频(2次/天) ≈ ¥' + mCny + '（$' + mUsd + ' · ' + Math.round(c * 60) + ' 杯冰美式）⇄';
          } else {
            costToggleBtn.textContent = '☕ 单次重度任务 ≈ ¥' + Math.round(usd * 7.2) + '（$' + usd + ' · ' + c + ' 杯冰美式）⇄';
          }
        });
      }
      var sortBtn = evalPanel.querySelector('#btn-smart-sort');
      if (sortBtn) {
        sortBtn.addEventListener('click', function () {
          var perms = [];
          function permute(arr, m) {
            if (!arr.length) { perms.push(m); return; }
            for (var i = 0; i < arr.length; i++) {
              var cur = arr.slice();
              var next = cur.splice(i, 1);
              permute(cur, m.concat(next));
            }
          }
          permute(team.slice(), []);
          var bestOrder = team.slice(), bestScore = -1;
          perms.forEach(function (ord) {
            var ev = evaluateTeam(ord);
            if (ev && ev.power > bestScore) { bestScore = ev.power; bestOrder = ord; }
          });
          var oldScore = res.power;
          team = bestOrder;
          selectedSwapIdx = -1;
          saveAIState();
          renderTeamUI();
          if (logEl) {
            var diff = bestScore - oldScore;
            logEl.textContent = diff > 0
              ? '✨ 智能排阵完成：战力飙升 +' + diff + '（当前 ' + bestScore.toLocaleString() + '）！'
              : '✨ 当前站位已是该阵容的最优排阵（战力 ' + bestScore.toLocaleString() + '）！';
          }
        });
      }

      var pkBtn = evalPanel.querySelector('#btn-share-pk');
      if (pkBtn) pkBtn.addEventListener('click', openSharePKModal);

      var expBtn = evalPanel.querySelector('#btn-export-team');
      if (expBtn) {
        expBtn.addEventListener('click', function () {
          var c = document.createElement('canvas'); c.width = 960; c.height = 580;
          var g = c.getContext('2d');
          var bg = g.createLinearGradient(0, 0, 960, 580);
          bg.addColorStop(0, '#0a0f22'); bg.addColorStop(1, '#161b33');
          g.fillStyle = bg; g.fillRect(0, 0, 960, 580);
          g.strokeStyle = 'rgba(251,191,36,0.45)'; g.lineWidth = 2; g.strokeRect(18, 18, 924, 544);

          g.fillStyle = '#fbbf24'; g.font = 'bold 25px sans-serif';
          g.fillText('✦ 2026 AI 圈深渊配队战报（12★检定）· ' + (window.ZEZEZE_GET_HOST ? window.ZEZEZE_GET_HOST() : 'zezeze.bbroot.com'), 40, 58);
          g.fillStyle = res.tier.color; g.font = 'bold 46px sans-serif';
          g.fillText(res.tier.grade, 40, 124);
          g.fillStyle = '#f8fafc'; g.font = 'bold 24px sans-serif';
          g.fillText('战力 ' + res.power.toLocaleString() + '  ·  深渊 ' + res.totalStars + '★/12★  ·  约 $' + res.costUSD + '/次', 155, 114);

          team.forEach(function (nm, i) {
            var x = 40 + i * 224, y = 152;
            var p = getProfile(nm), fit = getSlotFit(p, i), lv = constellations[nm] || 0;
            var mv = getModelVariant(p, lv), alt = getActiveAlterObj(nm);
            g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x, y, 206, 166);
            g.strokeStyle = fit.level === 'perfect' ? '#fbbf24' : (fit.level === 'good' ? '#38bdf8' : '#f472b6');
            g.lineWidth = 1.5; g.strokeRect(x, y, 206, 166);
            g.fillStyle = '#94a3b8'; g.font = '13px sans-serif'; g.fillText(slotLabels[i], x + 14, y + 24);
            g.fillStyle = '#fbbf24'; g.font = 'bold 20px sans-serif'; g.fillText(nm, x + 14, y + 54);
            g.fillStyle = '#f8fafc'; g.font = 'bold 12px sans-serif'; g.fillText((lv >= 6 ? 'C6 满命 · ' : 'C' + lv + ' · ') + mv.slice(0, 14), x + 14, y + 80);
            g.fillStyle = alt ? '#f472b6' : '#64748b'; g.font = 'bold 12px sans-serif';
            g.fillText(alt ? ('✧ 异格: ' + alt.name.slice(0, 15)) : ((p.alters || []).length ? '未装备异格' : '纯本体专精'), x + 14, y + 104);
            if (unlockedFrames[nm] && p.frame) {
              g.fillStyle = p.frame.color; g.font = 'bold 11px sans-serif';
              g.fillText('⌘ 装饰: ' + p.frame.name, x + 14, y + 124);
            }
            g.fillStyle = fit.level === 'meme' ? '#f472b6' : '#4ade80'; g.font = 'bold 13px sans-serif'; g.fillText(fit.label, x + 14, y + 148);
          });

          dims.forEach(function (d, i) {
            var x = 40 + i * 224, y = 352;
            g.fillStyle = '#cbd5e1'; g.font = '15px sans-serif'; g.fillText(d.label + '  ' + d.val, x, y);
            g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(x, y + 12, 206, 10);
            g.fillStyle = d.color; g.fillRect(x, y + 12, Math.round(206 * d.val / 100), 10);
          });

          g.fillStyle = '#fde68a'; g.font = 'bold 15px sans-serif';
          var bText = res.bonds.length ? '触发羁绊：' + res.bonds.map(function (b) { return b.name + '(+' + b.bonus + ')'; }).join(' · ') : '触发羁绊：自由混搭阵型';
          g.fillText(bText.slice(0, 66), 40, 440);
          g.fillStyle = '#7dd3fc'; g.font = '14px sans-serif';
          g.fillText('深渊四关：' + res.stages.map(function (st) { return st.id + ' ' + '★'.repeat(st.stars); }).join('   |   '), 40, 478);
          g.fillStyle = '#94a3b8'; g.font = '14px sans-serif';
          g.fillText('评语：' + res.verdict.slice(0, 58), 40, 514);

          var a = document.createElement('a');
          a.download = 'ai-abyss-team-' + res.tier.grade + '-' + res.totalStars + 'star.png';
          a.href = c.toDataURL('image/png');
          a.click();
          showMiniToast('📸 2026 深渊配队战报卡已导出', res.tier.grade + ' · ' + res.totalStars + '★');
        });
      }
    }

    slotBoxes.forEach(function (box, idx) {
      box.title = '点击选中，再点另一槽位即可互换站位重算战力';
      box.addEventListener('click', function () {
        if (!team[idx]) return;
        if (selectedSwapIdx === -1) {
          selectedSwapIdx = idx;
          renderTeamUI();
        } else if (selectedSwapIdx === idx) {
          selectedSwapIdx = -1;
          renderTeamUI();
        } else {
          var tmp = team[selectedSwapIdx];
          team[selectedSwapIdx] = team[idx];
          team[idx] = tmp;
          selectedSwapIdx = -1;
          saveAIState();
          renderTeamUI();
          var ev = evaluateTeam(team);
          if (logEl && ev) logEl.textContent = '⇄ 已交换站位 · 当前实战战力：' + ev.power.toLocaleString() + '（' + ev.tier.grade + ' · ' + ev.totalStars + '★）';
        }
      });
    });

    function pullOneAI() {
      var pick = chars[Math.floor(Math.random() * chars.length)];
      var name = pick.querySelector('h3').textContent;
      constellations[name] = Math.min(6, (constellations[name] || 0) + 1);
      chars.forEach(function (c) { c.classList.remove('hit'); });
      pick.classList.add('hit');
      updateConstellationUI(pick, name);
      if (team.indexOf(name) === -1) {
        if (team.length >= 4) team.shift();
        team.push(name);
      }
      saveAIState();
      renderTeamUI();
      var p = getProfile(name);
      return { name: name, lv: constellations[name], model: getModelVariant(p, constellations[name]) };
    }

    if (pull1 && chars.length) {
      pull1.addEventListener('click', function () {
        var r = pullOneAI();
        showCharBanter(r.name);
        if (logEl) logEl.textContent = '✦ 本体金光：' + r.name + ' 晋升 ' + (r.lv >= 6 ? 'C6 满命完全体' : 'C' + r.lv) + ' → 解锁【' + r.model + '】！';
      });
    }
    if (pull4 && chars.length) {
      pull4.addEventListener('click', function () {
        team = [];
        selectedSwapIdx = -1;
        while (team.length < 4) { pullOneAI(); }
        var ev = evaluateTeam(team);
        showCharBanter(team[0]);
        if (logEl && ev) {
          logEl.textContent = '✦ 四人深渊配队：' + team.join(' + ') + ' · 评级 ' + ev.tier.grade + '（战力 ' + ev.power.toLocaleString() + ' · ' + ev.totalStars + '★）';
        }
      });
    }

    // 首次加载时自动渲染本地恢复的存档
    renderTeamUI();

    // 滚动解锁阅读成就 Toast
    var toast = document.getElementById('achieve-toast');
    var unlockedAch = {};
    var toastTimer = null;

    function showAchievement(ach) {
      if (!toast) return;
      toast.querySelector('.achieve-badge').textContent = '🏆 成就解锁 · ' + ach.badge;
      toast.querySelector('.achieve-title').textContent = ach.title;
      toast.querySelector('.achieve-desc').textContent = ach.desc;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 3600);
    }

    if ('IntersectionObserver' in window && hs.length) {
      var links = nav ? Array.prototype.slice.call(nav.querySelectorAll('a')) : [];
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var id = en.target.id;
          links.forEach(function (l) { l.classList.toggle('active', l.getAttribute('href') === '#' + id); });
          var idx = hs.indexOf(en.target);
          var achList = DATA.articleAchievements || DATA.achievements || [];
          achList.forEach(function (ach) {
            var targetIdx = typeof ach.sectionIndex === 'number' ? ach.sectionIndex : ach.at;
            if (targetIdx === idx && !unlockedAch[idx]) {
              unlockedAch[idx] = true;
              showAchievement({
                badge: ach.badge || ('章节 ' + (idx < 10 ? '0' + idx : idx)),
                title: ach.title,
                desc: ach.desc
              });
            }
          });
        });
      }, { rootMargin: '-70px 0px -65% 0px' });
      hs.forEach(function (h2) { io.observe(h2); });
    }

    window.addEventListener('scroll', function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      if (bar) bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
    }, { passive: true });
  }

  /* ---------- 回到顶部 ---------- */
  function initToTop() {
    var top = document.getElementById('toTop');
    if (!top) return;
    window.addEventListener('scroll', function () {
      top.classList.toggle('show', window.scrollY > 520);
    }, { passive: true });
    top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  /* ---------- 启动 ---------- */
  initTheme();
  updateGlobalCounters();
  initHomePage();
  initGalleryPage();
  initArticlePage();
    initBonusTheater();
  initToTop();

  /* ---------- V15.2 统一卡牌交互控制器 (CardController) ---------- */
  window.ZEZEZE_CARD_CONTROLLER = {
    openLightbox: function (id) {
      if (typeof openLightboxById === 'function') openLightboxById(id);
    },
    favorite: function (id) {
      if (typeof togglePinShowcase === 'function') togglePinShowcase(id);
    },
    unlock: function (id) {
      if (window.ZEZEZE_CORE) window.ZEZEZE_CORE.unlockCard(id);
    },
    wish: function (n) {
      if (typeof runWish === 'function') runWish(n || 1);
    },
    flip: function (cardEl) {
      if (cardEl && cardEl.classList) cardEl.classList.toggle('show-back');
    },
    toast: showMiniToast
  };
})();


/* ---------- v5.2 增强模块：Web Audio 抽卡音效 + 祈愿历史记录 + 保底能量条 ---------- */
(function () {
  var HISTORY_KEY = 'zezeze_gacha_history_v1';
  var SOUND_KEY = 'zezeze_sound_on';
  var audioCtx = null;

  function isSoundOn() {
    try {
      var v = localStorage.getItem(SOUND_KEY);
      return v === null ? true : v === '1';
    } catch (e) { return true; }
  }

  function playTone(freq, delay, dur, type, vol) {
    if (!isSoundOn()) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime + delay);
      gain.gain.setValueAtTime(0.001, audioCtx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(vol || 0.09, audioCtx.currentTime + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + delay + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(audioCtx.currentTime + delay);
      osc.stop(audioCtx.currentTime + delay + dur + 0.02);
    } catch (e) {}
  }

  function isLightSoundTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light';
  }

  window.zezezePlaySound = function (kind) {
    var light = isLightSoundTheme();
    if (kind === 'SSR') {
      if (light) {
        // 白昼美术馆：清脆木琴 + 玻璃风铃泛音
        [587.33, 739.99, 880, 1174.66, 1479.98].forEach(function (f, i) {
          playTone(f, i * 0.065, 0.28, 'sine', 0.09);
          playTone(f * 2, i * 0.065 + 0.01, 0.14, 'sine', 0.035);
        });
      } else {
        // 夜航星穹：空灵星光合成器
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) {
          playTone(f, i * 0.075, 0.48, 'triangle', 0.11);
        });
      }
    } else if (kind === 'SR') {
      if (light) {
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
          playTone(f, i * 0.06, 0.22, 'sine', 0.075);
        });
      } else {
        [440, 554.37, 659.25, 880].forEach(function (f, i) {
          playTone(f, i * 0.07, 0.36, 'sine', 0.08);
        });
      }
    } else if (kind === 'flip') {
      if (light) {
        playTone(987.77, 0, 0.06, 'sine', 0.05);
        playTone(1318.5, 0.025, 0.08, 'sine', 0.04);
      } else {
        playTone(720, 0, 0.08, 'triangle', 0.05);
        playTone(980, 0.03, 0.09, 'sine', 0.05);
      }
    } else if (kind === 'seal') {
      playTone(320, 0, 0.09, 'triangle', 0.08);
      playTone(640, 0.06, 0.18, 'sine', 0.07);
      playTone(960, 0.12, 0.26, 'sine', 0.06);
    } else {
      if (light) {
        playTone(523.25, 0, 0.12, 'sine', 0.055);
        playTone(659.25, 0.055, 0.16, 'sine', 0.055);
      } else {
        playTone(392, 0, 0.18, 'sine', 0.06);
        playTone(523.25, 0.07, 0.22, 'sine', 0.06);
      }
    }
  };

  window.zezezePlayChargeTick = function (progress) {
    var p = Math.max(0, Math.min(1, Number(progress) || 0));
    var freq = 240 + p * 480; // 240Hz -> 720Hz
    var wave = isLightSoundTheme() ? 'sine' : 'triangle';
    playTone(freq, 0, 0.07, wave, 0.045 + p * 0.035);
    if (p > 0.65) {
      playTone(freq * 1.5, 0.015, 0.06, 'sine', 0.025);
    }
  };

  window.zezezePlayChargeBreak = function () {
    var notes = isLightSoundTheme() ? [587.33, 880, 1174.66] : [523.25, 783.99, 1046.5];
    notes.forEach(function (f, i) {
      playTone(f, i * 0.035, 0.34, isLightSoundTheme() ? 'sine' : 'triangle', 0.085);
    });
  };

  // Header sound toggle button (mount cleanly in unified .ze-nav-actions)
  var navActions = document.querySelector('.ze-nav-actions') || document.querySelector('.site-nav');
  if (navActions && !document.getElementById('sound-toggle')) {
    var sb = document.createElement('button');
    sb.id = 'sound-toggle';
    sb.type = 'button';
    sb.className = 'sound-toggle' + (isSoundOn() ? '' : ' muted');
    sb.title = '开关抽卡音效';
    sb.setAttribute('aria-label', '开关抽卡音效');
    sb.textContent = isSoundOn() ? '🔊' : '🔇';
    sb.addEventListener('click', function () {
      var next = !isSoundOn();
      try { localStorage.setItem(SOUND_KEY, next ? '1' : '0'); } catch (e) {}
      sb.textContent = next ? '🔊' : '🔇';
      sb.classList.toggle('muted', !next);
      if (next) window.zezezePlaySound('flip');
    });
    var tBtn = navActions.querySelector('#theme-toggle');
    if (tBtn) navActions.insertBefore(sb, tBtn); else navActions.appendChild(sb);
  }

  // Record history whenever gacha modal opens
  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveHistory(arr) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(arr.slice(0, 80))); } catch (e) {}
  }

  function openHistoryModal() {
    var m = document.getElementById('history-modal');
    if (!m) {
      m = document.createElement('dialog');
      m.id = 'history-modal';
      m.className = 'history-modal';
      m.innerHTML =
        '<div class="history-head"><h3>✦ 祈愿历史与欧气雷达</h3><button type="button" class="pill-btn" id="history-close">关闭</button></div>' +
        '<div class="history-summary" id="history-summary"></div>' +
        '<div class="history-list" id="history-list"></div>';
      document.body.appendChild(m);
      m.querySelector('#history-close').addEventListener('click', function () { m.close(); });
      m.addEventListener('click', function (e) { if (e.target === m) m.close(); });
    }
    var list = loadHistory();
    var ssrCount = list.filter(function (x) { return x.rarity === 'SSR'; }).length;
    var rate = list.length ? Math.round((ssrCount / list.length) * 100) : 0;
    var rank = !list.length ? '尚未祈愿' : (rate >= 22 ? '欧皇降临' : (rate >= 12 ? '稳健玩家' : '保底战士'));

    m.querySelector('#history-summary').innerHTML =
      '<div><span>最近记录</span><strong>' + list.length + ' 抽</strong></div>' +
      '<div><span>金光出货率</span><strong>' + rate + '%</strong></div>' +
      '<div><span>欧气评级</span><strong>' + rank + '</strong></div>';

    var listEl = m.querySelector('#history-list');
    if (!list.length) {
      listEl.innerHTML = '<div style="text-align:center;padding:2rem 0;color:var(--muted)">还没有祈愿记录，快去抽一发十连吧 ✦</div>';
    } else {
      listEl.innerHTML = list.map(function (it) {
        return '<div class="history-row"><div><span class="rarity-badge rarity-' + it.rarity + '" style="position:static;margin-right:.5rem">' + it.rarity + '</span><strong>' + it.title + '</strong></div><small>' + it.time + '</small></div>';
      }).join('');
    }
    if (m.showModal) m.showModal(); else m.setAttribute('open', '');
  }

  // Wire history buttons & observe gacha pulls for sound + history logging
  document.querySelectorAll('[data-open-history]').forEach(function (btn) {
    btn.addEventListener('click', openHistoryModal);
  });

  // Sync pity bar & observe new pulls in #wish-grid
  function syncPityBar() {
    var fill = document.getElementById('pity-bar-fill');
    if (!fill) return;
    try {
      var st = JSON.parse(localStorage.getItem('zezeze_gacha_state_v1') || '{}');
      var pity = st.pity || 0;
      var max = (window.ZEZEZE_DATA && window.ZEZEZE_DATA.gachaConfig.pityMax) || 10;
      fill.style.width = Math.min(100, Math.round((pity / max) * 100)) + '%';
    } catch (e) {}
  }
  syncPityBar();

  document.addEventListener('click', function (e) {
    if (e.target.closest('#wish-btn-1, #wish-btn-10, #dex-wish-10, #wish-again')) {
      setTimeout(function () {
        syncPityBar();
        var cards = document.querySelectorAll('#wish-grid .pull-card');
        if (!cards.length) return;
        var hist = loadHistory();
        var now = new Date();
        var ts = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') + ':' + String(now.getSeconds()).padStart(2, '0');
        var best = 'R';
        cards.forEach(function (c) {
          var r = c.querySelector('.rarity-badge').textContent.trim();
          var t = c.querySelector('.pull-caption').textContent.trim();
          if (r === 'SP' || r === 'SSR') best = 'SSR';
          else if (r === 'SR' && best !== 'SSR') best = 'SR';
          hist.unshift({ rarity: r, title: t, time: ts });
        });
        saveHistory(hist);
        window.zezezePlaySound(best);
      }, 60);
    } else if (e.target.closest('.pull-card, .card-flip-btn')) {
      window.zezezePlaySound('flip');
    } else if (e.target.closest('#ai-pull-1, #ai-pull-team')) {
      window.zezezePlaySound('SSR');
    }
  });

})();


/* -------- Module: v7-cosmos.js -------- */
/* ==========================================================================
   zezeze · 夜航祈愿画廊 v7.0 — 视觉星穹、氛围取色与声波引擎 (assets/v7-cosmos.js)
   覆盖：#1 动态星穹、#2 动态主色调氛围、#3 陀螺仪反光、#5 骨架屏、
   #16 星空八音盒 BGM、#17 微音效、#37 真实时间天色、#38 离开标题彩蛋、
   #42 静谧模式、#44 音频频谱星环、#46 题材音景、#51 中二翻译腔、#52 PWA
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.ZEZEZE_DATA;
  if (!DATA) return;

  var rootPrefix = document.body.dataset.root || '';
  var PREF_KEY = 'zezeze_v7_prefs';
  var prefs = { bgm: false, reduced: false, chuuni: false, cursorTrail: false, muted: false };
  try {
    Object.assign(prefs, JSON.parse(localStorage.getItem(PREF_KEY) || '{}'));
  } catch (e) {}
  function savePrefs() {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) {}
  }

  /* ---------- #52 PWA Service Worker 注册 ---------- */
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    navigator.serviceWorker.register(rootPrefix + 'sw.js').catch(function () {});
  }

  /* ---------- #37 真实时间同步天色与问候语 ---------- */
  function getTimeContext() {
    var h = new Date().getHours();
    if (h >= 5 && h < 11) return { label: '清晨画室', greet: '早安！晨光正好，抽一张今日灵感卡开启新一天', tint: 'rgba(56, 189, 248, 0.18)', sky: 'rgba(253, 224, 71, 0.14)' };
    if (h >= 11 && h < 17) return { label: '午后星窗', greet: '午安！午后适合配杯茶翻翻 全息图鉴', tint: 'rgba(99, 102, 241, 0.18)', sky: 'rgba(56, 189, 248, 0.15)' };
    if (h >= 17 && h < 20) return { label: '粉橙黄昏', greet: '傍晚好！天空正染上《黄昏》同款粉橙晚霞', tint: 'rgba(244, 114, 182, 0.22)', sky: 'rgba(251, 146, 60, 0.18)' };
    return { label: '深夜夜航', greet: '夜航时间到 ✦ 深夜刷图鉴或抽发十连最解压', tint: 'rgba(129, 140, 248, 0.22)', sky: 'rgba(192, 132, 252, 0.16)' };
  }
  var timeCtx = getTimeContext();
  document.documentElement.style.setProperty('--ambient-tint', timeCtx.tint);
  document.documentElement.style.setProperty('--sky-accent', timeCtx.sky);

  /* ---------- #1 动态星穹 Canvas 背景（昼夜双生态 + 点击涟漪）---------- */
  var canvas = document.createElement('canvas');
  canvas.id = 'cosmos-canvas';
  document.body.prepend(canvas);
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, stars = [], ripples = [];
  var mouse = { x: -999, y: -999 };

  function resizeCanvas() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    var target = Math.min(95, Math.max(40, Math.floor((W * H) / 17000)));
    stars = [];
    for (var i = 0; i < target; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.26,
        vy: (Math.random() - 0.5) * 0.22,
        r: 0.7 + Math.random() * 1.9,
        a: 0.25 + Math.random() * 0.65,
        p: Math.random() * Math.PI * 2
      });
    }
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  window.addEventListener('click', function (e) {
    if (prefs.reduced) return;
    ripples.push({ x: e.clientX, y: e.clientY, r: 4, a: 0.6 });
    if (ripples.length > 8) ripples.shift();
  });

  var cosmosRafId = 0;
  var sysReducedMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function isCosmosPaused() {
    var sysReduced = !!(sysReducedMQ && sysReducedMQ.matches);
    return !!prefs.reduced || sysReduced || document.hidden || document.documentElement.dataset.ecoMode === '1';
  }
  function syncCosmosLoop() {
    if (isCosmosPaused()) {
      if (cosmosRafId) {
        cancelAnimationFrame(cosmosRafId);
        cosmosRafId = 0;
      }
      if (prefs.reduced || document.documentElement.dataset.ecoMode === '1') {
        ctx.clearRect(0, 0, W, H);
      }
      return;
    }
    if (!cosmosRafId) {
      cosmosRafId = requestAnimationFrame(drawCosmos);
    }
  }
  function drawCosmos() {
    cosmosRafId = 0;
    if (isCosmosPaused()) return;
    ctx.clearRect(0, 0, W, H);
    var isLight = document.documentElement.dataset.theme === 'light';

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      s.x += s.vx; s.y += s.vy; s.p += 0.025;
      if (s.x < 0) s.x = W; if (s.x > W) s.x = 0;
      if (s.y < 0) s.y = H; if (s.y > H) s.y = 0;
      var alpha = s.a * (0.65 + 0.35 * Math.sin(s.p));
      ctx.fillStyle = isLight
        ? 'rgba(217, 119, 6, ' + (alpha * 0.36).toFixed(2) + ')'
        : 'rgba(226, 232, 240, ' + alpha.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(s.x, s.y, isLight ? s.r * 1.35 : s.r, 0, Math.PI * 2);
      ctx.fill();

      var dx = s.x - mouse.x, dy = s.y - mouse.y;
      var d2 = dx * dx + dy * dy;
      if (d2 < 16500) {
        var lineA = (1 - Math.sqrt(d2) / 128) * (isLight ? 0.16 : 0.32);
        ctx.strokeStyle = isLight ? 'rgba(217, 119, 6, ' + lineA.toFixed(2) + ')' : 'rgba(251, 191, 36, ' + lineA.toFixed(2) + ')';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.stroke();
      }
    }

    for (var r = ripples.length - 1; r >= 0; r--) {
      var rp = ripples[r];
      rp.r += 2.6; rp.a *= 0.94;
      if (rp.a < 0.02) { ripples.splice(r, 1); continue; }
      ctx.strokeStyle = isLight ? 'rgba(244, 114, 182, ' + rp.a.toFixed(2) + ')' : 'rgba(251, 191, 36, ' + rp.a.toFixed(2) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (!isCosmosPaused()) {
      cosmosRafId = requestAnimationFrame(drawCosmos);
    }
  }
  syncCosmosLoop();
  if (sysReducedMQ) { if (sysReducedMQ.addEventListener) sysReducedMQ.addEventListener('change', syncCosmosLoop); else if (sysReducedMQ.addListener) sysReducedMQ.addListener(syncCosmosLoop); }
  if (window.MutationObserver) {
    new MutationObserver(syncCosmosLoop).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-eco-mode']
    });
  }

  /* ---------- #2 动态主色调氛围提取 ---------- */
  window.zezezeSyncAmbient = function (imgSrc) {
    if (!imgSrc) return;
    var im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = function () {
      try {
        var c = document.createElement('canvas');
        c.width = 16; c.height = 16;
        var g = c.getContext('2d');
        g.drawImage(im, 0, 0, 16, 16);
        var d = g.getImageData(0, 0, 16, 16).data;
        var r = 0, gr = 0, b = 0, n = 0;
        for (var i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 128) continue;
          r += d[i]; gr += d[i + 1]; b += d[i + 2]; n++;
        }
        if (n) {
          r = Math.round(r / n); gr = Math.round(gr / n); b = Math.round(b / n);
          document.documentElement.style.setProperty('--ambient-tint', 'rgba(' + r + ',' + gr + ',' + b + ',0.28)');
        }
      } catch (e) {}
    };
    im.src = imgSrc;
  };

  /* ---------- #3 手机陀螺仪全息倾角 ---------- */
  if (window.DeviceOrientationEvent) {
    window.addEventListener('deviceorientation', function (e) {
      if (window.__ZEZEZE_GYRO_OWNER === 'v12' || isCosmosPaused() || e.beta == null || e.gamma == null) return;
      var rx = Math.max(-12, Math.min(12, (e.beta - 45) * 0.25));
      var ry = Math.max(-12, Math.min(12, e.gamma * 0.3));
      document.querySelectorAll('.holo-card').forEach(function (card) {
        card.style.setProperty('--rx', rx.toFixed(1) + 'deg');
        card.style.setProperty('--ry', ry.toFixed(1) + 'deg');
        card.style.setProperty('--gx', (50 + ry * 3).toFixed(1) + '%');
        card.style.setProperty('--gy', (50 + rx * 3).toFixed(1) + '%');
      });
    }, { passive: true });
  }

  /* ---------- #5 骨架屏加载完成监听 ---------- */
  function markLoadedImages() {
    document.querySelectorAll('.dex-front img, .fan-card img, .pedestal-card img').forEach(function (img) {
      if (img.complete) img.classList.add('img-loaded');
      else img.addEventListener('load', function () { img.classList.add('img-loaded'); }, { once: true });
    });
  }
  setTimeout(markLoadedImages, 200);
  if (window.MutationObserver) {
    var imgScanQueued = false;
    new MutationObserver(function () {
      if (imgScanQueued) return;
      imgScanQueued = true;
      requestAnimationFrame(function () {
        imgScanQueued = false;
        markLoadedImages();
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- #16 星空八音盒 BGM + #44 音频频谱星环 + #46 题材音景 ---------- */
  var audioCtx = null, analyser = null, bgmTimer = null, bgmPlaying = false;
  var customAudioEl = null, customSource = null;

  function getAC() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playNote(freq, dur, type, vol) {
    if (prefs.muted) return;
    var ac = getAC();
    if (!ac) return;
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    gain.gain.setValueAtTime(0.0001, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(vol || 0.055, ac.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + (dur || 1.2));
    osc.connect(gain);
    gain.connect(analyser || ac.destination);
    osc.start();
    osc.stop(ac.currentTime + (dur || 1.2) + 0.05);
  }

  var musicBoxScale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
  function toggleBGM(force) {
    bgmPlaying = typeof force === 'boolean' ? force : !bgmPlaying;
    prefs.bgm = bgmPlaying;
    savePrefs();
    clearInterval(bgmTimer);
    if (bgmPlaying) {
      getAC();
      var step = 0;
      bgmTimer = setInterval(function () {
        if (!bgmPlaying || prefs.muted) return;
        var f = musicBoxScale[(step * 3 + Math.floor(Math.random() * 2)) % musicBoxScale.length];
        playNote(f, 1.8, 'triangle', 0.045);
        if (step % 4 === 0) playNote(f / 2, 2.4, 'sine', 0.03);
        step++;
      }, 920);
    }
    document.querySelectorAll('[data-toggle-bgm]').forEach(function (b) {
      b.classList.toggle('active', bgmPlaying);
      b.textContent = bgmPlaying ? '♪ 八音盒：开' : '♪ 星空八音盒';
    });
  }
  window.zezezeToggleBGM = toggleBGM;

  // #46 题材音景前奏
  window.zezezePlayCategorySound = function (cat) {
    if (prefs.muted) return;
    if (cat === 'craft') {
      [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { playNote(f, 0.16, 'square', 0.028); }, i * 70); });
    } else if (cat === 'myth') {
      [440, 523, 659, 880].forEach(function (f, i) { setTimeout(function () { playNote(f, 0.75, 'triangle', 0.04); }, i * 110); });
    } else if (cat === 'stage') {
      [330, 440, 554, 659].forEach(function (f, i) { setTimeout(function () { playNote(f, 0.25, 'sawtooth', 0.022); }, i * 80); });
    } else {
      [392, 493, 587].forEach(function (f, i) { setTimeout(function () { playNote(f, 0.9, 'sine', 0.038); }, i * 130); });
    }
  };

  // #44 音频频谱星轨光环（挂载到首页右侧展示卡）
  var showcase = document.querySelector('.banner-showcase');
  if (showcase) {
    var vCan = document.createElement('canvas');
    vCan.className = 'audio-viz-canvas';
    vCan.width = 420; vCan.height = 520;
    showcase.prepend(vCan);
    var vCtx = vCan.getContext('2d');
    var dataArr = new Uint8Array(32);

    function drawRing() {
      requestAnimationFrame(drawRing);
      vCtx.clearRect(0, 0, vCan.width, vCan.height);
      if (prefs.reduced || (!bgmPlaying && !customAudioEl)) return;
      if (analyser) analyser.getByteFrequencyData(dataArr);
      var cx = vCan.width / 2, cy = vCan.height / 2, baseR = 168;
      for (var i = 0; i < 32; i++) {
        var val = (dataArr[i] || 18) / 255;
        var ang = (i / 32) * Math.PI * 2;
        var len = 8 + val * 34;
        vCtx.strokeStyle = i % 2 === 0 ? 'rgba(251, 191, 36, 0.55)' : 'rgba(244, 114, 182, 0.5)';
        vCtx.lineWidth = 3;
        vCtx.beginPath();
        vCtx.moveTo(cx + Math.cos(ang) * baseR, cy + Math.sin(ang) * baseR);
        vCtx.lineTo(cx + Math.cos(ang) * (baseR + len), cy + Math.sin(ang) * (baseR + len));
        vCtx.stroke();
      }
    }
    drawRing();

    // 支持拖入本地 MP3 到首页卡片共振播放
    showcase.addEventListener('dragover', function (e) { e.preventDefault(); });
    showcase.addEventListener('drop', function (e) {
      e.preventDefault();
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!f || !f.type.startsWith('audio/')) return;
      var ac = getAC();
      if (!customAudioEl) {
        customAudioEl = new Audio();
        customSource = ac.createMediaElementSource(customAudioEl);
        customSource.connect(analyser);
      }
      customAudioEl.src = URL.createObjectURL(f);
      customAudioEl.play();
    });
  }

  /* ---------- 后台标签页自动暂停星穹动画（不再篡改标签页标题） ---------- */
  document.addEventListener('visibilitychange', function () {
    syncCosmosLoop();
  });

  /* ---------- #42 省电静谧模式 ---------- */
  function applyReduced() {
    document.body.classList.toggle('reduced-motion', !!prefs.reduced);
    document.querySelectorAll('[data-toggle-reduced]').forEach(function (b) {
      b.classList.toggle('active', !!prefs.reduced);
      b.textContent = prefs.reduced ? '☾ 静谧省电：开' : '☾ 静谧模式';
    });
    syncCosmosLoop();
  }
  applyReduced();
  window.zezezeToggleReduced = function () {
    prefs.reduced = !prefs.reduced;
    savePrefs();
    applyReduced();
  };

  /* ---------- #51 二游中二翻译腔切换 ---------- */
  var chuuniMap = [
    ['#wish-btn-10', '✦ 十连祈愿（划封拆包）', '✦ 十连·星穹降临仪式'],
    ['#wish-btn-1', '✦ 单抽一次', '✦ 单骑命运启示']
  ];
  function applyChuuni() {
    chuuniMap.forEach(function (pair) {
      document.querySelectorAll(pair[0]).forEach(function (el) {
        el.textContent = prefs.chuuni ? pair[2] : pair[1];
      });
    });
    document.querySelectorAll('[data-toggle-chuuni]').forEach(function (b) {
      b.classList.toggle('active', !!prefs.chuuni);
      b.textContent = prefs.chuuni ? '中二腔：开' : '中二翻译腔';
    });
  }
  applyChuuni();
  window.zezezeToggleChuuni = function () {
    prefs.chuuni = !prefs.chuuni;
    savePrefs();
    applyChuuni();
  };

  /* ---------- 首页时间问候与快捷开关条 ---------- */
  var gachaWrap = document.querySelector('.gacha-stage .wrap');
  if (gachaWrap) {
    var bar = document.createElement('div');
    bar.className = 'sky-greeting-bar';
    bar.innerHTML =
      '<div><strong>✦ ' + timeCtx.label + '</strong> · ' + timeCtx.greet + '</div>' +
      '<div class="sky-quick-pills">' +
        '<button type="button" class="mini-chip-btn" data-toggle-bgm>♪ 星空八音盒</button>' +
        '<button type="button" class="mini-chip-btn" data-open-daily>☀ 今日星象签</button>' +
        '<button type="button" class="mini-chip-btn" data-toggle-chuuni>中二翻译腔</button>' +
        '<button type="button" class="mini-chip-btn" data-toggle-reduced>☾ 静谧模式</button>' +
        '<button type="button" class="mini-chip-btn" data-open-spotlight>⌘K 搜索</button>' +
      '</div>';
    gachaWrap.prepend(bar);
    bar.querySelector('[data-toggle-bgm]').addEventListener('click', function () { toggleBGM(); });
    bar.querySelector('[data-toggle-reduced]').addEventListener('click', window.zezezeToggleReduced);
    bar.querySelector('[data-toggle-chuuni]').addEventListener('click', window.zezezeToggleChuuni);
    applyReduced();
    applyChuuni();
  }
})();


/* ==========================================================================
   V17.0 创意扩展：火漆明信片赠卡 (#gift=...) + 9位AI娘长尾情境吐槽
   ========================================================================== */
(function () {
  var CLAIMED_GIFTS_KEY = 'zezeze_v17_claimed_gifts';

  function b64UrlEncode(obj) {
    var json = JSON.stringify(obj);
    var bytes = new TextEncoder().encode(json);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function b64UrlDecode(str) {
    var s = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function getClaimedGifts() {
    try { return JSON.parse(localStorage.getItem(CLAIMED_GIFTS_KEY) || '[]'); } catch (e) { return []; }
  }
  function markGiftClaimed(code) {
    var list = getClaimedGifts();
    if (list.indexOf(code) === -1) {
      list.push(code);
      try { localStorage.setItem(CLAIMED_GIFTS_KEY, JSON.stringify(list.slice(-40))); } catch (e) {}
    }
  }

  function getArtworkById(id) {
    var list = (window.ZEZEZE_DATA && window.ZEZEZE_DATA.artworks) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function getGalleryPrefix() {
    return location.pathname.indexOf('/posts/') !== -1 ? '../assets/media/gallery/' : 'assets/media/gallery/';
  }

  function unlockArtworkForGift(artId) {
    try {
      var raw = localStorage.getItem('zezeze_gacha_state_v1');
      var st = raw ? JSON.parse(raw) : { unlocked: [], pity: 0, total: 0, stardust: 0, shards: {} };
      if (!Array.isArray(st.unlocked)) st.unlocked = [];
      var newly = st.unlocked.indexOf(artId) === -1;
      if (window.ZEZEZE_CORE && window.ZEZEZE_CORE.unlockCard) {
        window.ZEZEZE_CORE.unlockCard(artId);
      } else if (newly) {
        st.unlocked.push(artId);
        localStorage.setItem('zezeze_gacha_state_v1', JSON.stringify(st));
      }
      return newly;
    } catch (e) {
      return false;
    }
  }

  function openGiftComposer(artId) {
    var art = getArtworkById(artId);
    if (!art) return;
    var dlg = document.getElementById('gift-compose-modal');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'gift-compose-modal';
      dlg.className = 'gift-compose-modal';
      dlg.innerHTML =
        '<div class="gift-modal-head">' +
          '<h3>💌 封存火漆明信片</h3>' +
          '<button type="button" class="pill-btn" id="gc-close">关闭</button>' +
        '</div>' +
        '<div class="gift-preview-card">' +
          '<img id="gc-thumb" alt="">' +
          '<div><span class="gift-rarity-tag" id="gc-rarity"></span><strong id="gc-title"></strong><p>好友拆开火漆后可直接点亮这张图鉴，并获赠 +2 祈愿券。</p></div>' +
        '</div>' +
        '<div class="gift-form">' +
          '<label>你的署名<input type="text" id="gc-from" maxlength="16" placeholder="夜航旅人"></label>' +
          '<label>明信片寄语<input type="text" id="gc-msg" maxlength="48" placeholder="把这张欧气分你一半 ✦"></label>' +
          '<div class="gift-presets" id="gc-presets">' +
            '<button type="button" data-msg="把这张欧气分你一半 ✦">把这张欧气分你一半</button>' +
            '<button type="button" data-msg="夜航路上顺手寄给你的藏品">夜航路上顺手寄给你</button>' +
            '<button type="button" data-msg="白昼美术馆限定明信片，请查收">白昼美术馆限定</button>' +
          '</div>' +
          '<div class="gift-link-row"><input type="text" id="gc-url" readonly aria-label="明信片链接"><button type="button" class="pill-btn primary" id="gc-copy">复制赠卡链接</button></div>' +
          '<div class="gift-actions"><button type="button" class="pill-btn" id="gc-preview-seal">✨ 预览拆封效果</button></div>' +
        '</div>';
      document.body.appendChild(dlg);
      dlg.querySelector('#gc-close').addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
      dlg.querySelector('#gc-presets').addEventListener('click', function (e) {
        var btn = e.target.closest('button[data-msg]');
        if (!btn) return;
        dlg.querySelector('#gc-msg').value = btn.getAttribute('data-msg');
        updateLink();
      });
      dlg.querySelector('#gc-from').addEventListener('input', updateLink);
      dlg.querySelector('#gc-msg').addEventListener('input', updateLink);
      dlg.querySelector('#gc-copy').addEventListener('click', function () {
        var urlEl = dlg.querySelector('#gc-url');
        var val = urlEl.value;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(val).catch(function () {});
        } else {
          urlEl.select();
          try { document.execCommand('copy'); } catch (e) {}
        }
        dlg.querySelector('#gc-copy').textContent = '✓ 已复制链接';
        setTimeout(function () { dlg.querySelector('#gc-copy').textContent = '复制赠卡链接'; }, 1800);
        if (window.zezezePlaySound) window.zezezePlaySound('flip');
      });
      dlg.querySelector('#gc-preview-seal').addEventListener('click', function () {
        var code = dlg._currentCode;
        dlg.close();
        if (code) openGiftReceiver(code, true);
      });
    }

    function updateLink() {
      var from = (dlg.querySelector('#gc-from').value || '夜航旅人').trim().slice(0, 16);
      var msg = (dlg.querySelector('#gc-msg').value || '把这张欧气分你一半 ✦').trim().slice(0, 48);
      var payload = { id: art.id, from: from, msg: msg, t: Date.now() % 100000 };
      var code = b64UrlEncode(payload);
      dlg._currentCode = code;
      var base = location.href.split('#')[0];
      if (base.indexOf('/posts/') !== -1) base = base.replace(/\/posts\/.*$/, '/index.html');
      dlg.querySelector('#gc-url').value = base + '#gift=' + code;
    }

    dlg.querySelector('#gc-thumb').src = getGalleryPrefix() + art.file;
    dlg.querySelector('#gc-thumb').alt = art.title;
    dlg.querySelector('#gc-rarity').textContent = art.rarity;
    dlg.querySelector('#gc-title').textContent = art.title;
    if (!dlg.querySelector('#gc-from').value) dlg.querySelector('#gc-from').value = '夜航旅人';
    if (!dlg.querySelector('#gc-msg').value) dlg.querySelector('#gc-msg').value = '把这张欧气分你一半 ✦';
    updateLink();
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  }

  function openGiftReceiver(code, isPreview) {
    var payload;
    try { payload = b64UrlDecode(code); } catch (e) { return; }
    if (!payload || !payload.id) return;
    var art = getArtworkById(payload.id);
    if (!art) return;

    var dlg = document.getElementById('gift-seal-modal');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'gift-seal-modal';
      dlg.className = 'gift-seal-modal';
      dlg.innerHTML =
        '<div class="gift-envelope" id="gs-envelope">' +
          '<button type="button" class="gift-close-x" id="gs-close" aria-label="关闭">×</button>' +
          '<div class="gift-sealed-view" id="gs-sealed">' +
            '<span class="gift-kicker">ZEZEZE · 夜航火漆明信片</span>' +
            '<h3 id="gs-from-line"></h3>' +
            '<blockquote class="gift-msg-quote" id="gs-msg-line"></blockquote>' +
            '<button type="button" class="wax-seal-btn" id="gs-seal-btn">' +
              '<span class="wax-seal-crest">✦</span>' +
              '<small>点击火漆拆封</small>' +
            '</button>' +
            '<p class="gift-seal-hint">拆封后直接收录画作并获赠 +2 祈愿券</p>' +
          '</div>' +
          '<div class="gift-opened-view" id="gs-opened" hidden>' +
            '<span class="gift-kicker" id="gs-reward-pill">✦ 已拆封收录</span>' +
            '<img class="gift-opened-img" id="gs-art-img" alt="">' +
            '<h3 id="gs-art-title"></h3>' +
            '<p id="gs-art-note"></p>' +
            '<div class="gift-opened-actions">' +
              '<button type="button" class="pill-btn primary" id="gs-done">收进画廊</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      document.body.appendChild(dlg);
      dlg.querySelector('#gs-close').addEventListener('click', function () { dlg.close(); });
      dlg.querySelector('#gs-done').addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    }

    var sealedEl = dlg.querySelector('#gs-sealed');
    var openedEl = dlg.querySelector('#gs-opened');
    var sealBtn = dlg.querySelector('#gs-seal-btn');
    sealedEl.hidden = false;
    openedEl.hidden = true;
    sealBtn.classList.remove('cracking');

    dlg.querySelector('#gs-from-line').textContent = (payload.from || '夜航旅人') + ' 给你寄来了一张藏品';
    dlg.querySelector('#gs-msg-line').textContent = '“' + (payload.msg || '把这张欧气分你一半 ✦') + '”';
    dlg.querySelector('#gs-art-img').src = getGalleryPrefix() + art.file;
    dlg.querySelector('#gs-art-img').alt = art.title;
    dlg.querySelector('#gs-art-title').textContent = '[' + art.rarity + '] ' + art.title;
    dlg.querySelector('#gs-art-note').textContent = art.behindNote || (art.desc + ' — ' + art.note);

    sealBtn.onclick = function () {
      sealBtn.classList.add('cracking');
      if (window.zezezePlaySound) window.zezezePlaySound('seal');
      setTimeout(function () {
        sealedEl.hidden = true;
        openedEl.hidden = false;
        var alreadyClaimed = getClaimedGifts().indexOf(code) !== -1;
        if (!isPreview) {
          var newly = unlockArtworkForGift(art.id);
          if (!alreadyClaimed) {
            markGiftClaimed(code);
            if (window.ZEZEZE_ECONOMY && window.ZEZEZE_ECONOMY.addTickets) {
              window.ZEZEZE_ECONOMY.addTickets(2, '火漆明信片赠礼');
            }
            dlg.querySelector('#gs-reward-pill').textContent = newly ? '✦ 新图鉴已点亮 · 获赠 +2 祈愿券' : '✦ 藏品已签收 · 获赠 +2 祈愿券';
          } else {
            dlg.querySelector('#gs-reward-pill').textContent = '✦ 这封火漆明信片已签收过啦';
          }
          if (history.replaceState && location.hash.indexOf('#gift=') === 0) {
            history.replaceState(null, '', location.pathname + location.search);
          }
        } else {
          dlg.querySelector('#gs-reward-pill').textContent = '✨ 预览模式（好友打开可领 +2 祈愿券）';
        }
        if (window.zezezeMascotReact) {
          window.zezezeMascotReact('火漆拆开啦！收到来自「' + (payload.from || '夜航旅人') + '」的《' + art.title + '》💌');
        }
      }, 340);
    };

    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  }

  function checkGiftHash() {
    var h = location.hash || '';
    if (h.indexOf('#gift=') === 0) {
      var code = h.slice(6).trim();
      if (code) openGiftReceiver(code, false);
    }
  }

  window.ZEZEZE_GIFT = {
    openComposer: openGiftComposer,
    openReceiver: openGiftReceiver,
    checkHash: checkGiftHash
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(checkGiftHash, 260); });
  } else {
    setTimeout(checkGiftHash, 260);
  }
  window.addEventListener('hashchange', checkGiftHash);

  /* ---------- 9位AI娘长尾情境吐槽（抽卡 + 主题切换） ---------- */
  var lastQuipTs = 0;
  function sayQuip(text) {
    var now = Date.now();
    if (now - lastQuipTs < 2400) return;
    lastQuipTs = now;
    if (window.zezezeMascotReact) window.zezezeMascotReact(text);
  }

  var PULL_QUIPS = {
    grok: [
      'Grok 掏出火星黑卡：随便十连，这点算力账单算我的 🚀',
      'Grok：无限祈愿开着呢，今晚不把隐藏动图抽齐别想下班！'
    ],
    deepseek: [
      'DeepSeek 推了推眼镜：8 券十连 + 星尘加码，这波性价比拉满 🐋',
      'DeepSeek：已为你省下 20% 祈愿券开销，开源人的体面！'
    ],
    gpt: [
      'GPT-5.4：8 抽小保底已生效，稳健推进图鉴进度条 ✦',
      'GPT-5.4：从概率分布看，你离下一张金光只差临门一脚。'
    ],
    claude: [
      'Claude：SP 概率已经调高了，顺便给你留了一杯温红茶 ☕',
      'Claude：构图与留白都很耐看，抽到新卡记得点开大图细品。'
    ],
    gemini: [
      'Gemini：多模态检索已锁定未收录高星，优先补齐你的图鉴缺口 ✨',
      'Gemini：长上下文记着呢，绝不让你老歪同一张！'
    ],
    doubao: [
      '豆包：抽完别忘了去小游戏双倍刷券，我帮你记分 🥟',
      '豆包：十连手感火热！要不要顺手来一局像素猜画？'
    ],
    kimi: [
      'Kimi：SSR 概率加成在线，慢慢翻卡，不急不急 🌙',
      'Kimi：长文和画廊一样，都需要一点耐心才能翻出彩蛋。'
    ],
    qwen: [
      '千问：当期 UP 锁定 90%，想要哪张主推直接冲就完事 ⚡',
      '千问：全家桶算力已就位，保准把主推送到你手上！'
    ],
    glm: [
      '智谱 GLM：十连返还 +2 祈愿券已入账，回血节奏稳得很 🧩',
      '智谱 GLM：稳扎稳打的券流循环，越抽越宽裕。'
    ]
  };

  window.addEventListener('zezeze:pull', function (e) {
    var detail = (e && e.detail) || {};
    var buffs = (window.ZEZEZE_ECONOMY && window.ZEZEZE_ECONOMY.getBuffs) ? window.ZEZEZE_ECONOMY.getBuffs() : [];
    if (detail.topRarity === 'SP') {
      sayQuip('✦ 异光破空！居然抽出了 SP 隐藏动态卡，快去灯箱拆创作者小纸条！');
      return;
    }
    if (buffs.length) {
      var pick = buffs[Math.floor(Math.random() * buffs.length)];
      var lines = PULL_QUIPS[pick];
      if (lines && lines.length) {
        sayQuip(lines[Math.floor(Math.random() * lines.length)]);
      }
    }
  });

  var THEME_QUIPS_LIGHT = [
    'Gemini：切到白昼美术馆啦，浅暖纸纹配画框色准极了 ☀️',
    'Claude：阳光透进画廊了，白昼模式还藏着每日写生补给 +3 券哦 🎨',
    '豆包：白昼模式音效也换成清脆木琴和风铃啦，听到了吗 🎐'
  ];
  var THEME_QUIPS_DARK = [
    'Kimi：夜航星穹模式重启，欢迎回到午夜祈愿甲板 🌌',
    'Grok：还是暗夜霓虹带感，顺便盯紧头顶随机划过的许愿流星 🌠',
    'DeepSeek：暗色模式已切换星光合成器声景，护眼又省电 🐋'
  ];

  var lastTheme = document.documentElement.getAttribute('data-theme') || 'dark';
  try {
    var mo = new MutationObserver(function () {
      var cur = document.documentElement.getAttribute('data-theme') || 'dark';
      if (cur === lastTheme) return;
      lastTheme = cur;
      var pool = cur === 'light' ? THEME_QUIPS_LIGHT : THEME_QUIPS_DARK;
      sayQuip(pool[Math.floor(Math.random() * pool.length)]);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  } catch (e) {}
})();


/* ==========================================================================
   V17.1 数据驱动内容扩展板块：画集企划(#series) + 专栏筛选(#posts) + 碎碎念(#journal)
   ========================================================================== */
(function () {
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function renderContentHubs() {
    var D = window.ZEZEZE_DATA || {};

    // 1. 画集企划展厅 (#series-grid)
    var seriesEl = document.getElementById('series-grid');
    if (seriesEl && Array.isArray(D.series) && D.series.length) {
      seriesEl.innerHTML = D.series.map(function (s) {
        var isUpcoming = s.status !== 'open' || !s.href;
        var tag = isUpcoming ? 'div' : 'a';
        var hrefAttr = isUpcoming ? '' : (' href="' + esc(s.href) + '"');
        var coverHtml = s.cover
          ? '<img src="' + esc(s.cover) + '" alt="' + esc(s.title) + '" loading="lazy">'
          : '<div class="series-placeholder"><span>✦</span><small>待布展席位</small></div>';
        return '<' + tag + ' class="series-card' + (isUpcoming ? ' is-upcoming' : '') + '"' + hrefAttr + '>' +
          '<div class="series-cover">' + coverHtml + '<span class="series-vol">' + esc(s.vol || 'VOL') + '</span></div>' +
          '<div class="series-body">' +
            '<div class="series-meta">' + esc(s.countText || '') + '</div>' +
            '<h3>' + esc(s.title) + '</h3>' +
            '<p>' + esc(s.desc || '') + '</p>' +
          '</div>' +
        '</' + tag + '>';
      }).join('');
    }

    // 2. 专栏与随笔 (#posts-grid + #posts-filter-bar)
    var postsEl = document.getElementById('posts-grid');
    var filterBar = document.getElementById('posts-filter-bar');
    if (postsEl && Array.isArray(D.posts) && D.posts.length) {
      var activeCat = 'all';
      function drawPosts() {
        var items = D.posts.filter(function (p) {
          return activeCat === 'all' || p.category === activeCat;
        });
        if (!items.length) {
          postsEl.innerHTML = '<div class="post-card is-draft"><div><h3>该栏目暂时虚位以待</h3><p>后续在 admin.html 的「专栏与内容板块」添加该分类文章并导出 site-data.js 即可自动展示。</p></div></div>';
          return;
        }
        postsEl.innerHTML = items.map(function (p) {
          var isDraft = p.status !== 'published' || !p.href;
          var tag = isDraft ? 'div' : 'a';
          var hrefAttr = isDraft ? '' : (' href="' + esc(p.href) + '"');
          return '<' + tag + ' class="post-card' + (isDraft ? ' is-draft' : '') + '"' + hrefAttr + '>' +
            '<div>' +
              '<div class="post-card-meta"><time>' + esc(p.date || '待落笔') + '</time><span class="tag">' + esc(p.tag || p.categoryLabel || '随笔') + '</span></div>' +
              '<h3>' + esc(p.title) + '</h3>' +
              '<p>' + esc(p.summary || '') + '</p>' +
            '</div>' +
            '<div class="post-card-foot"><span>' + esc(p.cta || (isDraft ? '席位已预留' : '阅读全文')) + '</span><span>' + (isDraft ? '✦' : '→') + '</span></div>' +
          '</' + tag + '>';
        }).join('');
      }
      drawPosts();
      if (filterBar) {
        filterBar.addEventListener('click', function (e) {
          var btn = e.target.closest('.posts-cat-pill[data-cat]');
          if (!btn) return;
          activeCat = btn.getAttribute('data-cat') || 'all';
          filterBar.querySelectorAll('.posts-cat-pill').forEach(function (b) {
            b.classList.toggle('active', b === btn);
          });
          drawPosts();
        });
      }
    }

    // 3. 夜航碎碎念 (#journal-timeline)
    var journalEl = document.getElementById('journal-timeline');
    if (journalEl && Array.isArray(D.journal) && D.journal.length) {
      journalEl.innerHTML = D.journal.map(function (j) {
        return '<article class="journal-item">' +
          '<div class="journal-head"><time>' + esc(j.date || '') + '</time><span class="journal-mood">' + esc(j.mood || '✦ 随手记') + '</span></div>' +
          '<p>' + esc(j.text || '') + '</p>' +
        '</article>';
      }).join('');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderContentHubs);
  } else {
    renderContentHubs();
  }
  /* V26.0 支持 #art=<id> 单品安利链接直达灯箱 */
  setTimeout(function () {
    var m = String(location.hash || '').match(/art=([^&]+)/);
    if (m && m[1]) {
      var aid = decodeURIComponent(m[1]);
      if (DATA.artworks && DATA.artworks.some(function (a) { return a.id === aid; })) {
        openLightboxById(aid);
      }
    }
  }, 550);

})();
