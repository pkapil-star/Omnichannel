# OmniDesk Dashboard: Frontend Rebuild Guide

Everything about the frontend (`dashboard/`) in one place: what it is, how it is built, every screen, the design system, and how to rebuild it the same way with a different look.

Live: https://omnidesk-dashboard.vercel.app (Vercel, auto-deploys from GitHub `main`).
Branch for frontend work: `frontend`. Last updated: 2026-12-02.

---

## 1. What the frontend is

A single-owner dashboard for a small business (demo: Glow Salon). Customer messages from WhatsApp, Instagram, Gmail and SMS land in one inbox. The backend AI gate (on AWS) decides for each message:

| Route | Meaning | UI label | Colour |
|---|---|---|---|
| `auto` | Confident FAQ match, Gemini auto-replied | Auto-replied | green `#2E7D32` |
| `push` | Negative sentiment, owner alerted | Urgent | red `#C62828` |
| `queue` | Not confident, held for the owner | Needs you | amber `#B26A00` |

The dashboard shows those conversations, lets the owner reply and resolve, and shows gate performance.

Three screens:

| Route | Screen |
|---|---|
| `/login` | Owner sign-in (Firebase Auth) |
| `/inbox` | Sidebar + conversation list + chat thread |
| `/analytics` | Performance: auto-reply ring, route cards, platform bars, top FAQs |

`/` redirects to `/login`. `/conversation/[id]` is an old single-thread page, not linked anywhere (kept, old styling).

Rules it follows (from `CLAUDE.md`):
- Static site only (`output: 'export'`): no server, no SSR, so hosting is free.
- Config only through `.env.local` / Vercel env vars. Never hardcode keys.
- The dashboard never calls a channel send API itself. Owner replies will go to the gated send Lambda (rule 4).
- Data today is mock JSON shaped like the DynamoDB schema; later it polls an API Gateway + Lambda API every 3–5 s.

---

## 2. Stack (exact versions in use)

| Thing | Version | Why |
|---|---|---|
| Node | 22 | Vercel build uses Node 22 |
| Next.js (App Router) | 14.2.35 | Static export, file-based routes |
| React | 18.3.1 | |
| Tailwind CSS | 3.4.19 | All styling; theme tokens in `tailwind.config.js` |
| framer-motion | 14.14.0 | Hover tilt, sliding pills, entrance animations, animated bars/ring |
| lucide-react | 1.77.0 | Icons |
| firebase | 13.4.0 | Auth only (email/password + Google) |
| recharts | 3.11.0 | Installed; no longer used by any page after the analytics redesign |
| autoprefixer, postcss | | Tailwind pipeline |

Font: Inter (Google Fonts, imported in `globals.css`).

---

## 3. Folder structure

```
dashboard/
├── app/
│   ├── layout.js            # <html>, globals.css, wraps every page in <AuthGuard>
│   ├── globals.css          # Tailwind, mesh background, .glass / .glass-dark utilities
│   ├── page.js              # "/" -> router.replace('/login')
│   ├── login/page.js        # Login screen
│   ├── inbox/page.js        # Inbox screen (list + thread)
│   ├── analytics/page.js    # Performance screen
│   └── conversation/[id]/   # old, unlinked single-thread page (generateStaticParams)
├── components/
│   ├── AuthGuard.js         # owner-only page guard
│   ├── Sidebar.js           # dark glass nav (desktop) + bottom bar (mobile)
│   ├── Chips.js             # PLATFORMS, ROUTES, PlatformIcon, PlatformAvatar (+ old chips)
│   └── InstagramIcon.js     # inline SVG (lucide has no Instagram brand icon in this version)
├── hooks/useData.js         # useConversations / useMessages / useGateLogs: polls the API, or mock/ when no API URL is set
├── hooks/useMockAPI.js      # mock data (fallback for local dev)
├── lib/api.js               # fetch with the owner's Firebase ID token, apiConfigured flag
├── lib/firebase.js          # Firebase init, OWNER_EMAIL, isOwner()
├── mock/                    # conversations.json, messages.json, gateLogs.json, faqs.json
├── next.config.js
├── tailwind.config.js
├── postcss.config.js
├── .env.local.example       # copy to .env.local
└── package.json
```

