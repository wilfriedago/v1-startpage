import { getText, parseXML, toURL } from './net'
import type { Channel, Feed } from './settings.svelte'

export type NewsItem = { title: string; link: string; source: string; ts: number }
export type NewsData = { items: NewsItem[]; failed: string[] }

export type VideoItem = { id: string; title: string; channel: string; ts: number }
export type VideoData = { items: VideoItem[]; failed: string[] }

const KEEP = 30 // cache more than is shown, so changing the count never needs a refetch

const text = (el: Element | null | undefined) => el?.textContent?.trim() ?? ''
const first = (root: Element | Document, tag: string) => root.getElementsByTagName(tag)[0] as Element | undefined

// Some feeds double-encode entities in titles ("&amp;#8217;").
function decode(s: string): string {
  if (!s.includes('&')) return s
  return new DOMParser().parseFromString(s, 'text/html').documentElement.textContent ?? s
}

type ParsedFeed = { title: string; items: { title: string; link: string; ts: number }[] }

export function parseFeed(xml: string): ParsedFeed {
  const doc = parseXML(xml)
  const root = doc.documentElement.localName
  const atom = root === 'feed'
  if (!atom && root !== 'rss' && root !== 'RDF') throw new Error('Not a feed')
  const list = [...doc.getElementsByTagName(atom ? 'entry' : 'item')]
  const channel = atom ? doc.documentElement : (first(doc, 'channel') ?? doc.documentElement)

  const items = list.map((el) => {
    let link = ''
    if (atom) {
      const links = [...el.getElementsByTagName('link')]
      link = (links.find((l) => (l.getAttribute('rel') ?? 'alternate') === 'alternate') ?? links[0])?.getAttribute('href') ?? ''
    } else {
      link = text(first(el, 'link')) || text(first(el, 'guid'))
    }
    const date = text(first(el, atom ? 'published' : 'pubDate')) || text(first(el, 'updated')) || text(first(el, 'dc:date'))
    return { title: decode(text(first(el, 'title'))), link, ts: Date.parse(date) || 0 }
  })
  return { title: decode(text(first(channel, 'title'))), items: items.filter((i) => i.title && i.link) }
}

/**
 * Newest first, at most `perSource` items from one source before others get a turn, and no
 * duplicates (the same story is often in two feeds).
 */
export function interleave<T extends { ts: number }>(items: T[], key: (i: T) => string, id: (i: T) => string, perSource: number): T[] {
  const sorted = items.toSorted((a, b) => b.ts - a.ts)
  const taken = new Map<string, number>()
  const seen = new Set<string>()
  const head: T[] = []
  const tail: T[] = []
  for (const it of sorted) {
    if (seen.has(id(it))) continue
    seen.add(id(it))
    const n = taken.get(key(it)) ?? 0
    ;(n < perSource ? head : tail).push(it)
    taken.set(key(it), n + 1)
  }
  return [...head, ...tail]
}

export async function fetchNews(feeds: Feed[], proxy: string, signal: AbortSignal): Promise<NewsData> {
  const results = await Promise.allSettled(
    feeds.map(async (f) => parseFeed(await getText(f.url, proxy, signal)).items.map((i) => ({ ...i, source: f.name })))
  )
  const failed = feeds.filter((_, i) => results[i].status === 'rejected').map((f) => f.name)
  if (feeds.length && failed.length === feeds.length) throw new Error('No feed could be reached')
  const items = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
  return {
    items: interleave(
      items,
      (i) => i.source,
      (i) => i.link,
      2
    ).slice(0, KEEP),
    failed
  }
}

/**
 * Turn what the user typed (a feed URL or just a website) into a feed. For websites, follow the
 * page's <link rel="alternate" type="application/rss+xml"> declaration.
 */
