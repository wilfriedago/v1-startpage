import { describe, expect, it } from 'vite-plus/test'

import { interleave, parseFeed, parseVideos, thumbnail, watchUrl } from './feeds'

const rss = `<?xml version="1.0"?>
<rss version="2.0"><channel>
  <title>Example News</title>
  <item><title>First &amp;#8217;story</title><link>https://example.com/1</link><pubDate>Mon, 21 Dec 2026 10:00:00 GMT</pubDate></item>
  <item><title>No link, only guid</title><guid>https://example.com/2</guid></item>
  <item><title></title><link>https://example.com/untitled</link></item>
</channel></rss>`

const atom = `<?xml version="1.0"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Example Atom</title>
  <entry>
    <title>Atom entry</title>
    <link rel="self" href="https://example.com/self"/>
    <link rel="alternate" href="https://example.com/atom-1"/>
    <published>2026-12-20T08:30:00Z</published>
  </entry>
</feed>`

describe('parseFeed', () => {
  it('reads RSS items, falls back to guid for links and drops untitled items', () => {
    const feed = parseFeed(rss)
    expect(feed.title).toBe('Example News')
    expect(feed.items).toEqual([
      { title: 'First ’story', link: 'https://example.com/1', ts: Date.parse('2026-12-21T10:00:00Z') },
      { title: 'No link, only guid', link: 'https://example.com/2', ts: 0 }
    ])
  })

  it('reads Atom entries and prefers the alternate link', () => {
    const feed = parseFeed(atom)
    expect(feed.title).toBe('Example Atom')
    expect(feed.items[0]).toEqual({
      title: 'Atom entry',
      link: 'https://example.com/atom-1',
      ts: Date.parse('2026-12-20T08:30:00Z')
    })
  })

  it('treats an RSS feed with no items as empty, not as Atom', () => {
    expect(parseFeed(`<rss><channel><title>Quiet</title></channel></rss>`)).toEqual({ title: 'Quiet', items: [] })
  })

  it("rejects XML that isn't a feed", () => {
    expect(() => parseFeed(`<sitemap><url/></sitemap>`)).toThrow('Not a feed')
  })
})

describe('interleave', () => {
  type Item = { id: string; src: string; ts: number }
  const item = (id: string, src: string, ts: number): Item => ({ id, src, ts })
  const run = (items: Item[], perSource: number) =>
    interleave(
      items,
      (i) => i.src,
      (i) => i.id,
      perSource
    ).map((i) => i.id)

  it('sorts newest first', () => {
    expect(run([item('a', 'x', 1), item('b', 'y', 3), item('c', 'z', 2)], 5)).toEqual(['b', 'c', 'a'])
  })

  it("gives other sources a turn before one source's extra items", () => {
    const items = [item('x1', 'x', 10), item('x2', 'x', 9), item('x3', 'x', 8), item('y1', 'y', 1)]
    expect(run(items, 2)).toEqual(['x1', 'x2', 'y1', 'x3'])
  })

  it('drops duplicates that appear in two feeds', () => {
    expect(run([item('same', 'x', 2), item('same', 'y', 1)], 5)).toEqual(['same'])
  })
})

describe('YouTube helpers', () => {
  it('builds thumbnail and watch URLs from a video id', () => {
    expect(thumbnail('abc123')).toBe('https://i.ytimg.com/vi/abc123/mqdefault.jpg')
    expect(watchUrl('abc123')).toBe('https://www.youtube.com/watch?v=abc123')
  })
})

describe('parseVideos', () => {
  const feed = `<?xml version="1.0"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <yt:videoId>long1</yt:videoId><title>A real video</title>
    <link rel="alternate" href="https://www.youtube.com/watch?v=long1"/>
    <published>2026-12-20T08:00:00+00:00</published>
  </entry>
  <entry>
    <yt:videoId>short1</yt:videoId><title>A short</title>
    <link rel="alternate" href="https://www.youtube.com/shorts/short1"/>
    <published>2026-12-21T08:00:00+00:00</published>
  </entry>
</feed>`

  it('keeps regular videos and drops Shorts', () => {
    expect(parseVideos(feed, 'Chan')).toEqual([
      { id: 'long1', title: 'A real video', channel: 'Chan', ts: Date.parse('2026-12-20T08:00:00Z') }
    ])
  })
})
