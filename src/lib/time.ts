// Date/time formatting built on Intl only: no date library in the bundle.

const formatters = new Map<string, Intl.DateTimeFormat>();

function fmt(locale: string, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    const key = locale + JSON.stringify(opts);
    let f = formatters.get(key);
    if (!f) {
        f = new Intl.DateTimeFormat(locale, opts);
        formatters.set(key, f);
    }
    return f;
}

function parts(date: Date, locale: string, opts: Intl.DateTimeFormatOptions) {
    const out: Record<string, string> = {};
    for (const p of fmt(locale, opts).formatToParts(date)) out[p.type] = p.value;
    return out;
}

export type ClockFace = { main: string; seconds: string; period: string };

export function clockFace(date: Date, tz: string, hour12: boolean): ClockFace {
    const p = parts(date, "en-US", {
        timeZone: tz,
        hour: hour12 ? "numeric" : "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: hour12 ? "h12" : "h23",
    });
    return {
        main: `${p.hour}:${p.minute}`,
        seconds: p.second ?? "00",
        period: hour12 ? (p.dayPeriod ?? "").toLowerCase() : "",
    };
}

/** "Monday, 21 December 2026" */
export function longDate(date: Date, tz: string): string {
    const p = parts(date, "en-GB", { timeZone: tz, weekday: "long", day: "numeric", month: "long", year: "numeric" });
    return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
}

/** "Mon 21 Dec" */
export function shortDate(date: Date, tz: string): string {
    const p = parts(date, "en-GB", { timeZone: tz, weekday: "short", day: "numeric", month: "short" });
    return `${p.weekday} ${p.day} ${p.month}`;
}

/** Wall-clock "HH:MM" in the browser's own zone, for "updated" / "saved" labels. */
export function hhmm(ts: number, hour12 = false): string {
    const p = parts(new Date(ts), "en-US", {
        hour: hour12 ? "numeric" : "2-digit",
        minute: "2-digit",
        hourCycle: hour12 ? "h12" : "h23",
    });
    return `${p.hour}:${p.minute}${hour12 ? ` ${(p.dayPeriod ?? "").toLowerCase()}` : ""}`;
}

/** Offset of a time zone from UTC, in minutes, at the given instant. */
export function tzOffset(date: Date, tz: string): number {
    const name = parts(date, "en-US", { timeZone: tz, timeZoneName: "longOffset" }).timeZoneName ?? "GMT";
    const m = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(name);
    if (!m) return 0;
    const sign = m[1] === "-" ? -1 : 1;
    return sign * (Number(m[2]) * 60 + Number(m[3] ?? 0));
}

/** Difference between two zones as "+9h", "−5h", "+5h30" or "same time". */
export function offsetLabel(diffMinutes: number): string {
    if (diffMinutes === 0) return "same time";
    const sign = diffMinutes > 0 ? "+" : "−";
    const abs = Math.abs(diffMinutes);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return `${sign}${h}h${m ? String(m).padStart(2, "0") : ""}`;
}

/** "UTC+9", "UTC−5:30" */
export function utcLabel(date: Date, tz: string): string {
    const off = tzOffset(date, tz);
    if (off === 0) return "UTC";
    const sign = off > 0 ? "+" : "−";
    const abs = Math.abs(off);
    const m = abs % 60;
    return `UTC${sign}${Math.floor(abs / 60)}${m ? `:${String(m).padStart(2, "0")}` : ""}`;
}

/** Compact age: "now", "12 min", "3 h", "2 d", then a date. */
export function age(ts: number, now: number): string {
    const s = Math.max(0, (now - ts) / 1000);
    if (s < 60) return "now";
    if (s < 3600) return `${Math.floor(s / 60)} min`;
    if (s < 86400) return `${Math.floor(s / 3600)} h`;
    if (s < 86400 * 14) return `${Math.floor(s / 86400)} d`;
    return fmt("en-GB", { day: "numeric", month: "short" }).format(new Date(ts));
}

/** "3 min ago" style label for "updated" lines. */
export function ago(ts: number, now: number): string {
    const a = age(ts, now);
    return a === "now" ? "just now" : `${a} ago`;
}
