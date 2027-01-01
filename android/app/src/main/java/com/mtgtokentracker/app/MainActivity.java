package com.mtgtokentracker.app;

import android.content.Intent;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().addJavascriptInterface(new ScreenAwakeBridge(), "MtgScreenAwake");
        }
        handleIncomingShareIntent(getIntent());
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
