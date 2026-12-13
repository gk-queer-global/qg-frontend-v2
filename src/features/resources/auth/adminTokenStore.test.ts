import { ADMIN_TOKEN_KEY, MemoryAdminTokenStore, SessionAdminTokenStore } from './adminTokenStore';

describe('MemoryAdminTokenStore', () => {
  it('writes, reads and clears', () => {
    const store = new MemoryAdminTokenStore();
    expect(store.read()).toBeNull();
    store.write('t');
    expect(store.read()).toBe('t');
    store.clear();
    expect(store.read()).toBeNull();
  });
});

describe('SessionAdminTokenStore', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it('keeps the token in sessionStorage and never in localStorage', () => {
    const store = new SessionAdminTokenStore();
    store.write('secret');
    expect(window.sessionStorage.getItem(ADMIN_TOKEN_KEY)).toBe('secret');
    expect(window.localStorage.length).toBe(0);
    expect(new SessionAdminTokenStore().read()).toBe('secret');
    store.clear();
    expect(window.sessionStorage.getItem(ADMIN_TOKEN_KEY)).toBeNull();
  });

  it('falls back to memory when storage throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
      removeItem: () => {
        throw new Error('denied');
      },
    } as unknown as Storage;
    const store = new SessionAdminTokenStore(broken);
    store.write('secret');
    expect(store.read()).toBe('secret');
    store.clear();
    expect(store.read()).toBeNull();
  });

  it('uses memory when no storage exists', () => {
    const store = new SessionAdminTokenStore(null);
    store.write('secret');
    expect(store.read()).toBe('secret');
  });
});
