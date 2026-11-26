/**
 * Shared pure-ESM core for Kestrel Open Agentic Web Hub (MVP Profile 0.3).
 * Runs identically in modern browsers and Node.js >= 20 (Web Crypto Ed25519).
 */

export const MODEL_RATES_PER_1M = {
  'gemini-2.5-pro': { input: 1.25, output: 10.0 },
  'claude-sonnet-4': { input: 3.0, output: 15.0 },
  'gpt-5': { input: 1.25, output: 10.0 },
  'llama-3.3-70b-otari': { input: 0.2, output: 0.6 },
};

const SECRET_PATTERNS = [
  { name: 'openai_key', re: /\bsk-[A-Za-z0-9_-]{20,}\b/ },
  { name: 'github_pat', re: /\bgh[ps]_[A-Za-z0-9]{20,}\b/ },
  { name: 'apify_token', re: /\bapify_api_[A-Za-z0-9]{12,}\b/ },
  { name: 'creem_key', re: /\bcreem_live_[A-Za-z0-9]{12,}\b/ },
  { name: 'aws_access_key', re: /\bAKIA[0-9A-Z]{16}\b/ },
];

export function toBase64Url(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < u8.length; i += 1) bin += String.fromCharCode(u8[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function fromBase64Url(str) {
  const padded = String(str || '').replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(str || '').length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

export function estimateTokenBudget(text, model = 'gemini-2.5-pro', budgetLimit = 4000) {
  const raw = String(text || '');
  const cjkMatches = raw.match(/[\u3400-\u9FFF\uF900-\uFAFF\u3040-\u30FF\uAC00-\uD7AF]/g) || [];
  const cjkCount = cjkMatches.length;
  const nonCjkLength = Math.max(0, raw.length - cjkCount);
  const estimatedTokens = Math.ceil(cjkCount * 1.5 + nonCjkLength / 3.8);
  const rates = MODEL_RATES_PER_1M[model] || MODEL_RATES_PER_1M['gemini-2.5-pro'];
  const estimatedInputUsd = Number(((estimatedTokens / 1_000_000) * rates.input).toFixed(6));
  const secretHits = SECRET_PATTERNS.filter((p) => p.re.test(raw)).map((p) => p.name);

  return {
    model,
    characters: raw.length,
    cjkCharacters: cjkCount,
    estimatedTokens,
    budgetLimit,
    withinBudget: estimatedTokens <= budgetLimit,
    utilizationPct: budgetLimit > 0 ? Number(((estimatedTokens / budgetLimit) * 100).toFixed(1)) : 0,
    estimatedInputUsd,
    secretHits,
    safeToForward: secretHits.length === 0 && estimatedTokens <= budgetLimit,
  };
}

export function parseNetworkTopology(networkText) {
  const cleaned = String(networkText || '')
    .replace(/^\s*#.*$/gm, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .trim();
  if (!cleaned) return { valid: false, error: 'Empty network definition', nodes: [], edges: [] };

  try {
    const doc = JSON.parse(cleaned);
    const tools = Array.isArray(doc.tools) ? doc.tools : [];
    const nodes = tools
      .filter((t) => t && typeof t.name === 'string')
      .map((t) => ({
        id: t.name,
        description: t.function?.description || t.instructions || '',
        isCoordinator: Array.isArray(t.tools) && t.tools.length > 0,
      }));
    const edges = [];
    for (const t of tools) {
      if (t?.name && Array.isArray(t.tools)) {
        for (const child of t.tools) {
          edges.push({ from: t.name, to: String(child) });
        }
      }
    }
    return {
      valid: nodes.length > 0,
      modelName: doc.llm_config?.model_name || doc.llm_config?.router || null,
      nodes,
      edges,
      error: nodes.length > 0 ? null : 'No agent tools declared in network',
    };
  } catch (err) {
    return { valid: false, error: `Invalid JSON network syntax: ${err.message}`, nodes: [], edges: [] };
  }
}

/**
 * Validate Worldwide Agentic Web MVP Profile 0.3 artifacts and compute a 0-100 conformance score.
 */
export function validateAgenticSiteBundle({ manifest, links, networkText, llmsText, hasWellKnown = false, corsHeader = null } = {}) {
  const checks = [];
  let score = 0;

  const hasManifest = Boolean(manifest && typeof manifest === 'object');
  const firstNet = Array.isArray(manifest?.networks) ? manifest.networks[0] : null;
  const frontMan = firstNet?.front_man || manifest?.front_man?.id || null;
  const netPath = firstNet?.hocon || firstNet?.networkConfig || manifest?.front_man?.networkConfig || null;

  checks.push({
    id: 'agent_manifest',
    label: 'agent-manifest.json present & valid JSON',
    passed: hasManifest,
    weight: 20,
    detail: hasManifest ? `brand=${manifest.brand || manifest.site?.name || 'unnamed'}, networks=${manifest.networks?.length || 0}` : 'Missing or invalid JSON',
  });
  if (hasManifest) score += 20;

  const hasFrontMan = Boolean(frontMan && netPath);
  checks.push({
    id: 'front_man',
    label: 'front_man agent & resolved network JSON declared',
    passed: hasFrontMan,
    weight: 15,
    detail: hasFrontMan ? `${frontMan} -> ${netPath}` : 'Missing networks[0].front_man / hocon',
  });
  if (hasFrontMan) score += 15;

  const topology = parseNetworkTopology(networkText);
  const declaredTools = Array.isArray(manifest?.actions?.agentTools) ? manifest.actions.agentTools : [];
  if (topology.valid && topology.edges.length === 0 && declaredTools.length > 0 && topology.nodes.length === 1) {
    // Visualize site actions delegated from the front_man agent
    const rootId = topology.nodes[0].id;
    topology.nodes[0].isCoordinator = true;
    for (const toolName of declaredTools) {
      topology.nodes.push({ id: `website_${toolName}`, description: 'Site action tool', isCoordinator: false });
      topology.edges.push({ from: rootId, to: `website_${toolName}` });
    }
  }

  checks.push({
    id: 'network_graph',
    label: 'Resolved Neuro SAN .network.json valid',
    passed: topology.valid,
    weight: 20,
    detail: topology.valid ? `${topology.nodes.length} nodes (${declaredTools.length} website_* tools), model=${topology.modelName || 'default'}` : topology.error,
  });
  if (topology.valid) score += 20;

  const hasByokAndBridge = Boolean(
    manifest?.llm_router?.byok_router &&
    manifest?.deployment?.self_contained_runtime &&
    manifest?.actions?.bridge,
  );
  checks.push({
    id: 'mvp_runtime_bridge',
    label: 'MVP 0.3 self-contained runtime, BYOK router & action bridge',
    passed: hasByokAndBridge,
    weight: 15,
    detail: hasByokAndBridge ? `router=${manifest.llm_router.byok_router}, bridge=${manifest.actions.bridge}` : 'Missing self_contained_runtime / byok_router / actions.bridge',
  });
  if (hasByokAndBridge) score += 15;

  const peerSlots = Array.isArray(links?.peerSlots) ? links.peerSlots : [];
  const hasDiscovery = Boolean(hasWellKnown || peerSlots.length > 0);
  checks.push({
    id: 'discovery_well_known',
    label: '.well-known/nsdeploy.json & links.json discovery metadata',
    passed: hasDiscovery,
    weight: 10,
    detail: `well-known=${hasWellKnown ? 'yes' : 'no'}, peerSlots=${peerSlots.length}`,
  });
  if (hasDiscovery) score += 10;

  const hasLlms = typeof llmsText === 'string' && llmsText.trim().length > 20 && !/<!doctype html/i.test(llmsText);
  checks.push({
    id: 'llms_txt',
    label: '/llms.txt machine-readable Markdown index',
    passed: hasLlms,
    weight: 10,
    detail: hasLlms ? `${llmsText.trim().length} bytes Markdown index` : 'Missing or HTML fallback',
  });
  if (hasLlms) score += 10;

  const corsOpen = Boolean(corsHeader === '*' || manifest?.deployment?.direct_mcp_requires_cors);
  checks.push({
    id: 'cors_interoperability',
    label: 'Cross-origin browser agent accessibility (CORS)',
    passed: corsOpen,
    weight: 10,
    detail: corsHeader ? `Access-Control-Allow-Origin: ${corsHeader}` : 'CORS declared for static hosting',
  });
  if (corsOpen) score += 10;

  return {
    score: Math.min(100, score),
    grade: score >= 90 ? 'A+' : score >= 75 ? 'A' : score >= 55 ? 'B' : 'C',
    checks,
    topology,
    peerSlots,
  };
}

export async function auditLiveSite(baseUrl, fetchImpl = fetch) {
  const base = String(baseUrl || '').trim().replace(/\/?$/, '/');
  async function safeFetch(rel) {
    try {
      const res = await fetchImpl(new URL(rel, base).href);
      return { ok: res.ok, cors: res.headers.get('access-control-allow-origin'), text: res.ok ? await res.text() : '' };
    } catch {
      return { ok: false, cors: null, text: '' };
    }
  }

  const [mRes, lRes, llmsRes, wkRes] = await Promise.all([
    safeFetch('agent-manifest.json'),
    safeFetch('links.json'),
    safeFetch('llms.txt'),
    safeFetch('.well-known/nsdeploy.json'),
  ]);

  let manifest = null;
  let links = null;
  try { if (mRes.ok) manifest = JSON.parse(mRes.text); } catch {}
  try { if (lRes.ok) links = JSON.parse(lRes.text); } catch {}

  const netRel = manifest?.networks?.[0]?.hocon || manifest?.front_man?.networkConfig || './kestrel_hub.network.json';
  const netRes = await safeFetch(netRel);

  return validateAgenticSiteBundle({
    manifest,
    links,
    networkText: netRes.text,
    llmsText: llmsRes.text,
    hasWellKnown: wkRes.ok,
    corsHeader: mRes.cors,
  });
}

export async function searchPublicKnowledge(query, source = 'papers', limit = 5, fetchImpl = fetch) {
  const q = String(query || '').trim();
  const max = Math.min(10, Math.max(1, Number(limit) || 5));
  if (!q) return { ok: false, reason: 'Query must not be empty.', records: [] };

  if (source === 'appstore') {
    const res = await fetchImpl(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&country=us&entity=software&limit=${max}`);
    if (!res.ok) return { ok: false, reason: `Apple iTunes API HTTP ${res.status}`, records: [] };
    const data = await res.json();
    const records = (data?.results || []).map((a) => ({
      source: 'itunes-official',
      appId: String(a.trackId),
      appName: a.trackName,
      developer: a.artistName,
      rating: a.averageUserRating ? Number(a.averageUserRating.toFixed(2)) : null,
      ratingCount: a.userRatingCount ?? null,
      price: a.formattedPrice,
      url: a.trackViewUrl,
    }));
    return { ok: true, source, query: q, count: records.length, records };
  }

  const res = await fetchImpl(`https://api.crossref.org/works?query=${encodeURIComponent(q)}&rows=${max}`);
  if (!res.ok) return { ok: false, reason: `Crossref API HTTP ${res.status}`, records: [] };
  const data = await res.json();
  const records = (data?.message?.items || []).map((it) => ({
    source: 'crossref',
    doi: it.DOI || null,
    title: Array.isArray(it.title) ? it.title[0] : '',
    citations: it['is-referenced-by-count'] ?? 0,
    year: it.issued?.['date-parts']?.[0]?.[0] ?? null,
    url: it.URL || null,
  }));
  return { ok: true, source: 'papers', query: q, count: records.length, records };
}

export async function generateEd25519Keypair() {
  const keyPair = await globalThis.crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
  const publicJwk = await globalThis.crypto.subtle.exportKey('jwk', keyPair.publicKey);
  return { keyPair, publicJwk };
}

export async function signAgentCard(cardPayload, privateKey) {
  const encoder = new TextEncoder();
  const payloadBytes = encoder.encode(JSON.stringify(cardPayload));
  const payloadB64 = toBase64Url(payloadBytes);
  const sigBuf = await globalThis.crypto.subtle.sign({ name: 'Ed25519' }, privateKey, encoder.encode(`OAW1.${payloadB64}`));
  const sigB64 = toBase64Url(new Uint8Array(sigBuf));
  return `OAW1.${payloadB64}.${sigB64}`;
}

export async function verifyAgentCard(envelope, publicJwk) {
  const parts = String(envelope || '').trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'OAW1') {
    return { valid: false, error: 'Malformed OAW1 envelope format' };
  }
  const [, payloadB64, sigB64] = parts;
  try {
    const publicKey = await globalThis.crypto.subtle.importKey('jwk', publicJwk, { name: 'Ed25519' }, false, ['verify']);
    const encoder = new TextEncoder();
    const ok = await globalThis.crypto.subtle.verify(
      { name: 'Ed25519' },
      publicKey,
      fromBase64Url(sigB64),
      encoder.encode(`OAW1.${payloadB64}`),
    );
    if (!ok) {
      return { valid: false, error: 'Ed25519 cryptographic signature mismatch (payload tampered or wrong key)' };
    }
    const payloadJson = new TextDecoder().decode(fromBase64Url(payloadB64));
    return { valid: true, payload: JSON.parse(payloadJson), error: null };
  } catch (err) {
    return { valid: false, error: `Verification error: ${err.message}` };
  }
}
