<script lang="ts">
    import Button from "prism/Button";
    import GradientShimmer from "prism/GradientShimmer";
    import { onMount } from "svelte";
    import Clock from "./components/clock.svelte";
    import Icon from "./components/icon.svelte";
    import News from "./components/news.svelte";
    import Settings from "./components/settings.svelte";
    import Shortcuts from "./components/shortcuts.svelte";
    import StatusPill from "./components/status-pill.svelte";
    import Videos from "./components/videos.svelte";
    import Weather from "./components/weather.svelte";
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

<!-- From 760px the page is exactly one window tall and never scrolls: the News and Videos
     columns take the height that's left and scroll on their own. The feeds row keeps a minimum
     height, so in a very short window the page scrolls instead of squeezing them away. Narrow
     windows stack everything and scroll normally. -->
<div
    class="relative z-1 flex min-h-dvh flex-col px-(--page-x) pt-6 pb-10 [--clock-size:96px] md:h-dvh md:overflow-y-auto md:pb-6 md:[--clock-size:116px] lg:[--clock-size:160px]"
>
    <header class="flex h-9.5 shrink-0 justify-end">
        <span bind:this={settingsButton}>
            <Button circle aria-label="Settings" title="Settings" onclick={() => openSettings()}>
                <Icon name="settings" />
            </Button>
        </span>
    </header>

    <section
        class={[
            "grid shrink-0 grid-cols-1 pt-4 md:pt-5 lg:gap-14 lg:pt-2",
            settings.show.weather && "lg:grid-cols-[minmax(0,1fr)_clamp(360px,30vw,440px)]",
        ]}
        aria-label="Time and weather"
    >
        <Clock
            now={clock.now}
            home={settings.home}
            clocks={settings.clocks}
            hour12={settings.hour12}
            seconds={settings.seconds}
            showClocks={settings.show.clocks}
        />
        {#if settings.show.weather}
            <div class="mt-7 grid border-t border-divider pt-6 md:pt-7 lg:mt-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
                <Weather res={weather} city={weatherCity()} hour12={settings.hour12} />
            </div>
        {/if}
    </section>

    {#if settings.show.shortcuts}
        <div class="mt-7 shrink-0 border-y border-divider py-3.5 md:mt-8 md:py-4 lg:mt-10">
            <Shortcuts items={settings.shortcuts} onadd={() => openSettings("shortcuts")} />
        </div>
    {/if}

    {#if settings.show.news || settings.show.videos}
        <div
            class={[
                "grid grid-cols-1 gap-11 pt-11 md:min-h-72 md:flex-1 md:grid-rows-[minmax(0,1fr)] md:gap-10 md:pt-9 lg:gap-16",
                both ? "md:grid-cols-2" : "md:max-w-180",
            ]}
        >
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
