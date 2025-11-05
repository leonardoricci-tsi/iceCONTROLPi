const STORAGE_KEY = 'ice-control/product-images';

type ImageMap = Record<string, string>;

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function readStore(): ImageMap {
  if (!isBrowser()) {
    return {};
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') {
      return parsed as ImageMap;
    }
  } catch {
    // ignore parse errors
  }
  return {};
}

function writeStore(data: ImageMap): void {
  if (!isBrowser()) {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // storage could be full or disabled; fail silently
  }
}

export const ProductImageStore = {
  get(id: string): string | null {
    return readStore()[id] ?? null;
  },

  set(id: string, dataUrl: string): void {
    if (!id || !dataUrl) {
      return;
    }
    const current = readStore();
    current[id] = dataUrl;
    writeStore(current);
  },

  remove(id: string): void {
    const current = readStore();
    if (current[id]) {
      delete current[id];
      writeStore(current);
    }
  },
};

