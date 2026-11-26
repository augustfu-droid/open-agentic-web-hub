import {
  auditLiveSite,
  estimateTokenBudget,
  generateEd25519Keypair,
  searchPublicKnowledge,
  signAgentCard,
} from './lib/core.mjs';

const HUB_STATE = {
  hubName: 'Kestrel Open Agentic Web Hub',
  origin: typeof window !== 'undefined' ? new URL('./', window.location.href).href : 'https://augustfu-droid.github.io/open-agentic-web-hub/',
  specProfile: 'Worldwide Agentic Web MVP Profile 0.3',
  companionNpmMcp: 'https://www.npmjs.com/package/tokenguard-mcp',
  githubRepo: 'https://github.com/augustfu-droid/open-agentic-web-hub',
  latestAuditScore: null,
  latestPublicJwk: null,
  latestSignedEnvelopePreview: null,
};

export function registerActions(actions) {
  actions.register({
    name: 'get_hub_state',
    description: 'Read Kestrel Open Agentic Web Hub metadata, live origin URL, supported capabilities, companion OSS links, and latest in-tab audit/signing state.',
    effect: 'read',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    execute() {
      return { ok: true, ...HUB_STATE, timestamp: new Date().toISOString() };
    },
  });

  actions.register({
    name: 'audit_agentic_site',
    description: 'Fetch and validate a CORS-enabled Open Agentic website (defaults to this hub) for agent-manifest.json, .network.json/.hocon, links.json, /llms.txt, and CORS accessibility.',
    effect: 'read',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        siteUrl: {
          type: 'string',
          description: 'Optional public https:// base URL of an agentic website. Defaults to this live hub.',
        },
      },
    },
    async execute(args = {}) {
      const target = args.siteUrl && String(args.siteUrl).trim()
        ? String(args.siteUrl).trim()
        : HUB_STATE.origin;
      const report = await auditLiveSite(target);
      HUB_STATE.latestAuditScore = report.score;
      return { ok: true, siteUrl: target, ...report };
    },
  });

  actions.register({
    name: 'estimate_token_budget',
    description: 'Run TokenGuard deterministic Latin/CJK token counter, USD cost estimate, and API secret leak check on a prompt or context snippet.',
    effect: 'read',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['text'],
      properties: {
        text: {
          type: 'string',
          maxLength: 50000,
          description: 'Text or prompt context to evaluate.',
        },
        model: {
          type: 'string',
          enum: ['gemini-2.5-pro', 'claude-sonnet-4', 'gpt-5', 'llama-3.3-70b-otari'],
          description: 'Target LLM pricing profile.',
        },
        budgetLimit: {
          type: 'integer',
          minimum: 100,
          maximum: 200000,
          description: 'Maximum token budget ceiling (default 4000).',
        },
      },
    },
    execute(args) {
      return {
        ok: true,
        ...estimateTokenBudget(args.text, args.model || 'gemini-2.5-pro', args.budgetLimit || 4000),
      };
    },
  });

  actions.register({
    name: 'search_public_knowledge',
    description: 'Query official CORS-enabled public APIs directly from the browser: scholarly papers from Crossref or iOS apps from Apple iTunes.',
    effect: 'read',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['query', 'source'],
      properties: {
        query: {
          type: 'string',
          maxLength: 200,
          description: 'Search keywords.',
        },
        source: {
          type: 'string',
          enum: ['papers', 'appstore'],
          description: 'Public API source: "papers" (Crossref Works API) or "appstore" (Apple iTunes Search API).',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 10,
          description: 'Maximum results (1 to 10, default 5).',
        },
      },
    },
    async execute(args) {
      return searchPublicKnowledge(args.query, args.source, args.limit || 5);
    },
  });

  actions.register({
    name: 'sign_agent_card',
    description: 'Generate a fresh browser-local Web Crypto Ed25519 keypair and sign a portable OAW1.<payload>.<sig> AgentCard envelope. Private key stays strictly in tab memory.',
    effect: 'write',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        agentId: {
          type: 'string',
          maxLength: 80,
          description: 'Agent identifier to embed in the signed AgentCard (default "kestrel_hub_assistant").',
        },
      },
    },
    async execute(args = {}) {
      const { keyPair, publicJwk } = await generateEd25519Keypair();
      const card = {
        agentId: (args.agentId && String(args.agentId).trim()) || 'kestrel_hub_assistant',
        origin: HUB_STATE.origin,
        issuedAt: new Date().toISOString(),
        protocol: 'open-agentic-web/0.3',
      };
      const envelope = await signAgentCard(card, keyPair.privateKey);
      HUB_STATE.latestPublicJwk = publicJwk;
      HUB_STATE.latestSignedEnvelopePreview = `${envelope.slice(0, 48)}...`;
      return { ok: true, card, publicJwk, envelope };
    },
  });
}
