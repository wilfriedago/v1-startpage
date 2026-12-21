<script lang="ts">
    // The site's own icon (fetched lazily from DuckDuckGo's icon service) over a letter fallback,
    // so there is always something sensible on screen before or without the image.
    let { url, name, size = 24 }: { url: string; name: string; size?: number } = $props()

    const host = $derived.by(() => {
        try {
            return new URL(url).hostname
        } catch {
            return ''
        }
    })
    let status = $state<'loading' | 'loaded' | 'failed'>('loading')
</script>

<!-- Many favicons are dark glyphs on transparency; the light disc behind a loaded icon keeps
     them legible on the dark theme. `data-site-icon` lets a parent restyle the empty disc. -->
<span
    class={[
        'relative grid shrink-0 place-items-center overflow-hidden rounded-full transition-colors duration-150',
        status === 'loaded' ? 'bg-icon-disc' : 'bg-sheet'
    ]}
    data-site-icon={status === 'loaded' ? 'loaded' : 'empty'}
    style:width="{size}px"
    style:height="{size}px"
    style:font-size="{Math.round(size * 0.46)}px"
>
    <span class={['leading-none font-medium text-primary', { invisible: status === 'loaded' }]}>
        {name.charAt(0).toUpperCase()}
    </span>
    {#if host && status !== 'failed'}
        <img
            src="https://icons.duckduckgo.com/ip3/{host}.ico"
            alt=""
            loading="lazy"
            decoding="async"
            class={[
                'absolute size-[62%] object-contain transition-opacity duration-150',
                status === 'loaded' ? 'opacity-100' : 'opacity-0'
            ]}
            onload={(e) => (status = (e.currentTarget as HTMLImageElement).naturalWidth > 1 ? 'loaded' : 'failed')}
            onerror={() => (status = 'failed')}
        />
    {/if}
</span>
