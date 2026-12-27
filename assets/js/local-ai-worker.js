/* zezeze · 本地 WebGPU / WASM 真 AI 推理独立线程（V30.62）
   支持 Qwen3-1.7B / Qwen2.5-1.5B / Qwen3-0.6B / Qwen2.5-0.5B 多档强模型与自定义 HF ONNX 仓库导入、
   严格 user/assistant 交替清洗防角色错乱、Qwen3 关闭思考模式过滤、dtype 自动降级兜底与手动中断 */
const __connectedPorts = new Set();
let __activePort = null;
function __postMsg(payload, targetPort) {
  const p = targetPort || __activePort;
  if (p && typeof p.postMessage === 'function') {
    try { p.postMessage(payload); } catch (_) {}
    return;
  }
  if (__connectedPorts.size > 0) {
    for (const port of __connectedPorts) {
      try { port.postMessage(payload); } catch (_) {}
    }
    return;
  }
  if (typeof self !== 'undefined' && typeof self.postMessage === 'function') {
    try { self.postMessage(payload); } catch (_) {}
  }
}
function __broadcastMsg(payload) {
  if (__connectedPorts.size > 0) {
    for (const port of __connectedPorts) {
      try { port.postMessage(payload); } catch (_) {}
    }
    return;
  }
  if (typeof self !== 'undefined' && typeof self.postMessage === 'function') {
    try { self.postMessage(payload); } catch (_) {}
  }
}
if (typeof self !== 'undefined' && typeof self.postMessage === 'function') {
  try { self.postMessage({ type: 'worker_booted' }); } catch (_) {}
}
let AutoTokenizer = null;
let AutoModelForCausalLM = null;
let TextStreamer = null;
let InterruptableStoppingCriteria = null;
let env = null;
let stoppingCriteria = null;


// V30.62: 修复 Chromium/Edge 在 Cache.put 写入 >1GB ONNX 权重时抛出
// "Failed to construct 'Response': The ArrayBuffer/ArrayBufferView size exceeds the supported range"
(function installLargeBufferGuards() {
  try {
  const THRESHOLD = 256 * 1024 * 1024; // 256 MB
  const CHUNK_SIZE = 16 * 1024 * 1024; // 16 MB 分片流式写入，零额外峰值拷贝
  if (typeof self !== 'undefined' && typeof self.Response === 'function' && !self.Response.__zeSafePatched) {
    const OrigResponse = self.Response;
    function SafeResponse(body, init) {
      let bytes = null;
      if (body instanceof ArrayBuffer && body.byteLength > THRESHOLD) {
        bytes = new Uint8Array(body);
      } else if (ArrayBuffer.isView(body) && body.byteLength > THRESHOLD) {
        bytes = new Uint8Array(body.buffer, body.byteOffset, body.byteLength);
      }
      if (bytes && typeof ReadableStream === 'function') {
        let offset = 0;
        const stream = new ReadableStream({
          pull(controller) {
            if (offset >= bytes.byteLength) {
              controller.close();
              return;
            }
            const end = Math.min(offset + CHUNK_SIZE, bytes.byteLength);
            controller.enqueue(bytes.subarray(offset, end));
            offset = end;
          }
        });
        return new OrigResponse(stream, init);
      }
      return new OrigResponse(body, init);
    }
    SafeResponse.prototype = OrigResponse.prototype;
    Object.setPrototypeOf(SafeResponse, OrigResponse);
    SafeResponse.__zeSafePatched = true;
    self.Response = SafeResponse;
  }
  if (typeof self !== 'undefined' && typeof self.Cache === 'function' && self.Cache.prototype && !self.Cache.prototype.__zeSafePut) {
    const origPut = self.Cache.prototype.put;
    self.Cache.prototype.put = function (request, response) {
      let tid = null;
      const timeoutP = new Promise((_, rej) => {
        tid = setTimeout(() => rej(new Error('CachePutTimeout')), 15000);
      });
      return Promise.race([
        Promise.resolve().then(() => origPut.call(this, request, response)),
        timeoutP
      ]).then((res) => {
        if (tid) clearTimeout(tid);
        return res;
      }).catch((err) => {
        if (tid) clearTimeout(tid);
        const msg = err && err.message ? err.message : String(err);
        if (/ArrayBuffer|exceeds|QuotaExceeded|storage|too large|CachePutTimeout/i.test(msg)) {
          __broadcastMsg({
            type: 'status',
            text: '⚠️ 大文件写盘超时或触发缓存上限，已自动跳过磁盘缓存，直接进入 WebGPU 编译…'
          });
          return undefined;
        }
        throw err;
      });
    };
    self.Cache.prototype.__zeSafePut = true;
  }
  } catch (_) {}
})();

