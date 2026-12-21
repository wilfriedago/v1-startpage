<script lang="ts">
    // The site's own icon (fetched lazily from DuckDuckGo's icon service) over a letter fallback,
    // so there is always something sensible on screen before or without the image.
    let { url, name, size = 24 }: { url: string; name: string; size?: number } = $props();

    const host = $derived.by(() => {
        try {
            return new URL(url).hostname;
        } catch {
            return "";
        }
    });
    let status = $state<"loading" | "loaded" | "failed">("loading");
</script>

<span class={["site-icon", { "has-img": status === "loaded" }]} style:width="{size}px" style:height="{size}px" style:font-size="{Math.round(size * 0.46)}px">
    <span class={["letter", { hidden: status === "loaded" }]}>{name.charAt(0).toUpperCase()}</span>
    {#if host && status !== "failed"}
        <img
            src="https://icons.duckduckgo.com/ip3/{host}.ico"
            alt=""
            loading="lazy"
            decoding="async"
            class={{ shown: status === "loaded" }}
            onload={(e) => (status = (e.currentTarget as HTMLImageElement).naturalWidth > 1 ? "loaded" : "failed")}
            onerror={() => (status = "failed")}
        />
    {/if}
</span>

<style>
    .site-icon {
        position: relative;
        flex: 0 0 auto;
        display: grid;
        place-items: center;
        border-radius: 50%;
        background: var(--sheet);
        overflow: hidden;
    }

    /* Many favicons are dark glyphs on transparency; a light disc keeps them legible on dark. */
    .has-img {
        background: var(--icon-disc);
        transition: background 0.15s;
    }

    .letter {
        font-weight: 500;
        color: var(--primary);
        line-height: 1;
    }

    .hidden {
        visibility: hidden;
    }

    img {
        position: absolute;
        width: 62%;
        height: 62%;
        object-fit: contain;
        opacity: 0;
        transition: opacity 0.15s;
    }

    img.shown {
        opacity: 1;
    }
</style>
