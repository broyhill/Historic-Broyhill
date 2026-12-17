# Glass

**React admin dashboard and CRM template**

Version 1.1.0 · React 19 · TypeScript · Tailwind CSS 4 · Vite 6

New in 1.1.0: the Boards page, with two dashboards made of thick glass, and twelve new charts: segmented gauge, pointer scale, 24-hour clock, rings, glass bars, pie, radar, bubbles, glowing line and more.

New in 1.0.2: the file no longer jumps back for a moment when an upload reaches 100%.

New in 1.0.1: the Customers tab of the dashboard no longer scrolls sideways on phones.

![Glass home page in the Sapphire theme](docs/images/home.webp)

Thank you for buying Glass. This is the full source code of a front end for CRMs, SaaS products and internal tools. Every screen already works with sample data, so you can explore it first and connect your own API when you are ready.

## Contents

- [Quick start](#quick-start)
- [What is included](#what-is-included)
- [Project structure](#project-structure)
- [Make it yours](#make-it-yours)
- [Connect your API](#connect-your-api)
- [Components](#components)
- [Scripts](#scripts)
- [Deploy](#deploy)
- [Good to know](#good-to-know)
- [Support and license](#support-and-license)

## Quick start

You need [Node.js](https://nodejs.org) 20.19 or newer.

```sh
npm install
npm run dev
```

Open http://127.0.0.1:5173. The sign-in fields are already filled in: select **Sign in** and type any 6 digits.

## What is included

| Page | Route | Highlights |
|---|---|---|
| Sign in | `/login` | Password, 6-digit code, code by email and Google |
| Home | `/` | Sales funnel, monthly goal, revenue calendar, pending decisions and the day's agenda |
| Dashboard | `/dashboard` | Recurring revenue, growth, goals and customers, in three tabs |
| Boards | `/boards` | Two full-screen dashboards: the day in dark mode and sales in light mode |
| Conversations | `/conversations` | Inbox, chat, contact profile and AI assistant panel |
| Contacts | `/contacts` | Search, filters kept in the URL, sorting, bulk selection and pagination |
| Contact record | `/contacts/:id`, `/contacts/new` | Validated form in four tabs, with an unsaved changes bar |
| Import contacts | `/contacts/import` | File, column mapping, error review and import |
| Companies | `/companies` | Cards or table, with a side panel for each account |
| Deals | `/deals` | Board you can drag with a mouse, a finger or the keyboard |
| Calendar | `/calendar` | Day, week and month |
| Reports | `/reports` | Sales, support and calendar, by period and owner |
| Settings | `/settings` | Workspace, users, sales pipeline, integrations, billing and log |
| Profile | `/profile` | Personal data, security, notifications and preferences |
| New agent | `/agents/new` | Five-step setup assistant |
| Migration | `/migration` | Animated progress of a data migration |
| Checkout | `/checkout` | Card that mirrors the form, coupon, approval and decline |
| Carousel | `/carousel` | WebGL carousel with two transitions |
| Wallet | `/wallet` | Leather wallet that stores and opens cards |
| Components | `/components` | Live gallery of the components |
| Help | `/help` | Empty page, ready for your content |

Ten themes, each in light and dark: Sapphire, Emerald, Rubellite, Topaz, Amethyst, Aquamarine, Peridot, Tourmaline, Onyx and Diamond. Change them with the multicolor button in the top bar.

| Deals, Diamond light | Conversations, Emerald dark |
|---|---|
| ![Deals board](docs/images/deals.webp) | ![Conversations page](docs/images/conversations.webp) |

| Boards, Emerald dark | Boards, Sapphire light |
|---|---|
| ![Boards page in dark mode](docs/images/boards-dark.webp) | ![Boards page in light mode](docs/images/boards-light.webp) |

### Shortcuts to see every state

| To see | Do this |
|---|---|
| A wrong sign-in code | Type `000000` |
| A failed request | Open `/contacts?state=error` |
| An approved payment | Select **Autofill** in the checkout |
| A declined payment | Use the card `4000 0000 0000 0002` |
| A discount | Apply the coupon `GLASS10` |

## Project structure

```
src/
  ui/         The design system. It imports nothing from the rest of the project
  app/        Routes, menu, page shell, theme and session
  examples/   The pages, each in its own folder with its sample data
  showcase/   The component gallery
  styles/     tokens.css (theme colors) and globals.css (Tailwind setup and animations)
public/       Static files
scripts/      Checks and card data tools
```

## Make it yours

### Your name and logo

| What | Where |
|---|---|
| Browser tab title and icon | `index.html` and `public/twofactory.svg` |
| Signature on the sign-in page | `src/app/Brand.tsx` |
| Workspace name and plan in the menu | `TENANTS` in `src/app/theme.ts` |

You may remove every mention of TwoFactory.

### The theme people see first

Change `tenant`, `mode` and `layout` in `useTheme` (`src/app/theme.ts`). Use the same theme and mode in the `<html>` tag of `index.html`, so the page does not flash another color while it loads.

The choice is saved in the browser. To see a new default, clear the site data or open a private window.

### Add your own theme

1. In `src/styles/tokens.css`, copy the two blocks of any theme, one dark and one light. Rename them and change the colors:

   ```css
   [data-tenant="acme"][data-mode="dark"] { --bg: #0B0F1A; --ac: #FF6B4A; /* … */ }
   [data-tenant="acme"][data-mode="light"] { --bg: #F3F4F8; --ac: #E4502E; /* … */ }
   ```

2. In `src/app/theme.ts`, add `'acme'` to `TenantId` and an entry to `TENANTS`:

   ```ts
   { id: 'acme', name: 'Acme', swatch: '#FF6B4A', description: 'Coral', defaultMode: 'dark', defaultLayout: 'sidebar', plan: 'Pro' },
   ```

The variables you will change most:

| Variable | Tailwind class | Used for |
|---|---|---|
| `--bg` | `bg-bg` | Page background |
| `--b1`, `--b2`, `--b3` | none | Glow behind the glass |
| `--glass` | `bg-glass` | Panels |
| `--tx`, `--tx2`, `--tx3` | `text-fg`, `text-fg-2`, `text-fg-3` | Text, from strongest to lightest |
| `--ac`, `--acTx` | `bg-accent`, `text-accent-fg` | Main buttons and the text on them |
| `--ink` | `text-ink` | Links and colored text |
| `--warn`, `--bad` | `text-warn`, `text-bad` | Warnings and errors |
| `--c1` to `--c4` | none | Chart colors, at the end of the file. `--c1` is the theme color |

The Boards page has a picture behind the glass: leaves in dark mode and sky in light mode. It takes the color of each theme. To use your own, replace the files in `src/ui/layout/scenes`.

Panels, text, buttons and most charts read these variables, so a new theme reaches every page. Avatars, card artwork and a few category colors are fixed. You can change them in their own files.

### Add a page

1. Create the component with a default export, for example `src/examples/invoices/InvoicesPage.tsx`.
2. In `src/app/router.tsx`, add it to `pages` and to the routes:

   ```tsx
   invoices: lazy(() => import('@/examples/invoices/InvoicesPage')),
   // …
   { path: 'invoices', element: <Page name="invoices" /> },
   ```

3. In `src/app/nav.tsx`, add the menu item, with an icon from [Lucide](https://lucide.dev/icons):

   ```tsx
   { id: 'invoices', path: '/invoices', label: 'Invoices', icon: <Receipt />, group: 'CRM' },
   ```

To remove a page, delete the same three pieces.

### Breakpoints

Layouts start at 390 pixels and grow. The breakpoints are set in `src/styles/globals.css` and differ from Tailwind's defaults: `sm` 560, `md` 900, `lg` 1180 and `xl` 1440 pixels.

## Connect your API

Glass is the front end only. Sign-in, payments, AI and messages are simulated in the browser.

**Data.** The sample data is in `src/examples/mocks/data.ts` and in the `mocks.ts` file of each page. Contacts already uses [TanStack Query](https://tanstack.com/query), so it is the best page to start with. Replace the body of `fetchContacts`:

```ts
export async function fetchContacts(p: ContactQuery): Promise<{ rows: Contact[]; total: number }> {
  const params = new URLSearchParams({ q: p.q, status: p.status, owner: p.owner, page: String(p.page), pageSize: String(p.pageSize) })
  const res = await fetch(`/api/contacts?${params}`)
  if (!res.ok) throw new Error('Could not load the contacts')
  return res.json()
}
```

Loading, empty and error states are already in place.

**Sign-in.** `src/app/session.ts` keeps a sample user in the browser, and `LoginPage.tsx` accepts any code. Replace both with your authentication. The route guard in `router.tsx` only hides pages, so your server must check access on every request.

**Payments.** `charge` in `src/examples/checkout/mocks.ts` is a simulation. Use the fields or tokens of your payment provider. Card numbers and security codes must never reach your server.

## Components

Import everything from one place:

```tsx
import { Button, Field, GlassCard, Input, toast } from '@/ui'

export function InviteForm() {
  return (
    <GlassCard className="grid gap-4 p-5">
      <Field label="Email" hint="We will send the invitation here.">
        <Input type="email" placeholder="name@company.com" />
      </Field>
      <Button onClick={() => toast('Invitation sent')}>Send invitation</Button>
    </GlassCard>
  )
}
```

| Group | Components |
|---|---|
| Basics | Button, IconButton, GlassCard, CardHeader, Badge, Avatar, BankLogo, Spinner |
| Forms | Field, Input, Textarea, Select, SegmentedControl, Switch, Checkbox, Slider, FileUpload |
| Navigation | NavList, Dock, Rail, Stepper, StepPill, QuadSteps, Pagination |
| Overlays | Dialog, Sheet, Menu |
| Feedback | Toaster, EmptyState, ErrorState, Skeleton, Progress, ProgressRing, LiveIndicator, TypeLine |
| Data | DataTable, KanbanBoard, ScanList, FieldMapper, MergeCard |
| Charts | LineChart, BarChart, HBars, Donut, Gauge, FunnelFlow, PaceTrack, HeatCalendar, DivergingBars, Waterfall, WaveChart, SegmentGauge, PointerScale, ClockChart, RingChart, GlassBars, PieChart, RadarChart, BubbleChart, GlowLine, PillBars, HatchBar, Sparkline |
| Cards and payment | PaymentCard, CardCarousel, CardWallet, WarpCarousel |
| Layout | Background, GlassScene, GlassPanel |

Open `/components` to try them in every theme.

To use the components in another project, copy `src/ui` and `src/styles`, and install the packages they import. The components are plain React. In Next.js, mark the files that use them with `'use client'`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Checks the types and builds to `dist/` |
| `npm run preview` | Serves the build at http://127.0.0.1:5182 |
| `npm run lint` | Runs ESLint |
| `npm run typecheck` | Runs TypeScript only |
| `npm test` | Tests the card identification |
| `npm run check:portable` | Makes sure `src/ui` does not depend on the rest of the project |
| `npm run verify` | Runs all the checks and the build |

## Deploy

Run `npm run build` and publish the `dist/` folder on any static host.

Glass is a single-page app, so the host must answer unknown addresses with `index.html`. Without this, reloading a page such as `/contacts` returns a 404.

| Host | Setting |
|---|---|
| Netlify, Cloudflare Pages | A `public/_redirects` file with `/* /index.html 200` |
| Vercel | A `vercel.json` file with `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }` |
| Nginx | `try_files $uri /index.html;` |

## Good to know

- **Sample data lives in memory.** A contact you create or import does not show up in the list until you connect a data source.
- **Calendar.** Dragging events works with a mouse, not with touch. The deals board works with both.
- **Carousel.** It needs WebGL 2. Without it, the page shows the name of the selected card, and navigation still works.
- **Card identification.** The card network is detected for any country. Bank and tier cover Brazilian cards only, from the first 6 digits. Details in `src/ui/card-id/README.md`.
- **Bank logos.** They are trademarks of each bank and are not included. To show logos you have the right to use, return their address in `issuerLogo` (`src/examples/wallet/issuers.tsx`).
- **Contrast.** Main text and buttons meet WCAG AA in every theme. Secondary, warning and error text can fall below it over the brightest part of the background glow.
- **Motion.** Animations respect the reduced motion setting of the operating system.

## Support and license

**Support.** Write to the support email on your Gumroad receipt. Include the version, your browser and the steps that lead to the problem.

**License.** Use Glass in as many of your own projects and client projects as you like. You cannot resell, share or publish the template itself. The full terms are in [LICENSE.txt](LICENSE.txt).

**Credits.** Built with [React](https://react.dev), [Vite](https://vite.dev), [Tailwind CSS](https://tailwindcss.com), [Radix UI](https://www.radix-ui.com), [dnd kit](https://dndkit.com), [Lucide](https://lucide.dev) and the [Outfit](https://fonts.google.com/specimen/Outfit) typeface. Card data from [bin-list-data](https://github.com/venelinkochev/bin-list-data) by Venelin Kochev, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Made by [TwoFactory](https://twofactory.com.br) in Vitória, Brazil.
