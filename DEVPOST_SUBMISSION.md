# Devpost Submission Kit — Open Agentic Web Challenge (`$10,000` Cash Pool)

- **Hackathon Portal**: `https://cognizant-agenticweb.devpost.com/`
- **Devpost Draft ID / Status**: Draft `1321506` — copy-paste fields & demo video ready; probing `cognizant-agenticweb.devpost.com` and draft `1321506` in system Chrome returned `HTTP 403` Cloudflare security verification (stopped cleanly without bypassing). Final review & **Submit** click reserved for project owner.
- **Deadline**: `2027-01-11`
- **Prizes**: 1st `$5,000` cash + `$1,500` Mozilla Otari credits · 2nd `$3,000` cash · 3rd `$2,000` cash
- **Live Website URL**: `https://augustfu-droid.github.io/open-agentic-web-hub/` (verified `HTTP 200 OK`, `100/100 Grade A+`)
- **Open-Source GitHub Repo**: `https://github.com/augustfu-droid/open-agentic-web-hub`
- **Automated Verification**: `3/3` unit tests passing (`npm test`)
- **Video Demo Link**: **Pending Owner YouTube Upload (Auth Blocker)** — `demo-oaw-final.mp4` rendered locally (`1280x720`, H.264 + AAC, `103.80s` / `1m 44s`, `9,999,211` bytes, burned-in English subtitles matching `demo-en.srt`) from live browser recordings of `https://augustfu-droid.github.io/open-agentic-web-hub/`. Probing `https://studio.youtube.com/` in system Chrome hit Google Sign-In (`https://accounts.google.com/v3/signin/identifier?...`) while the existing YouTube Studio browser profile remained OS-locked by an active Chrome session; stopped cleanly without bypassing.
  - **Upload-Ready YouTube Metadata (Zero-PII)**:
    - **File**: `demo-oaw-final.mp4`
    - **Title**: `Kestrel Open Agentic Web Hub — Browser-Native MVP Profile 0.3 Demo`
    - **Description**: `Kestrel Open Agentic Web Hub is a 100% browser-native Worldwide Agentic Web (MVP Profile 0.3) website and workbench hosted on GitHub Pages (https://augustfu-droid.github.io/open-agentic-web-hub/). Features Cognizant's official reference runtime with Mozilla Otari / OpenRouter BYOK, a 100/100 Grade A+ Live Conformance Auditor with SVG topology, browser-native Web Crypto Ed25519 AgentCard signing & tamper detection, TokenGuard pre/post governance over live CORS Crossref scholarly APIs, and open-CORS MVP 0.3 specs. Repo: https://github.com/augustfu-droid/open-agentic-web-hub`
    - **Visibility / Audience**: `Public` · `No, it's not made for kids`

---

## Devpost Form Fields (Copy-Paste Ready)

### Project Name
`Kestrel Open Agentic Web Hub`

### Tagline
`100% browser-native Worldwide Agentic Web (MVP Profile 0.3) hub with Otari BYOK runtime, 100/100 conformance audit, Ed25519 AgentCards & TokenGuard.`

### Built With
`javascript`, `html5`, `css3`, `web-crypto-api`, `ed25519`, `neuro-san`, `mozilla-otari`, `openrouter`, `github-pages`, `nodejs`

### Inspiration
Today's AI agents live in closed silos because ordinary websites lack a unified, zero-backend way to expose machine-readable agent graphs, verify peer agent identity cryptographically without centralized brokers, and enforce token-budget and secret-leak guardrails before cross-site handoffs. With **Worldwide Agentic Web (MVP Profile 0.3)**, every static website can become a first-class, verifiable agentic node directly inside the browser.

### What it does
**Kestrel Open Agentic Web Hub** is a zero-backend, 100% browser-runnable Open Agentic website and developer workbench organized into **5 live interactive tabs**:
1. **Tab 1 — Official Agentic Chat (Otari BYOK)**: Embeds Cognizant's official MVP Profile 0.3 reference browser runtime (`runtime/index.js` + `runtime/sandbox-worker.js`) with **Mozilla Otari** / OpenRouter BYOK model settings and 5 connected local `website_*` actions (`get_hub_state`, `audit_agentic_site`, `estimate_token_budget`, `search_public_knowledge`, `sign_agent_card`).
2. **Tab 2 — Live Conformance Audit**: Fetches and scores (`0–100`) any CORS-enabled Open Agentic site against 7 MVP Profile 0.3 checks (`agent-manifest.json`, compiled `kestrel_hub.network.json`, `.well-known/nsdeploy.json`, `bridge/action-bridge.html`, `/llms.txt`, and Neuro SAN topology) — achieving `100/100 (Grade A+)` and rendering a live SVG coordinator-to-tool graph (`6` nodes, `5` edges).
3. **Tab 3 — Ed25519 Identity & Trust**: Uses browser-native Web Crypto (`Ed25519`) so private keys never leave the tab—generating fresh keypairs, signing portable `OAW1.<payload>.<sig>` AgentCard envelopes, verifying authentic envelopes (`VERIFIED OK`), and proving instant cryptographic rejection on payload tampering (`TAMPER DETECTED & BLOCKED`).
4. **Tab 4 — Zero-Key API Orchestrator**: Runs deterministic browser-local orchestration with **TokenGuard** pre/post governance (Latin + CJK token estimation, USD cost projection, and secret-leak checks) against live CORS-enabled public APIs (Crossref Scholarly Papers & Apple iTunes) with zero backend proxy and zero API keys required.
5. **Tab 5 — MVP 0.3 Spec Files**: Live inspector for all hosted machine-readable artifacts (`agent-manifest.json`, `kestrel_hub.network.json`, `.well-known/nsdeploy.json`, `agent-mcp.json`, and `llms.txt`), plus cross-origin read-only tool sharing via `bridge/action-bridge.html`.