---

## 4. Setup from zero

```bash
npx create-next-app@14 dashboard --js --tailwind --app --no-src-dir --eslint=false
cd dashboard
npm install framer-motion lucide-react firebase
```

`next.config.js`:

```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',            // static HTML in out/, no server
  images: { unoptimized: true },
};
module.exports = nextConfig;
```

`postcss.config.js`:

```js
module.exports = { plugins: { tailwindcss: {}, autoprefixer: {} } };
```

`.env.local` (never commit it; `dashboard/.gitignore` has `.next/ out/ node_modules/ .env.local`):

```
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_FIREBASE_VAPID_KEY=        # for FCM later
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001   # dashboard API later
NEXT_PUBLIC_OWNER_EMAIL=               # the only email allowed in
```

Run: `npm run dev` → http://localhost:3000. Build: `npm run build` (writes `out/`).

---

## 5. Design system (change the theme here)

The whole look comes from three places. To re-theme, change these and almost nothing else.

### 5.1 Colour tokens: `tailwind.config.js`

```js
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'app-brown': '#3B2418',       // primary dark: sidebar, owner bubbles, buttons
        'app-brown-dark': '#29180F',
        'app-brown-light': '#543625',
        'app-cream': '#F2E8DA',       // page background base
        'app-cream-light': '#FAF5EE', // light panels, avatar fill
        'app-cream-dark': '#E5D6C2',
        'app-cream-muted': '#D4C2AA',
        'app-blue': '#8EC5FF',        // accent: unread dots, counts, focus rings
        'app-blue-hover': '#74B3F7',
        'app-blue-soft': '#E6F1FE',   // AI reply bubble start
        'app-text-main': '#28170E',
        'app-text-muted': '#7A6458',
        'app-text-subtle': '#A89487',
        'status-success': '#2E7D32', 'status-success-bg': '#E8F5E9',
        'status-warning': '#B26A00', 'status-warning-bg': '#FFF3E0',
        'status-danger':  '#C62828', 'status-danger-bg':  '#FFEBEE',
        'status-info':    '#1565C0', 'status-info-bg':    '#E3F2FD',
      },
      fontFamily: { sans: ['Inter', 'sans-serif'] },
    },
  },
  plugins: [],
};
```

Keep the token **names** and change only the hex values; every page uses the names (`bg-app-brown`, `text-app-text-muted`, ...), so the whole app follows.

### 5.2 Background and glass: `app/globals.css`

The "3D / glassmorphism" look = a colourful blurred background + semi-transparent panels with `backdrop-blur` + soft shadows + an inner top highlight.

```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
@tailwind base;
@tailwind components;
@tailwind utilities;

:root { color-scheme: light; }
* { box-sizing: border-box; }

/* Mesh backdrop: glass panels blur these colour blobs, which gives the depth */
body {
  background-color: #F2E8DA;
  background-image:
    radial-gradient(40rem 30rem at 8% 10%, rgba(142, 197, 255, 0.45), transparent 60%),  /* blue  */
    radial-gradient(36rem 28rem at 92% 18%, rgba(225, 48, 108, 0.14), transparent 60%),  /* pink  */
    radial-gradient(44rem 34rem at 70% 95%, rgba(37, 211, 102, 0.16), transparent 60%),  /* green */
    radial-gradient(38rem 30rem at 20% 90%, rgba(84, 54, 37, 0.22), transparent 60%);    /* brown */
  background-attachment: fixed;
  color: #28170E;
  font-family: 'Inter', sans-serif;
  margin: 0;
  overflow: hidden;            /* each pane scrolls on its own */
}

@layer components {
  .glass {                     /* light glass card: list, thread, analytics cards */
    @apply bg-white/45 backdrop-blur-xl border border-white/60 rounded-3xl;
    box-shadow: 0 20px 50px -20px rgba(59, 36, 24, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.7);
  }
  .glass-dark {                /* dark glass: sidebar, mobile bar, analytics hero */
    @apply bg-app-brown/85 backdrop-blur-xl border border-white/10 rounded-3xl text-app-cream;
    box-shadow: 0 24px 60px -20px rgba(41, 24, 15, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}

::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: rgba(122, 100, 88, 0.3); border-radius: 9999px; }
::-webkit-scrollbar-thumb:hover { background: rgba(122, 100, 88, 0.5); }
```

