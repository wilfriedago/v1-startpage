<script lang="ts">
    import Button from 'prism/Button'

    import type { Shortcut } from '../lib/settings.svelte'
    import Icon from './icon.svelte'
    import SiteIcon from './site-icon.svelte'

    let { items, onadd }: { items: Shortcut[]; onadd: () => void } = $props()
</script>

<!-- Narrow windows get icon-only circles; the row scrolls sideways when it doesn't fit, with a
     fade on the trailing edge while there is more. The padding/negative margin leaves room for
     focus rings inside the scroll area. -->
<nav
    class="-m-0.75 flex min-w-0 scrollbar-none items-center gap-2 overflow-x-auto p-0.75 max-md:scroll-fade-x"
    aria-label="Shortcuts"
>
    {#if items.length}
        {#each items as s, i (i)}
            <a
                class="button w-9.5 shrink-0 justify-center p-0 text-sm text-primary [--size:38px] max-md:**:data-[site-icon=empty]:bg-transparent md:w-auto md:justify-start md:gap-2 md:py-0 md:pr-3.5 md:pl-1.5 md:[--size:36px]"
                href={s.url}
                title={s.url}
            >
                <SiteIcon url={s.url} name={s.name} />
                <span class="max-md:sr-only">{s.name}</span>
            </a>
        {/each}
    {:else}
        <Button class="text-sm [--size:36px]" onclick={onadd}><Icon name="plus" size={16} />Add shortcut</Button>
        <span class="hidden text-xs font-normal whitespace-nowrap text-tertiary md:inline">
            Pin the sites you open most
        </span>
    {/if}
</nav>
