<script lang="ts">
    import Skeleton from 'prism/Skeleton'

    import { isNew } from '../lib/clock.svelte'
    import { thumbnail, watchUrl, type VideoData } from '../lib/feeds'
    import { sectionMeta } from '../lib/meta'
    import type { Resource } from '../lib/resource.svelte'
    import { age } from '../lib/time'
    import EmptyState from './empty-state.svelte'
    import Icon from './icon.svelte'
    import SectionHeader from './section-header.svelte'

    type Props = {
        res: Resource<VideoData>
        sources: number
        count: number
        now: number
        hour12: boolean
        onadd: () => void
    }
    let { res, sources, count, now, hour12, onadd }: Props = $props()

    const items = $derived(res.data?.items.slice(0, count) ?? [])
    const fresh = $derived(items.filter((v) => isNew(v.ts)).length)
</script>

<!-- The column fills the height it is given and its list scrolls on its own. -->
<section class="flex min-h-0 flex-col" aria-labelledby="videos-title">
    <SectionHeader
        id="videos-title"
        title="Latest videos"
        meta={sectionMeta(res, sources, ['channel', 'channels'], fresh, now, hour12)}
    />

    <div class="min-h-0 flex-1 scroll-fade-y scrollbar-none overflow-y-auto overscroll-contain">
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
                    <li class="border-b border-divider">
                        <a
                            href={watchUrl(v.id)}
                            class="group flex gap-3.5 rounded-sm py-3 text-primary focus-visible:-outline-offset-2 lg:gap-4"
                        >
                            <span
                                class="relative aspect-video w-28 shrink-0 overflow-hidden rounded-md bg-surface lg:w-32"
                            >
                                <img
                                    class="block size-full object-cover"
                                    src={thumbnail(v.id)}
                                    alt=""
                                    width="128"
                                    height="72"
                                    loading="lazy"
                                    decoding="async"
                                />
                            </span>
                            <span class="flex min-w-0 flex-1 flex-col gap-1.5">
                                <span
                                    class="line-clamp-2 text-sm leading-[1.45] font-normal transition-colors duration-150 group-hover:text-accent-text group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4 group-focus-visible:text-accent-text lg:text-base"
                                >
                                    {v.title}
                                </span>
                                <span class="flex min-w-0 items-center gap-2 text-xs font-normal text-tertiary">
                                    {#if isNew(v.ts)}<span
                                            class="size-1.5 shrink-0 rounded-full bg-new"
                                            aria-label="New"
                                        ></span>{/if}
                                    <span class="truncate font-medium text-secondary">{v.channel}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{age(v.ts, now)}</span>
                                </span>
                            </span>
                        </a>
                    </li>
                {/each}
                {#each res.data.failed as name, i (i)}
                    <li class="flex items-center gap-2 border-b border-divider py-3 text-xs font-normal text-tertiary">
                        <Icon name="alert" size={14} />{name} couldn't be reached · will retry
                    </li>
                {/each}
            </ul>
        {:else if res.error}
            <p class="flex items-center gap-2 py-3 text-xs font-normal text-tertiary">
                <Icon name="alert" size={14} />{res.error}
            </p>
        {:else}
            <ul aria-hidden="true">
                {#each Array(count) as _, i (i)}
                    <li class="flex gap-3.5 border-b border-divider py-3 lg:gap-4">
                        <Skeleton class="aspect-video h-auto! w-28! shrink-0 rounded-md! lg:w-32!" />
                        <span class="flex min-w-0 flex-1 flex-col gap-2.25 pt-1">
                            <Skeleton height="12px" />
                            <Skeleton width="60%" height="12px" />
                            <Skeleton width="110px" height="10px" />
                        </span>
                    </li>
                {/each}
            </ul>
        {/if}
    </div>
</section>
