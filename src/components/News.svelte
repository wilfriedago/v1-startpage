<script lang="ts">
    import Skeleton from "prism/Skeleton";
    import { isNew } from "../lib/clock.svelte";
    import type { NewsData } from "../lib/feeds";
    import { sectionMeta } from "../lib/meta";
    import type { Resource } from "../lib/resource.svelte";
    import { age } from "../lib/time";
    import EmptyState from "./EmptyState.svelte";
    import Icon from "./Icon.svelte";
    import SectionHeader from "./SectionHeader.svelte";

    type Props = { res: Resource<NewsData>; sources: number; count: number; now: number; hour12: boolean; onadd: () => void };
    let { res, sources, count, now, hour12, onadd }: Props = $props();

    const items = $derived(res.data?.items.slice(0, count) ?? []);
    const fresh = $derived(items.filter((i) => isNew(i.ts)).length);
</script>

<section class="feed" aria-labelledby="news-title">
    <SectionHeader id="news-title" title="News" meta={sectionMeta(res, sources, ["feed", "feeds"], fresh, now, hour12)} />

    {#if !sources}
        <EmptyState
            icon="rss"
            title="No feeds yet"
            body="Add a site or paste an RSS link. Headlines show up here as soon as they're published."
            action="Add feed"
            onaction={onadd}
        />
    {:else if res.data}
        <ul>
            {#each items as item (item.link)}
                <li>
                    <a href={item.link} class="row">
                        <span class="headline">{item.title}</span>
                        <span class="meta">
                            {#if isNew(item.ts)}<span class="dot" aria-label="New"></span>{/if}
                            <span class="source">{item.source}</span>
                            {#if item.ts}<span aria-hidden="true">·</span><span>{age(item.ts, now)}</span>{/if}
                        </span>
                    </a>
                </li>
            {/each}
            {#each res.data.failed as name, i (i)}
                <li class="notice"><Icon name="alert" size={14} />{name} couldn't be reached · will retry</li>
            {/each}
        </ul>
    {:else if res.error}
        <p class="notice"><Icon name="alert" size={14} />{res.error}</p>
    {:else}
        <ul aria-hidden="true">
            {#each Array(count) as _, i (i)}
                <li class="skeleton-row">
                    <Skeleton height="12px" />
                    <Skeleton width="55%" height="12px" />
                    <Skeleton width="120px" height="10px" />
                </li>
            {/each}
        </ul>
    {/if}
</section>

<style>
    ul {
        list-style: none;
        margin: 0;
        padding: 0;
    }

    li {
        border-bottom: 1px solid var(--divider);
    }

    .row {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 14px 0;
        color: var(--primary);
        font-size: 15px;
        border-radius: 4px;

        &:focus-visible {
            outline-offset: 2px;
        }
    }

    .headline {
        font-weight: 400;
        line-height: 1.45;
        text-wrap: pretty;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        transition: color 0.15s;
    }

    @media (hover: hover) {
        .row:hover .headline {
            color: var(--accent-text);
            text-decoration: underline;
            text-underline-offset: 4px;
            text-decoration-thickness: 1px;
        }
    }

    .row:focus-visible .headline {
        color: var(--accent-text);
    }

    .meta {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        font-weight: 400;
        color: var(--tertiary);
    }

    .source {
        color: var(--secondary);
        font-weight: 500;
    }

    .dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--new-dot);
        flex: 0 0 auto;
    }

    .notice {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 0;
        font-size: 12px;
        font-weight: 400;
        color: var(--tertiary);
    }

    .skeleton-row {
        display: flex;
        flex-direction: column;
        gap: 9px;
        padding: 16px 0;
    }

    @media (max-width: 759px) {
        .row {
            font-size: 14px;
        }
    }
</style>
