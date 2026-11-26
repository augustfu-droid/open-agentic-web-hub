# Devpost Submission Kit — Open Agentic Web Challenge (`$10,000` Cash Pool)

- **Hackathon Portal**: `https://cognizant-agenticweb.devpost.com/`
- **Deadline**: `2027-01-11`
- **Prizes**: 1st `$5,000` cash + `$1,500` Mozilla Otari credits · 2nd `$3,000` cash · 3rd `$2,000` cash
- **China / Hong Kong Eligibility**: Verified eligible per Devpost Official Rules (not on OFAC/excluded regions list).
- **Live Website URL**: `https://augustfu-droid.github.io/open-agentic-web-hub/`
- **Open-Source GitHub Repo**: `https://github.com/augustfu-droid/open-agentic-web-hub`

---

## Copy-Paste Devpost Project Description

### Inspiration
Today's AI agents live in closed silos because ordinary websites lack a unified way to declare agent graphs, verify peer identity without centralized brokers, and enforce token/security guardrails before handoff.

### What it does
**Kestrel Open Agentic Web Hub** is a zero-backend, 100% browser-runnable Open Agentic website and developer workbench that implements four core building blocks:
1. **Self-Conforming Open Agentic Site**: Statically hosts `/agent-manifest.json`, `/links.json`, `/networks/kestrel_hub.hocon` (Neuro SAN-compatible multi-agent graph), and `/llms.txt`.
2. **Live Conformance & Topology Validator**: Fetches and scores (`0–100`) any CORS-enabled Open Agentic site and visualizes its `front_man` coordinator-to-specialist graph in SVG.
3. **Web Crypto Ed25519 AgentCard Identity**: Generates browser-native Ed25519 keys, signs portable `OAW1.<payload>.<sig>` AgentCards, and proves cryptographic tamper detection live in the browser.
4. **TokenGuard Budget Gate & Live Public-API Orchestrator**: Runs a traced 4-agent browser pipeline (`kestrel_coordinator` → `budget_guardian` → `public_knowledge_agent`) against live official CORS APIs (Crossref, Apple iTunes) with deterministic token/USD budgeting compatible with Mozilla Otari routing.

---

## Under-2-Minute Demo Video Script (Record Screen + Voiceover & Upload Public on YouTube)

- **0:00–0:20 (Hook & Conformance)**: Open `https://augustfu-droid.github.io/open-agentic-web-hub/`. Show Tab 1 auto-scoring `100/100 (Grade A+)` across `agent-manifest.json`, `links.json`, `kestrel_hub.hocon`, and `/llms.txt`, and highlight the live SVG coordinator topology.
- **0:20–0:55 (Cryptographic Trust)**: Switch to **Tab 2**. Click **Generate Fresh Ed25519 Keypair & Sign AgentCard**, click **Verify Envelope** (`VERIFIED OK`), then click **Simulate Tampering Test** (`TAMPER DETECTED & BLOCKED`). Emphasize private keys never leave the browser.
- **0:55–1:35 (Live Multi-Agent Orchestration & TokenGuard)**: Switch to **Tab 3**, enter `"multi-agent web protocol"`, click **Execute Agent Pipeline**. Walk through the live trace (`kestrel_coordinator` → `budget_guardian` token/secret check → `public_knowledge_agent` live Crossref results → post-fetch token/USD budget pack).
- **1:35–1:55 (Specs & Open Source)**: Click **Tab 4**, preview `agent-manifest.json` and `kestrel_hub.hocon`, mention MIT open-source repo & `node:test` verification suite, wrap up.
