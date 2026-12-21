import { load, save } from './storage'

export type City = {
    name: string
    country?: string
    tz: string
    lat?: number
    lon?: number
}

export type Feed = { url: string; name: string }
export type Channel = { id: string; name: string }
export type Shortcut = { url: string; name: string }
export type Theme = 'system' | 'light' | 'dark'
export type FocusTarget = 'feeds' | 'channels' | 'shortcuts' | 'clocks' | null
export type Units = 'metric' | 'imperial'

export type Sections = {
    shortcuts: boolean
    clocks: boolean
    weather: boolean
    news: boolean
    videos: boolean
}

export type Settings = {
    home: City
    clocks: City[]
    weatherCity: City | null // null = follow the home city
    units: Units
    feeds: Feed[]
    channels: Channel[]
    shortcuts: Shortcut[]
    show: Sections
    counts: { news: number; videos: number }
    hour12: boolean
    seconds: boolean
    theme: Theme
    proxy: string
}

export const DEFAULT_PROXY = 'https://api.allorigins.win/raw?url='

// The home city defaults to the browser's own time zone; its coordinates are looked up the first
// time weather is needed (see App.svelte).
function systemCity(): City {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    const name = tz.split('/').pop()?.replace(/_/g, ' ') || 'UTC'
    return { name, tz }
}

function defaults(): Settings {
    return {
        home: systemCity(),
        clocks: [
            {
                name: 'San Francisco',
                country: 'United States',
                tz: 'America/Los_Angeles',
                lat: 37.7749,
                lon: -122.4194
            },
            { name: 'New York', country: 'United States', tz: 'America/New_York', lat: 40.7128, lon: -74.006 },
            { name: 'Tokyo', country: 'Japan', tz: 'Asia/Tokyo', lat: 35.6895, lon: 139.6917 },
            { name: 'Sydney', country: 'Australia', tz: 'Australia/Sydney', lat: -33.8688, lon: 151.2093 }
        ],
        weatherCity: null,
        units: 'metric',
        feeds: [
            { name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml' },
            { name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index' },
            { name: 'Hacker News', url: 'https://hnrss.org/frontpage' },
            { name: 'Rest of World', url: 'https://restofworld.org/feed/latest' },
            { name: 'LWN.net', url: 'https://lwn.net/headlines/rss' }
        ],
        channels: [
            { id: 'UCsBjURrPoezykLs9EqgamOA', name: 'Fireship' },
            { id: 'UCHnyfMqiRRG1u-2MsSQLbXA', name: 'Veritasium' },
            { id: 'UCsXVk37bltHxD1rDPwtNM8Q', name: 'Kurzgesagt – In a Nutshell' },
            { id: 'UC9-y-6csu5WGm29I7JiwpnA', name: 'Computerphile' }
        ],
        shortcuts: [
            { name: 'GitHub', url: 'https://github.com' },
            { name: 'Mail', url: 'https://mail.google.com' },
            { name: 'Calendar', url: 'https://calendar.google.com' },
            { name: 'Linear', url: 'https://linear.app' },
            { name: 'Figma', url: 'https://www.figma.com' },
            { name: 'Notion', url: 'https://www.notion.so' },
            { name: 'Vercel', url: 'https://vercel.com' }
        ],
        show: { shortcuts: true, clocks: true, weather: true, news: true, videos: true },
        counts: { news: 5, videos: 4 },
        hour12: false,
        seconds: false,
        theme: 'system',
        proxy: DEFAULT_PROXY
    }
}

function restore(): Settings {
    const base = defaults()
    const stored = load<Partial<Settings>>('settings')
    if (!stored) return base
    return {
        ...base,
        ...stored,
        show: { ...base.show, ...stored.show },
        counts: { ...base.counts, ...stored.counts }
    }
}

export const settings: Settings = $state(restore())

export function persistSettings(): void {
    save('settings', $state.snapshot(settings))
}

/** The city weather is shown for. */
export function weatherCity(): City {
    return settings.weatherCity ?? settings.home
}

export function cityLabel(c: City): string {
    return c.country ? `${c.name}, ${c.country}` : c.name
}
