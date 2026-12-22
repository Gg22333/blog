/**
 * Cloudflare Pages Function: /api/interact (V18.7)
 *
 * 提供统一的全站真实互动与云存档接口（基于 Cloudflare KV，免费额度配额保护）：
 *  - boot    : 首页单次合并读取（poll + notes + gacha，3合1 节省请求数）
 *  - poll    : 读者共创投票真实全站汇总
 *  - react   : 画作灯箱星光贴纸真实全站点赞数
 *  - sync    : 6 位短码云存档（如 SKY-4829，30 天自动过期）
 *  - notes   : 全站公开访客便签墙（最近 50 条）
 *  - cheer   : AI 圈随笔老模型献花 & 编外强者应援真实计数
 *  - gacha   : 全站累计祈愿大盘（支持前端 30 秒合并批量上报，大幅节省 KV 写入额度）
 *  - summary : 站主管理后台全站实时统计汇总
 *
 * 绑定方式：
 * Pages 项目 zezeze-blog -> Settings -> Functions -> KV namespace bindings
 * Variable name = ZEZEZE_KV
 */

const ALLOWED_ORIGINS = [
  'https://zezeze.bbroot.com',
  'https://zezeze-blog.pages.dev',
  'http://localhost:8788',
  'http://127.0.0.1:8788',
];

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allow = ALLOWED_ORIGINS.includes(origin) || origin.endsWith('.zezeze-blog.pages.dev')
    ? origin
    : 'https://zezeze.bbroot.com';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Token',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}

function jsonResp(request, data, status = 200, cacheSec = 0) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheSec > 0 ? `public, max-age=${cacheSec}` : 'no-store',
      ...corsHeaders(request),
    },
  });
}

function sanitizeKey(str, maxLen = 64) {
  return String(str || '').replace(/[^a-zA-Z0-9._:-]/g, '').slice(0, maxLen);
}

function genShortCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) {
    s += chars[Math.floor(Math.random() * chars.length)];
  }
  return 'SKY-' + s;
}

function timingSafeEqual(a, b) {
  const s1 = String(a || '');
  const s2 = String(b || '');
  if (!s1.length || s1.length !== s2.length) return false;
  let diff = 0;
  for (let i = 0; i < s1.length; i++) {
    diff |= s1.charCodeAt(i) ^ s2.charCodeAt(i);
  }
  return diff === 0;
}

function checkAdminAuth(request, env, body) {
  const expected = String((env && env.ADMIN_TOKEN) || '').trim();
  if (!expected) {
    return { ok: false, status: 503, message: '尚未在 Cloudflare Pages 环境变量中设置 ADMIN_TOKEN' };
  }
  const provided = String(request.headers.get('X-Admin-Token') || (body && body.adminToken) || '').trim();
  if (!timingSafeEqual(provided, expected)) {
    return { ok: false, status: 403, message: '管理员口令错误' };
  }
  return { ok: true };
}

async function safeKvPut(env, key, value, opts) {
  try {
    if (opts) await env.ZEZEZE_KV.put(key, value, opts);
    else await env.ZEZEZE_KV.put(key, value);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err && err.message || err || 'KV_PUT_FAILED') };
  }
}

