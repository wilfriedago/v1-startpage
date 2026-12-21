<script lang="ts">
    import type { City } from '../lib/settings.svelte'
    import { dayPhase, type DayPhase } from '../lib/sun'
    import { clockFace, longDate, offsetLabel, shortDate, tzOffset } from '../lib/time'
    import Icon from './icon.svelte'

    type Props = {
        now: number
        home: City
        clocks: City[]
        hour12: boolean
        seconds: boolean
        showClocks: boolean
    }
    let { now, home, clocks, hour12, seconds, showClocks }: Props = $props()

    const phaseIcon: Record<DayPhase, 'sun' | 'moon' | 'sunrise' | 'sunset'> = {
        day: 'sun',
        night: 'moon',
        sunrise: 'sunrise',
        sunset: 'sunset'
    }
    const phaseLabel: Record<DayPhase, string> = {
        day: 'Daytime',
        night: 'Night',
        sunrise: 'Sunrise',
        sunset: 'Sunset'
    }

    const date = $derived(new Date(now))
    const face = $derived(clockFace(date, home.tz, hour12))
    // Seconds and am/pm are as large as the hours, so the whole line has to fit its column.
    const chars = $derived(face.main.length + (seconds ? 3 : 0) + (face.period ? face.period.length + 1 : 0))
    const homePhase = $derived(dayPhase(date, home.lat, home.lon))
    const homeOffset = $derived(tzOffset(date, home.tz))

    const world = $derived(
        clocks.map((c) => ({
            city: c,
            face: clockFace(date, c.tz, hour12),
            date: shortDate(date, c.tz),
            offset: offsetLabel(tzOffset(date, c.tz) - homeOffset),
            phase: dayPhase(date, c.lat, c.lon)
        }))
    )
</script>

<div class="@container flex min-w-0 flex-col">
    <!-- One size for hours, minutes, seconds and am/pm. A Plex Mono glyph with this tracking is
        ~0.56em wide, so the line shrinks to fit its column when seconds or am/pm make it long.
        Flex layout drops the whitespace between the parts, so the markup can wrap freely. -->
    <time
        class="flex items-baseline leading-none font-semibold tracking-[-0.045em] whitespace-nowrap text-primary tabular-nums"
        datetime={date.toISOString()}
        style:font-size="min(var(--clock-size), calc(100cqi / ({chars} * 0.56 + 0.4)))"
    >
        <span>{face.main}</span>
        {#if seconds}
            <span class="text-secondary">:{face.seconds}</span>
        {/if}
        {#if face.period}
            <span class="ml-[0.3em] text-secondary uppercase">{face.period}</span>
        {/if}
    </time>

    <p
        class="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-3 pl-1 text-base text-secondary md:gap-x-3 md:pt-3.5 md:text-lg"
    >
        {#if homePhase}
            <span class="inline-flex text-tertiary" title={phaseLabel[homePhase]}>
                <Icon name={phaseIcon[homePhase]} size={15} />
            </span>
        {/if}
        <span class="font-medium text-primary">{home.name}</span>
        <span class="font-normal">{longDate(date, home.tz)}</span>
    </p>

    {#if showClocks && world.length}
        <ul
            class="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-divider pt-5 pl-1 md:mt-10 md:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]"
            aria-label="World clocks"
        >
            {#each world as w (w.city.tz + w.city.name)}
                <li class="flex min-w-0 flex-col gap-1">
                    <span class="flex items-center gap-1.5 truncate text-sm text-secondary">
                        {#if w.phase}
                            <span class="inline-flex text-tertiary" title={phaseLabel[w.phase]}>
                                <Icon name={phaseIcon[w.phase]} size={13} />
                            </span>
                        {/if}
                        {w.city.name}
                    </span>
                    <span
                        class="flex items-baseline text-2xl leading-[1.2] font-normal tracking-[-0.02em] text-primary"
                    >
                        <span>{w.face.main}</span>
                        {#if w.face.period}
                            <span class="text-base text-tertiary uppercase">{w.face.period}</span>
                        {/if}
                    </span>
                    <span class="flex gap-2 text-xs font-normal text-secondary">
                        <span>{w.date}</span>
                        <span class="text-tertiary">{w.offset}</span>
                    </span>
                </li>
            {/each}
        </ul>
    {/if}
</div>
