// Which augmented reality there is here: WebXR in Android, the viewer of Apple in iPhones and iPads,
// or none, and then what is missing.

export interface Device {
  /** What the browser says of itself */
  agent: string
  /** Fingers that the screen can tell apart */
  touches: number
  /** Its main pointer is a finger */
  coarse: boolean
  /** The page came by https */
  secure: boolean
  /** The answer of the browser for `immersive-ar`. Null when it does not even know the question. */
  webxr: boolean | null
  /** Links with rel="ar" are known */
  quickLook: boolean
  /** The page is inside of an app of Apple's system that is not Safari */
  webKitHost: boolean
  /** Opened from its icon, as an app */
  installed: boolean
}

/**
 * app: inside another app. insecure: without https. chrome and safari: another browser would do.
 * services: the phone has not what Google needs for it.
 */
export type Missing = 'app' | 'insecure' | 'chrome' | 'safari' | 'services'
export type Way = { way: 'webxr' | 'quick-look' } | { way: 'none'; why: Missing }

/** An iPad says that it is a Mac, but Macs have no touch screen */
export function systemOf({
  agent,
  touches,
}: Pick<Device, 'agent' | 'touches'>): 'android' | 'ios' | 'other' {
  if (/android/i.test(agent)) return 'android'
  if (/iphone|ipad|ipod/i.test(agent) || (/macintosh/i.test(agent) && touches > 1)) return 'ios'
  return 'other'
}

/** Phones and tablets. Some of them, with a pen, say that their pointer is a fine one. */
export const hasDoor = (device: Pick<Device, 'agent' | 'touches' | 'coarse'>): boolean =>
  device.coarse || systemOf(device) !== 'other'

const APPS = /; wv\)|instagram|FBAN|FBAV|FB_IAB|tiktok|musical_ly|snapchat|\bLine\//i
/** Browsers for iPhone that open the viewer although they are apps for the system */
const BROWSERS = /CriOS\/|EdgiOS\/|FxiOS\/|GSA\/|DuckDuckGo\//

export function wayIn(device: Device): Way {
  const { agent, secure, webxr, quickLook, webKitHost, installed } = device
  const system = systemOf(device)
  const inside = APPS.test(agent)
  if (webxr) return { way: 'webxr' }
  if (system === 'ios') {
    if (inside || (webKitHost && !installed && !BROWSERS.test(agent))) {
      return { way: 'none', why: 'app' }
    }
    return quickLook ? { way: 'quick-look' } : { way: 'none', why: 'safari' }
  }
  if (inside) return { way: 'none', why: 'app' }
  if (!secure) return { way: 'none', why: 'insecure' }
  return { way: 'none', why: webxr === null ? 'chrome' : 'services' }
}

const looks = () => ({
  agent: navigator.userAgent,
  touches: navigator.maxTouchPoints,
  coarse: window.matchMedia('(pointer: coarse)').matches,
})
export const isDoorHere = () => hasDoor(looks())

export async function findWay(): Promise<Way> {
  const { xr } = navigator
  const page = window as { webkit?: { messageHandlers?: unknown } }
  return wayIn({
    ...looks(),
    secure: window.isSecureContext,
    // A page may be forbidden to ask, and that is a no
    webxr: xr ? await xr.isSessionSupported('immersive-ar').catch(() => false) : null,
    quickLook: document.createElement('a').relList.supports('ar'),
    webKitHost: page.webkit?.messageHandlers !== undefined,
    installed: window.matchMedia('(display-mode: standalone)').matches,
  })
}
