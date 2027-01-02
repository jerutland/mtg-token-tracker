package com.mtgtokentracker.app;

import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import java.io.File;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    private static final int GRIMOIRE_BG = Color.parseColor("#0D0B09");

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Purge any legacy PWA Service Worker cache before WebView boots so APK updates always load immediately
        // (leaves Local Storage / user decks completely untouched)
        purgeLegacyServiceWorkerCache();
        super.onCreate(savedInstanceState);

        EdgeToEdge.enable(
            this,
            SystemBarStyle.dark(GRIMOIRE_BG),
            SystemBarStyle.dark(GRIMOIRE_BG)
        );

        // Paint the window & decor background in tome obsidian so system bar areas match seamlessly
        getWindow().setBackgroundDrawable(new ColorDrawable(GRIMOIRE_BG));
        getWindow().getDecorView().setBackgroundColor(GRIMOIRE_BG);
        applyDarkSystemBars();

        if (getBridge() != null && getBridge().getWebView() != null) {
            View webView = getBridge().getWebView();
            webView.setBackgroundColor(GRIMOIRE_BG);

            // Offset the WebView strictly below the status bar / display cutout and above the nav bar / IME
            ViewCompat.setOnApplyWindowInsetsListener(webView, (view, windowInsets) -> {
                Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars()
                        | WindowInsetsCompat.Type.displayCutout()
                        | WindowInsetsCompat.Type.ime()
                );
                ViewGroup.LayoutParams lp = view.getLayoutParams();
                if (lp instanceof ViewGroup.MarginLayoutParams) {
                    ViewGroup.MarginLayoutParams mlp = (ViewGroup.MarginLayoutParams) lp;
                    if (mlp.leftMargin != bars.left || mlp.topMargin != bars.top
                        || mlp.rightMargin != bars.right || mlp.bottomMargin != bars.bottom) {
                        mlp.setMargins(bars.left, bars.top, bars.right, bars.bottom);
                        view.setLayoutParams(mlp);
                    }
                } else {
                    view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                }
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(webView);

            getBridge().getWebView().addJavascriptInterface(new ScreenAwakeBridge(), "MtgScreenAwake");
        }
        handleIncomingShareIntent(getIntent());
    }

    @Override
    public void onResume() {
        super.onResume();
        applyDarkSystemBars();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyDarkSystemBars();
        }
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        applyDarkSystemBars();
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().post(() -> {
                applyDarkSystemBars();
                ViewCompat.requestApplyInsets(getBridge().getWebView());
            });
        }
    }

    private void purgeLegacyServiceWorkerCache() {
        try {
            File swDir = new File(getApplicationInfo().dataDir, "app_webview/Default/Service Worker");
            if (swDir.exists()) {
                deleteRecursively(swDir);
            }
        } catch (Exception ignored) {
            // Never block app startup if cache directory is unavailable
        }
    }

    private static void deleteRecursively(File target) {
        if (target == null || !target.exists()) return;
        File[] children = target.listFiles();
        if (children != null) {
            for (File child : children) {
                deleteRecursively(child);
            }
        }
        //noinspection ResultOfMethodCallIgnored
        target.delete();
    }

    private void applyDarkSystemBars() {
        EdgeToEdge.enable(
            this,
            SystemBarStyle.dark(GRIMOIRE_BG),
            SystemBarStyle.dark(GRIMOIRE_BG)
        );
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(false);
            controller.setAppearanceLightNavigationBars(false);
        }
    }

    private final class ScreenAwakeBridge {
        @JavascriptInterface
        public void setKeepScreenOn(final boolean keepOn) {
            runOnUiThread(() -> {
                if (keepOn) {
                    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                } else {
                    getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncomingShareIntent(intent);
    }

    private void handleIncomingShareIntent(Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        String type = intent.getType();

        if (!Intent.ACTION_SEND.equals(action) || type == null || !type.startsWith("text/")) {
            return;
        }

        String sharedText = intent.getStringExtra(Intent.EXTRA_TEXT);
        String sharedTitle = intent.getStringExtra(Intent.EXTRA_SUBJECT);
        if (sharedText == null || sharedText.trim().isEmpty()) {
            return;
        }

        try {
            JSONObject payload = new JSONObject();
            String trimmed = sharedText.trim();
            if ((trimmed.startsWith("http://") || trimmed.startsWith("https://")) && !trimmed.contains("\n")) {
                payload.put("url", trimmed);
            } else {
                payload.put("text", sharedText);
            }
            if (sharedTitle != null && !sharedTitle.trim().isEmpty()) {
                payload.put("title", sharedTitle.trim());
            }

            final String js =
                "window.__MTG_PENDING_SHARE__ = " + payload.toString() + ";" +
                "window.dispatchEvent(new CustomEvent('mtgtokens:share', { detail: window.__MTG_PENDING_SHARE__ }));";

            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().post(() ->
                    getBridge().getWebView().evaluateJavascript(js, null)
                );
            }
        } catch (Exception ignored) {
            // Ignore malformed share payloads
        }
    }
}
