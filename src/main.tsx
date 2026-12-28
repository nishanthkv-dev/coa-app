import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

// Lightweight ES2021/ES2022 polyfill guards for Android 8-10 WebViews (Chrome 79+ target).
// Note: pdfjs-dist/legacy bundles its own transferable-aware structuredClone fallback.
const objCtor = Object as unknown as Record<string, unknown>;
if (typeof objCtor.hasOwn !== 'function') {
  Object.defineProperty(Object, 'hasOwn', {
    value(target: object, key: PropertyKey): boolean {
      return Object.prototype.hasOwnProperty.call(target, key);
    },
    writable: true,
    configurable: true,
  });
}

const arrProto = Array.prototype as unknown as Record<string, unknown>;
if (typeof arrProto.at !== 'function') {
  Object.defineProperty(Array.prototype, 'at', {
    value<T>(this: T[], index: number): T | undefined {
      const len = this.length >>> 0;
      let k = Math.trunc(Number(index) || 0);
      if (k < 0) k += len;
      if (k < 0 || k >= len) return undefined;
      return this[k];
    },
    writable: true,
    configurable: true,
  });
}

const strProto = String.prototype as unknown as Record<string, unknown>;
if (typeof strProto.replaceAll !== 'function') {
  Object.defineProperty(String.prototype, 'replaceAll', {
    value(
      this: string,
      search: string | RegExp,
      replaceValue: string | ((substring: string, ...args: unknown[]) => string),
    ): string {
      if (search instanceof RegExp) {
        if (!search.global) {
          throw new TypeError('String.prototype.replaceAll called with a non-global RegExp argument');
        }
        return this.replace(search, replaceValue as never);
      }
      const escaped = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return this.replace(new RegExp(escaped, 'g'), replaceValue as never);
    },
    writable: true,
    configurable: true,
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
