<script lang="ts">
    import Input from "prism/Input";
    import Spinner from "prism/Spinner";
    import { cityLabel, type City } from "../../lib/settings.svelte";
    import { utcLabel } from "../../lib/time";
    import { searchPlaces, type Place } from "../../lib/weather";
    import Icon from "../Icon.svelte";

    type Props = {
        id: string;
        label: string;
        /** Current city; when null the field is an "add a city" search that clears after picking. */
        value?: City | null;
        placeholder?: string;
        onselect: (city: City) => void;
        input?: HTMLInputElement;
    };
    let { id, label, value = null, placeholder = "Search for a city", onselect, input = $bindable() }: Props = $props();

    let query = $state("");
    let results = $state<Place[]>([]);
    let open = $state(false);
    let active = $state(0);
    let loading = $state(false);
    let failed = $state(false);
    let focused = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ctrl: AbortController | undefined;

    // Keep the field in sync when the city changes elsewhere, unless the user is typing.
    $effect(() => {
        const label = value ? cityLabel(value) : "";
        if (!focused) query = label;
    });

    function search() {
        clearTimeout(timer);
        const q = query.trim();
        open = true;
        if (q.length < 2) {
            results = [];
            loading = false;
            return;
        }
        loading = true;
        timer = setTimeout(async () => {
            ctrl?.abort();
            ctrl = new AbortController();
            try {
                results = await searchPlaces(q, ctrl.signal);
                failed = false;
                active = 0;
            } catch {
                if (!ctrl.signal.aborted) failed = true;
            } finally {
                loading = false;
            }
        }, 250);
    }

    function pick(p: Place) {
        const { region: _region, ...city } = p;
        onselect(city);
        open = false;
        results = [];
        query = value ? cityLabel(city) : "";
    }

    function onkeydown(e: KeyboardEvent) {
        if (!open || !results.length) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            active = (active + (e.key === "ArrowDown" ? 1 : results.length - 1)) % results.length;
        } else if (e.key === "Enter") {
            e.preventDefault();
            pick(results[active]);
        } else if (e.key === "Escape") {
            e.stopPropagation();
            open = false;
        }
    }

    function onblur() {
        focused = false;
        setTimeout(() => {
            open = false;
            query = value ? cityLabel(value) : query;
        }, 150);
    }
</script>

<div class="picker">
    <Input
        {id}
        aria-label={label}
        small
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
            focused = true;
            (e.currentTarget as HTMLInputElement).select();
        }}
        {onblur}
        {onkeydown}
    >
        {#snippet leading()}<Icon name="pin" size={16} />{/snippet}
        {#snippet trailing()}{#if loading}<Spinner size={14} />{/if}{/snippet}
    </Input>

    {#if open && query.trim().length >= 2 && !loading}
        <ul class="results" id="{id}-list" role="listbox" aria-label="{label} results">
            {#each results as p, i (`${p.lat},${p.lon}`)}
                <!-- svelte-ignore a11y_click_events_have_key_events (keyboard selection happens in the combobox input) -->
                <li
                    id="{id}-opt-{i}"
                    role="option"
                    aria-selected={i === active}
                    class={{ active: i === active }}
                    onpointerdown={(e) => e.preventDefault()}
                    onclick={() => pick(p)}
                    onpointerenter={() => (active = i)}
                >
                    <span class="name">{p.name}</span>
                    <span class="where">{[p.region, p.country].filter(Boolean).join(", ")}</span>
                    <span class="tz">{utcLabel(new Date(), p.tz)}</span>
                </li>
            {:else}
                <li class="empty" role="presentation">{failed ? "Search is unavailable offline" : "No matching places"}</li>
            {/each}
        </ul>
    {/if}
</div>

<style>
    .picker {
        position: relative;
        flex: 1;
        min-width: 0;
    }

    .picker :global(.input-field) {
        font-size: 14px;
    }

    .results {
        position: absolute;
        z-index: 3;
        top: calc(100% + 6px);
        left: 0;
        right: 0;
        margin: 0;
        padding: 4px;
        list-style: none;
        border-radius: var(--mid-border-radius);
        background: var(--sheet);
        box-shadow: 0 10px 30px rgb(13 28 100 / 0.16), 0 0 0 1px var(--divider);
    }

    li {
        display: grid;
        grid-template-columns: auto 1fr auto;
        align-items: baseline;
        gap: 10px;
        padding: 9px 10px;
        border-radius: 8px;
        cursor: pointer;
        font-size: 14px;
        color: var(--primary);
    }

    li.active {
        background: var(--surface-hover);
    }

    .where,
    .tz {
        font-size: 12px;
        font-weight: 400;
        color: var(--tertiary);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .empty {
        display: block;
        cursor: default;
        font-size: 12px;
        color: var(--tertiary);
    }
</style>
