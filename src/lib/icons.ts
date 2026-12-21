// Only the icons the page uses, taken as raw path data from Lucide (tree-shaken), rendered by
// Icon.svelte. Prism's own icons are Lucide too, so everything shares one stroke style.
import {
    Check,
    CircleAlert,
    Cloud,
    CloudDrizzle,
    CloudFog,
    CloudLightning,
    CloudMoon,
    CloudRain,
    CloudSnow,
    CloudSun,
    GripVertical,
    Link,
    MapPin,
    Minus,
    Moon,
    Play,
    Plus,
    Rss,
    Settings,
    Sun,
    Sunrise,
    Sunset,
    TriangleAlert,
    WifiOff,
    X,
    type IconNode,
} from "lucide";

const nodes = {
    check: Check,
    alert: CircleAlert,
    cloud: Cloud,
    drizzle: CloudDrizzle,
    fog: CloudFog,
    storm: CloudLightning,
    cloudMoon: CloudMoon,
    rain: CloudRain,
    snow: CloudSnow,
    cloudSun: CloudSun,
    grip: GripVertical,
    link: Link,
    pin: MapPin,
    minus: Minus,
    moon: Moon,
    play: Play,
    plus: Plus,
    rss: Rss,
    settings: Settings,
    sun: Sun,
    sunrise: Sunrise,
    sunset: Sunset,
    warning: TriangleAlert,
    offline: WifiOff,
    x: X,
} satisfies Record<string, IconNode>;

export type IconName = keyof typeof nodes;

const cache = new Map<IconName, string>();

export function iconMarkup(name: IconName): string {
    let markup = cache.get(name);
    if (!markup) {
        markup = nodes[name]
            .map(([tag, attrs]) => {
                const a = Object.entries(attrs)
                    .map(([k, v]) => `${k}="${v}"`)
                    .join(" ");
                return `<${tag} ${a}/>`;
            })
            .join("");
        cache.set(name, markup);
    }
    return markup;
}
