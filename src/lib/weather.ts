import { getJSON } from './net'
import type { City, Units } from './settings.svelte'

// Open-Meteo: free, no key, and it allows cross-origin requests, so no proxy is needed.

export type Day = { date: string; code: number; hi: number; lo: number }
export type Alert = { title: string; body: string }
export type Weather = {
    temp: number
    feels: number
    code: number
    isDay: boolean
    hi: number
    lo: number
    wind: number
    note: string
    alert: Alert | null
    days: Day[]
}

type ForecastResponse = {
    current: {
        temperature_2m: number
        apparent_temperature: number
        weather_code: number
        is_day: number
        wind_speed_10m: number
    }
    hourly: {
        time: string[]
        weather_code: number[]
        precipitation_probability: (number | null)[]
        precipitation: number[]
        wind_gusts_10m: number[]
    }
    daily: {
        time: string[]
        weather_code: number[]
        temperature_2m_max: number[]
        temperature_2m_min: number[]
    }
}

const isWet = (code: number) => (code >= 51 && code <= 67) || (code >= 71 && code <= 86) || code >= 95
const isSnow = (code: number) => (code >= 71 && code <= 77) || code === 85 || code === 86
const hour = (iso: string) => iso.slice(11, 16)

export async function fetchWeather(city: City, units: Units, signal: AbortSignal): Promise<Weather> {
    const imperial = units === 'imperial'
    const q = new URLSearchParams({
        latitude: String(city.lat),
        longitude: String(city.lon),
        current: 'temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m',
        hourly: 'weather_code,precipitation_probability,precipitation,wind_gusts_10m',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min',
        forecast_days: '6',
        forecast_hours: '24',
        timezone: 'auto',
        temperature_unit: imperial ? 'fahrenheit' : 'celsius',
        wind_speed_unit: imperial ? 'mph' : 'kmh'
    })
    const r = await getJSON<ForecastResponse>(`https://api.open-meteo.com/v1/forecast?${q}`, signal)
    const windUnit = imperial ? 'mph' : 'km/h'
    const h = r.hourly
    const round = Math.round

    // One short, useful line about the next hours.
    const wetNow = isWet(r.current.weather_code)
    const what = isSnow(r.current.weather_code) ? 'Snow' : 'Rain'
    let note: string
    if (wetNow) {
        const i = h.time.findIndex(
            (_, j) => j > 0 && !isWet(h.weather_code[j]) && (h.precipitation_probability[j] ?? 0) < 40
        )
        note = i > 0 ? `${what} eases after ${hour(h.time[i])}` : `${what} for the next 24 h`
    } else {
        const i = h.time.findIndex(
            (_, j) => j < 12 && (isWet(h.weather_code[j]) || (h.precipitation_probability[j] ?? 0) >= 60)
        )
        note =
            i >= 0
                ? `${isSnow(h.weather_code[i]) ? 'Snow' : 'Rain'} likely from ${hour(h.time[i])}`
                : 'Dry for the next 12 h'
    }
    note += ` · wind ${round(r.current.wind_speed_10m)} ${windUnit}`

    // A local advisory derived from the forecast (Open-Meteo has no official warnings feed).
    let alert: Alert | null = null
    const next12 = h.time.slice(0, 12).map((_, i) => i)
    const gustLimit = imperial ? 37 : 60
    const storm = next12.find((i) => h.weather_code[i] >= 95)
    const heavy = next12.find((i) => h.precipitation[i] >= 7)
    const gustHours = next12.filter((i) => h.wind_gusts_10m[i] >= gustLimit)
    if (storm !== undefined) {
        alert = { title: 'Thunderstorms likely', body: `From around ${hour(h.time[storm])}. Stay indoors if you can.` }
    } else if (gustHours.length) {
        const max = round(Math.max(...gustHours.map((i) => h.wind_gusts_10m[i])))
        const last = gustHours[gustHours.length - 1]
        const until = h.time[last + 1] ?? h.time[last]
        alert = { title: 'Strong wind expected', body: `Gusts up to ${max} ${windUnit} until ${hour(until)}.` }
    } else if (heavy !== undefined) {
        const mm = h.precipitation[heavy]
        const amount = imperial ? `${(mm / 25.4).toFixed(1)} in` : `${round(mm)} mm`
        alert = { title: 'Heavy rain expected', body: `Up to ${amount} an hour around ${hour(h.time[heavy])}.` }
    }

    const d = r.daily
    return {
        temp: round(r.current.temperature_2m),
        feels: round(r.current.apparent_temperature),
        code: r.current.weather_code,
        isDay: r.current.is_day === 1,
        hi: round(d.temperature_2m_max[0]),
        lo: round(d.temperature_2m_min[0]),
        wind: round(r.current.wind_speed_10m),
        note,
        alert,
        days: d.time.slice(1, 6).map((date, i) => ({
            date,
            code: d.weather_code[i + 1],
            hi: round(d.temperature_2m_max[i + 1]),
            lo: round(d.temperature_2m_min[i + 1])
        }))
    }
}

type GeoResult = {
    name: string
    country?: string
    admin1?: string
    latitude: number
    longitude: number
    timezone?: string
}

export type Place = City & { region?: string }

export async function searchPlaces(query: string, signal: AbortSignal): Promise<Place[]> {
    const q = new URLSearchParams({ name: query, count: '6', language: 'en', format: 'json' })
    const r = await getJSON<{ results?: GeoResult[] }>(`https://geocoding-api.open-meteo.com/v1/search?${q}`, signal)
    return (r.results ?? [])
        .filter((g) => g.timezone)
        .map((g) => ({
            name: g.name,
            country: g.country,
            region: g.admin1,
            tz: g.timezone!,
            lat: g.latitude,
            lon: g.longitude
        }))
}

export function weatherLabel(code: number): string {
    const labels: Record<number, string> = {
        0: 'Clear',
        1: 'Mainly clear',
        2: 'Partly cloudy',
        3: 'Overcast',
        45: 'Fog',
        48: 'Freezing fog',
        51: 'Light drizzle',
        53: 'Drizzle',
        55: 'Heavy drizzle',
        56: 'Freezing drizzle',
        57: 'Freezing drizzle',
        61: 'Light rain',
        63: 'Rain',
        65: 'Heavy rain',
        66: 'Freezing rain',
        67: 'Freezing rain',
        71: 'Light snow',
        73: 'Snow',
        75: 'Heavy snow',
        77: 'Snow grains',
        80: 'Rain showers',
        81: 'Rain showers',
        82: 'Violent showers',
        85: 'Snow showers',
        86: 'Snow showers',
        95: 'Thunderstorm',
        96: 'Thunderstorm, hail',
        99: 'Thunderstorm, hail'
    }
    return labels[code] ?? '—'
}

export type WeatherIcon =
    | 'sun'
    | 'moon'
    | 'cloudSun'
    | 'cloudMoon'
    | 'cloud'
    | 'fog'
    | 'drizzle'
    | 'rain'
    | 'snow'
    | 'storm'

export function weatherIcon(code: number, isDay = true): WeatherIcon {
    if (code === 0) return isDay ? 'sun' : 'moon'
    if (code <= 2) return isDay ? 'cloudSun' : 'cloudMoon'
    if (code === 3) return 'cloud'
    if (code === 45 || code === 48) return 'fog'
    if (code >= 51 && code <= 57) return 'drizzle'
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain'
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
    if (code >= 95) return 'storm'
    return 'cloud'
}

/** "Tue" for an ISO date string, independent of the viewer's time zone. */
export function weekday(isoDate: string): string {
    return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })
}
