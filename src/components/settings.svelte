<script lang="ts">
    import { onMount, tick } from 'svelte'

    import Button from 'prism/Button'
    import Input from 'prism/Input'
    import Toggle from 'prism/Toggle'

    import { discoverFeed, resolveChannel } from '../lib/feeds'
    import { DIRECT, toURL } from '../lib/net'
    import { DEFAULT_PROXY, settings, type City, type FocusTarget } from '../lib/settings.svelte'
    import { utcLabel } from '../lib/time'
    import Icon from './icon.svelte'
    import AddField from './settings/add-field.svelte'
    import CityPicker from './settings/city-picker.svelte'
    import ReorderList from './settings/reorder-list.svelte'
    import Segmented from './settings/segmented.svelte'
    import Stepper from './settings/stepper.svelte'
    import SiteIcon from './site-icon.svelte'

    type Props = { onclose: () => void; focus?: FocusTarget; onclearcache: () => void }
    let { onclose, focus = null, onclearcache }: Props = $props()

    let doneButton = $state<HTMLElement>()
    let feedInput = $state<HTMLInputElement>()
    let channelInput = $state<HTMLInputElement>()
    let shortcutInput = $state<HTMLInputElement>()
    let clockInput = $state<HTMLInputElement>()
    let addingClock = $state(false)
    let cleared = $state(false)
    const now = new Date()

    // Shared class lists for repeated pieces of the sheet.
    const h3 = 'text-sm font-medium tracking-normal text-secondary'
    const groupHead = 'flex items-baseline justify-between gap-3 text-sm font-medium text-secondary'
    const count = 'text-xs font-normal text-tertiary'
    const toggleText = 'text-base [&_h4]:text-base [&_h4]:font-medium [&_p]:text-xs [&_p]:font-normal'
    const toggle = `py-3 pr-3.5 pl-4 ${toggleText}`
    const linkButton = 'bg-transparent px-2 py-0 text-xs text-accent-text [--size:24px]'

    onMount(() => {
        const target = focus
            ? { feeds: feedInput, channels: channelInput, shortcuts: shortcutInput, clocks: clockInput }[focus]
            : undefined
        ;(target ?? doneButton?.querySelector('button') ?? doneButton)?.focus()
        if (target) target.scrollIntoView({ block: 'center' })
    })

    function onkeydown(e: KeyboardEvent) {
        if (e.key === 'Escape') onclose()
    }

    const host = (url: string) => {
        try {
            return new URL(url).hostname.replace(/^www\./, '')
        } catch {
            return url
        }
    }

    function addClock(city: City) {
        if (settings.clocks.some((c) => c.tz === city.tz && c.name === city.name)) return
        settings.clocks.push(city)
        addingClock = false
    }

    async function startAddingClock() {
        addingClock = true
        await tick()
        clockInput?.focus()
    }

    function addShortcut(raw: string) {
        // "Kagi kagi.com" labels the shortcut; a bare link is named after its domain.
        const parts = raw.trim().split(/\s+/)
        const url = toURL(parts.pop()!)
        if (!url) throw new Error("That doesn't look like a link")
        const label = parts.join(' ')
        const domain = url.hostname.replace(/^www\./, '').split('.')[0] ?? url.hostname
        const name = label || domain.charAt(0).toUpperCase() + domain.slice(1)
        if (settings.shortcuts.some((s) => s.url === url.href)) throw new Error('That shortcut is already here')
        settings.shortcuts.push({ name, url: url.href })
    }

    async function addFeed(raw: string) {
        const feed = await discoverFeed(raw, settings.proxy)
        if (settings.feeds.some((f) => f.url === feed.url)) throw new Error('That feed is already in the list')
        settings.feeds.push(feed)
    }

    async function addChannel(raw: string) {
        const channel = await resolveChannel(raw, settings.proxy)
        if (settings.channels.some((c) => c.id === channel.id)) throw new Error('You already follow that channel')
        settings.channels.push(channel)
    }
</script>

<svelte:window {onkeydown} />

<div class="fixed inset-0 z-10 bg-scrim motion-safe:animate-fade-in" onclick={onclose} aria-hidden="true"></div>

<!-- Full screen on narrow windows, a floating sheet on the right from 900px. -->
<div
    class="fixed inset-0 z-11 flex flex-col overflow-hidden bg-sheet motion-safe:animate-slide-in sheet:inset-auto sheet:top-4 sheet:right-4 sheet:bottom-4 sheet:w-[min(800px,calc(100vw-32px))] sheet:rounded-2xl sheet:shadow-sheet"
    role="dialog"
    aria-modal="true"
    aria-labelledby="settings-title"
