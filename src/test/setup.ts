import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// Spec-compliant in-memory localStorage (handles Node 25+ where global localStorage is undefined without --localstorage-file)
class MemoryStorage implements Storage {
  private store = new Map<string, string>();
  get length(): number {
    return this.store.size;
  }
  clear(): void {
    this.store.clear();
  }
  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null;
  }
  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.store.delete(key);
  }
  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
}

const memoryStorage = new MemoryStorage();
Object.defineProperty(globalThis, 'localStorage', {
  value: memoryStorage,
  configurable: true,
  writable: true,
});
if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'localStorage', {
    value: memoryStorage,
    configurable: true,
    writable: true,
  });
}

// Clean up DOM after every test
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

// Polyfill Element.prototype.scrollTo for jsdom
if (typeof Element !== 'undefined' && !Element.prototype.scrollTo) {
  Element.prototype.scrollTo = function scrollTo(
    optionsOrX?: ScrollToOptions | number,
    y?: number
  ) {
    if (typeof optionsOrX === 'number') {
      this.scrollLeft = optionsOrX;
      if (typeof y === 'number') this.scrollTop = y;
    } else if (optionsOrX) {
      if (typeof optionsOrX.left === 'number') this.scrollLeft = optionsOrX.left;
      if (typeof optionsOrX.top === 'number') this.scrollTop = optionsOrX.top;
    }
  };
}

// Polyfill PointerEvent on top of MouseEvent in jsdom so clientX/clientY/pointerId work cleanly
if (typeof window !== 'undefined' && typeof window.PointerEvent === 'undefined') {
  class JsdomPointerEvent extends MouseEvent {
    pointerId: number;
    pointerType: string;
    constructor(type: string, params: PointerEventInit = {}) {
      super(type, params);
      this.pointerId = params.pointerId ?? 1;
      this.pointerType = params.pointerType ?? 'touch';
    }
  }
  Object.defineProperty(window, 'PointerEvent', {
    value: JsdomPointerEvent,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'PointerEvent', {
    value: JsdomPointerEvent,
    configurable: true,
    writable: true,
  });
}

// Polyfill PointerCapture APIs for jsdom (used by AlphabetIndexRail & pager mouse-drag)
if (typeof HTMLElement !== 'undefined') {
  const captured = new WeakMap<Element, Set<number>>();
  if (!HTMLElement.prototype.setPointerCapture) {
    HTMLElement.prototype.setPointerCapture = function (pointerId: number) {
      let set = captured.get(this);
      if (!set) {
        set = new Set();
        captured.set(this, set);
      }
      set.add(pointerId);
    };
  }
  if (!HTMLElement.prototype.releasePointerCapture) {
    HTMLElement.prototype.releasePointerCapture = function (pointerId: number) {
      captured.get(this)?.delete(pointerId);
    };
  }
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = function (pointerId: number) {
      return captured.get(this)?.has(pointerId) ?? false;
    };
  }
}
