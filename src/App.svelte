<script lang="ts">
    import Button from "prism/Button";
    import GradientShimmer from "prism/GradientShimmer";
    import { onMount } from "svelte";
    import Clock from "./components/Clock.svelte";
    import Icon from "./components/Icon.svelte";
    import News from "./components/News.svelte";
    import Settings from "./components/Settings.svelte";
    import Shortcuts from "./components/Shortcuts.svelte";
    import StatusPill from "./components/StatusPill.svelte";
    import Videos from "./components/Videos.svelte";
    import Weather from "./components/Weather.svelte";
    import { clock, startClock, trackSeen } from "./lib/clock.svelte";
    import { fetchNews, fetchVideos } from "./lib/feeds";
    import { resource } from "./lib/resource.svelte";
    import { persistSettings, settings, weatherCity, type FocusTarget } from "./lib/settings.svelte";
    import { clearCache } from "./lib/storage";
    import { fetchWeather, searchPlaces } from "./lib/weather";

    const MIN = 60_000;

    // --- Data: cached in localStorage, fetched lazily after first paint ----------------------

    const weather = resource("weather", {
        ttl: 20 * MIN,
        sig: () => {
            if (!settings.show.weather) return null;
            const c = weatherCity();
            return c.lat == null || c.lon == null ? null : `${c.lat.toFixed(3)},${c.lon.toFixed(3)},${settings.units}`;
        },
        load: (signal) => fetchWeather(weatherCity(), settings.units, signal),
    });

    const news = resource("news", {
        ttl: 10 * MIN,
        sig: () =>
            settings.show.news && settings.feeds.length
                ? `${settings.proxy}|${settings.feeds.map((f) => `${f.name}@${f.url}`).join("|")}`
                : null,
        load: (signal) => fetchNews($state.snapshot(settings.feeds), settings.proxy, signal),
    });

    const videos = resource("videos", {
        ttl: 30 * MIN,
        sig: () =>
            settings.show.videos && settings.channels.length
                ? `${settings.proxy}|${settings.channels.map((c) => `${c.name}@${c.id}`).join("|")}`
                : null,
        load: (signal) => fetchVideos($state.snapshot(settings.channels), settings.proxy, signal),
    });

    const all = [weather, news, videos];
    const refreshAll = (force = false) => all.forEach((r) => r.refresh(force));

    // --- Side effects -------------------------------------------------------------------------

    $effect(() => persistSettings());

    $effect(() => {
        const root = document.documentElement;
        if (settings.theme === "system") delete root.dataset.theme;
        else root.dataset.theme = settings.theme;
    });

    $effect(() => startClock(settings.seconds));

    // The default home city comes from the browser's time zone and has no coordinates yet.
    $effect(() => {
        const home = settings.home;
        if (home.lat != null) return;
        const ctrl = new AbortController();
        searchPlaces(home.name, ctrl.signal)
            .then((places) => {
                const match = places.find((p) => p.tz === home.tz) ?? places[0];
                if (match && settings.home.lat == null && settings.home.tz === home.tz) {
                    settings.home = { ...settings.home, lat: match.lat, lon: match.lon, country: match.country };
                }
            })
            .catch(() => {});
        return () => ctrl.abort();
    });

    let online = $state(navigator.onLine);

    // The WebGL shimmer is decoration: start it once the first frame is on screen so it never
    // holds up the clock (it fades in by itself).
    let shimmer = $state(false);
    onMount(() => {
        const id = requestAnimationFrame(() => setTimeout(() => (shimmer = true)));
        return () => cancelAnimationFrame(id);
    });

    onMount(() => {
        const stopSeen = trackSeen();
        const onOnline = () => {
            online = true;
            refreshAll(true);
        };
        const onOffline = () => (online = false);
        const onVisible = () => document.visibilityState === "visible" && refreshAll();
        window.addEventListener("online", onOnline);
        window.addEventListener("offline", onOffline);
        document.addEventListener("visibilitychange", onVisible);
        const interval = setInterval(() => refreshAll(), MIN);
        return () => {
            stopSeen();
            window.removeEventListener("online", onOnline);
            window.removeEventListener("offline", onOffline);
            document.removeEventListener("visibilitychange", onVisible);
            clearInterval(interval);
        };
    });

    // Show the status pill only when something on screen is older than it should be.
    const failing = $derived(all.filter((r) => r.error && r.data));
    const showStatus = $derived(failing.length > 0 || (!online && all.some((r) => r.data)));
    const savedAt = $derived(Math.min(...(failing.length ? failing : all.filter((r) => r.data)).map((r) => r.at)));

    // --- Settings sheet -----------------------------------------------------------------------

    let settingsOpen = $state(false);
    let settingsFocus = $state<FocusTarget>(null);
    let settingsButton = $state<HTMLElement>();

    function openSettings(focus: FocusTarget = null) {
        settingsFocus = focus;
        settingsOpen = true;
    }

    function closeSettings() {
        settingsOpen = false;
        settingsButton?.querySelector("button")?.focus();
    }

    const both = $derived(settings.show.news && settings.show.videos);