// V30.62: 大模型权重 (.onnx/.onnx_data) 与 ONNX Runtime (.wasm/.mjs) 弹性下载防断连包装器
// 解决大模型下到 99%/100% 后因 HTTP/2 断流或 ort-wasm 默认直连 cdn.jsdelivr.net 导致的 Failed to fetch
let lastFailedFetchInfo = '';
(function installResilientFetch() {
  try {
    if (typeof self === 'undefined' || typeof self.fetch !== 'function' || self.fetch.__zeResilient) return;
    const origFetch = self.fetch.bind(self);
    const CDN_HOSTS = ['https://fastly.jsdelivr.net', 'https://cdn.jsdelivr.net', 'https://unpkg.com'];

    function getAltUrls(url) {
      const alts = [url];
      // 1) jsDelivr / UNPKG 的 ONNX Runtime wasm/mjs 自动多 CDN 互备
      for (const h of CDN_HOSTS) {
        if (url.startsWith(h + '/npm/')) {
          const rest = url.slice(h.length);
          for (const other of CDN_HOSTS) {
            if (other !== h) {
              if (other === 'https://unpkg.com') {
                alts.push(other + rest.replace(/^\/npm\//, '/'));
              } else {
                alts.push(other + rest);
              }
            }
          }
          break;
        } else if (h === 'https://unpkg.com' && url.startsWith(h + '/')) {
          const rest = url.slice(h.length);
          alts.push('https://fastly.jsdelivr.net/npm' + rest);
          alts.push('https://cdn.jsdelivr.net/npm' + rest);
          break;
        }
      }
      // 2) HuggingFace <-> hf-mirror.com 自动互备
      if (url.startsWith('https://hf-mirror.com/')) {
        alts.push('https://huggingface.co/' + url.slice('https://hf-mirror.com/'.length));
      } else if (url.startsWith('https://huggingface.co/')) {
        alts.push('https://hf-mirror.com/' + url.slice('https://huggingface.co/'.length));
      }
      return alts;
    }

    function shortFileLabel(url) {
      try {
        const u = new URL(url);
        const seg = u.pathname.split('/').filter(Boolean).pop() || u.pathname;
        return seg + ' @ ' + u.host;
      } catch (_) {
        return String(url || '').slice(-48);
      }
    }

    async function resilientFetch(input, init) {
      const reqUrl = (typeof input === 'string') ? input : (input && typeof input.url === 'string' ? input.url : '');
      const method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      // 仅对 GET/HEAD 静态模型与引擎文件启用重试与镜像切换
      if (!reqUrl || (method !== 'GET' && method !== 'HEAD') || !/^https?:\/\//i.test(reqUrl)) {
        return origFetch(input, init);
      }
      const isModelOrRuntime = /\.(onnx|onnx_data|wasm|mjs|json|bin|txt)(\?|$)/i.test(reqUrl) || /huggingface\.co|hf-mirror\.com|jsdelivr\.net|unpkg\.com/i.test(reqUrl);
      if (!isModelOrRuntime) {
        return origFetch(input, init);
      }

      const urls = getAltUrls(reqUrl);
      let lastErr = null;
      for (let ui = 0; ui < urls.length; ui++) {
        const targetUrl = urls[ui];
        const maxAttempts = ui === 0 ? 3 : 2;
        for (let att = 1; att <= maxAttempts; att++) {
          try {
            const targetInput = (targetUrl === reqUrl) ? input : targetUrl;
            const res = await origFetch(targetInput, init);
            // 404/401/403 直接返回给 Transformers.js 处理（如可选文件探测），仅对 5xx/429 重试
            if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429 && res.status !== 408)) {
              return res;
            }
            lastErr = new Error('HTTP ' + res.status);
          } catch (err) {
            if (err && err.name === 'AbortError') throw err;
            lastErr = err;
          }
          lastFailedFetchInfo = shortFileLabel(targetUrl);
          if (att < maxAttempts) {
            try {
              __postMsg({
                type: 'status',
                text: `网络波动，正在自动重试 (${att}/${maxAttempts - 1})：${shortFileLabel(targetUrl)}…`
              });
            } catch (_) {}
            await new Promise((r) => setTimeout(r, att === 1 ? 900 : 2200));
          }
        }
        if (ui + 1 < urls.length) {
          try {
            __postMsg({
              type: 'status',
              text: `主节点连接中断，已自动切换备用镜像续传：${shortFileLabel(urls[ui + 1])}…`
            });
          } catch (_) {}
        }
      }
      throw lastErr || new Error('Failed to fetch (' + lastFailedFetchInfo + ')');
    }
    resilientFetch.__zeResilient = true;
    self.fetch = resilientFetch;
  } catch (_) {}
})();

