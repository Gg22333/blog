/**
 * Cloudflare Pages Function: /api/interact (V18.2)
 * 为 zezeze.bbroot.com (GitHub Pages 主站) 与 zezeze-blog.pages.dev (Cloudflare 镜像)
 * 提供统一的全站真实互动与云存档接口（基于 Cloudflare KV，免费额度极充裕）：
 *  - poll    : 读者共创投票真实汇总
 *  - react   : 画作灯箱星光与贴纸全站计数
 *  - sync    : 6 位云存档短码（如 SKY-4829，TTL 30 天，跨设备一键续档）
 *  - notes   : 全站公开访客便签墙（保留最新 50 条）
 *  - cheer   : AI 圈随笔老模型献花 & 编外强者应援全站真计数
 *  - gacha   : 全站累计祈愿大盘（总抽数 / SP / SSR / 隐藏动态出货数）
 *  - summary : 供 admin.html 一键拉取全站真实数据总览
 *
 * 部署绑定（Cloudflare 控制台仅需操作一次）：
 * Pages 项目 zezeze-blog -> Settings -> Functions -> KV namespace bindings
 * Variable name = ZEZEZE_KV
 */

const ALLOWED_ORIGINS = new Set([
  'https://zezeze.bbroot.com',
  'https://zezeze-blog.pages.dev'
]);

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allowOrigin = ALLOWED_ORIGINS.has(origin) || origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1')
    ? origin
    : 'https://zezeze.bbroot.com';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  };
}

function jsonResp(request, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: corsHeaders(request)
  });
}