### How we built it
- **Official MVP Profile 0.3 Compliance**: Generated and verified `kestrel_hub.network.json` from `networks/kestrel_hub.hocon` using Cognizant's `build_network.mjs --check`, exposed `agent-manifest.json`, `.well-known/nsdeploy.json`, `agent-mcp.json`, `llms.txt`, and `bridge/action-bridge.html` on GitHub Pages with open CORS.
- **Browser-Native Core (`lib/core.mjs` & `app.mjs`)**: Implemented the conformance scorer, SVG topology renderer, Web Crypto Ed25519 `OAW1` envelope signer/verifier, CJK+Latin token/USD budget estimator (`estimateTokenBudget`), and live Crossref/iTunes CORS orchestrator with zero external runtime dependencies.
- **Automated Verification (`test/core.test.mjs`)**: Built a deterministic `node --test` suite (`3/3` passing) validating conformance scoring (`100/100`), authentic vs. tampered Ed25519 AgentCards, and TokenGuard secret detection + token math.

### Challenges we ran into
- **Cross-Browser & Static-Host Constraints**: Delivering the full official MVP Profile 0.3 browser runtime alongside interactive cryptography and live external API calls on a purely static GitHub Pages origin without any server proxy or CORS bottlenecks.
- **Cryptographic Trust Without a Backend**: Designing a portable `OAW1.<payload>.<sig>` AgentCard format that executes pure Web Crypto Ed25519 key generation, signing, and tamper verification strictly inside browser memory while remaining inspectable as JWK.
- **Deterministic Token & Secret Governance Before LLM Calls**: Accurately budgeting mixed Latin and CJK payloads and catching accidental API secret leaks client-side before any prompt or tool output reaches an LLM endpoint.

### Accomplishments that we're proud of
- **100/100 (Grade A+)** live MVP Profile 0.3 conformance across all 7 specification checks with an interactive 6-node / 5-edge SVG topology graph.
- **Dual-Mode Experience**: Judges can immediately test Tabs 2–5 with **zero API keys**, while Tab 1 runs Cognizant's official reference runtime with Mozilla Otari / OpenRouter BYOK.
- **Zero-Backend Cryptographic Proof**: Live, reproducible Ed25519 tamper detection and live Crossref scholarly API orchestration running 100% client-side, backed by `3/3` passing automated tests.

### What's next
- Publish reusable GitHub Pages / Cloudflare Pages starter templates so any static documentation site can add MVP Profile 0.3 discovery and `action-bridge.html` in under 5 minutes.
- Expand cross-site `OAW1` AgentCard trust chains between federated hubs so specialist agents on one origin can verify signed handoffs from another origin automatically.
- Deepen TokenGuard policy presets for multi-step Neuro SAN tool graphs using Mozilla Otari routing.

---

## Under-2-Minute Demo Video Script (`demo-en.srt`, 9 Synced Cues)

1. **Tab 1 Overview (`1. Official Agentic Chat (Otari BYOK)`)**: Introduce Kestrel Open Agentic Web Hub—a 100% browser-native open-source agentic website built for Worldwide Agentic Web MVP Profile 0.3.
2. **Tab 1 Runtime & BYOK**: Show the embedded official reference browser runtime with Mozilla Otari BYOK settings and the 5 connected local `website_*` actions.
3. **Tab 2 Live Conformance Audit**: Switch to Tab 2 and run the Live Conformance Auditor checking `agent-manifest.json`, compiled Neuro SAN network, `.well-known` discovery, `action-bridge`, and `/llms.txt`.
4. **Tab 2 Score & SVG Topology**: Show all 7 checks passing with `100/100 (Grade A+)` and the live SVG topology graph linking `kestrel_hub_assistant` to its 5 `website_*` tools (`6` nodes, `5` edges).
5. **Tab 3 Ed25519 Keygen & Sign**: Switch to Tab 3, generate a browser-native Web Crypto Ed25519 keypair, and sign a portable `OAW1` AgentCard without private keys ever leaving the tab.
6. **Tab 3 Verify & Tamper Test**: Click **Verify Envelope** (`VERIFIED OK`), then click **Simulate Tampering Test** to prove any modified payload is cryptographically rejected (`TAMPER DETECTED & BLOCKED`).
7. **Tab 4 TokenGuard Governance**: Switch to Tab 4, run **Execute Pipeline**, and walk through TokenGuard pre-check estimating Latin/CJK tokens, USD model spend, and secret-leak checks before handoff.
8. **Tab 4 Live Crossref Output**: Show structured scholarly records fetched live from official CORS-enabled Crossref APIs directly inside the browser with post-fetch token/USD budget metrics.
9. **Tab 5 Specs & Open Source**: Switch to Tab 5 to inspect `agent-manifest.json` and `kestrel_hub.network.json` hosted with open CORS on GitHub Pages via `bridge/action-bridge.html`, closing with `3/3` passing tests and the public GitHub repository.