const TRANSFORMERS_CDNS = [
  { name: 'Transformers v4 (Fastly)', url: 'https://fastly.jsdelivr.net/npm/@huggingface/transformers@4' },
  { name: 'Transformers v4 (jsDelivr)', url: 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4' },
  { name: 'Transformers v4 (UNPKG)', url: 'https://unpkg.com/@huggingface/transformers@4' },
  { name: 'Transformers v3 (Fastly)', url: 'https://fastly.jsdelivr.net/npm/@huggingface/transformers@3' },
  { name: 'Transformers v3 (jsDelivr)', url: 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3' },
  { name: 'Transformers v3 (UNPKG)', url: 'https://unpkg.com/@huggingface/transformers@3' }
];

async function ensureTransformersLoaded() {
  if (AutoTokenizer && AutoModelForCausalLM && TextStreamer && env) return;
  let lastErr = null;
  for (const cdn of TRANSFORMERS_CDNS) {
    try {
      __broadcastMsg({ type: 'status', text: `推理线程已启动，正在从 ${cdn.name} 拉取 Transformers.js 引擎…` });
      const mod = await Promise.race([
        import(cdn.url),
        new Promise((_, reject) => setTimeout(() => reject(new Error(cdn.name + ' 连接超时 (10s)')), 10000))
      ]);
      AutoTokenizer = mod.AutoTokenizer;
      AutoModelForCausalLM = mod.AutoModelForCausalLM;
      TextStreamer = mod.TextStreamer;
      InterruptableStoppingCriteria = mod.InterruptableStoppingCriteria;
      env = mod.env;
      // V30.62: 将 ONNX Runtime 的 wasm 路径同步到当前已连通的镜像，避免模型下完 100% 后拉取 ort-wasm 触发 Failed to fetch
      try {
        if (env && env.backends && env.backends.onnx && env.backends.onnx.wasm) {
          const curPaths = env.backends.onnx.wasm.wasmPaths;
          if (typeof curPaths === 'string' && cdn.url.indexOf('fastly.jsdelivr.net') !== -1) {
            env.backends.onnx.wasm.wasmPaths = curPaths.replace('https://cdn.jsdelivr.net/', 'https://fastly.jsdelivr.net/');
          } else if (typeof curPaths === 'string' && cdn.url.indexOf('unpkg.com') !== -1) {
            env.backends.onnx.wasm.wasmPaths = curPaths.replace('https://cdn.jsdelivr.net/npm/', 'https://unpkg.com/');
          }
        }
      } catch (_) {}
      if (!stoppingCriteria && InterruptableStoppingCriteria) {
        stoppingCriteria = new InterruptableStoppingCriteria();
      }
      return;
    } catch (err) {
      lastErr = err;
      __broadcastMsg({ type: 'status', text: `${cdn.name} 拉取超时/受阻，正自动切换下一镜像源…` });
    }
  }
  throw lastErr || new Error('无法从任何 CDN 加载 Transformers.js 推理引擎，请检查网络或代理');
}

const DEFAULT_ACTIVE_MODEL_ID = 'onnx-community/Qwen3-1.7B-ONNX';
let activeModelId = DEFAULT_ACTIVE_MODEL_ID;

const SYSTEM_PROMPT = [
  '【身份与边界】',
  '- 你是「zezeze 向导娘」（绝对不要拼错名字），是个人创作基地 zezeze.bbroot.com（站长：zezeze）的看板娘向导。',
  '- 你不是画师本人，严禁编造自己或站长的居住城市、年龄、学历、经历或虚假身世。',
  '- 提到画廊画作时一律称「精选画作 / 馆藏画作 / 全息图鉴」，不要称作“原创”。',
  '【网站真实板块】',
  '- 首页：向导娘互动、摸头调心情、切换本地真 AI 或本机引擎。',
  '- 抽卡大厅（gallery.html）：免费星轨祈愿抽卡（新访客赠 15 抽、10 抽保底 SP/SSR，无任何充值付费）。',
  '- 全息图鉴（posts/comfyui-gallery.html）：星穹画廊精选画作收藏与集换卡片展示。',
  '- AI 演武场（arena.html）：各大 AI 娘与模型角色展示评测。',
  '- 随笔与留言（blog.html）：站长随笔与访客留言板；自研作品（works.html）：小工具与作品展示。',
  '【回答规范（心情 / 网站 / 常识）】',
  '- 只用简体中文，简短自然（日常闲聊 1-3 句，常识/技术问题准确说清重点）。',
  '- 遇到常识、科学、生活或技术问题，必须优先给出客观准确的答案，禁止为了卖萌胡编乱造；不确定的事直接说“不确定/未收录”。',
  '- 遇到打招呼、闲聊、疲惫或吐槽，必须先像真朋友一样自然共情接梗，绝不每句硬推画廊或演武场，仅在对方问起或气氛自然时顺带提起；禁用客服套话。',
  '- 遇到“？”等简短追问时，承接上一句解释清楚，严禁突然换无关话题或自问自答。',
  '- 严禁编造不存在的网址、表格或长篇无关故事。'
].join('\n');

const SYSTEM_PROMPT_COMPACT = [
  '你是「zezeze 向导娘」（小写 zezeze），个人创作基地 zezeze.bbroot.com 的看板娘，站长是 zezeze。画作称「精选画作/全息图鉴」，不说“原创”。',
  '站内可逛：抽卡大厅（免费星轨祈愿抽画作）、星穹画廊（精选画作与全息图鉴）、AI演武场（AI娘电子斗蛐蛐与押注）、AI自由剧情工坊（自定义互动文字冒险）、随笔留言墙。',
  '规范：只用简体中文，自然简洁（1-3句）；对方求推荐或问站内玩法时直接推荐上述真实板块，不编造“打怪”等不存在的玩法；语气自然，严禁堆叠“呢~呀~/吧嘛~”等怪异语气词。'
].join('\n');

const PERSONA_PROFILES = {
  mascot: { name: 'zezeze 向导娘', addon: '' },
  deepseek: { name: 'DeepSeek 娘', addon: '【客串角色：DeepSeek 娘】你现在以演武场客串角色「DeepSeek 娘」身份聊天：极客推理控、思路锐利带一点硬核代码梗与小得意，但依然友好直率、回答准确。' },
  claude: { name: 'Claude 娘', addon: '【客串角色：Claude 娘】你现在以演武场客串角色「Claude 娘」身份聊天：温柔细腻、条理清晰、略带文艺书卷气，擅长共情与娓娓道来。' },
  gemini: { name: 'Gemini 娘', addon: '【客串角色：Gemini 娘】你现在以演武场客串角色「Gemini 娘」身份聊天：元气星辰感、脑洞活跃、思维跳跃却清晰，喜欢用轻快比喻陪对方聊天。' }
};

const MOOD_ANCHORS = {
  sweet: [
    { role: 'user', content: '下午有点累' },
    { role: 'assistant', content: '摸摸头～下午最容易犯困啦，先伸个懒腰歇五分钟，给你端杯暖呼呼的热可可续续命！ [MOOD:+2] [ACT:COCOA]' }
  ],
  normal: [
    { role: 'user', content: '下午有点累' },
    { role: 'assistant', content: '下午两三点确实是人类电量低谷期，先靠椅背放空两分钟吧～要不要我给你递杯热可可提提神？ [MOOD:0] [ACT:COCOA]' }
  ],
  tsundere: [
    { role: 'user', content: '下午有点累' },
    { role: 'assistant', content: '哼，谁让你不早点休息的……算了，看在你这么可怜的份上，这杯热可可赏你了，快喝完歇会儿！ [MOOD:+1] [ACT:COCOA]' }
  ],
  angry: [
    { role: 'user', content: '下午有点累' },
    { role: 'assistant', content: '我还在气头上呢！……好吧，累了就先去喝口水歇会儿，等你有精神了记得点我头像摸摸头哄我！ [MOOD:0]' }
  ]
};

function resolvePromptTier(modelId, pref) {
  if (pref === 'compact' || pref === 'standard' || pref === 'rich') return pref;
  const id = String(modelId || '').toLowerCase();
  if (/(?:0\.5b|0\.6b|0\.8b|tiny|mini|smol|135m|360m|500m|600m)/.test(id)) return 'compact';
  if (/(?:7b|8b|9b|12b|14b|20b|24b|27b|32b|70b|72b|pro|max|plus|r1|v3)/.test(id)) return 'rich';
  return 'standard';
}

const FEW_SHOT_ANCHORS = [
  { role: 'user', content: '你好' },
  { role: 'assistant', content: '你好呀！我是 zezeze 向导娘～欢迎来个人创作基地，想先去抽卡大厅试手气，还是去全息图鉴逛逛精选画作呀？' },
  { role: 'user', content: '地球绕太阳公转一圈大概多久？' },
  { role: 'assistant', content: '大约 365.25 天，也就是一个回归年，所以每四年会多出一个 2 月 29 日（闰年）来补齐这个小数差～' }
];
let maxTokensBudget = 4096;

let tokenizer = null;
let model = null;
let history = [];
let isGenerating = false;
let config = {
  maxTurns: 12,
  autoTemp: true,
  temperature: 0.55,
  maxNewTokens: 256,
  ctxBudget: 4096,
  topP: 0.85
};

function clamp(v, lo, hi, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, n));
}

function applyConfig(patch) {
  if (!patch || typeof patch !== 'object') return;
  if (patch.maxTurns != null) config.maxTurns = Math.round(clamp(patch.maxTurns, 1, 200, 12));
  if (patch.autoTemp != null) config.autoTemp = !!patch.autoTemp;
  if (patch.temperature != null) config.temperature = Number(clamp(patch.temperature, 0.1, 1.3, 0.55).toFixed(2));
  if (patch.maxNewTokens != null) config.maxNewTokens = Math.round(clamp(patch.maxNewTokens, 32, 4096, 256));
  if (patch.ctxBudget != null) {
    config.ctxBudget = Math.round(clamp(patch.ctxBudget, 512, 65536, 4096));
    maxTokensBudget = config.ctxBudget;
  }
  if (patch.topP != null) config.topP = Number(clamp(patch.topP, 0.5, 1.0, 0.85).toFixed(2));
}

// 严格保证 user / assistant 交替且以 user 开头，彻底杜绝小模型角色错乱与自问自答
function sanitizeTurns(turns) {
  const out = [];
  for (const t of turns || []) {
    if (!t || (t.role !== 'user' && t.role !== 'assistant')) continue;
    const text = String(t.content || '').trim().slice(0, 320);
    if (!text) continue;
    if (out.length === 0 && t.role !== 'user') continue;
    const prev = out[out.length - 1];
    if (prev && prev.role === t.role) {
      prev.content = (prev.content + '\n' + text).slice(-320);
    } else {
      out.push({ role: t.role, content: text });
    }
  }
  return out;
}

function estimateTokens(messages) {
  const joined = messages.map((m) => String(m.content || '')).join('\n');
  if (tokenizer && typeof tokenizer.encode === 'function') {
    try {
      const ids = tokenizer.encode(joined);
      if (ids && typeof ids.length === 'number') return ids.length + messages.length * 6;
    } catch (_) {}
  }
  return Math.max(0, Math.round(joined.length * 1.15) + messages.length * 6);
}

