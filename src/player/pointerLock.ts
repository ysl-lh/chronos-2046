let target: HTMLElement | null = null;

export const isTouchDevice = () =>
  typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window);

export function registerLockTarget(el: HTMLElement | null) {
  target = el;
}

const lockDisabled = () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('nolock');

export function lockAvailable() {
  return !lockDisabled() && !isTouchDevice() && !!target && 'requestPointerLock' in target;
}

export function requestLock() {
  if (!lockAvailable() || document.pointerLockElement === target) return;
  try {
    const r = target!.requestPointerLock() as unknown;
    if (r instanceof Promise) r.catch(() => undefined);
  } catch {
    return;
  }
}

export function releaseLock() {
  if (document.pointerLockElement) document.exitPointerLock();
}
