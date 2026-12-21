import { load, save } from "./storage";

/** The current time, updated on each minute boundary (or each second when seconds are shown). */
export const clock = $state({ now: Date.now() });

let timer: ReturnType<typeof setTimeout> | undefined;

export function startClock(everySecond: boolean): () => void {
    const tick = () => {
        clock.now = Date.now();
        const step = everySecond ? 1000 : 60000;
        timer = setTimeout(tick, step - (clock.now % step) + 5);
    };
    clearTimeout(timer);
    tick();
    // Timers are throttled in background tabs; snap back as soon as the tab is visible again.
    const onVisible = () => document.visibilityState === "visible" && tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
        clearTimeout(timer);
        document.removeEventListener("visibilitychange", onVisible);
    };
}

// "New since you last looked": items published after the previous time a startpage tab was
// hidden or closed get a dot. Read once per page load so the dots stay put while you read.
export const lastSeen = load<number>("seen") ?? 0;

export function trackSeen(): () => void {
    const mark = () => document.visibilityState === "hidden" && save("seen", Date.now());
    const leave = () => save("seen", Date.now());
    document.addEventListener("visibilitychange", mark);
    window.addEventListener("pagehide", leave);
    return () => {
        document.removeEventListener("visibilitychange", mark);
        window.removeEventListener("pagehide", leave);
    };
}

export const isNew = (ts: number) => lastSeen > 0 && ts > lastSeen;
