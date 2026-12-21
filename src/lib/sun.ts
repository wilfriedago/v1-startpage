// Low-precision solar position (accurate to well under a degree), enough to tell whether it is
// day, night, sunrise or sunset somewhere without any network request.

const RAD = Math.PI / 180;

export function sunElevation(date: Date, lat: number, lon: number): number {
    const d = date.getTime() / 86400000 - 10957.5; // days since J2000.0
    const g = (357.529 + 0.98560028 * d) * RAD;
    const q = 280.459 + 0.98564736 * d;
    const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
    const e = (23.439 - 0.00000036 * d) * RAD;
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
    const dec = Math.asin(Math.sin(e) * Math.sin(L));
    const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
    const hourAngle = (gmst * 15 + lon) * RAD - ra;
    const alt = Math.asin(
        Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(hourAngle),
    );
    return alt / RAD;
}

export type DayPhase = "day" | "night" | "sunrise" | "sunset";

export function dayPhase(date: Date, lat?: number, lon?: number): DayPhase | null {
    if (lat == null || lon == null) return null;
    const now = sunElevation(date, lat, lon);
    if (now > 6) return "day";
    if (now < -6) return "night";
    const later = sunElevation(new Date(date.getTime() + 10 * 60000), lat, lon);
    return later > now ? "sunrise" : "sunset";
}