### 5.3 Platform and route identity: `components/Chips.js`

One map for platform colours/icons and one for gate routes. Sidebar, inbox and analytics all read these, so a platform's look is changed in one line.

```js
'use client';
import { MessageCircle, Mail, Smartphone, Bot, Bell, Clock } from 'lucide-react';
import { InstagramIcon } from './InstagramIcon';

export const PLATFORMS = {
  whatsapp:  { label: 'WhatsApp',  icon: MessageCircle, color: '#25D366', gradient: 'from-[#25D366] to-[#128C7E]' },
  instagram: { label: 'Instagram', icon: InstagramIcon, color: '#E1306C', gradient: 'from-[#F58529] via-[#DD2A7B] to-[#8134AF]' },
  gmail:     { label: 'Gmail',     icon: Mail,          color: '#EA4335', gradient: 'from-[#EA4335] to-[#FBBC05]' },
  sms:       { label: 'SMS',       icon: Smartphone,    color: '#4A90E2', gradient: 'from-[#8EC5FF] to-[#4A90E2]' },
};

export const ROUTES = {
  auto:  { label: 'Auto-replied', icon: Bot,   color: '#2E7D32', cls: 'text-status-success bg-status-success-bg/80', why: 'FAQ match above the confidence threshold, Gemini answered' },
  push:  { label: 'Urgent',       icon: Bell,  color: '#C62828', cls: 'text-status-danger bg-status-danger-bg/80',   why: 'Negative sentiment, owner was alerted' },
  queue: { label: 'Needs you',    icon: Clock, color: '#B26A00', cls: 'text-status-warning bg-status-warning-bg/80', why: 'Not confident enough to auto-reply, held for the owner' },
};

// Round gradient badge with the platform icon
export function PlatformIcon({ channel, size = 12 }) {
  const p = PLATFORMS[channel] || PLATFORMS.sms;
  const Icon = p.icon;
  return (
    <span className={`inline-flex items-center justify-center rounded-full bg-gradient-to-br ${p.gradient} text-white shadow-md`}
      style={{ width: size * 1.9, height: size * 1.9 }} title={p.label}>
      <Icon size={size} />
    </span>
  );
}

// Initial inside a platform-gradient ring, platform badge pinned bottom-right
export function PlatformAvatar({ name, channel, size = 'md' }) {
  const p = PLATFORMS[channel] || PLATFORMS.sms;
  const box = size === 'lg' ? 'w-12 h-12 text-base' : 'w-10 h-10 text-sm';
  return (
    <div className="relative flex-shrink-0">
      <div className={`${box} rounded-2xl p-[2px] bg-gradient-to-br ${p.gradient} shadow-lg`}>
        <div className="w-full h-full rounded-[14px] bg-app-cream-light flex items-center justify-center font-bold text-app-brown">
          {name[0]}
        </div>
      </div>
      <span className="absolute -bottom-1 -right-1 ring-2 ring-app-cream-light rounded-full">
        <PlatformIcon channel={channel} size={size === 'lg' ? 10 : 8} />
      </span>
    </div>
  );
}
```

`Chips.js` also still exports the older `RouteChip`, `IntentChip`, `SentimentChip`, `ConfidenceBar` (used only by the unlinked `/conversation/[id]` page).

