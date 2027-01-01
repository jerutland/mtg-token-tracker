import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

/**
 * Configure native Android/iOS chrome (status bar color & icon contrast)
 */
export async function initNativeShell(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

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
