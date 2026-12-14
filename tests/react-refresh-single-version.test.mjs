// GKT-2216: `npm start` fails with ~50 "Module not found ... falls outside of
// the project src/ directory" errors when a react-refresh other than the one
// react-scripts allows is hoisted to node_modules/. These checks keep exactly
// one copy, inside react-scripts' own range.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  installedCopies,
  installedVersions,
  declaredRange,
  satisfiesCaretOrExact,
} from "../scripts/lockfile-versions.mjs";

const readJson = (rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), "utf8"));

// Unit: the lockfile reader.

const twoCopies = {
  packages: {
    "": { name: "app" },
    "node_modules/react-refresh": { version: "0.19.0" },
    "node_modules/react-scripts": { version: "5.0.1", dependencies: { "react-refresh": "^0.11.0" } },
    "node_modules/react-scripts/node_modules/react-refresh": { version: "0.11.0" },
    "node_modules/not-react-refresh": { version: "1.0.0" },
  },
};

test("finds every copy, nested ones included, and ignores look-alike names", () => {
  assert.deepEqual(
    [...installedCopies(twoCopies, "react-refresh").keys()].sort(),
    ["node_modules/react-refresh", "node_modules/react-scripts/node_modules/react-refresh"],
  );
  assert.deepEqual(installedVersions(twoCopies, "react-refresh"), ["0.11.0", "0.19.0"]);
});

test("reads the range a dependent declares", () => {
  assert.equal(declaredRange(twoCopies, "react-scripts", "react-refresh"), "^0.11.0");
  assert.equal(declaredRange(twoCopies, "react-scripts", "react"), undefined);
  assert.equal(declaredRange(twoCopies, "missing", "react-refresh"), undefined);
});

test("refuses a lockfile without a packages map", () => {
  assert.throws(() => installedCopies({ dependencies: {} }, "x"), TypeError);
});

test("caret ranges follow npm's 0.x rule", () => {
  assert.equal(satisfiesCaretOrExact("0.11.0", "^0.11.0"), true);
  assert.equal(satisfiesCaretOrExact("0.11.5", "^0.11.0"), true);
  assert.equal(satisfiesCaretOrExact("0.19.0", "^0.11.0"), false);
  assert.equal(satisfiesCaretOrExact("0.10.9", "^0.11.0"), false);
  assert.equal(satisfiesCaretOrExact("5.2.0", "^5.0.1"), true);
  assert.equal(satisfiesCaretOrExact("6.0.0", "^5.0.1"), false);
  assert.equal(satisfiesCaretOrExact("0.0.3", "^0.0.3"), true);
  assert.equal(satisfiesCaretOrExact("0.0.4", "^0.0.3"), false);
  assert.equal(satisfiesCaretOrExact("0.11.0", "0.11.0"), true);
  assert.throws(() => satisfiesCaretOrExact("0.11.0", "~0.11.0"), RangeError);
});

// Integration: this repo's real package.json and package-lock.json.

const lock = readJson("../package-lock.json");
const pkg = readJson("../package.json");

test("exactly one react-refresh is installed", () => {
  const copies = installedCopies(lock, "react-refresh");
  assert.deepEqual(
    [...copies.keys()],
    ["node_modules/react-refresh"],
    `expected one hoisted copy, found: ${JSON.stringify(Object.fromEntries(copies))}`,
  );
});

test("the installed react-refresh is inside the range react-scripts declares", () => {
  const range = declaredRange(lock, "react-scripts", "react-refresh");
  assert.ok(range, "react-scripts declares no react-refresh range; recheck GKT-2216 before removing this test");
  const [version] = installedVersions(lock, "react-refresh");
  assert.ok(satisfiesCaretOrExact(version, range), `react-refresh ${version} is outside react-scripts' ${range}`);
});

test("package.json pins the override to the same version the lockfile installs", () => {
  assert.equal(pkg.overrides && pkg.overrides["react-refresh"], installedVersions(lock, "react-refresh")[0]);
});
