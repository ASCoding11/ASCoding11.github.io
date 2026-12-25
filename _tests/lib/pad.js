/* A controller made of nothing, for the tests: __pad.plug('xbox'), __pad.set({ a: 1, lx: 0.5 }), __pad.unplug(). */
(() => {
  const IDS = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'view', 'menu', 'ls', 'rs', 'up', 'down', 'left', 'right', 'home'], AX = ['lx', 'ly', 'rx', 'ry'];
  const NAMES = { xbox: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', ps: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', nintendo: 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)' };
  let pad = null, v = {};
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad ? { ...pad, buttons: IDS.map(k => ({ value: +v[k] || 0, pressed: (+v[k] || 0) > 0.1, touched: !!v[k] })), axes: AX.map(k => +v[k] || 0) } : null, null, null, null] });
  const say = (t, g) => { const e = new Event(t); e.gamepad = g; dispatchEvent(e); };
  // a French keyboard, for the names of the keys: sessionStorage.__fr
  try { if (sessionStorage.__fr) Object.defineProperty(navigator, 'keyboard', { configurable: true, value: { getLayoutMap: async () => new Map([['KeyW', 'z'], ['KeyA', 'q'], ['KeyS', 's'], ['KeyD', 'd'], ['KeyQ', 'a']]) } }); } catch (e) {}
  window.__pad = {
    plug(kind = 'xbox') { v = {}; pad = { id: NAMES[kind] || kind, index: 0, connected: true, mapping: 'standard', timestamp: 0 }; say('gamepadconnected', { ...pad, buttons: IDS.map(() => ({ value: 0 })), axes: [0, 0, 0, 0] }); },
    unplug() { const g = { ...pad, connected: false, buttons: [], axes: [] }; pad = null; say('gamepaddisconnected', g); },
    set(o) { v = o || {}; }
  };
})();