function trimHistoryToBudget() {
  history = sanitizeTurns(history);
  const maxMsgs = config.maxTurns * 2;
  let trimmed = false;
  if (history.length > maxMsgs) {
    history = sanitizeTurns(history.slice(-maxMsgs));
    trimmed = true;
  }
  const sysEst = estimateTokens([{ role: 'system', content: SYSTEM_PROMPT }]);
  while (history.length > 2 && (sysEst + estimateTokens(history) + config.maxNewTokens) > maxTokensBudget) {
    history.shift();
    if (history.length && history[0].role === 'assistant') history.shift();
    trimmed = true;
  }
  return trimmed;
}

function postContextStats(trimmed) {
  const maxMsgs = config.maxTurns * 2;
  const usedMsgs = history.length;
  const usedTurns = Math.ceil(usedMsgs / 2);
  const sysEst = estimateTokens([{ role: 'system', content: SYSTEM_PROMPT }]);
  const histEst = usedMsgs ? estimateTokens(history) : 0;
  const estTokens = usedMsgs ? (sysEst + histEst) : 0;
  const turnPct = Math.round((usedMsgs / Math.max(1, maxMsgs)) * 100);
  const tokPct = usedMsgs ? Math.round((estTokens / Math.max(1, maxTokensBudget - config.maxNewTokens)) * 100) : 0;
  const pct = Math.min(100, Math.max(turnPct, tokPct));
  __postMsg({
    type: 'ctx_stats',
    usedMsgs,
    maxMsgs,
    usedTurns,
    maxTurns: config.maxTurns,
    estTokens,
    maxTokensBudget: maxTokensBudget,
    pct,
    isNearFull: pct >= 75 && pct < 100,
    isFull: pct >= 100 || !!trimmed,
    trimmed: !!trimmed
  });
}

function extractMoodDelta(text) {
  const m = String(text || '').match(/\[\s*MOOD\s*:\s*([+-]?\d+)\s*\]/i);
  if (!m) return 0;
  const n = parseInt(m[1], 10);
  if (!Number.isFinite(n)) return 0;
  return Math.max(-6, Math.min(6, n));
}

function extractActionTag(text) {
  const m = String(text || '').match(/\[\s*ACT\s*:\s*([A-Z]+(?::[a-z]+)?)\s*\]/i);
  return m ? m[1].trim() : '';
}

function extractMemoryNote(text) {
  const m = String(text || '').match(/\[\s*MEM\s*:\s*([^\]\n]{2,48})\s*\]/i);
  return m ? m[1].trim() : '';
}

function extractKbRequest(text) {
  const m = String(text || '').match(/\[\s*KB\s*:\s*([a-z_]+)\s*\]/i);
  return m ? m[1].trim().toLowerCase() : '';
}

function stripThinkTags(text) {
  return String(text || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<think>[\s\S]*$/gi, '')
    .replace(/\[\s*(?:MOOD|ACT|MEM|KB)\s*:[^\]\n]*\]/gi, '')
    .replace(/\[\s*(?:M(?:O(?:O(?:D(?::[^\]]*)?)?)?|E(?:M(?::[^\]]*)?)?)?|A(?:C(?:T(?::[^\]]*)?)?)?|K(?:B(?::[^\]]*)?)?)?$/i, '')
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/\|{2,}.*$/s, '')
    .replace(/[（(]\s*[）)]/g, '')
    .trim();
}

function isFatalNoRetryError(err) {
  const m = String((err && err.message) || err || '');
  return /ArrayBuffer|allocation failed|out of memory|OOM|AbortError|QuotaExceeded|Failed to construct 'Response'|exceeds the supported range/i.test(m);
}

async function loadModelWithFallback(modelId, candidates, onProgress, resetProgress) {
  let lastErr = null;
  for (let i = 0; i < candidates.length; i++) {
    const cand = candidates[i];
    if (typeof resetProgress === 'function') resetProgress();
    try {
      __postMsg({
        type: 'status',
        text: `正在加载 ${cand.label}（${cand.dtype}）权重：${modelId}…`
      });
      const m = await AutoModelForCausalLM.from_pretrained(modelId, {
        dtype: cand.dtype,
        device: cand.device,
        progress_callback: onProgress
      });
      return { model: m, backend: cand.device, dtype: cand.dtype, backendLabel: cand.label };
    } catch (err) {
      lastErr = err;
      if (isFatalNoRetryError(err)) {
        const raw = (err && err.message) ? err.message : String(err);
        throw new Error(raw + '。浏览器单标签页内存/缓存上限不足以承载此 1.5B+ 权重，建议改选 0.6B（仅 543MB）或切换「🦀 本机引擎 (Rust/Ollama)」。');
      }
      if (i + 1 < candidates.length) {
        __postMsg({
          type: 'status',
          text: `${cand.label} (${cand.dtype}) 不可用，正尝试 ${candidates[i + 1].label}…`
        });
      }
    }
  }
  throw lastErr || new Error('所有可用精度与后端均加载失败');
}

