<script lang="ts">
    import Button from "prism/Button";
    import Input from "prism/Input";
    import Toggle from "prism/Toggle";
    import { onMount, tick } from "svelte";
    import { discoverFeed, resolveChannel } from "../lib/feeds";
    import { toURL } from "../lib/net";
    import { DEFAULT_PROXY, settings, type City, type FocusTarget } from "../lib/settings.svelte";
    import { utcLabel } from "../lib/time";
    import AddField from "./settings/AddField.svelte";
    import CityPicker from "./settings/CityPicker.svelte";
    import ReorderList from "./settings/ReorderList.svelte";
    import Segmented from "./settings/Segmented.svelte";
    import Stepper from "./settings/Stepper.svelte";
    import Icon from "./Icon.svelte";
    import SiteIcon from "./SiteIcon.svelte";

    type Props = { onclose: () => void; focus?: FocusTarget; onclearcache: () => void };
    let { onclose, focus = null, onclearcache }: Props = $props();

    let doneButton = $state<HTMLElement>();
    let feedInput = $state<HTMLInputElement>();
    let channelInput = $state<HTMLInputElement>();
    let shortcutInput = $state<HTMLInputElement>();
    let clockInput = $state<HTMLInputElement>();
    let addingClock = $state(false);
    let cleared = $state(false);
    const now = new Date();

    onMount(() => {
        const target = focus ? { feeds: feedInput, channels: channelInput, shortcuts: shortcutInput, clocks: clockInput }[focus] : undefined;
        (target ?? doneButton?.querySelector("button") ?? doneButton)?.focus();
        if (target) target.scrollIntoView({ block: "center" });
    });

    function onkeydown(e: KeyboardEvent) {
        if (e.key === "Escape") onclose();
    }

    const host = (url: string) => {
        try {
            return new URL(url).hostname.replace(/^www\./, "");
        } catch {
            return url;
        }
    };

    function addClock(city: City) {
        if (settings.clocks.some((c) => c.tz === city.tz && c.name === city.name)) return;
        settings.clocks.push(city);
        addingClock = false;
    }

    async function startAddingClock() {
        addingClock = true;
        await tick();
        clockInput?.focus();
    }

    function addShortcut(raw: string) {
        // "Kagi kagi.com" labels the shortcut; a bare link is named after its domain.
        const parts = raw.trim().split(/\s+/);
        const url = toURL(parts.pop()!);
        if (!url) throw new Error("That doesn't look like a link");
        const label = parts.join(" ");
        const domain = url.hostname.replace(/^www\./, "").split(".")[0] ?? url.hostname;
        const name = label || domain.charAt(0).toUpperCase() + domain.slice(1);
        if (settings.shortcuts.some((s) => s.url === url.href)) throw new Error("That shortcut is already here");
        settings.shortcuts.push({ name, url: url.href });
    }

    async function addFeed(raw: string) {
        const feed = await discoverFeed(raw, settings.proxy);
        if (settings.feeds.some((f) => f.url === feed.url)) throw new Error("That feed is already in the list");
        settings.feeds.push(feed);
    }

    async function addChannel(raw: string) {
        const channel = await resolveChannel(raw, settings.proxy);
        if (settings.channels.some((c) => c.id === channel.id)) throw new Error("You already follow that channel");
        settings.channels.push(channel);
    }
</script>

<svelte:window {onkeydown} />

<div class="scrim" onclick={onclose} aria-hidden="true"></div>

