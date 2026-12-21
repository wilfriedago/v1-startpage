<script lang="ts">
    import Skeleton from 'prism/Skeleton'

    import { isNew } from '../lib/clock.svelte'
    import type { NewsData } from '../lib/feeds'
    import { sectionMeta } from '../lib/meta'
    import type { Resource } from '../lib/resource.svelte'
    import { age } from '../lib/time'
    import EmptyState from './empty-state.svelte'
    import Icon from './icon.svelte'
    import SectionHeader from './section-header.svelte'

    type Props = {
        res: Resource<NewsData>
        sources: number
        count: number
        now: number
        hour12: boolean
        onadd: () => void
    }
    let { res, sources, count, now, hour12, onadd }: Props = $props()

    const items = $derived(res.data?.items.slice(0, count) ?? [])
    const fresh = $derived(items.filter((i) => isNew(i.ts)).length)
</script>

<!-- The column fills the height it is given and its list scrolls on its own. -->
<section class="flex min-h-0 flex-col" aria-labelledby="news-title">
    <SectionHeader
        id="news-title"
        title="News"
        meta={sectionMeta(res, sources, ['feed', 'feeds'], fresh, now, hour12)}
    />

    <div class="min-h-0 flex-1 scroll-fade-y scrollbar-none overflow-y-auto overscroll-contain">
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
                    <li class="border-b border-divider">
                        <a
                            href={item.link}
                            class="group flex flex-col gap-1.5 rounded-sm py-3.5 text-base text-primary focus-visible:-outline-offset-2 md:text-md"
                        >
                            <span
                                class="line-clamp-2 leading-[1.45] font-normal text-pretty transition-colors duration-150 group-hover:text-accent-text group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4 group-focus-visible:text-accent-text"
                            >
                                {item.title}
                            </span>
                            <span class="flex items-center gap-2 text-xs font-normal text-tertiary">
                                {#if isNew(item.ts)}<span class="size-1.5 shrink-0 rounded-full bg-new" aria-label="New"
                                    ></span>{/if}
                                <span class="font-medium text-secondary">{item.source}</span>
                                {#if item.ts}<span aria-hidden="true">·</span><span>{age(item.ts, now)}</span>{/if}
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
                    <li class="flex flex-col gap-2.25 border-b border-divider py-4">
                        <Skeleton height="12px" />
                        <Skeleton width="55%" height="12px" />
                        <Skeleton width="120px" height="10px" />
                    </li>
                {/each}
            </ul>
        {/if}
    </div>
</section>
