// https://nuxt.com/docs/api/configuration/nuxt-config
const isProd = process.env.NODE_ENV === "production";

export default defineNuxtConfig({
  ssr: true,
  modules: [
    "nitro-cloudflare-dev",
    "@nuxt/ui",
    "nuxt-auth-utils",
    "@nuxt/icon",
    "@nuxtjs/i18n",
  ],

  // Dashboard language. URLs stay the same; the first visit follows the
  // browser and the choice is remembered in a cookie. Published sites have
  // their own language (themeConfig.language, see app/utils/siteI18n.ts).
  i18n: {
    strategy: "no_prefix",
    defaultLocale: "en",
    locales: [
      { code: "en", language: "en-US", name: "English", files: ["en/common.json", "en/dashboard.json", "en/blocks.json", "en/theme.json", "en/room.json"] },
      { code: "zh", language: "zh-CN", name: "简体中文", files: ["zh/common.json", "zh/dashboard.json", "zh/blocks.json", "zh/theme.json", "zh/room.json"] },
      { code: "ja", language: "ja-JP", name: "日本語", files: ["ja/common.json", "ja/dashboard.json", "ja/blocks.json", "ja/theme.json", "ja/room.json"] },
      { code: "ko", language: "ko-KR", name: "한국어", files: ["ko/common.json", "ko/dashboard.json", "ko/blocks.json", "ko/theme.json", "ko/room.json"] },
      { code: "vi", language: "vi-VN", name: "Tiếng Việt", files: ["vi/common.json", "vi/dashboard.json", "vi/blocks.json", "vi/theme.json", "vi/room.json"] },
    ],
    // English unless the visitor picked another language (Settings, the
    // header switch); the browser's language isn't used. The choice is kept
    // in the perlink_lang cookie by plugins/language.ts, and signing in
    // brings the account's language with it.
    detectBrowserLanguage: false,
    // Keep vue-i18n's message compiler: the locale files reach the browser as
    // plain JSON, so without it "{name}" and plural forms show as written
  },

  // Public runtime config only (private secrets handled by nuxt-auth-utils)
  runtimeConfig: {
    // TikTok sign-in against the sandbox app: NUXT_OAUTH_TIKTOK_SANDBOX=true with
    // NUXT_OAUTH_TIKTOK_SANDBOX_CLIENT_KEY / _SANDBOX_CLIENT_SECRET. TikTok's app
    // review wants the demo video recorded in the sandbox.
    oauth: {
      tiktok: { sandbox: false, sandboxClientKey: "", sandboxClientSecret: "" },
    },
    // Login session: without maxAge the cookie has no expiry, so browsers drop
    // it when they close (on phones that happens within hours)
    session: {
      maxAge: 60 * 60 * 24 * 30,
      cookie: {
        sameSite: "lax",
        secure: isProd,
      },
    },
    // Email through Cloudflare Email Sending (REST API). Empty token = emails
    // are skipped. Set NUXT_CF_EMAIL_API_TOKEN (and optionally NUXT_EMAIL_FROM)
    // as Cloudflare Pages secrets; the sending domain must be onboarded.
    cfEmailApiToken: "",
    // The AI site builder (server/utils/aiSite) calls the Claude API with this
    // key. Empty = the builder is hidden. Set NUXT_ANTHROPIC_API_KEY as a
    // Cloudflare Pages secret.
    anthropicApiKey: "",
    // Cloudflare's domain categories for the sites Perlink pages link to
    // (server/utils/linkCheck): an API token with Account → Intel → Read, as
    // NUXT_CF_INTEL_API_TOKEN. Empty = linked pages are still read and checked.
    cfIntelApiToken: "",
    cfAccountId: "e12f511fe723c064e1b971cc094a95fd",
    // Custom domains through Cloudflare for SaaS (see docs/custom-domains.md).
    // Empty token = the feature shows as not available yet.
    cfSaasZoneId: "",
    cfSaasApiToken: "",
    // Shared with the domain-router Worker so only it can say which domain a request came from
    domainProxySecret: "",
    // Where owners point their domain (CNAME target)
    domainCnameTarget: "sites.perlink.to",
    emailFrom: "Perlink <notifications@perlink.to>",
    // Plan payments by bank transfer (VietQR), confirmed by SePay's webhook
    // (see docs/billing.md). Empty account = checkout shows as not available.
    billing: {
      bankBin: "",
      accountNumber: "",
      accountName: "",
      sepayApiKey: "",
      // EVM wallet that receives USDT / USDC (NUXT_BILLING_CRYPTO_ADDRESS)
      cryptoAddress: "",
    },
    // Creem (card subscriptions and one-time orders, Merchant of Record):
    // NUXT_CREEM_API_KEY and NUXT_CREEM_WEBHOOK_SECRET. A creem_test_ key uses
    // Creem's test mode. Products are found by their external_id (see
    // server/utils/creem.ts). Empty key = the card option is hidden.
    creem: {
      apiKey: "",
      webhookSecret: "",
    },
    // Order and request alerts on Telegram (see docs/telegram-notifications.md).
    // Empty token = the "Connect Telegram" option is hidden.
    telegram: {
      botToken: "",
      botUsername: "",
      webhookSecret: "",
    },
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || "http://localhost:3000",
      oauthGoogleClientId: process.env.NUXT_OAUTH_GOOGLE_CLIENT_ID || "",
      // Where people sign up as affiliates: the Creem affiliate program's
      // join link (Creem → Growth → Affiliate Hub)
      affiliateSignupUrl: "https://affiliates.creem.io/join/perlink",
      // Perlink's own Google Analytics 4 (G-…); empty: no analytics
      gaMeasurementId: process.env.NUXT_PUBLIC_GA_MEASUREMENT_ID || "G-PGV42X8SEB",
    },
  },

  devtools: {
    enabled: false,
  },

  css: ["~/assets/css/main.css", "animate.css/animate.min.css"],

  // No web fonts: text is set in the device's own typeface and the logo is
  // drawn as paths (@nuxt/fonts, part of Nuxt UI, finds nothing to fetch)

  app: {
    head: {
      title: "Perlink — Personal websites and 3D worlds",
      meta: [
        {
          name: "description",
          content:
            "Build a personal website for your work, restaurant, hotel or shop, and turn it into a 3D world people can explore.",
        },
        { name: "apple-mobile-web-app-title", content: "Perlink" },
      ],
      link: [
        // Sites' theme fonts: their stylesheet is inlined into the page
        // (server/plugins/inline-css.ts), the font files come from here
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" },
        {
          rel: "icon",
          type: "image/png",
          href: "/favicon-96x96.png",
          sizes: "96x96",
        },
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
        { rel: "shortcut icon", href: "/favicon.ico" },
        {
          rel: "apple-touch-icon",
          sizes: "180x180",
          href: "/apple-touch-icon.png",
        },
        { rel: "manifest", href: "/site.webmanifest" },
      ],
    },
  },

  routeRules: {
    // The first Linktree comparison page's address (data/compare has the pages now)
    "/linktree-alternative": { redirect: { to: "/linktree-alternatives", statusCode: 301 } },
    // The room pack shop was called the marketplace
    "/marketplace": { redirect: { to: "/3d-room-packs", statusCode: 301 } },
    // "/" is rendered per request: on a site's own domain it shows that site
    "/vi": { prerender: true },
    // The dashboard is drawn in the browser only (a page's `ssr: false` in
    // definePageMeta does nothing): it shows the owner's clock, time zone and
    // saved choices, which the server can't know, and a class drawn from the
    // server's UTC hour isn't corrected when the page comes alive
    "/dashboard": { ssr: false },
    "/dashboard/**": { ssr: false },
    // Sites used to live under /dashboard/bio
    "/dashboard/bio": { redirect: { to: "/dashboard/site", statusCode: 301 } },
    "/dashboard/bio/**": { redirect: { to: "/dashboard/site/**", statusCode: 301 } },
    // Old user dashboard URLs
    "/admin": { redirect: { to: "/dashboard", statusCode: 301 } },
    // The FAQ is a section of the home page
    "/faq": { redirect: { to: "/#faq", statusCode: 301 } },
    "/vi/faq": { redirect: { to: "/vi#faq", statusCode: 301 } },
    // Short links and QR codes are no longer offered (existing ones still resolve)
    "/dashboard/links": { redirect: { to: "/dashboard", statusCode: 302 } },
    "/dashboard/links/**": { redirect: { to: "/dashboard", statusCode: 302 } },
    "/dashboard/qr": { redirect: { to: "/dashboard", statusCode: 302 } },
    "/dashboard/qr/**": { redirect: { to: "/dashboard", statusCode: 302 } },
    "/dashboard/qr-codes": { redirect: { to: "/dashboard", statusCode: 302 } },
    // Help now opens as a popup from anywhere
    "/dashboard/help": { redirect: { to: "/dashboard", statusCode: 302 } },
    "/admin/**": { redirect: { to: "/dashboard/**", statusCode: 301 } },
    "/**": {
      ...(isProd
        ? {
            headers: {
              "Strict-Transport-Security":
                "max-age=15552000; includeSubDomains; preload",
              "X-Content-Type-Options": "nosniff",
              "X-Frame-Options": "SAMEORIGIN",
              "X-XSS-Protection": "1; mode=block",
              "Referrer-Policy": "strict-origin-when-cross-origin",
              "Permissions-Policy":
                "accelerometer=(), autoplay=(), bluetooth=(), camera=(), display-capture=(), geolocation=(), gyroscope=(), hid=(), microphone=(), payment=(), serial=(), usb=()",
              "Content-Security-Policy":
                "default-src 'self'; img-src 'self' https: data: blob:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://accounts.google.com/gsi/client https://www.googletagmanager.com https://connect.facebook.net https://analytics.tiktok.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style; font-src 'self' https://fonts.gstatic.com; worker-src 'self' blob:; connect-src 'self' https:; media-src 'self' https: blob:; frame-src https://accounts.google.com/gsi/ https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com https://www.tiktok.com https://cal.com https://app.cal.com https://calendly.com;",
            },
          }
        : {}),
    },
    "/_nuxt/**": {
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    },
  },

  compatibilityDate: "2025-01-15",

  nitro: {
    preset: "cloudflare-pages",
    // Prerender /vi as vi.html: Pages serves it at /vi, while vi/index.html
    // would redirect to /vi/ and disagree with the canonical URL
    prerender: { autoSubfolderIndex: false },
    compressPublicAssets: true,
    minify: true,
    // No Server-Timing header: it listed ~100 chunk names on every page
    timing: false,
    cloudflare: {
      deployConfig: true,
      nodeCompat: true,
    },
  },

  // Styles only for the Nuxt UI components the app uses
  ui: { experimental: { componentDetection: true } },
  colorMode: {
    preference: "light", // Sets the default fallback to light
    fallback: "light", // Ensures light mode if system preference is unreadable
    hid: "nuxt-color-mode-script",
    globalName: "__NUXT_COLOR_MODE__",
    componentName: "ColorScheme",
    classPrefix: "",
    classSuffix: "", // Removes any default '-mode' suffixes
    storageKey: "nuxt-color-mode",
  },
  icon: {
    mode: "svg",
    serverBundle: "remote",
    provider: "iconify",
  },
  vite: {
    optimizeDeps: {
      include: ["date-fns", "lodash-es", "chart.js", "chartjs-chart-geo"],
    },
  },
  hooks: {
    close: () => {
      console.log("[nitro] Build complete, exiting...");
      process.exit(0);
    },
  },
  typescript: {
    tsConfig: {
      compilerOptions: {
        typeRoots: ["./types", "./node_modules/@types"],
      },
    },
  },
});
