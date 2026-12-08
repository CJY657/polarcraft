// Expose window.__GA__ synchronously before locale and WebGL initialization.
(() => {
  const query = new URLSearchParams(location.search);
  const seed = Number(query.get('seed')) || 1;
  const kernel = window.GAKernel(window.GAME_RULES);
  kernel.api.reset(seed);
  window.__GA__ = kernel.api;
  window.GACalcite = { query, seed, kernel };
})();
