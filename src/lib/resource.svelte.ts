import { untrack } from "svelte";
import { loadCache, saveCache } from "./storage";

// Stale-while-revalidate data source backed by localStorage.
//
// - The cached value is read synchronously while the component is created, so a cached section
//   renders on the very first frame with no skeleton.
// - A network request only happens when there is no cached value for the current inputs (`sig`),
//   or the cached value is older than `ttl`. While it runs, the old value stays on screen.
// - When the inputs change (another city, a new feed…) the cache slot is replaced, not appended to.

export type Resource<T> = {
    readonly data: T | null;
    readonly at: number;
    readonly loading: boolean;
    readonly error: string | null;
    /** Fetch now if the value is missing or stale (force = ignore the TTL). */
    refresh(force?: boolean): void;
};

type Options<T> = {
    /** Signature of everything the value depends on; null means "nothing to load". */
    sig: () => string | null;
    ttl: number;
    load: (signal: AbortSignal) => Promise<T>;
};

const defer = (fn: () => void) =>
    "requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 200 }) : setTimeout(fn, 0);

export function resource<T>(slot: string, opts: Options<T>): Resource<T> {
    const initialSig = opts.sig();
    const cached = loadCache<T>(slot);
    const hit = cached && cached.sig === initialSig ? cached : null;

    const r = $state({
        sig: initialSig,
        data: (hit?.value ?? null) as T | null,
        at: hit?.at ?? 0,
        loading: false,
        error: null as string | null,
    });

    let controller: AbortController | null = null;

    async function run(force: boolean) {
        const sig = r.sig;
        if (!sig) return;
        if (!force && r.data !== null && Date.now() - r.at < opts.ttl) return;
        if (!force && r.loading) return;

        controller?.abort();
        const ctrl = (controller = new AbortController());
        r.loading = true;
        try {
            const value = await opts.load(ctrl.signal);
            if (ctrl.signal.aborted || sig !== r.sig) return;
            r.data = value;
            r.at = Date.now();
            r.error = null;
            saveCache(slot, { sig, at: r.at, value: $state.snapshot(value) as T });
        } catch (err) {
            if (ctrl.signal.aborted || sig !== r.sig) return;
            r.error = err instanceof Error ? err.message : String(err);
        } finally {
            if (controller === ctrl) r.loading = false;
        }
    }

    let first = true;
    $effect(() => {
        const sig = opts.sig();
        untrack(() => {
            if (sig !== r.sig) {
                controller?.abort();
                const c = loadCache<T>(slot);
                const match = c && c.sig === sig ? c : null;
                r.sig = sig;
                r.data = match?.value ?? null;
                r.at = match?.at ?? 0;
                r.error = null;
                r.loading = false;
            }
            if (first) {
                // Let the first frame paint before any network work starts.
                first = false;
                defer(() => run(false));
            } else {
                run(false);
            }
        });
    });

    return {
        get data() {
            return r.data;
        },
        get at() {
            return r.at;
        },
        get loading() {
            return r.loading;
        },
        get error() {
            return r.error;
        },
        refresh(force = false) {
            run(force);
        },
    };
}
