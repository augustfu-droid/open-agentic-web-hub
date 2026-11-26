/**
 * Boots the official Worldwide Agentic Web MVP Profile 0.3 browser runtime
 * (Mozilla Otari BYOK + OpenRouter Connect + website_* Site Actions).
 */
export async function bootOfficialAssistant() {
  const status = document.querySelector('#assistant-status');
  const siteBase = new URL('./', import.meta.url).href;
  try {
    const { boot } = await import('./runtime/index.js');
    const booted = await boot('#agent-app', {
      originUrl: siteBase,
      sandboxWorkerUrl: new URL('runtime/sandbox-worker.js', siteBase).href,
    });
    const needsKey = !booted.engine.mockLLM
      && (!booted.engine.byokKey || booted.engine.byokKey === 'demo');
    if (status) {
      status.textContent = needsKey
        ? 'Official MVP 0.3 Runtime ready. Open "AI model settings" below to add your Mozilla Otari or OpenRouter key (or use the zero-key workbench tabs above).'
        : 'Official MVP 0.3 Runtime connected to Kestrel Open Agentic Web Hub.';
    }
    return booted.engine;
  } catch (err) {
    if (status) {
      status.textContent = 'Assistant runtime standby — all zero-key workbench tabs remain fully interactive.';
    }
    console.error('Official runtime boot warning:', err);
    return null;
  }
}

if (typeof window !== 'undefined') {
  bootOfficialAssistant();
}
