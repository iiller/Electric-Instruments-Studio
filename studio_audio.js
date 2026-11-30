(() => {
  const contexts = new Set();
  window.createStudioAudioContext = () => {
    const Context = window.AudioContext || window.webkitAudioContext;
    let context;
    try { context = new Context({ latencyHint: 'interactive' }); }
    catch { context = new Context(); }
    contexts.add(context);
    return context;
  };
  window.studioLatencyText = context => {
    const values = [context?.baseLatency, context?.outputLatency].filter(v => Number.isFinite(v) && v >= 0);
    return values.length ? `延迟约 ${Math.round(values.reduce((a, b) => a + b, 0) * 1000)} ms` : '延迟估算不可用';
  };
  const update = () => {
    const context = window.basslineInput?.context || [...contexts].find(c => c.state === 'running');
    document.querySelectorAll('[data-audio-latency]').forEach(node => {
      node.textContent = context ? window.studioLatencyText(context) : '音频尚未启动';
    });
    for (const context of contexts) if (context.state === 'closed') contexts.delete(context);
  };
  setInterval(update, 1000);
})();
