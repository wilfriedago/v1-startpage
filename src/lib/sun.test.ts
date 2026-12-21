import { describe, expect, it } from 'vite-plus/test'

import { dayPhase, sunElevation } from './sun'

const LONDON = { lat: 51.5, lon: -0.13 }

describe('sunElevation', () => {
    it('puts the June noon sun high over London and below the horizon at midnight', () => {
        expect(sunElevation(new Date('2026-06-21T12:00:00Z'), LONDON.lat, LONDON.lon)).toBeGreaterThan(55)
        expect(sunElevation(new Date('2026-06-21T00:00:00Z'), LONDON.lat, LONDON.lon)).toBeLessThan(0)
    })
})

describe('dayPhase', () => {
    it('is null without coordinates', () => {
        expect(dayPhase(new Date())).toBeNull()
    })

    it('tells day from night', () => {
        expect(dayPhase(new Date('2026-06-21T12:00:00Z'), LONDON.lat, LONDON.lon)).toBe('day')
        expect(dayPhase(new Date('2026-12-21T00:00:00Z'), LONDON.lat, LONDON.lon)).toBe('night')
    })

    it('tells sunrise from sunset around the horizon', () => {
        // London, 21 Dec 2026: sunrise ≈ 08:04, sunset ≈ 15:53 UTC.
        expect(dayPhase(new Date('2026-12-21T08:05:00Z'), LONDON.lat, LONDON.lon)).toBe('sunrise')
        expect(dayPhase(new Date('2026-12-21T15:55:00Z'), LONDON.lat, LONDON.lon)).toBe('sunset')
    })
})
