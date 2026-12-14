// Reads an npm v2/v3 package-lock.json object and answers which versions of a
// package are installed, and where. Used to guard against two copies of a
// package that Create React App's ModuleScopePlugin needs to be single
// (react-refresh: see GKT-2216).

const NODE_MODULES = "node_modules/";

/**
 * Every installed copy of `name`, keyed by its lockfile path.
 * @param {{packages?: Record<string, {version?: string}>}} lock
 * @param {string} name
 * @returns {Map<string, string>} lockfile path -> version
 */
export function installedCopies(lock, name) {
  if (!lock || typeof lock.packages !== "object" || lock.packages === null) {
    throw new TypeError("expected a package-lock.json object with a `packages` map (lockfileVersion 2 or 3)");
  }
  const suffix = NODE_MODULES + name;
  const copies = new Map();
  for (const [path, entry] of Object.entries(lock.packages)) {
    if (path === suffix || path.endsWith("/" + suffix)) {
      copies.set(path, entry && entry.version);
    }
  }
  return copies;
}

/**
 * The distinct versions of `name` in the lockfile, sorted.
 * @returns {string[]}
 */
export function installedVersions(lock, name) {
  return [...new Set(installedCopies(lock, name).values())].sort();
}

/**
 * The version range that the installed package `dependent` declares for `name`
 * in the lockfile, or undefined when it declares none.
 */
export function declaredRange(lock, dependent, name) {
  const entry = lock.packages && lock.packages[NODE_MODULES + dependent];
  if (!entry) return undefined;
  for (const field of ["dependencies", "optionalDependencies", "peerDependencies"]) {
    if (entry[field] && entry[field][name]) return entry[field][name];
  }
  return undefined;
}

/**
 * True when `version` satisfies a caret range (`^x.y.z`) or an exact version.
 * Covers the ranges react-scripts uses; anything else is refused rather than
 * guessed.
 */
export function satisfiesCaretOrExact(version, range) {
  const parse = (v) => {
    const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v);
    if (!m) throw new RangeError(`unsupported version: ${v}`);
    return m.slice(1).map(Number);
  };
  if (!range.startsWith("^")) {
    parse(range); // refuses ~, >=, x-ranges and the like
    return version === range;
  }
  const [rMaj, rMin, rPat] = parse(range.slice(1));
  const [maj, min, pat] = parse(version);
  const cmp = maj - rMaj || min - rMin || pat - rPat;
  if (cmp < 0) return false;
  if (rMaj > 0) return maj === rMaj;
  if (rMin > 0) return maj === 0 && min === rMin;
  return maj === 0 && min === 0 && pat === rPat;
}
