# Aero vs Booking.com / Agoda — honest scorecard + path to production

## Where Aero actually stands today (verified in the codebase)

| Capability | Booking.com / Agoda | Aero today |
|---|---|---|
| AI companion before/during/after trip | Weak, bolt-on chat | Strong — multi-agent platform, streaming, tool-calling, approval gate |
| Multi-vertical in one app (stay/fly/ride/eat) | Partial | Strong — all four verticals + trips hub |
| Trust surface (verified reviews, cancellation timeline, price history) | Mature | Built, but only wired into some screens |
| Currency + 8-language i18n | Mature | Built (`CurrencyContext`, `<Money/>`, fx-rates) — not on every price yet |
| Real bookable inventory | Millions of properties | Hotelbeds + Duffel edge functions exist but are **not wired to checkout end-to-end** |
| Taking payment | Mature | **None** — no Stripe/Paddle function or dependency in the project |
| Error tracking / product analytics | Mature | **None** — no Sentry/PostHog dependency |
| SEO / discoverability | Enormous | No sitemap, single-page metadata, client-only rendering |
| Support (chat, tickets, refunds) | 24/7 | AI cancellation assistant only, no ticket trail |

Blunt read: the differentiator (agentic companion, one-flow planning, personas, Travel DNA) is genuinely ahead of Booking/Agoda. The commodity layer — payment, real inventory, observability, support, SEO — is where the app is not yet production level. You cannot beat an OTA on features while being unable to take money.

## Path to production, in shipping order

### Step 1 — Take money (blocking for launch)
Payments provider enabled, checkout session per booking, webhook that flips `bookings` / `hotel_bookings` to `paid`, refund path wired to the existing cancellation assistant. Currency shown at checkout must equal the currency charged.

### Step 2 — Real inventory end-to-end
Wire the existing `hotelbeds-search` / `hotelbeds-book` and `duffel-flight-search` / `duffel-flight-book` functions into the hotel and flight UIs: merged search results (direct contracts + provider), rate-key carried through to booking, `external_bookings` row, then confirmation email/calendar. Needs `HOTELBEDS_API_KEY` + `HOTELBEDS_SECRET`.

### Step 3 — Observability and trust in ops
Sentry (frontend + edge functions), PostHog funnels on search → detail → checkout → paid, a `support_tickets` table with auto-tickets on failed payment, refund, and cancellation.

### Step 4 — Finish the trust layer already built
`<Money/>`, `<CancellationPolicy/>`, `<VerifiedReviewBadge/>` and `<LowestPriceBadge/>` on every price/review surface (rides, food, services, flights, receipts) instead of a subset. Free-cancellation filter chip in Services and Hotels.

### Step 5 — Discoverability + performance
`public/sitemap.xml`, per-route titles/descriptions/canonical, JSON-LD (`Hotel`, `Product`, `Offer`, `BreadcrumbList`), lazy 3D scenes on mobile and `prefers-reduced-motion`, image `srcset`/lazy loading. Target Lighthouse mobile ≥ 85. For crawler-visible content and per-page social previews the app would need SSR — that is a template upgrade, not a patch.

### Step 6 — Launch hygiene
Refreshed terms/privacy plus `/cookies` and `/cancellation-policy`, PWA install + push for confirmations and price drops, admin revenue/occupancy/refund-rate dashboard, load-test the agent endpoints and cap per-user AI usage.

## Technical section

```text
New/changed backend   payment checkout + webhook fn, support_tickets table,
                      bookings.payment_status/payment_intent_id
Wiring only           hotelbeds-search/book, duffel-flight-search/book → UI
New packages          @sentry/react, posthog-js
Secrets needed        HOTELBEDS_API_KEY, HOTELBEDS_SECRET (step 2)
Frontend audit        every hardcoded price string → <Money/>;
                      every review surface → VerifiedReviewBadge
SEO files             public/sitemap.xml, per-route head tags, JSON-LD
```

## Decision needed

Reply with the step number to build first. Recommendation: **Step 1**, because without payment nothing else converts, and it unblocks Step 2.
