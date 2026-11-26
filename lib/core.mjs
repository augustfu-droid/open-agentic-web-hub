/**
 * Shared pure-ESM core for Kestrel Open Agentic Web Hub.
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

/**
 * Deterministic token & USD cost estimator aligned with tokenguard-mcp.
 */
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

/**
 * Parse a JSON-compatible HOCON network file and extract agent nodes + delegation edges.
 */
export function parseNetworkTopology(hoconText) {
  const cleaned = String(hoconText || '')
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
      router: doc.llm_config?.router || null,
      nodes,
      edges,
      error: nodes.length > 0 ? null : 'No agent tools declared in network',
    };
  } catch (err) {
    return { valid: false, error: `Invalid HOCON/JSON syntax: ${err.message}`, nodes: [], edges: [] };
  }
}

/**
 * Validate Open Agentic Web conformance artifacts and compute a 0-100 readiness score.
 */
export function validateAgenticSiteBundle({ manifest, links, hoconText, llmsText, corsHeader = null } = {}) {
  const checks = [];
  let score = 0;

  const hasManifest = Boolean(manifest && typeof manifest === 'object');
  checks.push({
    id: 'agent_manifest',
    label: 'agent-manifest.json present & valid JSON',
    passed: hasManifest,
    weight: 20,
    detail: hasManifest ? `protocol=${manifest.protocol || 'custom'}, site=${manifest.site?.name || 'unnamed'}` : 'Missing or invalid JSON',
  });
  if (hasManifest) score += 20;

  const hasFrontMan = Boolean(manifest?.front_man?.id && manifest?.front_man?.networkConfig);
  checks.push({
    id: 'front_man',
    label: 'front_man coordinator & networkConfig declared',
    passed: hasFrontMan,
    weight: 15,
    detail: hasFrontMan ? `${manifest.front_man.id} -> ${manifest.front_man.networkConfig}` : 'Declare front_man.id and front_man.networkConfig',
  });
  if (hasFrontMan) score += 15;

  const topology = parseNetworkTopology(hoconText);
  checks.push({
    id: 'network_hocon',
    label: 'Multi-agent HOCON network graph valid',
    passed: topology.valid,
    weight: 20,
    detail: topology.valid ? `${topology.nodes.length} agents, ${topology.edges.length} delegation edges` : topology.error,
  });
  if (topology.valid) score += 20;

  const peerSlots = Array.isArray(links?.peerSlots) ? links.peerSlots : [];
  const hasLinks = peerSlots.length > 0;
  checks.push({
    id: 'links_json',
    label: 'links.json authorized peer slots declared',
    passed: hasLinks,
    weight: 15,
    detail: hasLinks ? `${peerSlots.length} peer slots registered` : 'No peerSlots found in links.json',
  });
  if (hasLinks) score += 15;

  const hasLlms = typeof llmsText === 'string' && llmsText.trim().length > 20 && !/<!doctype html/i.test(llmsText);
  checks.push({
    id: 'llms_txt',
    label: '/llms.txt machine-readable Markdown index',
    passed: hasLlms,
    weight: 10,
    detail: hasLlms ? `${llmsText.trim().length} bytes Markdown index` : 'Missing or HTML fallback',
  });
  if (hasLlms) score += 10;

  const hasSecurityPeers = Array.isArray(manifest?.security?.allowed_peers) && manifest.security.allowed_peers.length > 0;
  checks.push({
    id: 'allowed_peers',
    label: 'security.allowed_peers & Ed25519 trust policy',
    passed: hasSecurityPeers,
    weight: 10,
    detail: hasSecurityPeers
      ? `${manifest.security.allowed_peers.length} peers, alg=${manifest.security.identityAlgorithm || 'unspecified'}`
      : 'Missing security.allowed_peers policy',
  });
  if (hasSecurityPeers) score += 10;

  const corsOpen = Boolean(corsHeader === '*' || manifest?.security?.cors?.enabled);
  checks.push({
    id: 'cors_interoperability',
    label: 'Cross-origin browser agent accessibility (CORS)',
    passed: corsOpen,
    weight: 10,
    detail: corsHeader ? `Access-Control-Allow-Origin: ${corsHeader}` : (manifest?.security?.cors?.enabled ? 'Declared enabled in manifest' : 'CORS header not detected'),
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

/**
 * Generate a real Web Crypto Ed25519 keypair (browser & Node >= 20).
 */
export async function generateEd25519Keypair() {
  const keyPair = await globalThis.crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
  const publicJwk = await globalThis.crypto.subtle.exportKey('jwk', keyPair.publicKey);
  return { keyPair, publicJwk };
}

/**
 * Sign a portable AgentCard payload into an `OAW1.<base64url-payload>.<base64url-sig>` envelope.
 */
export async function signAgentCard(cardPayload, privateKey) {
  const encoder = new TextEncoder();
  const payloadBytes = encoder.encode(JSON.stringify(cardPayload));
  const payloadB64 = toBase64Url(payloadBytes);
  const sigBuf = await globalThis.crypto.subtle.sign({ name: 'Ed25519' }, privateKey, encoder.encode(`OAW1.${payloadB64}`));
  const sigB64 = toBase64Url(new Uint8Array(sigBuf));
  return `OAW1.${payloadB64}.${sigB64}`;
}

/**
 * Cryptographically verify an `OAW1.<payload>.<sig>` AgentCard envelope against a public Ed25519 JWK.
 */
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
