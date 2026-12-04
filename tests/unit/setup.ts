// Node 22+ ships its own global localStorage, which hides jsdom's unless --localstorage-file is set.
declare const jsdom: { window: { localStorage: Storage } } | undefined;

if (typeof globalThis.localStorage?.clear !== 'function' && typeof jsdom !== 'undefined') {
  Object.defineProperty(globalThis, 'localStorage', { value: jsdom.window.localStorage, configurable: true });
}
