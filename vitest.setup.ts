import "@testing-library/jest-dom";

const createMemoryStorage = (): Storage => {
  const store = new Map<string, string>();

  return {
    get length(): number {
      return store.size;
    },
    clear: (): void => {
      store.clear();
    },
    getItem: (key: string): string | null => {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    key: (index: number): string | null => {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem: (key: string): void => {
      store.delete(key);
    },
    setItem: (key: string, value: string): void => {
      store.set(key, String(value));
    },
  };
};

const ensureValidLocalStorage = (): void => {
  if (
    typeof globalThis.localStorage === "undefined" ||
    typeof globalThis.localStorage?.clear !== "function"
  ) {
    const fallbackStorage = createMemoryStorage();
    Object.defineProperty(globalThis, "localStorage", {
      value: fallbackStorage,
      configurable: true,
      writable: true,
    });
    if (typeof window !== "undefined") {
      Object.defineProperty(window, "localStorage", {
        value: fallbackStorage,
        configurable: true,
        writable: true,
      });
    }
  }
};

ensureValidLocalStorage();
