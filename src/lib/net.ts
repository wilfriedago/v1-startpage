import { load, save } from './storage'

// Requests from a file:// page have a "null" origin, so only servers that send
// `Access-Control-Allow-Origin: *` answer directly (Open-Meteo does; most RSS feeds and YouTube
// don't). For those we go through the configured proxy, and remember the host so the next tab
// skips the doomed direct attempt.

const TIMEOUT = 10_000

/** In the extension build every site can be read directly: no proxy, no failed first attempt. */
export const DIRECT = import.meta.env.MODE === 'extension'
const proxiedHosts = new Set(load<string[]>('proxied-hosts') ?? [])

export interface GetOptions {
    signal?: AbortSignal
    timeout?: number
    /** Stop reading as soon as the text so far matches; the body can be huge (YouTube pages). */
    until?: RegExp
}

async function get(url: string, { signal, timeout = TIMEOUT }: GetOptions): Promise<Response> {
    const t = AbortSignal.timeout(timeout)
    try {
        const res = await fetch(url, { signal: signal ? AbortSignal.any([signal, t]) : t, credentials: 'omit' })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res
    } catch (err) {
        throw friendly(err)
    }
}

function friendly(err: unknown): unknown {
    return err instanceof DOMException && err.name === 'TimeoutError'
        ? new Error('Took too long to answer. The site or the proxy may be slow.')
        : err
}

async function read(res: Response, until?: RegExp): Promise<string> {
    if (!until || !res.body) return res.text()
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
    let text = ''
    try {
        for (;;) {
            // oxlint-disable-next-line no-await-in-loop -- a stream is read chunk by chunk, in order
            const { done, value } = await reader.read()
            if (done) return text
            text += value
            if (until.test(text.slice(-value.length - 200))) return text
        }
    } catch (err) {
        throw friendly(err)
    } finally {
        reader.cancel().catch(() => {})
    }
}

export async function getJSON<T>(url: string, signal?: AbortSignal): Promise<T> {
    return (await get(url, { signal })).json() as Promise<T>
}

/** Fetch text, falling back to the proxy when the server doesn't allow cross-origin reads. */
export async function getText(url: string, proxy: string, opts: GetOptions | AbortSignal = {}): Promise<string> {
    const o = opts instanceof AbortSignal ? { signal: opts } : opts
    if (DIRECT) return read(await get(url, o), o.until)
    const host = new URL(url).host
    if (!proxiedHosts.has(host)) {
        try {
            return await read(await get(url, o), o.until)
        } catch (err) {
            if (o.signal?.aborted) throw err
            // A CORS rejection surfaces as a TypeError; HTTP errors are real failures.
            if (!(err instanceof TypeError) || !proxy) throw err
            proxiedHosts.add(host)
            save('proxied-hosts', [...proxiedHosts])
        }
    }
    if (!proxy) throw new Error('This site needs a proxy (see Feed proxy in Settings)')
    return read(await get(proxy + encodeURIComponent(url), o), o.until)
}

export function parseXML(text: string): Document {
    const doc = new DOMParser().parseFromString(text, 'text/xml')
    if (doc.getElementsByTagName('parsererror').length) throw new Error('Not a valid feed')
    return doc
}

/** Normalise user input like "kagi.com" into an absolute https URL. */
export function toURL(input: string): URL | null {
    const s = input.trim()
    if (!s) return null
    try {
        return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`)
    } catch {
        return null
    }
}