export async function onRequestOptions({ request }) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export async function onRequestGet({ request, env }) {
  if (!env || !env.ZEZEZE_KV) {
    return jsonResp(request, { ok: false, configured: false, message: 'ZEZEZE_KV 未绑定' }, 503);
  }
  const url = new URL(request.url);
  const type = url.searchParams.get('type') || 'poll';

  if (type === 'boot') {
    const pollId = sanitizeKey(url.searchParams.get('pollId') || 'poll-2026-winter');
    const [pollRaw, notesRaw, gachaRaw] = await Promise.all([
      env.ZEZEZE_KV.get('poll:' + pollId),
      env.ZEZEZE_KV.get('notes:wall'),
      env.ZEZEZE_KV.get('gacha:global'),
    ]);
    return jsonResp(request, {
      ok: true,
      configured: true,
      poll: pollRaw ? JSON.parse(pollRaw) : {},
      notes: notesRaw ? JSON.parse(notesRaw) : [],
      gachaGlobal: gachaRaw ? JSON.parse(gachaRaw) : { pulls: 0, sp: 0, ssr: 0, l2d: 0 },
    }, 200, 15);
  }

  if (type === 'poll') {
    const pollId = sanitizeKey(url.searchParams.get('pollId') || 'default');
    const raw = await env.ZEZEZE_KV.get('poll:' + pollId);
    return jsonResp(request, { ok: true, configured: true, counts: raw ? JSON.parse(raw) : {} }, 200, 15);
  }

  if (type === 'react') {
    const artKey = sanitizeKey(url.searchParams.get('artKey') || 'default');
    const raw = await env.ZEZEZE_KV.get('react:' + artKey);
    return jsonResp(request, { ok: true, configured: true, counts: raw ? JSON.parse(raw) : {} }, 200, 15);
  }

  if (type === 'sync') {
    const code = sanitizeKey(url.searchParams.get('code') || '', 16).toUpperCase();
    if (!code) return jsonResp(request, { ok: false, message: 'Missing code' }, 400);
    const raw = await env.ZEZEZE_KV.get('sync:' + code);
    if (!raw) return jsonResp(request, { ok: false, configured: true, message: '未找到该云存档短码（可能已过期或输入有误）' }, 404);
    return jsonResp(request, { ok: true, configured: true, code, payload: JSON.parse(raw) });
  }

  if (type === 'notes') {
    const raw = await env.ZEZEZE_KV.get('notes:wall');
    return jsonResp(request, { ok: true, configured: true, notes: raw ? JSON.parse(raw) : [] }, 200, 15);
  }

  if (type === 'cheer') {
    const group = sanitizeKey(url.searchParams.get('group') || 'memorial');
    const raw = await env.ZEZEZE_KV.get('cheer:' + group);
    return jsonResp(request, { ok: true, configured: true, group, counts: raw ? JSON.parse(raw) : {} }, 200, 15);
  }

  if (type === 'gacha') {
    const raw = await env.ZEZEZE_KV.get('gacha:global');
    const stats = raw ? JSON.parse(raw) : { pulls: 0, sp: 0, ssr: 0, l2d: 0 };
    return jsonResp(request, { ok: true, configured: true, stats }, 200, 15);
  }

  if (type === 'summary') {
    const pollId = sanitizeKey(url.searchParams.get('pollId') || 'poll-2026-winter');
    const [pollRaw, gachaRaw, notesRaw, memRaw, honRaw, reactList] = await Promise.all([
      env.ZEZEZE_KV.get('poll:' + pollId),
      env.ZEZEZE_KV.get('gacha:global'),
      env.ZEZEZE_KV.get('notes:wall'),
      env.ZEZEZE_KV.get('cheer:memorial'),
      env.ZEZEZE_KV.get('cheer:honorable'),
      env.ZEZEZE_KV.list({ prefix: 'react:', limit: 100 }),
    ]);
    let totalReacts = 0;
    for (const k of (reactList.keys || []).slice(0, 40)) {
      const v = await env.ZEZEZE_KV.get(k.name);
      if (v) {
        const obj = JSON.parse(v);
        totalReacts += Object.values(obj).reduce((a, b) => a + (Number(b) || 0), 0);
      }
    }
    return jsonResp(request, {
      ok: true,
      configured: true,
      poll: pollRaw ? JSON.parse(pollRaw) : {},
      gachaGlobal: gachaRaw ? JSON.parse(gachaRaw) : { pulls: 0, sp: 0, ssr: 0, l2d: 0 },
      notesCount: notesRaw ? JSON.parse(notesRaw).length : 0,
      notes: notesRaw ? JSON.parse(notesRaw) : [],
      memorialCheers: memRaw ? JSON.parse(memRaw) : {},
      honorableCheers: honRaw ? JSON.parse(honRaw) : {},
      totalReacts,
      reactedArts: (reactList.keys || []).length,
    });
  }

  return jsonResp(request, { ok: false, message: 'Unknown type' }, 400);
}

