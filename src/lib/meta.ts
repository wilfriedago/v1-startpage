import { ago, hhmm } from './time'

type Res = { data: unknown; at: number; loading: boolean; error: string | null }

/** The right-hand line of a section header: "2 new · updated 3 min ago" and friends. */
export function sectionMeta(
    res: Res,
    sources: number,
    noun: [string, string],
    fresh: number,
    now: number,
    hour12: boolean
): string {
    if (!sources) return `No ${noun[1]}`
    if (!res.data) return res.loading ? `Fetching ${sources} ${sources === 1 ? noun[0] : noun[1]}…` : ''
    const head = fresh ? `${fresh} new · ` : ''
    return res.error ? `${head}saved ${hhmm(res.at, hour12)}` : `${head}updated ${ago(res.at, now)}`
}
