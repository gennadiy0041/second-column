// The worker of the model may talk to this site and to nobody else. The browser does not hand the policy of the page to a worker
// that starts from its own file, so the worker closes the doors itself, before the runtime of the model is loaded.

export const sameSite = (to, home) => { try { const u = new URL(typeof to === 'object' && to && 'url' in to ? to.url : String(to), home); return u.origin === new URL(home).origin; } catch { return false; } };

export function stayHome(g, home) {
  const load = g.fetch?.bind(g);
  if (load) g.fetch = (to, more) => (sameSite(to, home) ? load(to, more) : Promise.reject(new TypeError('This page sends nothing to other sites.')));
  for (const k of ['XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'EventSource', 'WebTransport', 'RTCPeerConnection', 'Worker', 'importScripts']) {
    if (k in g) try { Object.defineProperty(g, k, { value: undefined, configurable: false, writable: false }); } catch { /* this browser does not let it go */ }
  }
}

if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) stayHome(globalThis, globalThis.location.href);
