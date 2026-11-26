import {
  auditLiveSite,
  estimateTokenBudget,
  generateEd25519Keypair,
  searchPublicKnowledge,
  signAgentCard,
  verifyAgentCard,
} from './lib/core.mjs';

const defaultBaseUrl = new URL('./', window.location.href).href;
const siteUrlInput = document.getElementById('site-url');
siteUrlInput.value = defaultBaseUrl;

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
  const w = 470;
  const h = Math.max(230, workers.length * 46 + 30);

  const lines = workers.map((_, i) => {
    const wy = 32 + i * 44;
    return `<line x1="185" y1="${Math.round(h / 2)}" x2="250" y2="${wy}" stroke="#5eead4" stroke-width="1.6" stroke-dasharray="4 3" />`;
  }).join('');

  const workerBoxes = workers.map((node, i) => {
    const wy = 14 + i * 44;
    return `
      <rect x="250" y="${wy}" width="210" height="34" rx="8" fill="#121933" stroke="#818cf8" stroke-width="1.4" />
      <text x="355" y="${wy + 21}" fill="#e9eefc" font-size="11.5" text-anchor="middle" font-family="ui-monospace,monospace">${node.id}</text>
    `;
  }).join('');

  host.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}">
      ${lines}
      <rect x="8" y="${Math.round(h / 2) - 22}" width="177" height="44" rx="10" fill="#16324f" stroke="#5eead4" stroke-width="2" />
      <text x="96" y="${Math.round(h / 2) + 4}" fill="#5eead4" font-size="12" font-weight="700" text-anchor="middle" font-family="ui-monospace,monospace">${coord.id}</text>
      ${workerBoxes}
    </svg>
  `;
}

async function runConformanceAudit() {
  const base = siteUrlInput.value.trim().replace(/\/?$/, '/');
  document.getElementById('audit-grade').textContent = 'Auditing live endpoints...';
  document.getElementById('audit-origin').textContent = base;

  const report = await auditLiveSite(base);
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
  document.getElementById('peer-summary').textContent = `Peer slots registered: ${report.peerSlots.map((p) => p.name).join(', ') || 'None'}`;
}

document.getElementById('btn-validate').addEventListener('click', runConformanceAudit);

// Tab 3: Web Crypto Ed25519
let activePublicJwk = null;
const envTextarea = document.getElementById('oaw-envelope');
const jwkPre = document.getElementById('public-jwk');
const verifyStatus = document.getElementById('verify-status');

document.getElementById('btn-keygen').addEventListener('click', async () => {
  try {
    const { keyPair, publicJwk } = await generateEd25519Keypair();
    activePublicJwk = publicJwk;
    const card = {
      agentId: 'kestrel_hub_assistant',
      origin: defaultBaseUrl,
      capabilities: ['get_hub_state', 'audit_agentic_site', 'estimate_token_budget', 'search_public_knowledge', 'sign_agent_card'],
      issuedAt: new Date().toISOString(),
      protocol: 'open-agentic-web/0.3',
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
  const flipped = parts[1].slice(0, -1) + (parts[1].endsWith('A') ? 'B' : 'A');
  envTextarea.value = `${parts[0]}.${flipped}.${parts[2]}`;
  const res = await verifyAgentCard(envTextarea.value, activePublicJwk);
  verifyStatus.innerHTML = res.valid
    ? '<span class="pass">Unexpected pass</span>'
    : `<span class="fail">TAMPER DETECTED &amp; BLOCKED — ${res.error}</span>`;
});

// Tab 4: Zero-Key Live Orchestrator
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

  addTrace('kestrel_hub_assistant', `Task "${q}" -> running website_estimate_token_budget &amp; website_search_public_knowledge (${source}).`);
  const preBudget = estimateTokenBudget(q, model, 4000);
  addTrace('website_estimate_token_budget', `Input check: ${preBudget.estimatedTokens} tokens (~$${preBudget.estimatedInputUsd}), secrets=${preBudget.secretHits.length}, safeToForward=${preBudget.safeToForward}.`);

  try {
    const res = await searchPublicKnowledge(q, source, 5);
    const payloadText = JSON.stringify(res.records || [], null, 2);
    const postBudget = estimateTokenBudget(payloadText, model, 4000);
    addTrace('website_search_public_knowledge', `Retrieved ${res.count || 0} live records from official public API (${source}).`);
    addTrace('website_estimate_token_budget', `Output pack: ${postBudget.estimatedTokens} tokens (${postBudget.utilizationPct}% of 4,000 budget), est. handoff cost $${postBudget.estimatedInputUsd} on ${model}.`);
    outEl.textContent = JSON.stringify({ ...res, tokenBudget: postBudget }, null, 2);
  } catch (err) {
    addTrace('website_search_public_knowledge', `Upstream fetch note: ${err.message}`);
    outEl.textContent = JSON.stringify({ error: err.message }, null, 2);
  }
});

// Tab 5: Spec viewer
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

runConformanceAudit();
loadSpec('./agent-manifest.json');
