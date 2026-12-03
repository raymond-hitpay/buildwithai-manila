# HitPay · Build with AI — Manila — workshop resources

A resources web app for the **Build with AI** workshop (Fri 27 Nov, Common Ground
McKinley). Attendees open it during the session to download files and copy prompts.

Built with **Next.js (App Router) + TypeScript + Tailwind CSS v4**.

## Pages

| Route | What it is |
|-------|------------|
| `/` | Full-screen hero (Home) |
| `/resources` | Prerequisites, "Your folders", the three hands-on cards, links, feedback — **Google sign-in required** |
| `/resources/warmup` · `/website` · `/store` | The three hands-on modules, each its own page — **Google sign-in required** |
| `/showcase` | Crowdsourced showcase — paste a link, preview its UI, upvote + react, live |
| `/admin` | Password-gated — delete any showcase post |

## Editing content

**All workshop content lives in `lib/content.ts`** — text, links, prompts, the
prerequisites list, and the hands-on modules. You rarely need to touch the
components.

- A link shown as `[Something link]` is a **placeholder**. Set its `href` to a real
  URL to turn it into a working button. Leave `href: null` to keep it a visible
  placeholder.
- Inside prompt text, anything in `[square brackets]` is highlighted on screen so
  people know to replace it. The Copy button still copies it verbatim.
- **Never** put API keys or secrets in this file.

Placeholders still to fill in before the session:
`[zip link]`, `[Viber link]`, `[kit link]`, `[template link]`, `[topics link]`,
`[Sheet link]`, `[CSV link]`, and the Sheet name in Store · Step 4.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
```

Other scripts:

```bash
npm run build      # production build (uses Turbopack)
npm start          # serve the production build
```

## Project structure

```
app/            # routes (App Router) + globals.css
components/      # TopNav, Hero, PageHead, blocks, cards, icons …
lib/content.ts  # ALL content (edit here)
public/         # circuit.svg, skyline.svg, HitPay logo + mark
```

## Showcase (`/showcase`)

A live, crowdsourced gallery. Attendees paste a link to the site they built, it
pulls a title / description / UI preview automatically, and everyone can upvote
and react to each entry — updating in real time. There's a **Scan to join** QR
for the page and a per-project QR to open any site on a phone.

Everything runs on **Supabase** (Postgres + Auth + Realtime). Sign-in is
**Google OAuth** — one tap, no email is sent (so no SMTP rate limit), and
Supabase keeps each attendee's verified email. The lesson pages (`/resources`
and the three modules) are locked until a visitor signs in; `/` and
`/showcase` stay open. Older anonymous (name-only) sessions can still use the
showcase but don't unlock the lesson.

The lock (`components/login-gate.tsx`) is client-side: it's a sign-up wall,
not protection for secrets — the page text still ships in the JS bundle.

### One-time setup

1. **Create a Supabase project** (or use an existing one).
2. **Run the schema.** Open the Supabase SQL editor and run the whole of
   [`supabase/schema.sql`](supabase/schema.sql). It creates the `submissions`,
   `votes`, and `reactions` tables, row-level-security policies, and turns on
   realtime.
3. **Add env vars.** Copy `.env.local.example` → `.env.local` and fill in:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=xxxx            # Project Settings → API → anon/public
   ```
   On Vercel, add the same two variables under **Project → Settings → Environment
   Variables**.
4. **Enable Google sign-in.**
   - In Google Cloud Console → **APIs & Services → Credentials**, create an
     **OAuth client ID** (type: Web application). Add the redirect URI shown in
     Supabase → **Authentication → Sign In / Providers → Google** (looks like
     `https://xxxx.supabase.co/auth/v1/callback`).
   - Paste the Google **Client ID** and **Client secret** into that Supabase
     Google provider and turn it on.
   - In Supabase → **Authentication → URL Configuration**, set **Site URL** to
     the production URL and add `https://<your-domain>/**` (and
     `http://localhost:3000/**` for local dev) to **Redirect URLs**.
   Without this, "Continue with Google" fails with "Unsupported provider".

Until the env vars are set, `/showcase` shows a friendly "needs Supabase" panel
instead of the gallery, so the rest of the site is unaffected.

### How it works

- **Link preview** — `app/api/preview/route.ts` fetches the pasted URL server-side
  and reads its `og:title` / `og:description` / `og:image` / favicon. Sites with no
  OG image fall back to a live full-page screenshot (WordPress mShots).
- **Submit / vote / react** — client components in `components/showcase/` talk to
  Supabase directly; RLS keeps each person to their own rows.
- **Live** — a Supabase realtime channel on all three tables refreshes every
  connected browser as entries, votes, and reactions change.

### Admin (`/admin`)

Password-gated page for deleting posts (e.g. spam or test submissions) during
the event, and for **downloading attendee emails** as a CSV (name, email,
first/last sign-in) of everyone who signed in with Google. Set these two **server-only** env vars (never prefix with
`NEXT_PUBLIC_`, never commit real values) — in `.env.local` for local dev and
under **Vercel → Project → Settings → Environment Variables** for production:

```
ADMIN_PASSWORD=choose-any-password
SUPABASE_SERVICE_ROLE_KEY=xxxx   # Project Settings → API → service_role key (secret)
```

The service role key is required because deleting someone else's post and
listing signed-in users both need to bypass Row Level Security — only the `/api/admin/*` routes use it, and only
after checking the admin password.

## Deploy (Vercel)

The repo is already linked to the HitPay Vercel project. Vercel auto-detects the
**Next.js** framework preset — no configuration needed. Pushes to `main` deploy
automatically.

> Note: `tailwindcss` / `@tailwindcss/postcss` are pinned to `4.1.18`. Tailwind
> `4.3.x` ships a broken `magic-string` dependency that fails the build, so don't
> bump those two past `4.1.x` without testing the build.
