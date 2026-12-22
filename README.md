# Pal Messenger Web

Pal Messenger Web is the responsive browser companion to the Pal Messenger Android application. The interface source language is English, with a local language catalog for English, French, Spanish, Portuguese, Arabic, Chinese, German, Kiswahili, Japanese, and Russian.

## Technology

- React 18 and Vite 6
- JavaScript and JSX
- Lucide React icons
- Local client-side language resources (no translation API required for the language selector)
- Existing Pal backend API

## Local development

```bash
npm install
npm run dev
```

Create a production build with:

```bash
npm run build
npm run preview
```

## Backend

The Vite development proxy and Vercel rewrite forward `/api/*` requests to the existing Pal backend at `https://backend-two-teal-20.vercel.app`. Set `VITE_API_BASE_URL` in a local `.env` file only when a direct API base URL is required. Never commit environment secrets.

The web client uses the existing authentication, profile, social, assistant, and security API routes. Requests include credentials and use the backend CSRF token flow.

## Language selection

The language picker is available in the application header. The selected language is stored locally in `localStorage` under `pal-web-language`. The local catalog currently provides the ten supported language identifiers and localized strings for the native chat hand-off screen. Other existing screens retain their current copy pending full screen-by-screen localization.

## Messaging hand-off

The web Messages screen is intentionally gated. It provides an APK download action and an Android intent link to open the installed app. Browsers do not expose a reliable universal API to determine whether an Android app is installed, so both actions remain visible; the intent's browser fallback points to the APK download endpoint.

APK download endpoint: `https://pal-chip.vercel.app/api/download`.

## Profile links and sharing

Profile URLs are built with the URL API and a normalized username, using the format `/Pl.@username`. Share actions use the Web Share API when available and fall back to copying the canonical profile URL. A missing username is handled with a clear error instead of generating an invalid URL.

## Deployment notes

The Vercel configuration keeps SPA route fallback enabled. The backend must allow the deployed web origin and issue session cookies compatible with the browser's domain and security requirements. Test authentication, CSRF, profile sharing, and API responses on the deployed domain before release.
