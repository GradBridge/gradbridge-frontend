import '@testing-library/jest-dom/vitest';
import { expect, afterEach } from 'vitest';
import { cleanup, configure } from '@testing-library/react';
import * as axeMatchers from 'vitest-axe/matchers';

expect.extend(axeMatchers);
// the first lazy route import can take a while under load
configure({ asyncUtilTimeout: 5000 });

afterEach(() => cleanup());

// jsdom gaps
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}
window.HTMLElement.prototype.scrollIntoView = () => {};