export async function onRequestPost({ request, env }) {
  if (!env || !env.ZEZEZE_KV) {
    return jsonResp(request, { ok: false, configured: false, message: 'ZEZEZE_KV 未绑定' }, 503);
  }
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResp(request, { ok: false, message: 'Invalid JSON' }, 400);
  }
  const type = body && body.type;

  if (type === 'auth_check') {
    const auth = checkAdminAuth(request, env, body);
    if (!auth.ok) return jsonResp(request, { ok: false, configured: true, isAdmin: false, message: auth.message }, auth.status);
    return jsonResp(request, { ok: true, configured: true, isAdmin: true });
  }

  if (type === 'delete_note') {
    const auth = checkAdminAuth(request, env, body);
    if (!auth.ok) return jsonResp(request, { ok: false, configured: true, message: auth.message }, auth.status);
    const noteId = String(body.noteId || '').trim();
    const noteIndex = Number.isInteger(body.noteIndex) ? body.noteIndex : -1;
    const raw = await env.ZEZEZE_KV.get('notes:wall');
    const list = raw ? JSON.parse(raw) : [];
    let next;
    if (noteId) {
      next = list.filter((it) => String(it && it.id || '') !== noteId);
    } else if (noteIndex >= 0 && noteIndex < list.length) {
      next = list.filter((_, idx) => idx !== noteIndex);
    } else {
      return jsonResp(request, { ok: false, message: '缺少要删除的便签标识' }, 400);
    }
    const putRes = await safeKvPut(env, 'notes:wall', JSON.stringify(next));
    if (!putRes.ok) {
      return jsonResp(request, { ok: false, configured: true, quotaExceeded: true, message: '今日云端免费写入额度已满，明日可再删除' }, 429);
    }
    return jsonResp(request, { ok: true, configured: true, removed: list.length - next.length, notes: next });
  }

  if (type === 'clear_notes') {
    const auth = checkAdminAuth(request, env, body);
    if (!auth.ok) return jsonResp(request, { ok: false, configured: true, message: auth.message }, auth.status);
    const putRes = await safeKvPut(env, 'notes:wall', JSON.stringify([]));
    if (!putRes.ok) {
      return jsonResp(request, { ok: false, configured: true, quotaExceeded: true, message: '今日云端免费写入额度已满，明日可再清空' }, 429);
    }
    return jsonResp(request, { ok: true, configured: true, notes: [] });
  }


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
      const putRes = await safeKvPut(env, key, JSON.stringify(counts));
      if (!putRes.ok) {
        return jsonResp(request, { ok: false, configured: true, quotaExceeded: true, message: '今日云端免费写入额度已满，明日自动恢复' }, 429);
      }
    }
    return jsonResp(request, { ok: true, configured: true, counts });
  }

  if (type === 'react') {
    const artKey = sanitizeKey(body.artKey);
    const emojiId = sanitizeKey(body.emojiId);
    const delta = Number(body.delta) >= 0 ? 1 : -1;
    if (!artKey || !emojiId) return jsonResp(request, { ok: false, message: 'Missing params' }, 400);
    const key = 'react:' + artKey;
    const raw = await env.ZEZEZE_KV.get(key);
    const counts = raw ? JSON.parse(raw) : {};
    counts[emojiId] = Math.max(0, (Number(counts[emojiId]) || 0) + delta);
    const putRes = await safeKvPut(env, key, JSON.stringify(counts));
    if (!putRes.ok) {
      return jsonResp(request, { ok: false, configured: true, quotaExceeded: true, message: '今日云端免费写入额度已满，明日自动恢复' }, 429);
    }
    return jsonResp(request, { ok: true, configured: true, counts });
  }

  if (type === 'sync') {
    const payload = body.payload;
    if (!payload || typeof payload !== 'object') {
      return jsonResp(request, { ok: false, message: 'Missing payload' }, 400);
    }
    const serialized = JSON.stringify(payload);
    if (serialized.length > 65536) {
      return jsonResp(request, { ok: false, message: '存档过大（超过 64KB）' }, 413);
    }
    const code = genShortCode();
    const putRes = await safeKvPut(env, 'sync:' + code, serialized, { expirationTtl: 2592000 });
    if (!putRes.ok) {
      return jsonResp(request, { ok: false, configured: true, quotaExceeded: true, message: '今日云端免费写入额度已满，请改用下方离线码' }, 429);
    }
    return jsonResp(request, { ok: true, configured: true, code, ttlDays: 30 });
  }

  if (type === 'notes') {
    const author = String(body.author || '夜航旅人').trim().slice(0, 20) || '夜航旅人';
    const text = String(body.text || '').trim().slice(0, 140);
    if (!text) return jsonResp(request, { ok: false, message: '留言不能为空' }, 400);
    const raw = await env.ZEZEZE_KV.get('notes:wall');
    const list = raw ? JSON.parse(raw) : [];
    const isOwner = checkAdminAuth(request, env, body).ok;
    const item = {
      id: Date.now().toString(36),
      author: isOwner && author === '夜航旅人' ? 'zezeze' : author,
      text,
      date: new Date().toISOString().slice(0, 10),
      isAdmin: isOwner ? true : undefined,
    };
    list.unshift(item);
    const trimmed = list.slice(0, 50);
    const putRes = await safeKvPut(env, 'notes:wall', JSON.stringify(trimmed));
    if (!putRes.ok) {
      return jsonResp(request, { ok: false, configured: true, quotaExceeded: true, message: '今日云端免费写入额度已满，便签已暂存本地' }, 429);
    }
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
    const putRes = await safeKvPut(env, key, JSON.stringify(counts));
    if (!putRes.ok) {
      return jsonResp(request, { ok: false, configured: true, quotaExceeded: true, message: '今日云端免费写入额度已满' }, 429);
    }
    return jsonResp(request, { ok: true, configured: true, group, counts });
  }

  if (type === 'gacha') {
    const pulls = Math.min(500, Math.max(0, Number(body.pulls) || 0));
    const sp = Math.min(500, Math.max(0, Number(body.sp) || 0));
    const ssr = Math.min(500, Math.max(0, Number(body.ssr) || 0));
    const l2d = Math.min(500, Math.max(0, Number(body.l2d) || 0));
    const raw = await env.ZEZEZE_KV.get('gacha:global');
    const stats = raw ? JSON.parse(raw) : { pulls: 0, sp: 0, ssr: 0, l2d: 0 };
    stats.pulls += pulls;
    stats.sp += sp;
    stats.ssr += ssr;
    stats.l2d += l2d;
    const putRes = await safeKvPut(env, 'gacha:global', JSON.stringify(stats));
    if (!putRes.ok) {
      return jsonResp(request, { ok: false, configured: true, quotaExceeded: true, stats }, 429);
    }
    return jsonResp(request, { ok: true, configured: true, stats });
  }

  return jsonResp(request, { ok: false, message: 'Unknown type' }, 400);
}
