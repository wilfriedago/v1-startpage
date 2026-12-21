<script lang="ts">
    import type { City } from "../lib/settings.svelte";
    import { dayPhase, type DayPhase } from "../lib/sun";
    import { clockFace, longDate, offsetLabel, shortDate, tzOffset } from "../lib/time";
    import Icon from "./Icon.svelte";

    type Props = {
        now: number;
        home: City;
        clocks: City[];
        hour12: boolean;
        seconds: boolean;
        showClocks: boolean;
    };
    let { now, home, clocks, hour12, seconds, showClocks }: Props = $props();

    const phaseIcon: Record<DayPhase, "sun" | "moon" | "sunrise" | "sunset"> = {
        day: "sun",
        night: "moon",
        sunrise: "sunrise",
        sunset: "sunset",
    };
    const phaseLabel: Record<DayPhase, string> = {
        day: "Daytime",
        night: "Night",
        sunrise: "Sunrise",
        sunset: "Sunset",
    };

    const date = $derived(new Date(now));
    const face = $derived(clockFace(date, home.tz, hour12));
    // Seconds and am/pm are as large as the hours, so the whole line has to fit its column.
    const chars = $derived(face.main.length + (seconds ? 3 : 0) + (face.period ? face.period.length + 1 : 0));
    const homePhase = $derived(dayPhase(date, home.lat, home.lon));
    const homeOffset = $derived(tzOffset(date, home.tz));

    const world = $derived(
        clocks.map((c) => ({
            city: c,
            face: clockFace(date, c.tz, hour12),
            date: shortDate(date, c.tz),
            offset: offsetLabel(tzOffset(date, c.tz) - homeOffset),
            phase: dayPhase(date, c.lat, c.lon),
        })),
    );
</script>

<div class="time-block">
    <time class="home-time" datetime={date.toISOString()} style:--chars={chars}>
        {face.main}{#if seconds}<span class="sec">:{face.seconds}</span>{/if}{#if face.period}<span class="period"
                >{face.period}</span
            >{/if}
    </time>

    <p class="home-meta">
        {#if homePhase}
            <span class="phase" title={phaseLabel[homePhase]}><Icon name={phaseIcon[homePhase]} size={15} /></span>
        {/if}
        <span class="home-city">{home.name}</span>
        <span class="home-date">{longDate(date, home.tz)}</span>
    </p>

    {#if showClocks && world.length}
        <ul class="world" aria-label="World clocks">
            {#each world as w (w.city.tz + w.city.name)}
                <li class="wc">
                    <span class="wc-city">
                        {#if w.phase}
                            <span class="phase" title={phaseLabel[w.phase]}><Icon name={phaseIcon[w.phase]} size={13} /></span>
                        {/if}
                        {w.city.name}
                    </span>
                    <span class="wc-time">{w.face.main}{#if w.face.period}<span class="wc-period"> {w.face.period}</span>{/if}</span>
                    <span class="wc-meta">
                        <span class="wc-date">{w.date}</span>
                        <span class="wc-offset">{w.offset}</span>
                    </span>
                </li>
            {/each}
        </ul>
    {/if}
</div>

<style>
    .time-block {
        display: flex;
        flex-direction: column;
        min-width: 0;
        container-type: inline-size;
    }

    /* One size for hours, minutes, seconds and am/pm. A Plex Mono glyph with this tracking is
       ~0.56em wide, so the line shrinks to fit its column when seconds or am/pm make it long. */
    .home-time {
        display: block;
        font-size: min(var(--clock-size, 136px), calc(100cqi / (var(--chars) * 0.56 + 0.4)));
        font-weight: 300;
        line-height: 1;
        letter-spacing: -0.045em;
        margin-left: -0.04em;
        color: var(--primary);
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
    }

    .sec {
        color: var(--secondary);
    }

    .period {
        margin-left: 0.3em;
        color: var(--secondary);
    }

    .home-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
        padding: 14px 0 0 4px;
        font-size: 16px;
        color: var(--secondary);
    }

    .home-city {
        color: var(--primary);
        font-weight: 500;
    }

    .home-date {
        font-weight: 400;
    }

    .phase {
        display: inline-flex;
        color: var(--tertiary);
    }

    .world {
        list-style: none;
        margin: 40px 0 0;
        padding: 20px 0 0 4px;
        border-top: 1px solid var(--divider);
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 20px 24px;
    }

    .wc {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
    }

    .wc-city {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 13px;
        color: var(--secondary);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .wc-time {
        font-size: 28px;
        font-weight: 400;
        color: var(--primary);
        letter-spacing: -0.02em;
        line-height: 1.2;
    }

    .wc-period {
        font-size: 14px;
        color: var(--tertiary);
    }

    .wc-meta {
        display: flex;
        gap: 8px;
        font-size: 12px;
        font-weight: 400;
        color: var(--secondary);
    }

    .wc-offset {
        color: var(--tertiary);
    }

    @media (max-width: 759px) {
        .home-meta {
            font-size: 14px;
            gap: 4px 10px;
            padding-top: 12px;
        }

        .world {
            margin-top: 28px;
            grid-template-columns: 1fr 1fr;
        }
    }
</style>
