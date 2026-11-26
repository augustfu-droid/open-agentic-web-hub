import {
  auditLiveSite,
  estimateTokenBudget,
  searchPublicKnowledge,
} from '../lib/core.mjs';

/**
 * Shared read-only public actions exposed cross-origin to peer Open Agentic websites
 * via bridge/action-bridge.html. Only exposes public, non-private utilities (`"*"`).
 */
export function registerActions(actions) {
  actions.register({
    name: 'get_hub_state',
    description: 'Read public metadata and capabilities of Kestrel Open Agentic Web Hub.',
    effect: 'read',
    availability: 'bridge',
    callerOrigins: ['*'],
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    execute() {
      return {
        ok: true,
        hubName: 'Kestrel Open Agentic Web Hub',
        origin: new URL('../', import.meta.url).href,
        specProfile: 'Worldwide Agentic Web MVP Profile 0.3',
        sharedTools: ['get_hub_state', 'audit_agentic_site', 'estimate_token_budget', 'search_public_knowledge'],
      };
    },
  });

  actions.register({
    name: 'audit_agentic_site',
    description: 'Audit any CORS-enabled Open Agentic website for MVP Profile 0.3 conformance.',
    effect: 'read',
    availability: 'bridge',
    callerOrigins: ['*'],
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: { siteUrl: { type: 'string' } },
    },
    async execute(args = {}) {
      const target = (args.siteUrl && String(args.siteUrl).trim()) || new URL('../', import.meta.url).href;
      return { ok: true, siteUrl: target, ...(await auditLiveSite(target)) };
    },
  });

  actions.register({
    name: 'estimate_token_budget',
    description: 'Estimate Latin/CJK tokens, USD model cost, and detect secret leaks via TokenGuard.',
    effect: 'read',
    availability: 'bridge',
    callerOrigins: ['*'],
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['text'],
      properties: {
        text: { type: 'string', maxLength: 50000 },
        model: { type: 'string', enum: ['gemini-2.5-pro', 'claude-sonnet-4', 'gpt-5', 'llama-3.3-70b-otari'] },
        budgetLimit: { type: 'integer', minimum: 100, maximum: 200000 },
      },
    },
    execute(args) {
      return { ok: true, ...estimateTokenBudget(args.text, args.model || 'gemini-2.5-pro', args.budgetLimit || 4000) };
    },
  });

  actions.register({
    name: 'search_public_knowledge',
    description: 'Search official public Crossref scholarly papers or Apple iTunes iOS apps.',
    effect: 'read',
    availability: 'bridge',
    callerOrigins: ['*'],
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['query', 'source'],
      properties: {
        query: { type: 'string', maxLength: 200 },
        source: { type: 'string', enum: ['papers', 'appstore'] },
        limit: { type: 'integer', minimum: 1, maximum: 10 },
      },
    },
    async execute(args) {
      return searchPublicKnowledge(args.query, args.source, args.limit || 5);
    },
  });
}
