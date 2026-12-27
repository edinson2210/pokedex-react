import { describe, expect, it } from 'vitest'
import { hasDoor, systemOf, wayIn } from './way'
import type { Device } from './way'

const ANDROID = 'Mozilla/5.0 (Linux; Android 16; SM-S948B) Chrome/148.0.0.0 Mobile Safari/537.36'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Version/26.0 Safari/604.1'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/26.0 Safari/605.1.15'

const device = (more: Partial<Device>): Device => ({
  agent: ANDROID,
  touches: 5,
  coarse: true,
  secure: true,
  webxr: null,
  quickLook: false,
  webKitHost: false,
  installed: false,
  ...more,
})

describe('the way into the living room', () => {
  it('is WebXR where the browser can open the camera', () => {
    expect(wayIn(device({ webxr: true }))).toEqual({ way: 'webxr' })
  })

  it('is Quick Look on an iPhone', () => {
    const iphone = device({ agent: IPHONE, quickLook: true })
    expect(wayIn(iphone)).toEqual({ way: 'quick-look' })
    // It needs nothing of the camera from the page
    expect(wayIn({ ...iphone, secure: false })).toEqual({ way: 'quick-look' })
  })

  it('is Quick Look in the browsers of an iPhone that know it, and in the installed app', () => {
    const chrome = `${IPHONE} CriOS/148.0`
    const inside = { quickLook: true, webKitHost: true }
    expect(wayIn(device({ agent: chrome, ...inside }))).toEqual({ way: 'quick-look' })
    expect(wayIn(device({ agent: IPHONE, ...inside, installed: true }))).toEqual({
      way: 'quick-look',
    })
  })

  it.each([
    ['an app of an iPhone', { agent: IPHONE, quickLook: true, webKitHost: true }, 'app'],
    ['an app of an Android', { agent: ANDROID.replace('SM-S948B', 'SM-S948B; wv') }, 'app'],
    ['Instagram', { agent: `${ANDROID} Instagram 300.0` }, 'app'],
    ['an address without https', { secure: false }, 'insecure'],
    ['a browser that does not know it', { webxr: null }, 'chrome'],
    ['a phone without the services of Google', { webxr: false }, 'services'],
    ['an iPhone without the viewer', { agent: IPHONE }, 'safari'],
  ])('says what is missing in %s', (_, more, why) => {
    expect(wayIn(device(more))).toEqual({ way: 'none', why })
  })

  it('knows an iPad, which says that it is a Mac', () => {
    expect(systemOf({ agent: MAC, touches: 5 })).toBe('ios')
    expect(systemOf({ agent: MAC, touches: 0 })).toBe('other')
  })
})

describe('the door', () => {
  it('is on phones and tablets, also those with a pen that can hover', () => {
    expect(hasDoor({ agent: ANDROID, touches: 5, coarse: false })).toBe(true)
    expect(hasDoor({ agent: MAC, touches: 5, coarse: true })).toBe(true)
    expect(hasDoor({ agent: 'X11; CrOS', touches: 5, coarse: true })).toBe(true)
  })
  it('is not on a computer', () => {
    expect(hasDoor({ agent: MAC, touches: 0, coarse: false })).toBe(false)
    expect(hasDoor({ agent: 'Windows NT 10.0', touches: 10, coarse: false })).toBe(false)
  })
})
