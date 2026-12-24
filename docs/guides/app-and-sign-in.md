# Installable app and sign-in

## Install on any device
Yatra AI is a Progressive Web App (`app/manifest.ts`, `public/sw.js`). Chrome, Edge and
Samsung Internet show an install button (header "Get the app", `/app`); on iPhone and iPad use
Safari → Share → Add to Home Screen.

## Android app
`android/` is a Trusted Web Activity: the live website, full screen, as a real Android app
(package `app.yatraai.twa`). `public/.well-known/assetlinks.json` proves the app and the site
belong together, so no browser bar shows. `.github/workflows/android.yml` builds a signed APK
(install directly) and an AAB (for Google Play) and attaches them to a GitHub Release. It needs
the `ANDROID_KEYSTORE_B64` and `ANDROID_KEYSTORE_PASSWORD` repository secrets.

## Sign-in
Three ways, all mapped to one sync key that stores trip, saved places, contacts and preferences:
- Google and email + password: Supabase Auth (`features/account/lib/supabase-auth.ts`), then
  `link_auth_account()` with the user's own token.
- Username + password: `account_signup` / `account_login` (bcrypt via pgcrypto).

### Supabase settings (one time, dashboard → Authentication)
1. URL Configuration: Site URL `https://yatra-ai-five.vercel.app`; add redirect URL
   `https://yatra-ai-five.vercel.app/auth/callback`.
2. Sign In / Providers → Google: enable, paste the Client ID and Client secret.

### Google OAuth client (Google Cloud console)
1. console.cloud.google.com → APIs & Services → OAuth consent screen: External, app name Yatra AI, your email.
2. Credentials → Create credentials → OAuth client ID → Web application.
3. Authorized redirect URI: `https://yhrkfzpwckzkiwybkmxf.supabase.co/auth/v1/callback`.
4. Copy the Client ID and secret into Supabase (step 2 above).