<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="settings-title">
    <header class="sheet-head">
        <div>
            <h2 id="settings-title">Settings</h2>
            <p>Changes apply right away</p>
        </div>
        <span bind:this={doneButton}>
            <Button primary onclick={onclose}><Icon name="check" size={16} />Done</Button>
        </span>
    </header>

    <div class="body">
        <div class="col">
            <section class="group">
                <h3><label for="home-city">Home city</label></h3>
                <CityPicker id="home-city" label="Home city" value={settings.home} onselect={(c) => (settings.home = c)} />
            </section>

            <section class="group">
                <div class="group-head">
                    <h3>World clocks</h3>
                    <span>{settings.clocks.length} {settings.clocks.length === 1 ? "city" : "cities"}</span>
                </div>
                {#if settings.clocks.length}
                    <ReorderList bind:items={settings.clocks} key={(c) => c.tz + c.name} name={(c) => c.name} label="World clocks">
                        {#snippet row(c)}
                            <span>{c.name}</span>
                            <span class="detail">{utcLabel(now, c.tz)}</span>
                        {/snippet}
                    </ReorderList>
                {/if}
                {#if addingClock || focus === "clocks"}
                    <CityPicker id="add-clock" label="Add a world clock" placeholder="Add a city" onselect={addClock} bind:input={clockInput} />
                {:else}
                    <span class="add-button"><Button onclick={startAddingClock}><Icon name="plus" size={16} />Add city</Button></span>
                {/if}
            </section>

            <section class="group">
                <div class="group-head">
                    <h3>Shortcuts</h3>
                    <span>{settings.shortcuts.length} sites · drag to reorder</span>
                </div>
                {#if settings.shortcuts.length}
                    <ReorderList bind:items={settings.shortcuts} key={(s) => s.url} name={(s) => s.name} label="Shortcuts" chips>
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

            <section class="group">
                <div class="group-head">
                    <h3>Sections</h3>
                    <span>Show on the startpage</span>
                </div>
                <div class="toggles">
                    <Toggle bind:checked={settings.show.shortcuts} name="Shortcuts" desc="{settings.shortcuts.length} sites in the top bar" />
                    <Toggle bind:checked={settings.show.clocks} name="World clocks" desc="{settings.clocks.length} cities under the main clock" />
                    <Toggle bind:checked={settings.show.weather} name="Weather" desc="Today and the next 5 days" />
                    <div class="with-stepper">
                        <Toggle bind:checked={settings.show.news} name="News" desc="From {settings.feeds.length} feeds" />
                        <Stepper bind:value={settings.counts.news} min={1} max={10} label="Headlines shown" />
                    </div>
                    <div class="with-stepper">
                        <Toggle bind:checked={settings.show.videos} name="Latest videos" desc="From {settings.channels.length} channels" />
                        <Stepper bind:value={settings.counts.videos} min={1} max={8} label="Videos shown" />
                    </div>
                </div>
            </section>
        </div>

        <div class="col">
            <section class="group">
                <h3>Time &amp; appearance</h3>
                <div class="card-list">
                    <div class="card-row">
                        <span>Clock format</span>
                        <Segmented
                            label="Clock format"
                            bind:value={
                                () => (settings.hour12 ? "12h" : "24h"),
                                (v) => (settings.hour12 = v === "12h")
                            }
                            options={[{ value: "24h", label: "24h" }, { value: "12h", label: "12h" }]}
                        />
                    </div>
                    <Toggle bind:checked={settings.seconds} name="Show seconds" desc="Smaller digits after the minutes" class="flat" />
                    <div class="card-row">
                        <span>Theme</span>
                        <Segmented
                            label="Theme"
                            bind:value={settings.theme}
                            options={[
                                { value: "system", label: "System" },
                                { value: "light", label: "Light" },
                                { value: "dark", label: "Dark" },
                            ]}
                        />
                    </div>
                </div>
            </section>

            <section class="group">
                <div class="group-head">
                    <h3><label for="weather-city">Weather location &amp; units</label></h3>
                    {#if settings.weatherCity}
                        <button type="button" class="link" onclick={() => (settings.weatherCity = null)}>Use home city</button>
                    {/if}
                </div>
                <div class="weather-row">
                    <CityPicker
                        id="weather-city"
                        label="Weather location"
                        value={settings.weatherCity ?? settings.home}
                        onselect={(c) => (settings.weatherCity = c)}
                    />
                    <Segmented
                        label="Temperature units"
                        bind:value={settings.units}
                        options={[{ value: "metric", label: "°C" }, { value: "imperial", label: "°F" }]}
                    />
                </div>
            </section>

            <section class="group">
                <div class="group-head">
                    <h3>News feeds</h3>
                    <span>{settings.feeds.length} feeds</span>
                </div>
                {#if settings.feeds.length}
                    <ReorderList bind:items={settings.feeds} key={(f) => f.url} name={(f) => f.name} label="News feeds">
                        {#snippet row(f)}
                            <span class="clip">{f.name}</span>
                            <span class="detail clip">{host(f.url)}</span>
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

            <section class="group">
                <div class="group-head">
                    <h3>Video channels</h3>
                    <span>{settings.channels.length} channels</span>
                </div>
                {#if settings.channels.length}
                    <ReorderList bind:items={settings.channels} key={(c) => c.id} name={(c) => c.name} label="Video channels">
                        {#snippet row(c)}
                            <span class="clip">{c.name}</span>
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

            <section class="group">
                <div class="group-head">
                    <h3><label for="proxy">Feed proxy</label></h3>
                    {#if settings.proxy !== DEFAULT_PROXY}
                        <button type="button" class="link" onclick={() => (settings.proxy = DEFAULT_PROXY)}>Reset</button>
                    {/if}
                </div>
                <Input id="proxy" aria-label="Feed proxy" small bind:value={settings.proxy} spellcheck={false} autocomplete="off" />
                <p class="hint">
                    Most feeds and YouTube don't allow requests from a local file, so they go through this proxy. The feed URL
                    is appended to it. Point it at your own proxy for privacy and speed.
                </p>
                <span class="add-button">
                    <Button
                        onclick={() => {
                            onclearcache();
                            cleared = true;
                        }}
                    >
                        {cleared ? "Cache cleared" : "Clear cached data"}
                    </Button>
                </span>
            </section>
        </div>
    </div>
</div>

<style>
    .scrim {
        position: fixed;
        inset: 0;
        z-index: 10;
        background: var(--scrim);
        animation: fade 0.15s ease-out;
    }

    .sheet {
        position: fixed;
        z-index: 11;
        top: 16px;
        right: 16px;
        bottom: 16px;
        width: min(800px, calc(100vw - 32px));
        display: flex;
        flex-direction: column;
        border-radius: var(--card-border-radius);
        background: var(--sheet);
        box-shadow: 0 12px 40px rgb(13 28 100 / 0.15);
        overflow: hidden;
        animation: slide 0.2s ease-out;
    }

    @keyframes fade {
        from {
            opacity: 0;
        }
    }

    @keyframes slide {
        from {
            opacity: 0;
            translate: 24px 0;
        }
    }

    .sheet-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        margin: 0 32px;
        padding: 24px 0 16px;
        border-bottom: 1px solid var(--divider);

        & h2 {
            font-size: 18px;
            letter-spacing: 0;
        }

        & p {
            margin-top: 4px;
            font-size: 12px;
            font-weight: 400;
            color: var(--tertiary);
        }

        & :global(button) {
            font-size: 14px;
        }
    }

    .body {
        flex: 1;
        overflow-y: auto;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 32px;
        padding: 20px 32px 32px;
        align-items: start;
    }

    .col {
        display: flex;
        flex-direction: column;
        gap: 28px;
        min-width: 0;
    }

    .group {
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    h3,
    .group-head {
        font-size: 13px;
        font-weight: 500;
        color: var(--secondary);
        letter-spacing: 0;
    }

    .group-head {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 12px;

        & > span {
            font-size: 12px;
            font-weight: 400;
            color: var(--tertiary);
        }
    }

    .detail {
        font-size: 12px;
        font-weight: 400;
        color: var(--tertiary);
    }

    .clip {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .add-button {
        display: flex;

        & :global(button) {
            font-size: 14px;
        }
    }

    .link {
        --size: 24px;
        padding: 0 8px;
        font-size: 12px;
        color: var(--accent-text);
        background: transparent !important;
    }

    .weather-row {
        display: flex;
        gap: 10px;
        align-items: center;
    }

    .card-list {
        display: flex;
        flex-direction: column;
        padding: 0 4px;
        border-radius: 14px;
        background: var(--surface);

        & > :global(*) {
            border-bottom: 1px solid var(--divider);
        }

        & > :global(*:last-child) {
            border-bottom: 0;
        }
    }

    .card-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        min-height: 52px;
        padding: 0 4px 0 12px;
        font-size: 14px;
    }

    .hint {
        font-size: 12px;
        font-weight: 400;
        line-height: 1.45;
        color: var(--tertiary);
    }

    .group :global(.input-field) {
        font-size: 14px;
    }

    /* Prism toggles, scaled to the sheet's type sizes. */
    .toggles {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .sheet :global(.toggle-button) {
        padding: 12px 14px 12px 16px;
        font-size: 14px;

        & :global(h4) {
            font-size: 14px;
            font-weight: 500;
        }

        & :global(p) {
            font-size: 12px;
            font-weight: 400;
        }
    }

    .card-list :global(.toggle-button.flat) {
        background: transparent;
        border-radius: 0;
        padding: 10px 6px 10px 12px;
    }

    .with-stepper {
        position: relative;

        & :global(.toggle-button) {
            padding-right: 160px;
        }

        & :global(.stepper) {
            position: absolute;
            right: 76px;
            top: 50%;
            translate: 0 -50%;
        }
    }

    @media (max-width: 899px) {
        .sheet {
            inset: 0;
            width: auto;
            border-radius: 0;
        }

        .sheet-head {
            margin: 0 24px;
            padding-top: 20px;
        }

        .body {
            grid-template-columns: 1fr;
            gap: 28px;
            padding: 20px 24px 40px;
        }
    }
</style>