export async function discoverFeed(input: string, proxy: string, signal?: AbortSignal): Promise<Feed> {
  const url = toURL(input)
  if (!url) throw new Error("That doesn't look like a link")
  const body = await getText(url.href, proxy, signal)
  try {
    const feed = parseFeed(body)
    return { url: url.href, name: feed.title || url.hostname.replace(/^www\./, '') }
  } catch {
    const html = new DOMParser().parseFromString(body, 'text/html')
    const link = html.querySelector<HTMLLinkElement>(
      'link[rel="alternate"][type="application/rss+xml"], link[rel="alternate"][type="application/atom+xml"]'
    )
    const href = link?.getAttribute('href')
    if (!href) throw new Error('No feed found on that page')
    const feedUrl = new URL(href, url).href
    const feed = parseFeed(await getText(feedUrl, proxy, signal))
    return { url: feedUrl, name: feed.title || html.title || url.hostname }
  }
}

// --- YouTube ------------------------------------------------------------------------------

const CHANNEL_ID = /UC[\w-]{22}/

/** Accepts a channel ID, a channel URL, an @handle or a handle URL. */
export async function resolveChannel(input: string, proxy: string, signal?: AbortSignal): Promise<Channel> {
  const s = input.trim()
  let id = /(?:^|\/channel\/)(UC[\w-]{22})(?:$|[/?#])/.exec(s)?.[1]
  if (!id) {
    const handle = /@[\w.-]+/.exec(s)?.[0]
    if (!handle) throw new Error('Use an @handle, a channel link or a channel ID')
    // The page is ~2 MB and slow through a public proxy; the ID shows up about 40% in, so
    // stream it and stop there.
    const page = await getText(`https://www.youtube.com/${handle}`, proxy, {
      signal,
      timeout: 45_000,
      until: /"externalId":"UC[\w-]{22}"|rel="canonical" href="[^"]*\/channel\/UC[\w-]{22}"/
    })
    id =
      /"externalId":"(UC[\w-]{22})"/.exec(page)?.[1] ??
      /rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/.exec(page)?.[1] ??
      CHANNEL_ID.exec(page)?.[0]
    if (!id) throw new Error("Couldn't look up that handle. Paste the channel link (youtube.com/channel/UC…) instead")
  }
  const feed = parseXML(await getText(channelFeed(id), proxy, signal))
  const name = text(first(first(feed, 'author') ?? feed.documentElement, 'name')) || text(first(feed, 'title'))
  return { id, name: name || id }
}

const channelFeed = (id: string) => `https://www.youtube.com/feeds/videos.xml?channel_id=${id}`

// Every channel also has an uploads playlist without Shorts: the same ID with UULF instead of UC.
const longFormFeed = (id: string) => `https://www.youtube.com/feeds/videos.xml?playlist_id=UULF${id.slice(2)}`

/** Videos from a YouTube channel or playlist feed, without Shorts (their links go to /shorts/). */
export function parseVideos(xml: string, channel: string): VideoItem[] {
  return [...parseXML(xml).getElementsByTagName('entry')]
    .filter((e) => !first(e, 'link')?.getAttribute('href')?.includes('/shorts/'))
    .map((e) => ({
      id: text(first(e, 'yt:videoId')),
      title: decode(text(first(e, 'title'))),
      channel,
      ts: Date.parse(text(first(e, 'published'))) || 0
    }))
    .filter((v) => v.id)
}

async function channelVideos(c: Channel, proxy: string, signal: AbortSignal): Promise<VideoItem[]> {
  let xml: string
  try {
    xml = await getText(longFormFeed(c.id), proxy, signal)
  } catch (err) {
    if (signal.aborted) throw err
    // A channel without regular videos has no such playlist; its full feed still works.
    xml = await getText(channelFeed(c.id), proxy, signal)
  }
  return parseVideos(xml, c.name)
}

export async function fetchVideos(channels: Channel[], proxy: string, signal: AbortSignal): Promise<VideoData> {
  const results = await Promise.allSettled(channels.map((c) => channelVideos(c, proxy, signal)))
  const failed = channels.filter((_, i) => results[i].status === 'rejected').map((c) => c.name)
  if (channels.length && failed.length === channels.length) throw new Error('No channel could be reached')
  const items = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
  return {
    items: interleave(
      items,
      (v) => v.channel,
      (v) => v.id,
      2
    ).slice(0, KEEP),
    failed
  }
}

export const thumbnail = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`
export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`
