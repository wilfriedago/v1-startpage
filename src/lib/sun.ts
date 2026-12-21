// Tell whether it is day, night, sunrise or sunset somewhere without any network request. The
// astronomy comes from SunCalc; this only turns the sun's altitude into a phase.
import { getPosition } from 'suncalc'

export type DayPhase = 'day' | 'night' | 'sunrise' | 'sunset'

export function dayPhase(date: Date, lat?: number, lon?: number): DayPhase | null {
    if (lat == null || lon == null) return null
    const now = getPosition(date, lat, lon).altitude
    if (now > 6) return 'day'
    if (now < -6) return 'night'
    const later = getPosition(new Date(date.getTime() + 10 * 60000), lat, lon).altitude
    return later > now ? 'sunrise' : 'sunset'
}