Tailwind note: gradient classes like `from-[#25D366]` must appear as **full strings** in source (as above) or Tailwind will not generate them. Never build them with string concatenation.

### 5.4 Motion language (framer-motion)

| Effect | Where | Code |
|---|---|---|
| 3D tilt on hover | inbox cards, analytics cards | parent `style={{ perspective: 900 }}`, child `whileHover={{ y: -3, rotateX: 4 }}` |
| Press feedback | cards, send button | `whileTap={{ scale: 0.98 }}` |
| Sliding active pill | sidebar nav, route filter | `<motion.span layoutId="nav-pill" ... />` rendered only inside the active item |
| List add/remove | inbox list | `<AnimatePresence>` + `layout` + `initial/animate/exit` |
| Staggered entrance | analytics | `initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay:i*0.06}}` |
| Growing bars | analytics | `motion.div` width `0 → pct%` |
| Ring fill | analytics | `motion.circle` `strokeDashoffset: c → c*(1-pct/100)` |
| Glow | selected card, unread dot | `boxShadow: 0 12px 30px -12px ${platform.color}99` |

Visual rules: corner radius 2xl–3xl, text sizes 10–13 px for UI and 20–30 px for numbers/titles, one accent colour per thing (platform colour or route colour), no borders darker than `white/60` on glass.

---

## 6. Auth (Firebase)

`lib/firebase.js`:

```js
import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const OWNER_EMAIL = (process.env.NEXT_PUBLIC_OWNER_EMAIL || '').trim().toLowerCase();
export const configured = Boolean(config.apiKey && config.authDomain && config.projectId && config.appId && OWNER_EMAIL);
export const auth = configured ? getAuth(getApps()[0] || initializeApp(config)) : null;
export const isOwner = (user) => Boolean(user?.email) && user.email.toLowerCase() === OWNER_EMAIL;
```

`components/AuthGuard.js` (wraps every page in `app/layout.js`):

```js
'use client';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isOwner } from '../lib/firebase';

// Hides pages from anyone but the owner. Real data protection is the API checking the ID token.
export default function AuthGuard({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const isLogin = pathname.startsWith('/login');

  useEffect(() => {
    if (isLogin) return;
    if (!auth) { router.replace('/login'); return; }
    return onAuthStateChanged(auth, (user) => (isOwner(user) ? setAllowed(true) : router.replace('/login')));
  }, [isLogin, router]);

  return isLogin || allowed ? children : null;
}
```

`app/layout.js`:

```js
import './globals.css';
import AuthGuard from '../components/AuthGuard';

export const metadata = { title: 'Omnichannel Dashboard', description: 'AI-powered owner inbox for local businesses' };

export default function RootLayout({ children }) {
  return (<html lang="en"><body><AuthGuard>{children}</AuthGuard></body></html>);
}
```

Login flow (`app/login/page.js`): email/password → `signInWithEmailAndPassword`, or Google → `signInWithPopup(auth, new GoogleAuthProvider())`. After sign-in, if `!isOwner(user)` → `signOut` and show "This account is not allowed". Errors mapped to short messages: wrong email/password, too many attempts, popup closed, "Login is not set up yet" when env vars are missing. Sign-out lives in the sidebar footer (`signOut(auth)` then `router.replace('/login')`).

Firebase console setup:
1. Create project (Spark, free) → add a Web app → copy config into `.env.local` / Vercel env vars.
2. Authentication → Sign-in method → enable **Email/Password** and **Google**.
3. Authentication → Users → add the owner email with a strong password (for email login).
4. Authentication → Settings → Authorized domains → add the Vercel domain (needed for Google popup).

---

## 7. Screens in detail

All app screens share one shell: `flex h-screen w-screen gap-3 overflow-hidden`, sidebar on the left, glass panels with `my-3` margins so they float on the mesh background.

### 7.1 Sidebar (`components/Sidebar.js`)