>
    <header
        class="mx-6 flex items-center justify-between gap-4 border-b border-divider pt-5 pb-4 sheet:mx-8 sheet:pt-6"
    >
        <div>
            <h2 id="settings-title" class="text-xl tracking-normal">Settings</h2>
            <p class="mt-1 text-xs font-normal text-tertiary">Changes apply right away</p>
        </div>
        <span bind:this={doneButton}>
            <Button class="text-base" primary onclick={onclose}><Icon name="check" size={16} />Done</Button>
        </span>
    </header>

    <div
        class="grid flex-1 grid-cols-1 items-start gap-7 overflow-y-auto px-6 pt-5 pb-10 sheet:grid-cols-2 sheet:gap-8 sheet:px-8 sheet:pb-8"
    >
        <div class="flex min-w-0 flex-col gap-7">
            <section class="flex flex-col gap-2.5">
                <h3 class={h3}><label for="home-city">Home city</label></h3>
                <CityPicker
                    id="home-city"
                    label="Home city"
                    value={settings.home}
                    onselect={(c) => (settings.home = c)}
                />
            </section>

            <section class="flex flex-col gap-2.5">
                <div class={groupHead}>
                    <h3 class={h3}>World clocks</h3>
                    <span class={count}>
                        {settings.clocks.length}
                        {settings.clocks.length === 1 ? 'city' : 'cities'}
                    </span>
                </div>
                {#if settings.clocks.length}
                    <ReorderList
                        bind:items={settings.clocks}
                        key={(c) => c.tz + c.name}
                        name={(c) => c.name}
                        label="World clocks"
                    >
                        {#snippet row(c)}
                            <span>{c.name}</span>
                            <span class="text-xs font-normal text-tertiary">{utcLabel(now, c.tz)}</span>
                        {/snippet}
                    </ReorderList>
                {/if}
                {#if addingClock || focus === 'clocks'}
                    <CityPicker
                        id="add-clock"
                        label="Add a world clock"
                        placeholder="Add a city"
                        onselect={addClock}
                        bind:input={clockInput}
                    />
                {:else}
                    <span class="flex">
                        <Button class="text-base" onclick={startAddingClock}>
                            <Icon name="plus" size={16} />Add city
                        </Button>
                    </span>
                {/if}
            </section>

            <section class="flex flex-col gap-2.5">
                <div class={groupHead}>
                    <h3 class={h3}>Shortcuts</h3>
                    <span class={count}>{settings.shortcuts.length} sites · drag to reorder</span>
                </div>
                {#if settings.shortcuts.length}
                    <ReorderList
                        bind:items={settings.shortcuts}
                        key={(s) => s.url}
                        name={(s) => s.name}
                        label="Shortcuts"
                        chips
                    >
                        {#snippet row(s)}
                            <SiteIcon url={s.url} name={s.name} />
                            <span>{s.name}</span>
                        {/snippet}
                    </ReorderList>
                {/if}
                <AddField
                    id="add-shortcut"
                    label="Add a shortcut"
                    placeholder="Kagi kagi.com"
                    icon="link"
                    submit={addShortcut}
                    bind:input={shortcutInput}
                />
            </section>

            <section class="flex flex-col gap-2.5">
                <div class={groupHead}>
                    <h3 class={h3}>Sections</h3>
                    <span class={count}>Show on the startpage</span>
                </div>
                <div class="flex flex-col gap-1.5">
                    <Toggle
                        class={toggle}
                        bind:checked={settings.show.shortcuts}
                        name="Shortcuts"
                        desc="{settings.shortcuts.length} sites under the clock"
                    />
                    <Toggle
                        class={toggle}
                        bind:checked={settings.show.clocks}
                        name="World clocks"
                        desc="{settings.clocks.length} cities under the main clock"
                    />
                    <Toggle
                        class={toggle}
                        bind:checked={settings.show.weather}
                        name="Weather"
                        desc="Today and the next 5 days"
                    />
                    <div class="relative">
                        <Toggle
                            class={[toggle, '[&_.toggle-text]:pr-24']}
                            bind:checked={settings.show.news}
                            name="News"
                            desc="From {settings.feeds.length} feeds"
                        />
                        <Stepper
                            class="absolute top-1/2 right-19 -translate-y-1/2"
                            bind:value={settings.counts.news}
                            min={1}
                            max={10}
                            label="Headlines shown"
                        />
                    </div>
                    <div class="relative">
                        <Toggle
                            class={[toggle, '[&_.toggle-text]:pr-24']}
                            bind:checked={settings.show.videos}
                            name="Latest videos"
                            desc="From {settings.channels.length} channels"
                        />
                        <Stepper
                            class="absolute top-1/2 right-19 -translate-y-1/2"
                            bind:value={settings.counts.videos}
                            min={1}
                            max={8}
                            label="Videos shown"
                        />
                    </div>
                </div>
            </section>
        </div>

        <div class="flex min-w-0 flex-col gap-7">
            <section class="flex flex-col gap-2.5">
                <h3 class={h3}>Time &amp; appearance</h3>
                <div class="flex flex-col rounded-xl bg-surface px-1 *:border-b *:border-divider *:last:border-b-0">
                    <div class="flex min-h-13 items-center justify-between gap-3 pr-1 pl-3 text-base">
                        <span>Clock format</span>
                        <Segmented
                            label="Clock format"
                            bind:value={() => (settings.hour12 ? '12h' : '24h'), (v) => (settings.hour12 = v === '12h')}
                            options={[
                                { value: '24h', label: '24h' },
                                { value: '12h', label: '12h' }
                            ]}
                        />
                    </div>
                    <Toggle
                        bind:checked={settings.seconds}
                        name="Show seconds"
                        desc="Same size, after the minutes"
                        class={['rounded-none bg-transparent py-2.5 pr-1.5 pl-3', toggleText]}
                    />
                    <div class="flex min-h-13 items-center justify-between gap-3 pr-1 pl-3 text-base">
                        <span>Theme</span>
                        <Segmented
                            label="Theme"
                            bind:value={settings.theme}
                            options={[
                                { value: 'system', label: 'System' },
                                { value: 'light', label: 'Light' },
                                { value: 'dark', label: 'Dark' }
                            ]}
                        />
                    </div>
                </div>
            </section>

            <section class="flex flex-col gap-2.5">
                <div class={groupHead}>
                    <h3 class={h3}><label for="weather-city">Weather location &amp; units</label></h3>
                    {#if settings.weatherCity}
                        <button type="button" class={linkButton} onclick={() => (settings.weatherCity = null)}>
                            Use home city
                        </button>
                    {/if}
                </div>
                <div class="flex items-center gap-2.5">
                    <CityPicker
                        id="weather-city"
                        label="Weather location"
                        value={settings.weatherCity ?? settings.home}
                        onselect={(c) => (settings.weatherCity = c)}
                    />
                    <Segmented
                        label="Temperature units"
                        bind:value={settings.units}
                        options={[
                            { value: 'metric', label: '°C' },
                            { value: 'imperial', label: '°F' }
                        ]}
                    />
                </div>
            </section>

            <section class="flex flex-col gap-2.5">
                <div class={groupHead}>
                    <h3 class={h3}>News feeds</h3>
                    <span class={count}>{settings.feeds.length} feeds</span>
                </div>
                {#if settings.feeds.length}
                    <ReorderList bind:items={settings.feeds} key={(f) => f.url} name={(f) => f.name} label="News feeds">
                        {#snippet row(f)}
                            <span class="truncate">{f.name}</span>
                            <span class="truncate text-xs font-normal text-tertiary">{host(f.url)}</span>
                        {/snippet}
                    </ReorderList>
                {/if}
                <AddField
                    id="add-feed"
                    label="Add a news feed"
                    placeholder="Site or RSS link"
                    icon="rss"
                    submit={addFeed}
                    bind:input={feedInput}
                />
            </section>

            <section class="flex flex-col gap-2.5">
                <div class={groupHead}>
                    <h3 class={h3}>Video channels</h3>
                    <span class={count}>{settings.channels.length} channels</span>
                </div>
                {#if settings.channels.length}
                    <ReorderList
                        bind:items={settings.channels}
                        key={(c) => c.id}
                        name={(c) => c.name}
                        label="Video channels"
                    >
                        {#snippet row(c)}
                            <span class="truncate">{c.name}</span>
                        {/snippet}
                    </ReorderList>
                {/if}
                <AddField
                    id="add-channel"
                    label="Add a YouTube channel"
                    placeholder="@handle or channel link"
                    icon="play"
                    submit={addChannel}
                    bind:input={channelInput}
                />
            </section>

            <section class="flex flex-col gap-2.5">
                {#if !DIRECT}
                    <div class={groupHead}>
                        <h3 class={h3}><label for="proxy">Feed proxy</label></h3>
                        {#if settings.proxy !== DEFAULT_PROXY}
                            <button type="button" class={linkButton} onclick={() => (settings.proxy = DEFAULT_PROXY)}>
                                Reset
                            </button>
                        {/if}
                    </div>
                    <Input
                        id="proxy"
                        aria-label="Feed proxy"
                        small
                        class="text-base"
                        bind:value={settings.proxy}
                        spellcheck={false}
                        autocomplete="off"
                    />
                    <p class="text-xs leading-[1.45] font-normal text-tertiary">
                        Most feeds and YouTube don't allow requests from a local file, so they go through this proxy.
                        The feed URL is appended to it. Point it at your own proxy for privacy and speed.
                    </p>
                {/if}
                <span class="flex">
                    <Button
                        class="text-base"
                        onclick={() => {
                            onclearcache()
                            cleared = true
                        }}
                    >
                        {cleared ? 'Cache cleared' : 'Clear cached data'}
                    </Button>
                </span>
            </section>
        </div>
    </div>
</div>