function sanitizeKey(str, maxLen = 64) {
  return String(str || '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, maxLen);
}

function sanitizeText(str, maxLen = 140) {
  return String(str || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function generateShortCode() {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const prefixes = ['SKY', 'ARC', 'LUX', 'NEO', 'STAR'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return prefix + '-' + suffix;
}

export async function onRequestOptions(context) {
  return new Response(null, { status: 204, headers: corsHeaders(context.request) });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env || !env.ZEZEZE_KV) {
    return jsonResp(request, { ok: false, configured: false, message: 'ZEZEZE_KV 未绑定' }, 503);
  }
  const url = new URL(request.url);
  const type = url.searchParams.get('type') || 'poll';

  if (type === 'poll') {
    const pollId = sanitizeKey(url.searchParams.get('pollId') || 'default');
    const raw = await env.ZEZEZE_KV.get('poll:' + pollId);
    return jsonResp(request, { ok: true, configured: true, pollId, counts: raw ? JSON.parse(raw) : {} });
  }

  if (type === 'react') {
    const artKey = sanitizeKey(url.searchParams.get('artKey') || 'default');
    const raw = await env.ZEZEZE_KV.get('react:' + artKey);
    return jsonResp(request, { ok: true, configured: true, artKey, counts: raw ? JSON.parse(raw) : {} });
  }

  if (type === 'sync') {
    const code = sanitizeKey(url.searchParams.get('code') || '', 16).toUpperCase();
    if (!code) return jsonResp(request, { ok: false, message: 'Missing code' }, 400);
    const raw = await env.ZEZEZE_KV.get('sync:' + code);
    if (!raw) return jsonResp(request, { ok: false, configured: true, message: '云存档码不存在或已超过 30 天有效期' }, 404);
    return jsonResp(request, { ok: true, configured: true, code, payload: JSON.parse(raw) });
  }

  if (type === 'notes') {
    const raw = await env.ZEZEZE_KV.get('notes:wall');
    return jsonResp(request, { ok: true, configured: true, notes: raw ? JSON.parse(raw) : [] });
  }

  if (type === 'cheer') {
    const group = sanitizeKey(url.searchParams.get('group') || 'memorial');
    const raw = await env.ZEZEZE_KV.get('cheer:' + group);
    return jsonResp(request, { ok: true, configured: true, group, counts: raw ? JSON.parse(raw) : {} });
  }

  if (type === 'gacha') {
    const raw = await env.ZEZEZE_KV.get('gacha:global');
    const stats = raw ? JSON.parse(raw) : { pulls: 0, sp: 0, ssr: 0, l2d: 0 };
    return jsonResp(request, { ok: true, configured: true, stats });
  }

  if (type === 'summary') {
    const pollId = sanitizeKey(url.searchParams.get('pollId') || 'poll-2026-winter');
    const [pollRaw, gachaRaw, notesRaw, memRaw, honRaw, reactList] = await Promise.all([
      env.ZEZEZE_KV.get('poll:' + pollId),
      env.ZEZEZE_KV.get('gacha:global'),
      env.ZEZEZE_KV.get('notes:wall'),
      env.ZEZEZE_KV.get('cheer:memorial'),
      env.ZEZEZE_KV.get('cheer:honorable'),
      env.ZEZEZE_KV.list({ prefix: 'react:', limit: 100 })
    ]);
    const reacts = {};
    for (const k of reactList.keys) {
      const v = await env.ZEZEZE_KV.get(k.name);
      if (v) reacts[k.name.replace(/^react:/, '')] = JSON.parse(v);
    }
    const notes = notesRaw ? JSON.parse(notesRaw) : [];
    return jsonResp(request, {
      ok: true,
      configured: true,
      pollId,
      poll: pollRaw ? JSON.parse(pollRaw) : {},
      gachaGlobal: gachaRaw ? JSON.parse(gachaRaw) : { pulls: 0, sp: 0, ssr: 0, l2d: 0 },
      cheers: {
        memorial: memRaw ? JSON.parse(memRaw) : {},
        honorable: honRaw ? JSON.parse(honRaw) : {}
      },
      notesCount: notes.length,
      recentNotes: notes.slice(0, 10),
      reacts
    });
  }

  return jsonResp(request, { ok: false, message: 'Unknown type' }, 400);
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env || !env.ZEZEZE_KV) {
    return jsonResp(request, { ok: false, configured: false, message: 'ZEZEZE_KV 未绑定' }, 503);
  }
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResp(request, { ok: false, message: 'Invalid JSON' }, 400);
  }

  const type = body.type;

  if (type === 'poll') {
    const pollId = sanitizeKey(body.pollId || 'default');
    const optionId = sanitizeKey(body.optionId);
    const prevOptionId = sanitizeKey(body.prevOptionId || '');
    if (!optionId) return jsonResp(request, { ok: false, message: 'Missing optionId' }, 400);

    const key = 'poll:' + pollId;
    const raw = await env.ZEZEZE_KV.get(key);
    const counts = raw ? JSON.parse(raw) : {};
    if (prevOptionId && prevOptionId !== optionId && counts[prevOptionId] > 0) {
      counts[prevOptionId] = Math.max(0, Number(counts[prevOptionId]) - 1);
    }
    if (prevOptionId !== optionId) {
      counts[optionId] = (Number(counts[optionId]) || 0) + 1;
      await env.ZEZEZE_KV.put(key, JSON.stringify(counts));
    }
    return jsonResp(request, { ok: true, configured: true, pollId, counts });
  }

  if (type === 'react') {
    const artKey = sanitizeKey(body.artKey || 'default');
    const reactKey = sanitizeKey(body.reactKey);
    const delta = body.delta === -1 ? -1 : 1;
    if (!reactKey) return jsonResp(request, { ok: false, message: 'Missing reactKey' }, 400);

    const key = 'react:' + artKey;
    const raw = await env.ZEZEZE_KV.get(key);
    const counts = raw ? JSON.parse(raw) : {};
    counts[reactKey] = Math.max(0, (Number(counts[reactKey]) || 0) + delta);
    await env.ZEZEZE_KV.put(key, JSON.stringify(counts));
    return jsonResp(request, { ok: true, configured: true, artKey, counts });
  }

  if (type === 'sync') {
    const payload = body.payload;
    if (!payload || typeof payload !== 'object' || !payload.kv) {
      return jsonResp(request, { ok: false, message: 'Invalid archive payload' }, 400);
    }
    const serialized = JSON.stringify(payload);
    if (serialized.length > 65536) {
      return jsonResp(request, { ok: false, message: '存档体积过大（上限 64KB）' }, 413);
    }
    let code = generateShortCode();
    // 30 天自动过期，避免 KV 无限膨胀
    await env.ZEZEZE_KV.put('sync:' + code, serialized, { expirationTtl: 2592000 });
    return jsonResp(request, { ok: true, configured: true, code, ttlDays: 30 });
  }

  if (type === 'notes') {
    const author = sanitizeText(body.author || '夜航旅人', 20) || '夜航旅人';
    const text = sanitizeText(body.text || '', 140);
    if (!text) return jsonResp(request, { ok: false, message: '便签内容不能为空' }, 400);
    const raw = await env.ZEZEZE_KV.get('notes:wall');
    const notes = raw ? JSON.parse(raw) : [];
    const item = {
      id: Date.now().toString(36),
      author,
      text,
      date: new Date().toISOString().slice(0, 10)
    };
    notes.unshift(item);
    const trimmed = notes.slice(0, 50);
    await env.ZEZEZE_KV.put('notes:wall', JSON.stringify(trimmed));
    return jsonResp(request, { ok: true, configured: true, notes: trimmed });
  }

  if (type === 'cheer') {
    const group = sanitizeKey(body.group || 'memorial');
    const itemId = sanitizeKey(body.itemId);
    if (!itemId) return jsonResp(request, { ok: false, message: 'Missing itemId' }, 400);
    const key = 'cheer:' + group;
    const raw = await env.ZEZEZE_KV.get(key);
    const counts = raw ? JSON.parse(raw) : {};
    counts[itemId] = (Number(counts[itemId]) || 0) + 1;
    await env.ZEZEZE_KV.put(key, JSON.stringify(counts));
    return jsonResp(request, { ok: true, configured: true, group, counts });
  }

  if (type === 'gacha') {
    const pulls = Math.min(10, Math.max(1, Number(body.pulls) || 1));
    const sp = Math.min(10, Math.max(0, Number(body.sp) || 0));
    const ssr = Math.min(10, Math.max(0, Number(body.ssr) || 0));
    const l2d = Math.min(10, Math.max(0, Number(body.l2d) || 0));
    const raw = await env.ZEZEZE_KV.get('gacha:global');
    const stats = raw ? JSON.parse(raw) : { pulls: 0, sp: 0, ssr: 0, l2d: 0 };
    stats.pulls += pulls;
    stats.sp += sp;
    stats.ssr += ssr;
    stats.l2d += l2d;
    await env.ZEZEZE_KV.put('gacha:global', JSON.stringify(stats));
    return jsonResp(request, { ok: true, configured: true, stats });
  }

  return jsonResp(request, { ok: false, message: 'Unknown type' }, 400);
}
