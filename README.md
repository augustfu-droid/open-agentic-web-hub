# Kestrel Open Agentic Web Hub

Live browser-native workbench built for the **Open Agentic Web Challenge** (Cognizant AI Lab, Mozilla, MIT Media Lab NANDA).

- **Live Demo (GitHub Pages)**: `https://augustfu-droid.github.io/open-agentic-web-hub/`
- **Agent Manifest**: `https://augustfu-droid.github.io/open-agentic-web-hub/agent-manifest.json`
- **Peer Links Directory**: `https://augustfu-droid.github.io/open-agentic-web-hub/links.json`
- **HOCON Multi-Agent Network**: `https://augustfu-droid.github.io/open-agentic-web-hub/networks/kestrel_hub.hocon`
- **LLM Markdown Index**: `https://augustfu-droid.github.io/open-agentic-web-hub/llms.txt`

## What It Solves

1. **Live Specification Conformance & Peer Discovery**: Audits any CORS-enabled website's `agent-manifest.json`, `links.json`, `.hocon` agent graph, and `/llms.txt`, rendering a 0–100 score and interactive SVG coordinator-to-worker topology graph.
2. **Browser-Native Cryptographic Trust (`Ed25519`)**: Uses standard Web Crypto (`crypto.subtle`) to generate keypairs locally, sign portable NANDA-style `AgentCard` envelopes (`OAW1.<payload>.<sig>`), and reject tampered cross-site payloads without ever transmitting private keys.
3. **Token-Budget Governance (`TokenGuard`)**: Estimates Latin/CJK token counts, USD spend across frontier & Mozilla Otari models, and redacts/blocks secret leaks before cross-agent LLM handoffs.
4. **Zero-Proxy Public API Orchestration**: Demonstrates a live 4-agent traced browser workflow querying official open APIs (Crossref, Apple iTunes) directly from standard browser `fetch()`.

## Run Tests Locally

```bash
node --test test/*.test.mjs
```
