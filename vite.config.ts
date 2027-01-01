import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * Strictly allowlisted dev/preview server proxy for fetching public MTG decklists
 * from Archidekt, Moxfield, Deckstats, and MTGGoldfish without browser CORS errors.
 */
function deckImportProxyPlugin(): Plugin {
  const resolveAllowedTarget = (rawUrl: string): { targetUrl: string; provider: string } | null => {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl.trim());
    } catch {
      return null;
    }

    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    // Archidekt: https://archidekt.com/decks/123456/...
    if (host === 'archidekt.com') {
      const match = parsed.pathname.match(/\/decks\/(\d+)/);
      if (match) {
        return {
          provider: 'archidekt',
          targetUrl: `https://archidekt.com/api/decks/${match[1]}/`,
        };
      }
    }

    // Moxfield: https://moxfield.com/decks/<publicId>
    if (host === 'moxfield.com') {
      const match = parsed.pathname.match(/\/decks\/([A-Za-z0-9_-]+)/);
      if (match) {
        return {
          provider: 'moxfield',
          targetUrl: `https://api2.moxfield.com/v3/decks/all/${match[1]}`,
        };
      }
    }

    // Deckstats: https://deckstats.net/decks/<userId>/<deckSlug>
    if (host === 'deckstats.net') {
      const match = parsed.pathname.match(/^\/decks\/\d+\/[^/]+/);
      if (match) {
        return {
          provider: 'deckstats',
          targetUrl: `https://deckstats.net${match[0]}?export_txt=1&include_comments=0`,
        };
      }
    }

    // MTGGoldfish: https://www.mtggoldfish.com/deck/<deckId>
    if (host === 'mtggoldfish.com') {
      const match = parsed.pathname.match(/\/deck\/(\d+)/);
      if (match) {
        return {
          provider: 'mtggoldfish',
          targetUrl: `https://www.mtggoldfish.com/deck/download/${match[1]}`,
        };
      }
    }

    return null;
  };

  const attachMiddleware = (middlewares: {
    use: (
      path: string,
      handler: (
        req: { url?: string },
        res: {
          statusCode: number;
          setHeader: (k: string, v: string) => void;
          end: (body?: string | Buffer) => void;
        }
      ) => void
    ) => void;
  }) => {
    // Serve the compiled Android APK with the exact Android package MIME type
    const serveApk = (
      _req: { url?: string },
      res: {
        statusCode: number;
        setHeader: (k: string, v: string) => void;
        end: (body?: string | Buffer) => void;
      }
    ) => {
      const releaseApkPath = path.resolve(
        __dirname,
        'android/app/build/outputs/apk/release/app-release.apk'
      );
      const debugApkPath = path.resolve(
        __dirname,
        'android/app/build/outputs/apk/debug/app-debug.apk'
      );
      const apkPath = fs.existsSync(releaseApkPath) ? releaseApkPath : debugApkPath;
      if (!fs.existsSync(apkPath)) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'text/plain');
        res.end('APK not built yet.');
        return;
      }
      const stat = fs.statSync(apkPath);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Disposition', 'attachment; filename="MTG-Token-Tracker.apk"');
      res.setHeader('Content-Length', String(stat.size));
      res.setHeader('Cache-Control', 'no-store');
      res.end(fs.readFileSync(apkPath));
    };

    middlewares.use('/MTG-Token-Tracker.apk', serveApk);
    middlewares.use('/download-apk', serveApk);

    middlewares.use('/api/deck-proxy', async (req, res) => {
      try {
        const reqUrl = new URL(req.url || '', 'http://localhost');
        const deckUrl = reqUrl.searchParams.get('url') || '';
        const resolved = resolveAllowedTarget(deckUrl);

        if (!resolved) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error:
                'Unsupported deck URL. Supported URLs: Archidekt, Moxfield, Deckstats, and MTGGoldfish.',
            })
          );
          return;
        }

        const upstream = await fetch(resolved.targetUrl, {
          headers: {
            Accept: 'application/json, text/plain, */*',
            'User-Agent': 'MTGTokenTracker/1.0 (+https://localhost)',
          },
        });

        if (!upstream.ok) {
          res.statusCode = upstream.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              provider: resolved.provider,
              error:
                upstream.status === 403
                  ? `${resolved.provider} blocked automated fetch (Cloudflare/privacy). Copy the deck text from ${resolved.provider} and paste it in the Paste tab instead.`
                  : `${resolved.provider} returned HTTP ${upstream.status}. Make sure the deck is set to Public.`,
            })
          );
          return;
        }

        const body = await upstream.text();
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            provider: resolved.provider,
            contentType: upstream.headers.get('content-type') || 'text/plain',
            body,
          })
        );
      } catch (err) {
        res.statusCode = 502;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            error: err instanceof Error ? err.message : 'Failed to reach upstream deck provider.',
          })
        );
      }
    });
  };

  return {
    name: 'deck-import-proxy',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    deckImportProxyPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp}'],
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/cards\.scryfall\.io\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'scryfall-token-art',
              expiration: {
                maxEntries: 500,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      manifest: {
        name: 'MTG Token Tracker',
        short_name: 'MTG Tokens',
        description: 'Track Magic: The Gathering tokens during Commander games',
        theme_color: '#0D0B09',
        background_color: '#0D0B09',
        display: 'standalone',
        orientation: 'any',
        scope: '/',
        start_url: '/',
        share_target: {
          action: '/',
          method: 'GET',
          params: {
            title: 'share_title',
            text: 'share_text',
            url: 'share_url',
          },
        },
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  server: {
    watch: {
      ignored: ['**/android/**'],
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
