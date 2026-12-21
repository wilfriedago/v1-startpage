import { describe, expect, it } from 'vite-plus/test'

import { parseXML, toURL } from './net'

describe('toURL', () => {
    it('adds https:// to bare hosts', () => {
        expect(toURL('kagi.com')?.href).toBe('https://kagi.com/')
        expect(toURL('  github.com/settings ')?.href).toBe('https://github.com/settings')
    })

    it('keeps an explicit scheme', () => {
        expect(toURL('http://localhost:5173')?.href).toBe('http://localhost:5173/')
    })

    it('rejects empty and malformed input', () => {
        expect(toURL('')).toBeNull()
        expect(toURL('   ')).toBeNull()
        expect(toURL('https://')).toBeNull()
    })
})

describe('parseXML', () => {
    it('rejects HTML error pages served instead of a feed', () => {
        expect(() => parseXML('<html><body>Rate limited<br></body></html>')).toThrow('Not a valid feed')
    })
})
