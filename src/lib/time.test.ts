import { describe, expect, it } from 'vite-plus/test'

import { age, ago, clockFace, offsetLabel, tzOffset, utcLabel } from './time'

const MIN = 60_000

describe('clockFace', () => {
    const date = new Date('2026-12-21T13:05:09Z')

    it('gives 24h time with zero-padded hours and no period', () => {
        expect(clockFace(date, 'UTC', false)).toEqual({ main: '13:05', seconds: '09', period: '' })
    })

    it('gives 12h time without a leading zero, with am/pm', () => {
        expect(clockFace(date, 'UTC', true)).toMatchObject({ main: '1:05', period: 'pm' })
    })

    it('uses the requested time zone', () => {
        expect(clockFace(date, 'Asia/Tokyo', false).main).toBe('22:05')
    })
})

describe('tzOffset / utcLabel', () => {
    it('handles whole, negative and half-hour offsets', () => {
        const winter = new Date('2026-01-15T12:00:00Z')
        expect(tzOffset(winter, 'Asia/Tokyo')).toBe(9 * 60)
        expect(tzOffset(winter, 'America/New_York')).toBe(-5 * 60)
        expect(utcLabel(winter, 'Asia/Kolkata')).toBe('UTC+5:30')
        expect(utcLabel(winter, 'America/New_York')).toBe('UTC−5')
        expect(utcLabel(winter, 'UTC')).toBe('UTC')
    })

    it('follows daylight saving time', () => {
        expect(tzOffset(new Date('2026-07-15T12:00:00Z'), 'America/New_York')).toBe(-4 * 60)
    })
})

describe('offsetLabel', () => {
    it.each([
        [0, 'same time'],
        [9 * 60, '+9h'],
        [-5 * 60, '−5h'],
        [5 * 60 + 30, '+5h30'],
        [-(9 * 60 + 30), '−9h30']
    ])('%i minutes → %s', (minutes, label) => {
        expect(offsetLabel(minutes)).toBe(label)
    })
})

describe('age / ago', () => {
    const now = Date.parse('2026-12-21T12:00:00Z')

    it('rounds down into minutes, hours and days', () => {
        expect(age(now - 30 * 1000, now)).toBe('now')
        expect(age(now - 12 * MIN, now)).toBe('12 min')
        expect(age(now - 3 * 60 * MIN, now)).toBe('3 h')
        expect(age(now - 2 * 24 * 60 * MIN, now)).toBe('2 d')
    })

    it('switches to a date after two weeks', () => {
        expect(age(Date.parse('2026-11-01T12:00:00Z'), now)).toBe('1 Nov')
    })

    it('never shows a negative age for timestamps in the future', () => {
        expect(age(now + 5 * MIN, now)).toBe('now')
    })

    it("reads naturally in 'updated …' lines", () => {
        expect(ago(now, now)).toBe('just now')
        expect(ago(now - 5 * MIN, now)).toBe('5 min ago')
    })
})