Props: `activeChannel` (`'all' | 'whatsapp' | 'instagram' | 'gmail' | 'sms'`), `onSelectChannel(id)`, `channelCounts` (unread per channel + `all`).

Desktop: `aside.hidden md:flex flex-col w-56 my-3 ml-3 glass-dark`.
- Logo: blue gradient rounded square with `Sparkles`, text "OmniDesk".
- Items: Inbox (`/inbox`), Performance (`/analytics`), heading "PLATFORMS", then one item per `PLATFORMS` entry with `<PlatformIcon size={9}/>`. Platform items link to `/inbox` and call `onSelectChannel(id)`.
- Active item: `motion.span layoutId="nav-pill"` with `bg-white/15 border-white/20`, so the highlight slides between items.
- Unread count: blue pill `bg-app-blue text-app-brown` on the right.
- Footer: green glowing dot + "Auto-reply on", sign-out button (`LogOut` icon, `aria-label="Sign out"`).

Mobile: `nav.md:hidden fixed bottom-2 left-2 right-2 glass-dark` with the first five items (icon + label).

### 7.2 Inbox (`app/inbox/page.js`)

State: `selectedChannel`, `search`, `routeFilter`, `selectedId`, `threads` (per-conversation messages incl. local replies), `replyInput`, `resolvedMap`.

Derived: `channelCounts` (unread per channel), `filteredConversations` (channel → route → search on name/last message). If the selected conversation is filtered out, select the first visible one. Auto-scroll to the newest message.

**Middle pane: list** `section.w-full md:w-80 lg:w-96 my-3 glass flex flex-col`
- Header: big title "Inbox" (or the platform label), "N conversations", dark pill "N new".
- Search: `bg-white/50 border-white/70 rounded-2xl`, `focus:ring-2 ring-app-blue/60`, search icon left.
- Route filter: segmented control (All / Auto-replied / Urgent / Needs you) on `bg-app-brown/5`, active one has a white `motion.span layoutId="route-pill"`.
- List: `perspective: 900`, `AnimatePresence`, each item a `motion.button` card:
  - `PlatformAvatar` (initial in platform gradient ring + platform badge)
  - name (bold if unread) + time (`en-IN`, `hh:mm`)
  - one-line preview (darker if unread)
  - bottom row: "via WhatsApp" in platform colour, a green check if resolved, the route pill, glowing blue unread dot
  - selected: `bg-white/85` + glow shadow in the platform colour; others `bg-white/30 hover:bg-white/60`
  - hover tilt `y:-3 rotateX:4`, tap `scale .98`

**Right pane: thread** `section.hidden md:flex flex-1 my-3 mr-3 glass flex-col`
- Header: large `PlatformAvatar`, name, "via {platform}" + route pill with confidence (`Needs you · 74%`; hover shows `why`), Resolve button (or green "Resolved").
- Messages area: background `radial-gradient(60% 50% at 100% 0%, {platform.color}1f, transparent 70%)` so each chat is tinted with its platform.
- Bubbles (`rounded-3xl`, tail corner `rounded-tl-md` / `rounded-tr-md`, `shadow-lg`, entrance `y:10 scale:.98 → 0/1`):
  - customer: left, `bg-white/80 backdrop-blur border-white`
  - AI (`sender: 'auto'`): right, `from-app-blue-soft to-app-blue/60` gradient, label "AI reply" with `Bot`
  - owner: right, `from-app-brown-light to-app-brown` gradient, white text, label "You"
  - under a customer message with `faqMatch`: small blue "Matched FAQ: …" line
- Composer: white glass pill with the platform icon, textarea "Reply on WhatsApp…", Enter sends (Shift+Enter = new line), dark send button.

Intentionally **not** shown (removed as clutter): gate assessment bar, conversation ref id, intent/sentiment chips, separate confidence bar.

### 7.3 Analytics (`app/analytics/page.js`)

All numbers computed from data: `getAnalytics()` (gate log totals per route, average confidence) + conversations (count, resolved, per-platform count).

