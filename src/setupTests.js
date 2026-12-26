// jest-dom adds custom jest matchers for asserting on DOM nodes.
import "@testing-library/jest-dom";
import { toHaveNoViolations } from "jest-axe";
import { afterEach, beforeEach, vi } from "vitest";

expect.extend(toHaveNoViolations);

// Vitest exposes `vi`; tests written for Jest use the `jest` global.
globalThis.jest = vi;

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({ profileThumbnail: "", messages: 0 }),
      }),
    ),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});