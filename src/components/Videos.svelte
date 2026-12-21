<script lang="ts">
    import Skeleton from "prism/Skeleton";
    import { isNew } from "../lib/clock.svelte";
    import { thumbnail, watchUrl, type VideoData } from "../lib/feeds";
    import { sectionMeta } from "../lib/meta";
    import type { Resource } from "../lib/resource.svelte";
    import { age } from "../lib/time";
    import EmptyState from "./EmptyState.svelte";
    import Icon from "./Icon.svelte";
    import SectionHeader from "./SectionHeader.svelte";

    type Props = { res: Resource<VideoData>; sources: number; count: number; now: number; hour12: boolean; onadd: () => void };
    let { res, sources, count, now, hour12, onadd }: Props = $props();

    const items = $derived(res.data?.items.slice(0, count) ?? []);
    const fresh = $derived(items.filter((v) => isNew(v.ts)).length);
</script>

<section class="feed" aria-labelledby="videos-title">
    <SectionHeader
        id="videos-title"
        title="Latest videos"
        meta={sectionMeta(res, sources, ["channel", "channels"], fresh, now, hour12)}
    />

    {#if !sources}
        <EmptyState
            icon="play"
            title="No channels yet"
            body="Follow channels by @handle or link. New uploads show up here, newest first."
            action="Add channel"
            onaction={onadd}
        />
    {:else if res.data}
        <ul>
            {#each items as v (v.id)}
                <li>
                    <a href={watchUrl(v.id)} class="row">
                        <span class="thumb">
                            <img src={thumbnail(v.id)} alt="" width="128" height="72" loading="lazy" decoding="async" />
                        </span>
                        <span class="text">
                            <span class="title">{v.title}</span>
                            <span class="meta">
                                {#if isNew(v.ts)}<span class="dot" aria-label="New"></span>{/if}
                                <span class="channel">{v.channel}</span>
                                <span aria-hidden="true">·</span>
                                <span>{age(v.ts, now)}</span>
                            </span>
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
                <li class="row skeleton-row">
                    <Skeleton width="128px" height="72px" class="thumb-skeleton" />
                    <span class="text">
                        <Skeleton height="12px" />
                        <Skeleton width="60%" height="12px" />
                        <Skeleton width="110px" height="10px" />
                    </span>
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
        gap: 16px;
        padding: 12px 0;
        color: var(--primary);
        border-radius: 4px;

        &:focus-visible {
            outline-offset: 2px;
        }
    }

    .thumb {
        position: relative;
        flex: 0 0 auto;
        width: var(--thumb-w, 128px);
        aspect-ratio: 16 / 9;
        border-radius: 8px;
        overflow: hidden;
        background: var(--surface);

        & img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
        }
    }

    .text {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
        flex: 1;
    }

    .title {
        font-size: var(--title-size, 14px);
        font-weight: 400;
        line-height: 1.45;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        transition: color 0.15s;
    }

    @media (hover: hover) {
        .row:hover .title {
            color: var(--accent-text);
            text-decoration: underline;
            text-underline-offset: 4px;
            text-decoration-thickness: 1px;
        }
    }

    .row:focus-visible .title {
        color: var(--accent-text);
    }

    .meta {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        font-size: 12px;
        font-weight: 400;
        color: var(--tertiary);
    }

    .channel {
        color: var(--secondary);
        font-weight: 500;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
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

    .skeleton-row .text {
        gap: 9px;
        padding-top: 4px;
    }

    .skeleton-row :global(.thumb-skeleton) {
        flex: 0 0 auto;
        border-radius: 8px;
    }

    @media (max-width: 1099px) {
        .feed {
            --thumb-w: 112px;
            --title-size: 13px;
        }

        .row {
            gap: 14px;
        }
    }
</style>
