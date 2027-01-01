import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

/**
 * Configure native Android/iOS chrome (status bar color & icon contrast)
 */
export async function initNativeShell(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  // Ensure no legacy PWA Service Worker intercepts bundled APK assets across app updates
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister())))
      .catch(() => {});
  }
  if (typeof caches !== 'undefined') {
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .catch(() => {});
  }

  // On Android, MainActivity handles EdgeToEdge, dark system bars, and insets natively
  if (Capacitor.getPlatform() === 'android') return;

  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#0D0B09' });
  } catch {
    // Ignore on platforms where StatusBar API is unavailable
  }
}

/**
 * Subtle tactile feedback on token taps (native Capacitor Haptics or Web Vibration fallback)
 */
export function triggerHaptic(level: 'light' | 'medium' = 'light'): void {
  if (Capacitor.isNativePlatform()) {
    const style = level === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light;
    Haptics.impact({ style }).catch(() => {});
    return;
  }

  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(level === 'medium' ? 18 : 10);
    } catch {
      // Ignore vibration permission errors
    }
  }
}

export interface NativeSharePayload {
  text?: string;
  url?: string;
  title?: string;
}

declare global {
  interface Window {
    __MTG_PENDING_SHARE__?: NativeSharePayload;
    MtgScreenAwake?: {
      setKeepScreenOn: (keepOn: boolean) => void;
    };
  }
}

interface WebWakeLockSentinel {
  released: boolean;
  release: () => Promise<void>;
}

let activeWebWakeLock: WebWakeLockSentinel | null = null;

/**
 * Keep the screen awake while the app is in the foreground:
 * - On native Android (Capacitor), toggles WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
 * - On mobile/desktop browsers, uses the W3C Screen Wake Lock API
 */
export async function setScreenKeepAwake(enabled: boolean): Promise<void> {
  if (typeof window !== 'undefined' && window.MtgScreenAwake?.setKeepScreenOn) {
    try {
      window.MtgScreenAwake.setKeepScreenOn(enabled);
    } catch {
      // Ignore bridge errors
    }
    return;
  }

  if (typeof navigator === 'undefined') return;
  const navWithWakeLock = navigator as Navigator & {
    wakeLock?: { request: (type: 'screen') => Promise<WebWakeLockSentinel> };
  };
  if (!navWithWakeLock.wakeLock) return;

  try {
    if (enabled) {
      if (document.visibilityState !== 'visible') return;
      if (!activeWebWakeLock || activeWebWakeLock.released) {
        activeWebWakeLock = await navWithWakeLock.wakeLock.request('screen');
      }
    } else if (activeWebWakeLock && !activeWebWakeLock.released) {
      await activeWebWakeLock.release();
      activeWebWakeLock = null;
    }
  } catch {
    // Browser may reject wake lock if tab is hidden or low-power mode is active
  }
}

/**
 * Subscribe to Android native Share Sheet intents forwarded by MainActivity.
 * Also immediately delivers any share payload that arrived before React mounted.
 */
export function subscribeNativeShare(
  handler: (payload: NativeSharePayload) => void
): () => void {
  if (window.__MTG_PENDING_SHARE__) {
    const pending = window.__MTG_PENDING_SHARE__;
    delete window.__MTG_PENDING_SHARE__;
    handler(pending);
  }

  const listener = (event: Event) => {
    const custom = event as CustomEvent<NativeSharePayload>;
    if (custom.detail && (custom.detail.text || custom.detail.url)) {
      handler(custom.detail);
    }
  };

  window.addEventListener('mtgtokens:share', listener);
  return () => window.removeEventListener('mtgtokens:share', listener);
}
