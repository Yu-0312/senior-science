/* Optional map badges. Replay stored observations off the main thread
   using the actual lab predicates. No score, identity or storage writes. */
"use strict";
// Shared experiment scripts expose their model on window. With a null
// diagram target the same model can run in a worker without a document.
self.window = self;
const query = self.location.search;
importScripts(...["engine", "catalog", "scene", "studio", "mech-studio", "wave-studio",
  "em-studio", "instruments"].map(name => name + ".js" + query));
const studio = self.ProbeLab.studio;
self.onmessage = event => {
  const results = [];
  for (const [id, version, raw] of event.data) {
    const spec = studio.labs.get(id);
    if (!spec || typeof raw !== "string" || (version !== 3 && !(version === 2 && spec.compatible))) continue;
    try {
      const {steps, proof} = studio.load(spec, raw);
      if (proof) results.push([id, {complete: true}]);
      else if (steps.length > 1) {
        const {state} = steps.at(-1);
        results.push([id, {phase: state.prior.length + 1, count: spec.stages.length}]);
      }
    } catch { /* Keep the rest of the map usable if one record is corrupt. */ }
  }
  self.postMessage(results);
};