</script>

{#if shimmer}
    <GradientShimmer background />
{/if}

<div class={["page", { "has-weather": settings.show.weather }]}>
    <header class="top">
        <span bind:this={settingsButton} class="settings-button">
            <Button circle aria-label="Settings" title="Settings" onclick={() => openSettings()}>
                <Icon name="settings" />
            </Button>
        </span>
    </header>

    <section class="hero" aria-label="Time and weather">
        <Clock
            now={clock.now}
            home={settings.home}
            clocks={settings.clocks}
            hour12={settings.hour12}
            seconds={settings.seconds}
            showClocks={settings.show.clocks}
        />
        {#if settings.show.weather}
            <Weather res={weather} city={weatherCity()} hour12={settings.hour12} />
        {/if}
    </section>

    {#if settings.show.shortcuts}
        <div class="shortcuts-row">
            <Shortcuts items={settings.shortcuts} onadd={() => openSettings("shortcuts")} />
        </div>
    {/if}

    {#if settings.show.news || settings.show.videos}
        <div class={["feeds", { single: !both }]}>
            {#if settings.show.news}
                <News
                    res={news}
                    sources={settings.feeds.length}
                    count={settings.counts.news}
                    now={clock.now}
                    hour12={settings.hour12}
                    onadd={() => openSettings("feeds")}
                />
            {/if}
            {#if settings.show.videos}
                <Videos
                    res={videos}
                    sources={settings.channels.length}
                    count={settings.counts.videos}
                    now={clock.now}
                    hour12={settings.hour12}
                    onadd={() => openSettings("channels")}
                />
            {/if}
        </div>
    {/if}
</div>

{#if showStatus}
    <StatusPill
        {online}
        {savedAt}
        hour12={settings.hour12}
        retrying={all.some((r) => r.loading)}
        onretry={() => refreshAll(true)}
    />
{/if}

{#if settingsOpen}
    <Settings
        focus={settingsFocus}
        onclose={closeSettings}
        onclearcache={() => {
            clearCache();
            refreshAll(true);
        }}
    />
{/if}

<style>
    .page {
        --clock-size: 160px;
        position: relative;
        z-index: 1;
        display: flex;
        flex-direction: column;
        min-height: 100vh;
        min-height: 100dvh;
        padding: 24px var(--page-x) 56px;
    }

    .top {
        display: flex;
        justify-content: flex-end;
        height: 38px;
    }

    .settings-button {
        flex: 0 0 auto;
    }

    .hero {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 56px;
        padding-top: 8px;
    }

    .has-weather .hero {
        grid-template-columns: minmax(0, 1fr) clamp(360px, 30vw, 440px);
    }

    .shortcuts-row {
        margin-top: 48px;
        padding: 20px 0;
        border-block: 1px solid var(--divider);
    }

    .hero > :global(.weather) {
        padding-left: 40px;
        border-left: 1px solid var(--divider);
    }

    .feeds {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 64px;
        padding-top: 56px;
        align-items: start;
    }

    .feeds.single {
        grid-template-columns: minmax(0, 1fr);
        max-width: 720px;
    }

    @media (max-width: 1099px) {
        .page {
            --clock-size: 116px;
            padding: 24px 48px 48px;
        }

        .has-weather .hero {
            grid-template-columns: minmax(0, 1fr);
            gap: 0;
            padding-top: 20px;
        }

        .hero > :global(.weather) {
            margin-top: 28px;
            padding: 28px 0 0;
            border-left: 0;
            border-top: 1px solid var(--divider);
        }

        .shortcuts-row {
            margin-top: 36px;
            padding: 16px 0;
        }

        .feeds {
            gap: 40px;
            padding-top: 44px;
        }
    }

    @media (max-width: 759px) {
        .page {
            --clock-size: 96px;
            padding: 20px 24px 40px;
        }

        .has-weather .hero {
            padding-top: 16px;
        }

        .shortcuts-row {
            margin-top: 28px;
            padding: 14px 0;
        }

        .hero > :global(.weather) {
            padding-top: 24px;
            gap: 18px;
        }

        .feeds {
            grid-template-columns: minmax(0, 1fr);
            gap: 44px;
            padding-top: 44px;
        }
    }
</style>
