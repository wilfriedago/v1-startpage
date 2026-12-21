<script lang="ts">
    import Button from "prism/Button";
    import type { Shortcut } from "../lib/settings.svelte";
    import Icon from "./Icon.svelte";
    import SiteIcon from "./SiteIcon.svelte";

    let { items, onadd }: { items: Shortcut[]; onadd: () => void } = $props();
</script>

<nav class="shortcuts" aria-label="Shortcuts">
    {#if items.length}
        {#each items as s, i (i)}
            <a class="button shortcut" href={s.url} title={s.url}>
                <SiteIcon url={s.url} name={s.name} />
                <span class="name">{s.name}</span>
            </a>
        {/each}
    {:else}
        <Button onclick={onadd}><Icon name="plus" size={16} />Add shortcut</Button>
        <span class="hint">Pin the sites you open most</span>
    {/if}
</nav>

<style>
    .shortcuts {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        overflow-x: auto;
        scrollbar-width: none;
        padding: 3px; /* room for focus rings */
        margin: -3px;
    }

    .shortcut {
        --size: 36px;
        flex: 0 0 auto;
        gap: 8px;
        padding: 0 14px 0 6px !important;
        font-size: 13px;
        color: var(--primary);
    }

    .hint {
        font-size: 12px;
        font-weight: 400;
        color: var(--tertiary);
        white-space: nowrap;
    }

    .shortcuts :global(button) {
        --size: 36px;
        font-size: 13px;
    }

    /* Narrow windows: icon-only circles. */
    @media (max-width: 759px) {
        .shortcut {
            --size: 38px;
            width: 38px;
            padding: 0 !important;
            justify-content: center;
        }

        .shortcut :global(.site-icon:not(.has-img)) {
            background: transparent;
        }

        /* The row scrolls sideways when it doesn't fit. A scroll-driven animation fades the
           trailing edge only while there is more to scroll (inactive timeline = no fade). */
        .shortcuts {
            animation: edge-fade linear both;
            animation-timeline: scroll(self inline);
        }

        .name {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
        }

        .hint {
            display: none;
        }
    }

    @keyframes edge-fade {
        from,
        95% {
            mask-image: linear-gradient(to right, #000 calc(100% - 28px), transparent);
        }
        to {
            mask-image: none;
        }
    }
</style>
