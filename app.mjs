import {
  estimateTokenBudget,
  generateEd25519Keypair,
  signAgentCard,
  validateAgenticSiteBundle,
  verifyAgentCard,
} from './lib/core.mjs';

const defaultBaseUrl = new URL('./', window.location.href).href;
const siteUrlInput = document.getElementById('site-url');
siteUrlInput.value = defaultBaseUrl;

// Tab switching
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

function renderTopologySvg(topology) {
  const host = document.getElementById('topology-svg');
  if (!topology?.valid || topology.nodes.length === 0) {
    host.innerHTML = `<p class="muted">${topology?.error || 'No valid agent graph available.'}</p>`;
    return;
  }
  const coord = topology.nodes.find((n) => n.isCoordinator) || topology.nodes[0];
  const workers = topology.nodes.filter((n) => n.id !== coord.id);
  const w = 460;
  const h = Math.max(210, workers.length * 52 + 30);

  const lines = workers.map((_, i) => {
    const wy = 34 + i * 50;
    return `<line x1="175" y1="${Math.round(h / 2)}" x2="255" y2="${wy}" stroke="#5eead4" stroke-width="1.6" stroke-dasharray="4 3" />`;
  }).join('');

  const workerBoxes = workers.map((node, i) => {
    const wy = 16 + i * 50;
    return `
      <rect x="255" y="${wy}" width="190" height="36" rx="8" fill="#121933" stroke="#818cf8" stroke-width="1.4" />
      <text x="350" y="${wy + 22}" fill="#e9eefc" font-size="12" text-anchor="middle" font-family="ui-monospace,monospace">${node.id}</text>
    `;
  }).join('');

  host.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}">
      ${lines}
      <rect x="10" y="${Math.round(h / 2) - 22}" width="165" height="44" rx="10" fill="#16324f" stroke="#5eead4" stroke-width="2" />
      <text x="92" y="${Math.round(h / 2) + 4}" fill="#5eead4" font-size="12.5" font-weight="700" text-anchor="middle" font-family="ui-monospace,monospace">${coord.id}</text>
      ${workerBoxes}
    </svg>
  `;
}

async function runConformanceAudit() {
  const base = siteUrlInput.value.trim().replace(/\/?$/, '/');
  document.getElementById('audit-grade').textContent = 'Auditing live endpoints...';
  document.getElementById('audit-origin').textContent = base;

  async function safeFetch(rel) {
    try {
      const res = await fetch(new URL(rel, base).href);
      return { ok: res.ok, cors: res.headers.get('access-control-allow-origin'), text: res.ok ? await res.text() : '' };
    } catch {
      return { ok: false, cors: null, text: '' };
    }
  }

  const [mRes, lRes, llmsRes] = await Promise.all([
    safeFetch('agent-manifest.json'),
    safeFetch('links.json'),
    safeFetch('llms.txt'),
  ]);

  let manifest = null;
  let links = null;
  try { if (mRes.ok) manifest = JSON.parse(mRes.text); } catch {}
  try { if (lRes.ok) links = JSON.parse(lRes.text); } catch {}

  const hoconPath = manifest?.front_man?.networkConfig || './networks/kestrel_hub.hocon';
  const hRes = await safeFetch(hoconPath);

  const report = validateAgenticSiteBundle({
    manifest,
    links,
    hoconText: hRes.text,
    llmsText: llmsRes.text,
    corsHeader: mRes.cors,
  });

  document.getElementById('audit-score').textContent = `${report.score}/100`;
  document.getElementById('audit-grade').textContent = `Conformance Grade: ${report.grade}`;
  document.getElementById('audit-checks').innerHTML = report.checks.map((c) => `
    <li>
      <div>
        <div>${c.label}</div>
        <div class="muted">${c.detail}</div>
      </div>
      <span class="${c.passed ? 'pass' : 'fail'}">${c.passed ? `PASS (+${c.weight})` : 'FAIL'}</span>
    </li>
  `).join('');

  renderTopologySvg(report.topology);
  document.getElementById('peer-summary').textContent = `Peer slots discovered: ${report.peerSlots.map((p) => p.name).join(', ') || 'None'}`;
}

document.getElementById('btn-validate').addEventListener('click', runConformanceAudit);

// Tab 2: Web Crypto Ed25519 Identity
let activePublicJwk = null;
const envTextarea = document.getElementById('oaw-envelope');
const jwkPre = document.getElementById('public-jwk');
const verifyStatus = document.getElementById('verify-status');

document.getElementById('btn-keygen').addEventListener('click', async () => {
  try {
    const { keyPair, publicJwk } = await generateEd25519Keypair();
    activePublicJwk = publicJwk;
    const card = {
      agentId: 'kestrel-coordinator',
      origin: defaultBaseUrl,
      capabilities: ['discovery_validator', 'trust_signer', 'budget_guardian', 'public_knowledge_agent'],
      issuedAt: new Date().toISOString(),
      protocol: 'open-agentic-web/1.0',
    };
    const envelope = await signAgentCard(card, keyPair.privateKey);
    envTextarea.value = envelope;
    jwkPre.textContent = JSON.stringify(publicJwk, null, 2);
    verifyStatus.innerHTML = '<span class="pass">Signed locally with browser Web Crypto Ed25519! Click "Verify Envelope" or "Simulate Tampering".</span>';
  } catch (err) {
    verifyStatus.innerHTML = `<span class="fail">Browser Web Crypto Ed25519 unavailable: ${err.message}</span>`;
  }
});

document.getElementById('btn-verify').addEventListener('click', async () => {
  if (!activePublicJwk) {
    verifyStatus.innerHTML = '<span class="fail">Generate a keypair first.</span>';
    return;
  }
  const res = await verifyAgentCard(envTextarea.value, activePublicJwk);
  verifyStatus.innerHTML = res.valid
    ? `<span class="pass">VERIFIED OK — Authentic AgentCard for "${res.payload.agentId}" (issued ${res.payload.issuedAt})</span>`
    : `<span class="fail">REJECTED — ${res.error}</span>`;
});

document.getElementById('btn-tamper').addEventListener('click', async () => {
  const val = envTextarea.value.trim();
  if (!val || !activePublicJwk) return;
  const parts = val.split('.');
  if (parts.length !== 3) return;
  // Flip one character in payload to prove cryptographic tamper rejection
  const flipped = parts[1].slice(0, -1) + (parts[1].endsWith('A') ? 'B' : 'A');
  envTextarea.value = `${parts[0]}.${flipped}.${parts[2]}`;
  const res = await verifyAgentCard(envTextarea.value, activePublicJwk);
  verifyStatus.innerHTML = res.valid
    ? '<span class="pass">Unexpected pass</span>'
    : `<span class="fail">TAMPER DETECTED &amp; BLOCKED — ${res.error}</span>`;
});

// Tab 3: Live Multi-Agent Orchestrator
document.getElementById('btn-run-agents').addEventListener('click', async () => {
  const q = document.getElementById('agent-query').value.trim() || 'multi-agent web protocol';
  const source = document.getElementById('agent-source').value;
  const model = document.getElementById('agent-model').value;
  const traceEl = document.getElementById('agent-trace');
  const outEl = document.getElementById('agent-output');
  traceEl.innerHTML = '';

  const addTrace = (agent, msg) => {
    const div = document.createElement('div');
    div.className = 'trace-step';
    div.innerHTML = `<strong>[${agent}]</strong> ${msg}`;
    traceEl.appendChild(div);
  };

  addTrace('kestrel_coordinator', `Received task "${q}" -> routing to budget_guardian &amp; public_knowledge_agent (${source}).`);
  const preBudget = estimateTokenBudget(q, model, 4000);
  addTrace('budget_guardian', `Input check: ${preBudget.estimatedTokens} tokens (~$${preBudget.estimatedInputUsd}), secrets=${preBudget.secretHits.length}, safeToForward=${preBudget.safeToForward}.`);

  let records = [];
  try {
    if (source === 'papers') {
      addTrace('public_knowledge_agent', 'Querying official Crossref Works API directly from browser (CORS open, $0 proxy)...');
      const res = await fetch(`https://api.crossref.org/works?query=${encodeURIComponent(q)}&rows=5`);
      const data = await res.json();
      records = (data?.message?.items || []).map((it) => ({
        source: 'crossref',
        doi: it.DOI || null,
        title: Array.isArray(it.title) ? it.title[0] : '',
        citations: it['is-referenced-by-count'] ?? 0,
        year: it.issued?.['date-parts']?.[0]?.[0] ?? null,
        url: it.URL || null,
      }));
    } else {
      addTrace('public_knowledge_agent', 'Querying official Apple iTunes Search API directly from browser...');
      const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&country=us&entity=software&limit=5`);
      const data = await res.json();
      records = (data?.results || []).map((a) => ({
        source: 'itunes-official',
        appId: String(a.trackId),
        appName: a.trackName,
        developer: a.artistName,
        rating: a.averageUserRating ? Number(a.averageUserRating.toFixed(2)) : null,
        price: a.formattedPrice,
        url: a.trackViewUrl,
      }));
    }

    const payloadText = JSON.stringify(records, null, 2);
    const postBudget = estimateTokenBudget(payloadText, model, 4000);
    addTrace('budget_guardian', `Output context pack: ${records.length} records, ${postBudget.estimatedTokens} tokens (${postBudget.utilizationPct}% of 4,000 budget), est. LLM handoff cost $${postBudget.estimatedInputUsd} on ${model}.`);
    addTrace('kestrel_coordinator', 'Handoff complete — structured payload ready for peer agent or Mozilla Otari LLM router.');
    outEl.textContent = JSON.stringify({ query: q, source, tokenBudget: postBudget, count: records.length, records }, null, 2);
  } catch (err) {
    addTrace('public_knowledge_agent', `Upstream fetch note: ${err.message}`);
    outEl.textContent = JSON.stringify({ error: err.message }, null, 2);
  }
});

// Tab 4: Spec viewer
async function loadSpec(filePath) {
  const viewer = document.getElementById('spec-viewer');
  viewer.textContent = `Loading ${filePath}...`;
  try {
    const res = await fetch(filePath);
    viewer.textContent = await res.text();
  } catch (err) {
    viewer.textContent = `Failed to load ${filePath}: ${err.message}`;
  }
}

document.querySelectorAll('.spec-load').forEach((btn) => {
  btn.addEventListener('click', () => loadSpec(btn.dataset.file));
});

// Auto-run initial audit & load manifest on page open
runConformanceAudit();
loadSpec('./agent-manifest.json');