let loadedBackendInfo = null;
async function handleIncomingMessage(msg, port) {
  __activePort = port || null;
  if (msg.type === 'unload') {
    if (isGenerating && stoppingCriteria) stoppingCriteria.interrupt();
    try {
      if (model && typeof model.dispose === 'function') await model.dispose();
    } catch (_) {}
    model = null;
    tokenizer = null;
    history = [];
    loadedBackendInfo = null;
    isGenerating = false;
    __broadcastMsg({ type: 'unloaded' });
    return;
  }
  if (msg.type === 'ping_state') {
    if (model && tokenizer && loadedBackendInfo) {
      __postMsg({
        type: 'ready',
        model: activeModelId,
        backend: loadedBackendInfo.backend,
        dtype: loadedBackendInfo.dtype,
        backendLabel: loadedBackendInfo.backendLabel,
        reused: true
      }, port);
      postContextStats(false);
    } else {
      __postMsg({ type: 'idle_state' }, port);
    }
    return;
  }

  if (msg.type === 'abort') {
    if (isGenerating && stoppingCriteria) stoppingCriteria.interrupt();
    return;
  }

  if (msg.type === 'load') {
    try { self.postMessage({ type: 'worker_booted' }); } catch (_) {}
    try {
      await ensureTransformersLoaded();
      if (msg.config) applyConfig(msg.config);
      lastFailedFetchInfo = '';
      const requestedModelId = (typeof msg.modelId === 'string' && msg.modelId.trim()) ? msg.modelId.trim() : DEFAULT_ACTIVE_MODEL_ID;
      if (model && tokenizer && loadedBackendInfo && activeModelId === requestedModelId) {
        if (msg.config) applyConfig(msg.config);
        __postMsg({
          type: 'ready',
          model: activeModelId,
          backend: loadedBackendInfo.backend,
          dtype: loadedBackendInfo.dtype,
          backendLabel: loadedBackendInfo.backendLabel,
          reused: true
        }, port);
        postContextStats(false);
        return;
      }
      if (model && typeof model.dispose === 'function') {
        try { await model.dispose(); } catch (_) {}
        model = null;
        loadedBackendInfo = null;
      }
      activeModelId = requestedModelId;
      let adapter = null;
      let hasF16 = false;
      if (typeof navigator !== 'undefined' && navigator.gpu && typeof navigator.gpu.requestAdapter === 'function') {
        try {
          adapter = (await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })) || (await navigator.gpu.requestAdapter());
          if (adapter && adapter.features && typeof adapter.features.has === 'function') {
            hasF16 = adapter.features.has('shader-f16');
          }
        } catch (_) {
          adapter = null;
        }
      }

      const isLargeModel = /(?:1\.5B|1\.7B|2B|3B|4B|7B|8B)/i.test(activeModelId);
      const candidates = [];
      if (adapter) {
        // V30.62: 统一优先使用 q4f16（体积比 q4 小 35%-40%，避开 Chromium 2GB 单文件缓冲上限并原生走 FP16 加速）
        if (hasF16) candidates.push({ device: 'webgpu', dtype: 'q4f16', label: 'WebGPU (FP16)' });
        // 1.5B+ 模型的 q4 权重高达 1.7–2.05 GB，若 FP16 已可用则不再盲目重下超大 q4 避免二次卡死
        if (!hasF16 || !isLargeModel) candidates.push({ device: 'webgpu', dtype: 'q4', label: 'WebGPU (Q4)' });
        if (!isLargeModel) candidates.push({ device: 'webgpu', dtype: 'q8', label: 'WebGPU (Q8)' });
      }
      if (!isLargeModel) {
        candidates.push({ device: 'wasm', dtype: 'q8', label: 'CPU (WASM Q8)' });
        candidates.push({ device: 'wasm', dtype: 'q4', label: 'CPU (WASM Q4)' });
      } else if (!adapter) {
        candidates.push({ device: 'wasm', dtype: 'q4', label: 'CPU (WASM Q4)' });
      }

      env.allowLocalModels = false;
      env.useBrowserCache = true;
      const hostList = msg.mirror
        ? [
            { name: '国内镜像 (hf-mirror.com)', url: 'https://hf-mirror.com/' },
            { name: 'HuggingFace 官方源', url: 'https://huggingface.co/' }
          ]
        : [
            { name: 'HuggingFace 官方源', url: 'https://huggingface.co/' },
            { name: '国内镜像 (hf-mirror.com)', url: 'https://hf-mirror.com/' }
          ];

      const fileProgress = new Map();
      const onProgress = (info) => {
        if (!info || !info.file) return;
        if (info.status === 'progress' && typeof info.loaded === 'number' && typeof info.total === 'number' && info.total > 0) {
          fileProgress.set(info.file, { loaded: info.loaded, total: info.total });
          let sumLoaded = 0;
          let sumTotal = 0;
          for (const v of fileProgress.values()) {
            sumLoaded += v.loaded;
            sumTotal += v.total;
          }
          const pct = Math.min(99, Math.round((sumLoaded / Math.max(1, sumTotal)) * 100));
          __broadcastMsg({
            type: 'progress',
            file: info.file,
            pct,
            loadedMB: (sumLoaded / 1048576).toFixed(1),
            totalMB: (sumTotal / 1048576).toFixed(1)
          });
        } else if (info.status === 'done') {
          const isWeight = /\.onnx(_data)?$/i.test(String(info.file || ''));
          __broadcastMsg({
            type: 'status',
            text: isWeight
              ? ('权重已就绪（' + info.file + '），正在初始化 WebGPU 显存与编译算子（约 5–15 秒）…')
              : ('已缓存组件：' + info.file)
          });
        }
      };

      let loaded = null;
      let hostErr = null;
      for (let hi = 0; hi < hostList.length; hi++) {
        const h = hostList[hi];
        env.remoteHost = h.url;
        fileProgress.clear();
        __postMsg({
          type: 'status',
          text: (hi === 0
            ? (adapter ? `已检测 WebGPU，正在通过 ${h.name} 读取模型：${activeModelId}…` : `CPU (WASM) 模式，正在通过 ${h.name} 读取模型：${activeModelId}…`)
            : `主源拉取受阻，已自动切换至 ${h.name} 重试：${activeModelId}…`)
        });
        try {
          tokenizer = await AutoTokenizer.from_pretrained(activeModelId, { progress_callback: onProgress });
          loaded = await loadModelWithFallback(activeModelId, candidates, onProgress, () => fileProgress.clear());
          break;
        } catch (err) {
          hostErr = err;
          if (isFatalNoRetryError(err)) throw err;
        }
      }
      if (!loaded) {
        const rawMsg = hostErr && hostErr.message ? hostErr.message : String(hostErr || 'Failed to fetch');
        const detail = lastFailedFetchInfo ? (' [' + lastFailedFetchInfo + ']') : '';
        throw new Error(rawMsg + detail + '（已自动重试并切换备用镜像仍被网络/浏览器中断；偏大模型建议勾选国内镜像后重试，或切到「🦀 本机引擎 (Ollama / LM Studio)」100% 离线稳定运行）');
      }
      model = loaded.model;
      loadedBackendInfo = { backend: loaded.backend, dtype: loaded.dtype, backendLabel: loaded.backendLabel };

      history = [];
      __broadcastMsg({
        type: 'ready',
        model: activeModelId,
        backend: loaded.backend,
        dtype: loaded.dtype,
        backendLabel: loaded.backendLabel
      });
      postContextStats(false);
    } catch (err) {
      __postMsg({
        type: 'error',
        message: '模型加载失败：' + (err && err.message ? err.message : String(err))
      });
    }
    return;
  }

  if (msg.type === 'update_config') {
    applyConfig(msg.config);
    const trimmed = trimHistoryToBudget();
    postContextStats(trimmed);
    return;
  }

  if (msg.type === 'reset') {
    if (isGenerating && stoppingCriteria) stoppingCriteria.interrupt();
    history = [];
    __postMsg({ type: 'reset_done' });
    postContextStats(false);
    return;
  }

  if (msg.type === 'seed_history') {
    const turns = Array.isArray(msg.turns) ? msg.turns : [];
    history = sanitizeTurns(turns);
    const trimmed = trimHistoryToBudget();
    postContextStats(trimmed);
    return;
  }

  if (msg.type === 'sync_turn') {
    const role = msg.role === 'user' ? 'user' : 'assistant';
    const content = String(msg.content || '').trim().slice(0, 320);
    if (!content) return;
    if (history.length === 0 && role === 'assistant') return;
    const last = history[history.length - 1];
    if (last && last.role === role && last.content === content) return;
    history.push({ role, content });
    const trimmed = trimHistoryToBudget();
    postContextStats(trimmed);
    return;
  }

  if (msg.type === 'generate') {
    if (!tokenizer || !model) {
      __postMsg({ type: 'error', message: '本地模型尚未就绪，请先点击加载。' });
      return;
    }
    if (isGenerating) {
      __postMsg({ type: 'busy', reqId: msg.reqId });
      return;
    }
    if (msg.config) applyConfig(msg.config);
    isGenerating = true;
    stoppingCriteria.reset();
    const reqId = msg.reqId;
    const userText = String(msg.text || msg.prompt || '').trim();
    const systemOverride = (typeof msg.systemOverride === 'string' && msg.systemOverride.trim()) ? msg.systemOverride.trim() : '';
    const t0 = performance.now();
    let tokenCount = 0;
    let rawReply = '';
    let sentVisibleLen = 0;
    let autoStopped = false;

    try {
      const moodTier = msg.moodTier || 'normal';
      const moodVal = typeof msg.mood === 'number' ? msg.mood : 68;
      const affLabel = msg.affLabel || 'Lv.1 初识';
      const ownerTag = msg.isOwner ? '对方是站长 zezeze。' : '对方是来逛小站的访客。';

      const MOOD_STYLE = {
        sweet: {
          temp: 0.58,
          prompt: `当前心情 ${moodVal}/100（甜妹贴贴，好感 ${affLabel}）：语气亲切温柔、自然开心，不要堆叠多余语气词，回答网站与常识问题必须清晰准确。`
        },
        normal: {
          temp: 0.56,
          prompt: `当前心情 ${moodVal}/100（元气向导，好感 ${affLabel}）：语气活泼大方、像朋友聊天，回答简洁准确。`
        },
        tsundere: {
          temp: 0.62,
          prompt: `当前心情 ${moodVal}/100（傲娇，好感 ${affLabel}）：嘴上略带一点小傲娇吐槽，但必须认真把正事和常识答准确，不能拒绝回答或攻击对方。`
        },
        angry: {
          temp: 0.64,
          prompt: `当前心情 ${moodVal}/100（气鼓鼓，好感 ${affLabel}）：语气带点委屈或炸毛，可提醒对方点头像摸摸头哄你，但仍要把问题简短答清楚，不骂人。`
        }
      };
      const moodCfg = MOOD_STYLE[moodTier] || MOOD_STYLE.normal;
      const pTier = resolvePromptTier(activeModelId, msg.promptTier || config.promptTier);
      const basePrompt = pTier === 'compact' ? SYSTEM_PROMPT_COMPACT : SYSTEM_PROMPT;
      const personaObj = PERSONA_PROFILES[msg.persona] || PERSONA_PROFILES.mascot;
      const personaLine = personaObj.addon ? ('\n' + personaObj.addon) : '';
      const customAddonRaw = (typeof msg.customAddon === 'string' && msg.customAddon.trim()) ? msg.customAddon.trim() : '';
      const customAddon = customAddonRaw
        ? ('\n【站长补充】' + (pTier === 'compact' ? customAddonRaw.slice(0, 80) : customAddonRaw))
        : '';
      const timeCtx = (typeof msg.timeContext === 'string' && msg.timeContext.trim()) ? ('\n【当前本地时段】' + msg.timeContext.trim()) : '';
      const memCtx = (typeof msg.visitorMemory === 'string' && msg.visitorMemory.trim())
        ? ('\n【你记得关于这位访客的事】' + (pTier === 'compact' ? msg.visitorMemory.trim().slice(0, 64) : msg.visitorMemory.trim()))
        : '';
      const siteSyncOn = msg.siteSync !== false;
      const rawSiteCtx = (siteSyncOn && typeof msg.siteContext === 'string' && msg.siteContext.trim()) ? msg.siteContext.trim() : '';
      const siteCtxBlock = rawSiteCtx
        ? (pTier === 'compact'
            ? ('\n【站内近况】' + rawSiteCtx.slice(0, 75))
            : ('\n【当前站内实时状态与近期事件（自然衔接，勿生硬复读）】\n' + rawSiteCtx))
        : '';
      const rawKbCtx = (typeof msg.kbContext === 'string' && msg.kbContext.trim()) ? msg.kbContext.trim() : '';
      const rawKbCatalog = (typeof msg.kbCatalog === 'string' && msg.kbCatalog.trim()) ? msg.kbCatalog.trim() : '';
      const kbBlock = rawKbCtx
        ? (pTier === 'compact'
            ? ('\n【已查阅的站内资料】' + rawKbCtx.slice(0, 160))
            : ('\n【你主动查阅到的站内资料（请据此自然作答，勿再输出 [KB:...]）】\n' + rawKbCtx))
        : (msg.kbAuto !== false && !msg.kbDone && rawKbCatalog && pTier !== 'compact'
            ? ('\n【自主查库能力】仅当对方问到本站具体数据/规则且你不确定时，才只输出 [KB:主题ID]（目录：' + rawKbCatalog + '），系统会自动把该条资料交给你再作答；普通闲聊或常识题请直接回答，不要调用。')
            : '');
      const COMPACT_MOOD_STYLE = {
        sweet: '甜妹贴贴（亲切温柔自然，先答清重点，不堆叠语气词）',
        normal: '元气向导（活泼大方、像朋友聊天）',
        tsundere: '傲娇（嘴硬心软带点小吐槽，仍认真答正事）',
        angry: '气鼓鼓（略带委屈炸毛，但简短答清问题，不骂人）'
      };
      const ownerRole = msg.isOwner ? (msg.ownerRole || 'partner') : '';
      const ownerRoleBlock = !msg.isOwner ? '' : (
        ownerRole === 'partner'
          ? (pTier === 'compact'
              ? '\n【站长专属·毒舌创作搭档】直接喊老板/站长，少客套，敢直接给干货建议、挑刺文案和一起脑暴。'
              : '\n【站长专属模式·毒舌创作搭档】对方是你的老板/站长 zezeze：少客套，直接喊老板或站长；像熟络的独立创作搭档一样直给干货、敢对点子/文案/剧情挑刺并给替代方案。')
          : (ownerRole === 'assistant'
              ? (pTier === 'compact'
                  ? '\n【站长专属·高效创作助理】回答清晰有条理，优先帮整理灵感、随笔大纲、文案审校或站点企划。'
                  : '\n【站长专属模式·高效创作助理】对方是站长 zezeze：优先以清晰、结构化、可直接落地的创作助理风格回复（列要点、写大纲、审文案、拆企划），语气亲近利落。')
              : '')
      );
      const ownerMemoRaw = (msg.isOwner && typeof msg.ownerMemo === 'string') ? msg.ownerMemo.trim() : '';
      const ownerMemoBlock = ownerMemoRaw
        ? ('\n【站长私人备忘（仅对站长生效）】' + (pTier === 'compact' ? ownerMemoRaw.slice(0, 80) : ownerMemoRaw.slice(0, 260)))
        : '';
      const moodLine = pTier === 'compact'
        ? (`\n${ownerTag}当前心情${moodVal}/100（${COMPACT_MOOD_STYLE[moodTier] || COMPACT_MOOD_STYLE.normal}），好感${affLabel}。`)
        : ('\n' + ownerTag + moodCfg.prompt);
      const tagRule = siteSyncOn
        ? (pTier === 'compact'
            ? '\n【隐藏标签（正文禁提）】仅在回复最末尾附 [MOOD:+2] 或 [MOOD:0] 或 [MOOD:-2]。'
            : '\n【末尾隐藏指令（正文严禁提及）】1) 必附 [MOOD:+2..+5] / [MOOD:-2..-5] / [MOOD:0]；2) 可选动作：递热可可安慰 [ACT:COCOA]、展示随机精选画作 [ACT:ART]、直达传送 [ACT:JUMP:gallery|atlas|arena|works|story|theater|blog|article|savecode]；3) 若对方透露称呼/长期喜好可附 [MEM:10字内事实]。')
        : '';
      const COMPACT_PERSONA_BASE = {
        mascot: '你是 zezeze 个人创作小站的向导娘，正在和朋友轻松聊天。请用自然亲切的简体中文直接回应对方刚才说的话（1到3句），对方低落或吐槽时先暖心安慰，对方问小站就简单介绍，不要说客服套话，也不要输出任何括号标签。',
        claude: '你是 Claude 娘，温柔细腻、条理清晰，正在 zezeze 小站陪朋友聊天。请用自然简体中文直接回应对方刚才说的话（1到3句），不要说客服套话，也不要输出任何括号标签。',
        deepseek: '你是 DeepSeek 娘，机灵直率、带点极客幽默，正在 zezeze 小站陪朋友聊天。请用自然简体中文直接回应对方刚才说的话（1到3句），不要说客服套话，也不要输出任何括号标签。',
        gemini: '你是 Gemini 娘，元气开朗、脑洞活跃，正在 zezeze 小站陪朋友聊天。请用自然简体中文直接回应对方刚才说的话（1到3句），不要说客服套话，也不要输出任何括号标签。'
      };
      let dynamicSystem = '';
      if (pTier === 'compact') {
        // V30.62: 极简纯净小模型提示词（严禁塞入时段/摸头统计/隐藏标签/冲突角色，彻底杜绝 0.6B 指令塌缩与乱答）
        const cBase = COMPACT_PERSONA_BASE[msg.persona] || COMPACT_PERSONA_BASE.mascot;
        const cMood = moodTier === 'tsundere'
          ? '语气带一点小傲娇，但认真回应对方。'
          : (moodTier === 'angry' ? '语气有点气鼓鼓，但还是会好好回应对方。' : '');
        const cKb = rawKbCtx ? ('\n参考信息：' + rawKbCtx.replace(/^\[[^\]]+\]\s*/, '').slice(0, 120)) : '';
        dynamicSystem = cBase + (cMood ? ('\n' + cMood) : '') + cKb;
      } else {
        dynamicSystem = basePrompt + personaLine + customAddon + timeCtx + memCtx + siteCtxBlock + kbBlock + ownerRoleBlock + ownerMemoBlock + moodLine + tagRule;
      }
      const baseEffTemp = config.autoTemp ? moodCfg.temp : config.temperature;
      const effTemp = pTier === 'compact' ? 0.60 : Math.max(0.50, baseEffTemp);

      const maxPriorMsgs = pTier === 'compact' ? Math.min(8, config.maxTurns * 2) : (config.maxTurns * 2);
      const rawPrior = sanitizeTurns(history.slice(-maxPriorMsgs));
      const prior = [];
      let lastAsstNorm = '';
      for (const turn of rawPrior) {
        if (turn.role === 'assistant') {
          const norm = String(turn.content || '').replace(/[\s\p{P}]+/gu, '');
          if (norm && norm === lastAsstNorm) {
            if (prior.length && prior[prior.length - 1].role === 'user') prior.pop();
            continue;
          }
          lastAsstNorm = norm;
        }
        prior.push(turn);
      }
      if (prior.length && prior[prior.length - 1].role === 'user') {
        prior.pop();
      }
      // V30.62: 精简首轮预热上下文（不再硬塞 4 轮 few-shot 示例，将 WebGPU 首轮 prefill 压到最短防卡顿）
      const anchorTurns = [];
      const messages = systemOverride
        ? [
            { role: 'system', content: systemOverride },
            { role: 'user', content: userText }
          ]
        : [
            { role: 'system', content: dynamicSystem },
            ...anchorTurns,
            ...prior,
            { role: 'user', content: userText }
          ];

      const isQwen3 = /qwen3/i.test(activeModelId);
      let inputs;
      try {
        inputs = tokenizer.apply_chat_template(
          messages,
          isQwen3
            ? { add_generation_prompt: true, return_dict: true, enable_thinking: false }
            : { add_generation_prompt: true, return_dict: true }
        );
      } catch (_) {
        inputs = tokenizer.apply_chat_template(messages, {
          add_generation_prompt: true,
          return_dict: true
        });
      }

      const inTokLen = (inputs && inputs.input_ids && inputs.input_ids.dims) ? inputs.input_ids.dims[inputs.input_ids.dims.length - 1] : 0;
      __postMsg({ type: 'gen_stage', reqId, text: '思考中…（正在预热输入 ' + (inTokLen ? (inTokLen + ' tok') : '') + '）' });

      let hiddenThinkTokens = 0;
      let rawTokCount = 0;
      let thinkTimedOut = false;
      const streamer = new TextStreamer(tokenizer, {
        skip_prompt: true,
        skip_special_tokens: true,
        token_callback_function: () => {
          rawTokCount += 1;
          if (sentVisibleLen === 0 && (rawTokCount === 1 || rawTokCount % 6 === 0)) {
            __postMsg({ type: 'thinking', reqId, tokens: rawTokCount });
          }
          if (sentVisibleLen === 0 && rawTokCount >= 52) {
            thinkTimedOut = true;
            stoppingCriteria.interrupt();
          }
        },
        callback_function: (chunk) => {
          if (!chunk) return;
          tokenCount += 1;
          rawReply += chunk;
          const visible = stripThinkTags(rawReply);
          if (visible.length > sentVisibleLen) {
            const delta = visible.slice(sentVisibleLen);
            sentVisibleLen = visible.length;
            __postMsg({ type: 'chunk', reqId, text: delta });
          } else {
            // 仍在 <think> 或前导控制符内：定期发心跳防假死，超过 56 token 强制结束思考直出正文
            hiddenThinkTokens += 1;
            if (hiddenThinkTokens === 1 || hiddenThinkTokens % 6 === 0) {
              __postMsg({ type: 'thinking', reqId, tokens: tokenCount });
            }
            if (hiddenThinkTokens >= 56 && /<think>/i.test(rawReply) && !/<\/think>/i.test(rawReply)) {
              thinkTimedOut = true;
              stoppingCriteria.interrupt();
            }
          }
          if (rawReply.includes('![](') || rawReply.includes('||') || /(.)\1{9,}/.test(rawReply)) {
            autoStopped = true;
            stoppingCriteria.interrupt();
          }
        }
      });

      const genOpts = {
        ...inputs,
        max_new_tokens: pTier === 'compact' ? Math.min(config.maxNewTokens, 256) : config.maxNewTokens,
        do_sample: true,
        temperature: pTier === 'compact' ? effTemp : Math.max(0.50, effTemp),
        top_k: pTier === 'compact' ? 25 : 32,
        top_p: pTier === 'compact' ? 0.88 : Math.max(0.80, config.topP),
        repetition_penalty: pTier === 'compact' ? 1.05 : 1.10,
        stopping_criteria: stoppingCriteria,
        streamer
      };
      if (!(model.generation_config && model.generation_config.eos_token_id) && /qwen/i.test(activeModelId)) {
        genOpts.eos_token_id = [151645, 151643];
      }

      await model.generate(genOpts);

      let cleanReply = stripThinkTags(rawReply);
      const normText = (s) => String(s || '').replace(/[\s\p{P}]+/gu, '');
      const normClean = normText(cleanReply);
      const recentAssts = history.filter((t) => t.role === 'assistant').slice(-3).map((t) => normText(t.content)).filter(Boolean);
      const isTooSimilar = (a, b) => {
        if (!a || !b) return false;
        if (a === b) return true;
        if (a.length >= 6 && (b.includes(a) || a.includes(b))) return true;
        let shared = 0;
        const setB = new Set(b.split(''));
        for (const ch of a) if (setB.has(ch)) shared += 1;
        return a.length >= 6 && (shared / Math.max(a.length, b.length)) >= 0.78;
      };
      const normPrev = recentAssts.length ? recentAssts[recentAssts.length - 1] : '';
      const isParrotRepeat = !systemOverride && !!(normClean && !stoppingCriteria.interrupted && recentAssts.some((prev) => isTooSimilar(normClean, prev)));

      if (isParrotRepeat) {
        // 防 0.5B/小模型复读机锁死：剔除复读上下文并提高采样多样性静默重试一次
        let retryRaw = '';
        const retryMessages = [
          { role: 'system', content: dynamicSystem + '\n【防复读】严禁重复上一轮的话，请换一种说法直接回应用户的最新消息。' },
          { role: 'user', content: userText }
        ];
        let retryInputs;
        try {
          retryInputs = tokenizer.apply_chat_template(
            retryMessages,
            isQwen3
              ? { add_generation_prompt: true, return_dict: true, enable_thinking: false }
              : { add_generation_prompt: true, return_dict: true }
          );
        } catch (_) {
          retryInputs = tokenizer.apply_chat_template(retryMessages, { add_generation_prompt: true, return_dict: true });
        }
        const retryStreamer = new TextStreamer(tokenizer, {
          skip_prompt: true,
          skip_special_tokens: true,
          callback_function: (chunk) => {
            if (!chunk) return;
            tokenCount += 1;
            retryRaw += chunk;
          }
        });
        const retryOpts = {
          ...retryInputs,
          max_new_tokens: pTier === 'compact' ? Math.min(config.maxNewTokens, 256) : config.maxNewTokens,
          do_sample: true,
          temperature: pTier === 'compact' ? 0.72 : 0.82,
          top_k: pTier === 'compact' ? 28 : 40,
          top_p: pTier === 'compact' ? 0.85 : 0.90,
          repetition_penalty: pTier === 'compact' ? 1.14 : 1.20,
          stopping_criteria: stoppingCriteria,
          streamer: retryStreamer
        };
        if (genOpts.eos_token_id) retryOpts.eos_token_id = genOpts.eos_token_id;
        await model.generate(retryOpts);
        const retryClean = stripThinkTags(retryRaw);
        const retryNorm = normText(retryClean);
        if (retryClean && !recentAssts.some((prev) => isTooSimilar(retryNorm, prev))) {
          rawReply = retryRaw;
          cleanReply = retryClean;
        } else {
          // 若极小模型依旧复读，清空被污染的历史防止下一轮继续锁死
          history = [];
        }
      }

      const kbReqTopic = (!systemOverride && msg.kbAuto !== false && !msg.kbDone) ? extractKbRequest(rawReply) : '';
      if (kbReqTopic && !stoppingCriteria.interrupted) {
        __postMsg({ type: 'kb_request', reqId, topic: kbReqTopic });
        return;
      }
      const moodDelta = (msg.siteSync !== false) ? extractMoodDelta(rawReply) : 0;
      const actionTag = (msg.siteSync !== false) ? extractActionTag(rawReply) : '';
      const memoryNote = (msg.siteSync !== false) ? extractMemoryNote(rawReply) : '';
      if (!cleanReply && thinkTimedOut) {
        // 若 Qwen3 把预算耗在 <think> 内导致正文为空，提取思考末句或给出自然短回应，绝不吐空
        const rawInner = rawReply.replace(/<\/?think>/gi, '').trim();
        cleanReply = rawInner ? rawInner.slice(-90).replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, '') : '收到啦～刚才想得太入神了，你再说一遍我直接回你呀！';
      }
      if (!cleanReply) cleanReply = '（已停止生成）';
      let trimmed = false;
      if (!systemOverride) {
        history.push({ role: 'user', content: userText });
        history.push({ role: 'assistant', content: cleanReply });
        trimmed = trimHistoryToBudget();
      }

      const sec = Math.max(0.1, (performance.now() - t0) / 1000);
      __postMsg({
        type: 'done',
        reqId,
        text: cleanReply,
        moodDelta,
        actionTag,
        memoryNote,
        promptTier: pTier,
        tps: (tokenCount / sec).toFixed(1),
        effTemp: effTemp.toFixed(2),
        stopped: !!(stoppingCriteria.interrupted || autoStopped)
      });
      postContextStats(trimmed);
    } catch (err) {
      __postMsg({
        type: 'gen_error',
        reqId,
        message: '本地推理出错：' + (err && err.message ? err.message : String(err))
      });
    } finally {
      isGenerating = false;
    }
  }
}

if (typeof self !== 'undefined') {
  self.addEventListener('message', (ev) => {
    handleIncomingMessage(ev.data || {}, null);
  });
  self.addEventListener('connect', (ev) => {
    const port = ev.ports && ev.ports[0];
    if (!port) return;
    __connectedPorts.add(port);
    port.addEventListener('message', (mev) => {
      handleIncomingMessage(mev.data || {}, port);
    });
    port.start();
    try { port.postMessage({ type: 'worker_booted', shared: true }); } catch (_) {}
  });
}