Layout (`main` scrolls, `perspective: 1200`, staggered entrance):
1. Header: "Performance" + "How the AI gate handled your messages".
2. Hero row (`lg:grid-cols-5`):
   - `glass-dark` card (2 cols): SVG ring (`r=52`, stroke 12, gradient blue → green) animated to the auto-reply %, big % in the centre, "X of Y messages answered by AI".
   - 3 route cards (3 cols) from `ROUTES`: gradient icon tile with coloured glow, big count, label, animated bar (share of total). Hover `y:-6 rotateX:6`.
3. Small stats row: Conversations, Avg confidence, Resolved (icon tile + number).
4. Two glass sections:
   - "Messages by platform": each `PLATFORMS` entry with icon, label, count, bar in the platform gradient.
   - "Most asked FAQs": ranked 1–5 with dark number tiles and brown → blue bars. Counts are sample data (`TOP_FAQS`) until the API returns matched FAQs.

No chart library: bars are `motion.div` widths, the ring is one `motion.circle`.

### 7.4 Login (`app/login/page.js`)

Split screen, kept from the first design (the developer likes it):
- Left (`md:w-5/12 lg:w-1/2 bg-app-brown`): logo, blurred blue glow blobs, pill "Connected across WhatsApp, Instagram & Gmail", headline "Never miss a customer inquiry, booking, or review again.", short paragraph, three checkmark features, "Active Channels" pills at the bottom.
- Right (`bg-app-cream`): card `max-w-md rounded-3xl`: "Welcome back, Owner", Google button (inline 4-colour Google SVG), "or continue with email" divider, email + password (show/hide eye) inputs, error box, dark "Sign In to OmniDesk" button with spinner, footer "Secured with Firebase Authentication (owner account only)".
- Known gaps: the "Forgot?" link does nothing yet; the "Connected across…" pill and "routed to owner device" line describe planned features.

---

## 8. Data contract (real API, mock fallback)

Pages read data only through `hooks/useData.js`. With `NEXT_PUBLIC_API_BASE_URL` set (the `ApiUrl` from `sam deploy`, no trailing slash) it polls the AWS API every 3-8 s, sending the Firebase ID token (`lib/api.js`); with it empty it reads `mock/`. Polling pauses while the tab is hidden.

API routes (functions/api): `GET /api/conversations`, `GET /api/conversations/{id}/messages`, `GET /api/gate-logs`, `POST /api/conversations/{id}/read`, `POST /api/conversations/{id}/resolve`. The Lambda returns the same shapes as the mock files, plus `route: "pending"` while the worker is still deciding and `delivered` on outbound WhatsApp messages. In live mode the reply box is disabled (owner replies are not built) and the sample FAQ card on Analytics is hidden.

```js
getConversations()        // sorted newest first
getMessages(conversationId)
getGateLogs()
getFAQs()
getAnalytics()            // { total, autoCount, pushCount, queueCount, resolved, avgConf }
```

Shapes (synthetic example values):

```json
// conversations.json  (array)
{ "id": "conv_001", "customerName": "Priya Sharma", "channel": "whatsapp",
  "lastMessage": "What time do you open on Sunday?", "timestamp": "2026-11-20T08:12:00Z",
  "unread": true, "route": "auto", "intent": "faq", "sentiment": "neutral",
  "confidence": 0.92, "resolved": false }

// messages.json  (object keyed by conversation id)
{ "conv_001": [
  { "id": "msg_001_1", "conversationId": "conv_001", "sender": "customer", "text": "...",
    "timestamp": "2026-11-20T08:10:00Z", "intent": "faq", "sentiment": "neutral",
    "confidence": 0.92, "faqMatch": "Sunday hours" },
  { "id": "msg_001_2", "conversationId": "conv_001", "sender": "auto", "text": "...",
    "timestamp": "2026-11-20T08:10:05Z" } ] }

// gateLogs.json  (array)
{ "id": "gl_001", "conversationId": "conv_001", "intent": "faq", "sentiment": "neutral",
  "confidence": 0.92, "route": "auto", "channel": "whatsapp", "timestamp": "2026-11-20T08:10:00Z" }

// faqs.json  (array)
{ "id": "faq_01", "question": "What are your opening hours?", "answer": "..." }
```

