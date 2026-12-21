// Thin, failure-tolerant wrapper around localStorage. Everything the page keeps between tabs
// (settings, cached API responses, "last seen" time) lives under the `sp:` prefix.

const PREFIX = "sp:";
const CACHE_PREFIX = `${PREFIX}c:`;

export function load<T>(key: string): T | null {
    try {
        const raw = localStorage.getItem(PREFIX + key);
        return raw ? (JSON.parse(raw) as T) : null;
    } catch {
        return null;
    }
}

export function save(key: string, value: unknown): void {
    try {
        localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
        // Quota exceeded or storage disabled: the page still works, it just won't remember.
    }
}

export type CacheEntry<T> = { sig: string; at: number; value: T };

export function loadCache<T>(slot: string): CacheEntry<T> | null {
    return load<CacheEntry<T>>(`c:${slot}`);
}

export function saveCache<T>(slot: string, entry: CacheEntry<T>): void {
    save(`c:${slot}`, entry);
}

export function clearCache(): void {
    try {
        for (let i = localStorage.length - 1; i >= 0; i--) {
            const key = localStorage.key(i);
            if (key?.startsWith(CACHE_PREFIX)) localStorage.removeItem(key);
        }
    } catch {
        // ignore
    }
}
