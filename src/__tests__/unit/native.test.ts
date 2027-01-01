import { describe, it, expect, vi, beforeEach } from 'vitest';

const statusBarMocks = vi.hoisted(() => ({
  setOverlaysWebView: vi.fn().mockResolvedValue(undefined),
  setStyle: vi.fn().mockResolvedValue(undefined),
  setBackgroundColor: vi.fn().mockResolvedValue(undefined),
}));

const hapticsMocks = vi.hoisted(() => ({
  impact: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@capacitor/status-bar', () => ({
  StatusBar: statusBarMocks,
  Style: { Dark: 'DARK', Light: 'LIGHT' },
}));

vi.mock('@capacitor/haptics', () => ({
  Haptics: hapticsMocks,
  ImpactStyle: { Light: 'LIGHT', Medium: 'MEDIUM' },
}));

import { Capacitor } from '@capacitor/core';
import {
  initNativeShell,
  triggerHaptic,
  setScreenKeepAwake,
  subscribeNativeShare,
} from '../../lib/native';

describe('native helpers', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    statusBarMocks.setOverlaysWebView.mockClear().mockResolvedValue(undefined);
    statusBarMocks.setStyle.mockClear().mockResolvedValue(undefined);
    statusBarMocks.setBackgroundColor.mockClear().mockResolvedValue(undefined);
    hapticsMocks.impact.mockClear().mockResolvedValue(undefined);
    delete window.__MTG_PENDING_SHARE__;
    delete window.MtgScreenAwake;
  });

  it('initNativeShell skips web & android StatusBar, purges legacy SW/caches on native, and configures StatusBar on iOS', async () => {
    const unregisterMock = vi.fn().mockResolvedValue(true);
    const getRegistrationsMock = vi.fn().mockResolvedValue([{ unregister: unregisterMock }]);
    Object.defineProperty(navigator, 'serviceWorker', {
      value: { getRegistrations: getRegistrationsMock },
      configurable: true,
    });
    const deleteCacheMock = vi.fn().mockResolvedValue(true);
    const keysCacheMock = vi.fn().mockResolvedValue(['workbox-precache-v2']);
    Object.defineProperty(globalThis, 'caches', {
      value: { keys: keysCacheMock, delete: deleteCacheMock },
      configurable: true,
    });

    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    await initNativeShell();
    expect(statusBarMocks.setStyle).not.toHaveBeenCalled();
    expect(getRegistrationsMock).not.toHaveBeenCalled();

    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android');
    await initNativeShell();
    await Promise.resolve();
    expect(statusBarMocks.setStyle).not.toHaveBeenCalled();
    expect(getRegistrationsMock).toHaveBeenCalled();
    expect(unregisterMock).toHaveBeenCalled();
    expect(keysCacheMock).toHaveBeenCalled();
    expect(deleteCacheMock).toHaveBeenCalledWith('workbox-precache-v2');

    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios');
    await initNativeShell();
    expect(statusBarMocks.setOverlaysWebView).toHaveBeenCalledWith({ overlay: false });
    expect(statusBarMocks.setStyle).toHaveBeenCalledWith({ style: 'DARK' });
    expect(statusBarMocks.setBackgroundColor).toHaveBeenCalledWith({ color: '#0D0B09' });

    statusBarMocks.setOverlaysWebView.mockRejectedValueOnce(new Error('unavailable'));
    await expect(initNativeShell()).resolves.toBeUndefined();
  });

  it('triggerHaptic uses Capacitor Haptics on native and navigator.vibrate on web', () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    triggerHaptic('light');
    triggerHaptic('medium');
    expect(hapticsMocks.impact).toHaveBeenCalledWith({ style: 'LIGHT' });
    expect(hapticsMocks.impact).toHaveBeenCalledWith({ style: 'MEDIUM' });

    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    const vibrateMock = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrateMock, configurable: true });
    triggerHaptic('light');
    triggerHaptic('medium');
    expect(vibrateMock).toHaveBeenCalledWith(10);
    expect(vibrateMock).toHaveBeenCalledWith(18);
  });

  it('setScreenKeepAwake delegates to native Android bridge when present, else W3C Wake Lock API', async () => {
    const bridgeSpy = vi.fn();
    window.MtgScreenAwake = { setKeepScreenOn: bridgeSpy };
    await setScreenKeepAwake(true);
    await setScreenKeepAwake(false);
    expect(bridgeSpy).toHaveBeenNthCalledWith(1, true);
    expect(bridgeSpy).toHaveBeenNthCalledWith(2, false);

    delete window.MtgScreenAwake;
    const releaseSpy = vi.fn().mockResolvedValue(undefined);
    const requestSpy = vi.fn().mockResolvedValue({ released: false, release: releaseSpy });
    Object.defineProperty(navigator, 'wakeLock', {
      value: { request: requestSpy },
      configurable: true,
    });
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });

    await setScreenKeepAwake(true);
    expect(requestSpy).toHaveBeenCalledWith('screen');
    await setScreenKeepAwake(false);
    expect(releaseSpy).toHaveBeenCalled();

    requestSpy.mockClear();
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    await setScreenKeepAwake(true);
    expect(requestSpy).not.toHaveBeenCalled();
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
  });

  it('subscribeNativeShare delivers pending share and live mtgtokens:share events', () => {
    const handler = vi.fn();
    window.__MTG_PENDING_SHARE__ = { text: '1 Sol Ring', title: 'Pending' };

    const unsub = subscribeNativeShare(handler);
    expect(handler).toHaveBeenCalledWith({ text: '1 Sol Ring', title: 'Pending' });
    expect(window.__MTG_PENDING_SHARE__).toBeUndefined();

    window.dispatchEvent(
      new CustomEvent('mtgtokens:share', { detail: { url: 'https://archidekt.com/decks/1' } })
    );
    expect(handler).toHaveBeenCalledWith({ url: 'https://archidekt.com/decks/1' });

    unsub();
    window.dispatchEvent(new CustomEvent('mtgtokens:share', { detail: { text: 'ignored' } }));
    expect(handler).toHaveBeenCalledTimes(2);
  });
});