Enums: `channel` = whatsapp | instagram | gmail | sms; `route` = auto | push | queue; `sender` = customer | auto | owner; `intent` = faq | booking | complaint | other; `sentiment` = positive | neutral | negative. Timestamps are ISO 8601 UTC.

---

## 9. Deploy (Vercel)

1. Vercel → New Project → import the GitHub repo → **Root Directory `dashboard/`**, framework Next.js, Node 22.
2. Add every `NEXT_PUBLIC_*` value from `.env.local` as Vercel environment variables.
3. Production branch `main`: every push to `main` redeploys in ~1–2 min.
4. Share only the short production URL; long `*-<team>.vercel.app` preview URLs sit behind Vercel login.
5. Add the production domain to Firebase Authorized domains.

Workflow here: work on `frontend`, test, then fast-forward `main` and push.

---

## 10. Gotchas learned

- **Never run `npm run build` in `dashboard/` while `npm run dev` is running**: it overwrites `.next` and the dev site goes blank (404 chunks). Build in a copy, or stop dev first and `rm -rf .next` before restarting.
- Static export: dynamic routes need `generateStaticParams()` (see `conversation/[id]/page.js`).
- Every page that uses state, effects, framer-motion or Firebase needs `'use client'` at the top.
- After deploy, hard refresh (Ctrl+Shift+R) or the browser shows cached CSS.
- framer-motion animations only run in a visible tab; a hidden/background tab shows bars at 0 until it is visible.
- `backdrop-blur` needs something colourful behind it; on a flat background glass looks like plain white. Keep the mesh gradient.
- The AuthGuard only hides UI. Real protection is the API verifying the Firebase ID token.

---

## 11. Rebuild with a different theme: checklist

1. Steps 4 (setup) and 6 (Firebase) as-is.
2. Pick a palette and put it in `tailwind.config.js` under the **same token names** (section 5.1). Example dark theme: `app-brown` → `#0F172A` (slate), `app-cream` → `#0B1020`, `app-cream-light` → `#111827`, `app-blue` → `#A78BFA` (violet), text tokens → light greys.
3. Change the four `radial-gradient` blob colours in `globals.css` to match the new palette. For a dark theme change `.glass` to `bg-white/5 border-white/10` and `color-scheme: dark`.
4. Keep `PLATFORMS` colours (they are brand colours customers recognise); only change `ROUTES` colours if the theme needs it.
5. Copy `Chips.js`, `Sidebar.js`, `AuthGuard.js`, `lib/firebase.js`, `hooks/useMockAPI.js`, `mock/` unchanged.
6. Rebuild the screens from section 7. Layout stays; only token values differ.
7. Check: login → inbox → filter by platform and route → open a thread → reply → resolve → analytics → sign out. Then `npm run build` (with dev stopped) and deploy (section 9).

---

## 12. History

| Commit | Change |
|---|---|
| `5c18a1f` | Scaffold: Next.js 14, Tailwind, mock data, Inbox/Conversation/Analytics |
| `1499999` | Warm brown/cream theme, login page, channel nav, Instagram icon |
| `2d7501c` | Real Firebase sign-in + owner-only AuthGuard |
| `2f20cb1` | Replaced the false "End-to-End Encryption" claim on login |
| `4a506ec` | Glass 3D redesign: mesh background, glass panels, platform-coloured avatars, cleaner thread |
| `47bee10` | Analytics redesign: auto-reply ring, route cards, platform bars, top FAQs; numbers computed from data |

Still to build: owner reply through the gated send Lambda, FCM web push, working "Forgot?" password reset, mobile thread view.
