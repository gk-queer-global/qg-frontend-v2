/**
 * Where the moderator's admin token lives in the browser. It is never put in
 * localStorage or a cookie: only in memory or in sessionStorage, which the
 * browser clears when the tab closes.
 */
export interface AdminTokenStore {
  read(): string | null;
  write(token: string): void;
  clear(): void;
}

/** Keeps the token in memory only; it is gone on reload. */
export class MemoryAdminTokenStore implements AdminTokenStore {
  private token: string | null = null;

  read(): string | null {
    return this.token;
  }

  write(token: string): void {
    this.token = token;
  }

  clear(): void {
    this.token = null;
  }
}

export const ADMIN_TOKEN_KEY = 'qg.adminToken';

/**
 * Keeps the token in sessionStorage so it survives a reload of the same tab.
 * Falls back to memory when sessionStorage is unavailable (private mode,
 * storage disabled).
 */
export class SessionAdminTokenStore implements AdminTokenStore {
  private readonly storage: Storage | null;

  private readonly fallback = new MemoryAdminTokenStore();

  constructor(storage: Storage | null = SessionAdminTokenStore.defaultStorage()) {
    this.storage = storage;
  }

  read(): string | null {
    try {
      return this.storage ? this.storage.getItem(ADMIN_TOKEN_KEY) : this.fallback.read();
    } catch {
      return this.fallback.read();
    }
  }

  write(token: string): void {
    try {
      if (this.storage) {
        this.storage.setItem(ADMIN_TOKEN_KEY, token);
        return;
      }
    } catch {
      // fall through to memory
    }
    this.fallback.write(token);
  }

  clear(): void {
    try {
      this.storage?.removeItem(ADMIN_TOKEN_KEY);
    } catch {
      // nothing stored there
    }
    this.fallback.clear();
  }

  private static defaultStorage(): Storage | null {
    try {
      return typeof window !== 'undefined' ? window.sessionStorage : null;
    } catch {
      return null;
    }
  }
}
