<script lang="ts">
    import Input from 'prism/Input'
    import Spinner from 'prism/Spinner'

    import { cityLabel, type City } from '../../lib/settings.svelte'
    import { utcLabel } from '../../lib/time'
    import { searchPlaces, type Place } from '../../lib/weather'
    import Icon from '../icon.svelte'

    type Props = {
        id: string
        label: string
        /** Current city; when null the field is an "add a city" search that clears after picking. */
        value?: City | null
        placeholder?: string
        onselect: (city: City) => void
        input?: HTMLInputElement
    }
    let { id, label, value = null, placeholder = 'Search for a city', onselect, input = $bindable() }: Props = $props()

    let query = $state('')
    let results = $state<Place[]>([])
    let open = $state(false)
    let active = $state(0)
    let loading = $state(false)
    let failed = $state(false)
    let focused = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let ctrl: AbortController | undefined

    // Keep the field in sync when the city changes elsewhere, unless the user is typing.
    $effect(() => {
        const current = value ? cityLabel(value) : ''
        if (!focused) query = current
    })

    function search() {
        clearTimeout(timer)
        const q = query.trim()
        open = true
        if (q.length < 2) {
            results = []
            loading = false
            return
        }
        loading = true
        timer = setTimeout(async () => {
            ctrl?.abort()
            ctrl = new AbortController()
            try {
                results = await searchPlaces(q, ctrl.signal)
                failed = false
                active = 0
            } catch {
                if (!ctrl.signal.aborted) failed = true
            } finally {
                loading = false
            }
        }, 250)
    }

    function pick(p: Place) {
        const { region: _region, ...city } = p
        onselect(city)
        open = false
        results = []
        query = value ? cityLabel(city) : ''
    }

    function onkeydown(e: KeyboardEvent) {
        if (!open || !results.length) return
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            active = (active + (e.key === 'ArrowDown' ? 1 : results.length - 1)) % results.length
        } else if (e.key === 'Enter') {
            e.preventDefault()
            pick(results[active])
        } else if (e.key === 'Escape') {
            e.stopPropagation()
            open = false
        }
    }

    function onblur() {
        focused = false
        setTimeout(() => {
            open = false
            query = value ? cityLabel(value) : query
        }, 150)
    }
</script>

<div class="relative min-w-0 flex-1">
    <Input
        {id}
        aria-label={label}
        small
        class="text-base"
        {placeholder}
        autocomplete="off"
        spellcheck={false}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open && results.length > 0}
        aria-controls="{id}-list"
        aria-activedescendant={open && results.length ? `${id}-opt-${active}` : undefined}
        bind:value={query}
        bind:input
        oninput={search}
        onfocus={(e: FocusEvent) => {
            focused = true
            ;(e.currentTarget as HTMLInputElement).select()
        }}
        {onblur}
        {onkeydown}
    >
        {#snippet leading()}<Icon name="pin" size={16} />{/snippet}
        {#snippet trailing()}{#if loading}<Spinner size={14} />{/if}{/snippet}
    </Input>

    {#if open && query.trim().length >= 2 && !loading}
        <ul
            class="absolute inset-x-0 top-[calc(100%+6px)] z-3 rounded-lg bg-sheet p-1 shadow-popover"
            id="{id}-list"
            role="listbox"
            aria-label="{label} results"
        >
            {#each results as p, i (`${p.lat},${p.lon}`)}
                <!-- svelte-ignore a11y_click_events_have_key_events (keyboard selection happens in the combobox input) -->
                <li
                    id="{id}-opt-{i}"
                    role="option"
                    aria-selected={i === active}
                    class={[
                        'grid cursor-pointer grid-cols-[auto_1fr_auto] items-baseline gap-2.5 rounded-md px-2.5 py-2.25 text-base text-primary',
                        i === active && 'bg-surface-hover'
                    ]}
                    onpointerdown={(e) => e.preventDefault()}
                    onclick={() => pick(p)}
                    onpointerenter={() => (active = i)}
                >
                    <span>{p.name}</span>
                    <span class="truncate text-xs font-normal text-tertiary">
                        {[p.region, p.country].filter(Boolean).join(', ')}
                    </span>
                    <span class="text-xs font-normal whitespace-nowrap text-tertiary">
                        {utcLabel(new Date(), p.tz)}
                    </span>
                </li>
            {:else}
                <li class="px-2.5 py-2.25 text-xs text-tertiary" role="presentation">
                    {failed ? 'Search is unavailable offline' : 'No matching places'}
                </li>
            {/each}
        </ul>
    {/if}
</div>
