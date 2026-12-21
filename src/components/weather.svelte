<script lang="ts">
    import Skeleton from 'prism/Skeleton'

    import type { Resource } from '../lib/resource.svelte'
    import type { City } from '../lib/settings.svelte'
    import { hhmm } from '../lib/time'
    import { weatherIcon, weatherLabel, weekday, type Weather } from '../lib/weather'
    import Icon from './icon.svelte'

    let { res, city, hour12 }: { res: Resource<Weather>; city: City; hour12: boolean } = $props()

    const w = $derived(res.data)
    const status = $derived(
        res.loading && !w ? 'Updating…' : w ? `${res.error ? 'Saved' : 'Updated'} ${hhmm(res.at, hour12)}` : ''
    )
</script>

<!-- A column beside the clock on wide windows; between 760 and 1100px a band under the clocks with
     the forecast on the right; a stack on narrow windows. -->
<section
    class="flex min-w-0 flex-col gap-5 md:max-lg:grid md:max-lg:grid-cols-[auto_1fr] md:max-lg:items-center md:max-lg:gap-x-8 md:max-lg:gap-y-3.5 md:max-lg:[grid-template-areas:'head_head'_'now_forecast'_'note_forecast'_'alert_alert']"
    aria-label="Weather"
    aria-busy={res.loading}
>
    <header class="flex items-center justify-between gap-3 pt-1 md:max-lg:mb-1 md:max-lg:[grid-area:head]">
        <span class="text-sm text-secondary">{city.name}</span>
        <span class="text-xs font-normal text-tertiary">{status}</span>
    </header>

    {#if w}
        <div class="flex items-center gap-5 md:max-lg:[grid-area:now]">
            <span class="flex items-center gap-2.5">
                <span class="text-secondary"><Icon name={weatherIcon(w.code, w.isDay)} size={36} /></span>
                <span class="text-3xl leading-none font-light tracking-[-0.04em]">{w.temp}°</span>
            </span>
            <span class="flex flex-col gap-1">
                <span class="text-md">{weatherLabel(w.code)}</span>
                <span class="text-sm font-normal text-secondary">H {w.hi}°&nbsp;&nbsp;L {w.lo}°</span>
                <span class="text-xs font-normal text-tertiary">Feels like {w.feels}°</span>
            </span>
        </div>
        <p class="text-xs font-normal text-secondary md:max-lg:[grid-area:note]">{w.note}</p>
        {#if w.alert}
            <div
                class="flex gap-2.5 rounded-lg bg-warn-bg px-3 py-2.5 text-warn-icon md:max-lg:mt-1.5 md:max-lg:[grid-area:alert]"
                role="status"
            >
                <Icon name="warning" size={16} />
                <span class="flex flex-col gap-0.5 text-xs font-normal text-warn-text">
                    <strong class="text-sm font-medium">{w.alert.title}</strong>
                    <span>{w.alert.body}</span>
                </span>
            </div>
        {/if}
        <ul
            class="mt-auto flex justify-between border-t border-divider pt-4 md:max-lg:m-0 md:max-lg:gap-5 md:max-lg:justify-self-end md:max-lg:border-t-0 md:max-lg:border-l md:max-lg:pt-0 md:max-lg:pl-8 md:max-lg:[grid-area:forecast]"
            aria-label="Next five days"
        >
            {#each w.days as d (d.date)}
                <li class="flex w-12 flex-col items-center gap-2">
                    <span class="text-xs text-secondary">{weekday(d.date)}</span>
                    <span class="text-secondary" title={weatherLabel(d.code)}>
                        <Icon name={weatherIcon(d.code)} size={20} />
                    </span>
                    <span class="text-sm font-normal">{d.hi}°</span>
                    <span class="-mt-1.5 text-sm font-normal text-tertiary">{d.lo}°</span>
                </li>
            {/each}
        </ul>
    {:else if res.error}
        <p class="text-xs font-normal text-secondary md:max-lg:[grid-area:note]">
            Weather is unavailable right now. {res.error}.
        </p>
    {:else}
        <div class="flex items-center gap-5 md:max-lg:[grid-area:now]" aria-hidden="true">
            <Skeleton width="36px" height="36px" class="rounded-full!" />
            <Skeleton width="96px" height="48px" />
            <span class="flex flex-col gap-1">
                <Skeleton width="110px" height="12px" />
                <Skeleton width="90px" height="10px" />
                <Skeleton width="100px" height="10px" />
            </span>
        </div>
        <Skeleton width="240px" height="10px" class="md:max-lg:[grid-area:note]" />
        <ul
            class="mt-auto flex justify-between border-t border-divider pt-4 md:max-lg:m-0 md:max-lg:gap-5 md:max-lg:justify-self-end md:max-lg:border-t-0 md:max-lg:border-l md:max-lg:pt-0 md:max-lg:pl-8 md:max-lg:[grid-area:forecast]"
            aria-hidden="true"
        >
            {#each Array(5) as _, i (i)}
                <li class="flex w-12 flex-col items-center gap-2">
                    <Skeleton width="26px" height="10px" />
                    <Skeleton width="20px" height="20px" class="rounded-full!" />
                    <Skeleton width="24px" height="10px" />
                    <Skeleton width="20px" height="10px" />
                </li>
            {/each}
        </ul>
    {/if}
</section>
