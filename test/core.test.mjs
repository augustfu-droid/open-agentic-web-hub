import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  estimateTokenBudget,
  generateEd25519Keypair,
  parseNetworkTopology,
  signAgentCard,
  validateAgenticSiteBundle,
  verifyAgentCard,
} from '../lib/core.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('MVP Profile 0.3 conformance artifacts pass validation with 100/100 score', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'agent-manifest.json'), 'utf8'));
  const links = JSON.parse(fs.readFileSync(path.join(ROOT, 'links.json'), 'utf8'));
  const networkText = fs.readFileSync(path.join(ROOT, 'kestrel_hub.network.json'), 'utf8');
  const llmsText = fs.readFileSync(path.join(ROOT, 'llms.txt'), 'utf8');
  const hasWellKnown = fs.existsSync(path.join(ROOT, '.well-known', 'nsdeploy.json'));

  const report = validateAgenticSiteBundle({
    manifest,
    links,
    networkText,
    llmsText,
    hasWellKnown,
    corsHeader: '*',
  });

  assert.equal(hasWellKnown, true);
  assert.equal(report.score, 100);
  assert.equal(report.grade, 'A+');
  assert.equal(report.topology.valid, true);
  assert.equal(report.topology.nodes.length, 6); // front_man + 5 website_* site actions
  assert.equal(report.topology.edges.length, 5);
});

test('Web Crypto Ed25519 AgentCard signing verifies authentic payloads and rejects tampering', async () => {
  const { keyPair, publicJwk } = await generateEd25519Keypair();
  const card = { agentId: 'kestrel_hub_assistant', origin: 'https://augustfu-droid.github.io/open-agentic-web-hub/' };
  const envelope = await signAgentCard(card, keyPair.privateKey);
  assert.ok(envelope.startsWith('OAW1.'));

  const ok = await verifyAgentCard(envelope, publicJwk);
  assert.equal(ok.valid, true);
  assert.equal(ok.payload.agentId, 'kestrel_hub_assistant');

  const parts = envelope.split('.');
  const tampered = `${parts[0]}.${parts[1].slice(0, -1)}${parts[1].endsWith('A') ? 'B' : 'A'}.${parts[2]}`;
  const bad = await verifyAgentCard(tampered, publicJwk);
  assert.equal(bad.valid, false);
});

test('estimateTokenBudget flags secrets and computes CJK + Latin token counts', () => {
  const clean = estimateTokenBudget('Open Agentic Web 开放智能体网络', 'gemini-2.5-pro', 1000);
  assert.equal(clean.safeToForward, true);
  assert.ok(clean.estimatedTokens >= 10);

  const leaky = estimateTokenBudget('token=ghp_1234567890123456789012345', 'gpt-5', 1000);
  assert.equal(leaky.safeToForward, false);
  assert.ok(leaky.secretHits.includes('github_pat'));

  const invalidTopo = parseNetworkTopology('{ broken');
  assert.equal(invalidTopo.valid, false);
});
