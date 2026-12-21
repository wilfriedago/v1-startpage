<script lang="ts">
    import Skeleton from "prism/Skeleton";
    import type { Resource } from "../lib/resource.svelte";
    import type { City } from "../lib/settings.svelte";
    import { hhmm } from "../lib/time";
    import { weatherIcon, weatherLabel, weekday, type Weather } from "../lib/weather";
    import Icon from "./Icon.svelte";

    let { res, city, hour12 }: { res: Resource<Weather>; city: City; hour12: boolean } = $props();

    const w = $derived(res.data);
    const status = $derived(
        res.loading && !w ? "Updating…" : w ? `${res.error ? "Saved" : "Updated"} ${hhmm(res.at, hour12)}` : "",
    );
</script>

<section class="weather" aria-label="Weather" aria-busy={res.loading}>
    <header class="head">
        <span class="city">{city.name}</span>
        <span class="status">{status}</span>
    </header>

    {#if w}
        <div class="now">
            <span class="temp-group">
                <span class="cond-icon"><Icon name={weatherIcon(w.code, w.isDay)} size={36} /></span>
                <span class="temp">{w.temp}°</span>
            </span>
            <span class="conditions">
                <span class="cond">{weatherLabel(w.code)}</span>
                <span class="hilo">H {w.hi}°&nbsp;&nbsp;L {w.lo}°</span>
                <span class="feels">Feels like {w.feels}°</span>
            </span>
        </div>
        <p class="note">{w.note}</p>
        {#if w.alert}
            <div class="alert" role="status">
                <Icon name="warning" size={16} />
                <span>
                    <strong>{w.alert.title}</strong>
                    <span>{w.alert.body}</span>
                </span>
            </div>
        {/if}
        <ul class="forecast" aria-label="Next five days">
            {#each w.days as d (d.date)}
                <li>
                    <span class="day">{weekday(d.date)}</span>
                    <span class="day-icon" title={weatherLabel(d.code)}><Icon name={weatherIcon(d.code)} size={20} /></span>
                    <span class="hi">{d.hi}°</span>
                    <span class="lo">{d.lo}°</span>
                </li>
            {/each}
        </ul>
    {:else if res.error}
        <p class="note">Weather is unavailable right now. {res.error}.</p>
    {:else}
        <div class="now" aria-hidden="true">
            <Skeleton width="36px" height="36px" class="round" />
            <Skeleton width="96px" height="48px" />
            <span class="conditions">
                <Skeleton width="110px" height="12px" />
                <Skeleton width="90px" height="10px" />
                <Skeleton width="100px" height="10px" />
            </span>
        </div>
        <Skeleton width="240px" height="10px" />
        <ul class="forecast" aria-hidden="true">
            {#each Array(5) as _, i (i)}
                <li>
                    <Skeleton width="26px" height="10px" />
                    <Skeleton width="20px" height="20px" class="round" />
                    <Skeleton width="24px" height="10px" />
                    <Skeleton width="20px" height="10px" />
                </li>
            {/each}
        </ul>
    {/if}
</section>

<style>
    .weather {
        display: flex;
        flex-direction: column;
        gap: 20px;
        min-width: 0;
    }

    .head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        padding-top: 4px;
    }

    .city {
        font-size: 13px;
        color: var(--secondary);
    }

    .status {
        font-size: 12px;
        font-weight: 400;
        color: var(--tertiary);
    }

    .now {
        display: flex;
        align-items: center;
        gap: 20px;
    }

    .temp-group {
        display: flex;
        align-items: center;
        gap: 10px;
    }

    .cond-icon,
    .day-icon {
        color: var(--secondary);
    }

    .temp {
        font-size: 56px;
        font-weight: 300;
        letter-spacing: -0.04em;
        line-height: 1;
    }

    .conditions {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }

    .cond {
        font-size: 15px;
    }

    .hilo {
        font-size: 13px;
        font-weight: 400;
        color: var(--secondary);
    }

    .feels {
        font-size: 12px;
        font-weight: 400;
        color: var(--tertiary);
    }

    .note {
        font-size: 12px;
        font-weight: 400;
        color: var(--secondary);
    }

    .alert {
        display: flex;
        gap: 10px;
        padding: 10px 12px;
        border-radius: var(--mid-border-radius);
        background: var(--warn-bg);
        color: var(--warn-icon);

        & > span {
            display: flex;
            flex-direction: column;
            gap: 2px;
            font-size: 12px;
            font-weight: 400;
            color: var(--warn-text);
        }

        & strong {
            font-size: 13px;
            font-weight: 500;
        }
    }

    .forecast {
        list-style: none;
        margin: auto 0 0;
        padding: 16px 0 0;
        border-top: 1px solid var(--divider);
        display: flex;
        justify-content: space-between;

        & li {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;
            width: 48px;
        }
    }

    .day {
        font-size: 12px;
        color: var(--secondary);
    }

    .hi,
    .lo {
        font-size: 13px;
        font-weight: 400;
        margin-top: -6px;
    }

    .hi {
        margin-top: 0;
    }

    .lo {
        color: var(--tertiary);
    }

    .weather :global(.round) {
        border-radius: 50%;
    }

    /* Medium width: weather becomes a band under the clocks, forecast on the right. */
    @media (min-width: 760px) and (max-width: 1099px) {
        .weather {
            display: grid;
            grid-template-columns: auto 1fr;
            grid-template-areas: "head head" "now forecast" "note forecast" "alert alert";
            gap: 14px 32px;
            align-items: center;
        }

        .head {
            grid-area: head;
            margin-bottom: 4px;
        }

        .now {
            grid-area: now;
        }

        .note {
            grid-area: note;
        }

        .alert {
            grid-area: alert;
            margin-top: 6px;
        }

        .forecast {
            grid-area: forecast;
            margin: 0;
            padding: 0 0 0 32px;
            border-top: 0;
            border-left: 1px solid var(--divider);
            justify-self: end;
            gap: 20px;
        }
    }
</style>
