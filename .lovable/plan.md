
# Aero → Production-Grade OTA + Web3 Moat

Goal: take Aero from "feature-rich prototype" to a credible global OTA that can stand next to Booking.com and Agoda, then layer a Web3 trust moat (booking NFTs + on-chain reviews) competitors cannot ship.

I already drafted `.lovable/plan.md` for this. Below is the condensed, decision-ready version so you can pick what we build first.

---

## Where Aero Stands Today

Strong: rich UI, AI agents, multi-vertical (hotels / flights / rides / food), Lovable Cloud, i18n scaffolding, rewards, admin dashboard, agentic platform with action routing.

Gaps vs Booking.com / Agoda:
1. **No real inventory** — hotels/flights are AI-generated, not bookable.
2. **No real payouts** — Stripe key exists but no Connect / merchant-of-record flow.
3. **Trust signals weak** — reviews aren't verified-stay gated; no cancellation timelines; no price history.
4. **Conversion polish missing** — no FX/currency engine wired end-to-end, no FTS search, no urgency signals from real data.
5. **No observability** — no Sentry / PostHog; hard to debug at scale.
6. **No mobile shell** — PWA/Capacitor not set up; OTAs live on mobile.
7. **No moat** — nothing competitors can't copy in a sprint.

---

## Phase 1 — Trust & Conversion Polish (OTA-grade UX)

Ship order, each independently deployable:

1. **i18n + multi-currency** — wire `react-i18next` (already scaffolded) into every price/label; `<Money />` component; `fx-rates` edge function (already exists) cached 1h; store `preferred_currency` / `preferred_locale` on `profiles`.
2. **Verified reviews** — only `hotel_bookings.status = 'completed'` can post; "Verified stay · Month YYYY" badge; 6-bar rating breakdown (cleanliness, comfort, location, facilities, staff, value).
3. **Cancellation clarity** — `cancellation_policy` jsonb on `hotel_rooms` / `business_services`; 3-step timeline on every booking + checkout; "Free cancellation" filter chip.
4. **Honest urgency** — real signals only: bookings in last 24h, Realtime presence "X viewing now", rooms-left from `hotel_room_availability`.
5. **Price confidence** — new `hotel_price_history` table + daily cron edge function; "lowest in 30 days" badge.
6. **Search & perf** — Postgres FTS + GIN trigram on `hotels`; defer 3D scenes on mobile / `prefers-reduced-motion`; `loading="lazy"`, `srcset`, preconnect; Lighthouse mobile ≥85.
7. **Stripe Connect** — real payouts to hosts/restaurants/riders; `application_fee_amount` = your commission; Apple/Google Pay, Klarna, 3DS2.
8. **Observability** — Sentry (frontend + edge), PostHog (analytics + masked session replay).
9. **Support** — Crisp live chat free tier; `support_tickets` table; auto-ticket on refund/cancel/payment fail.

---

## Phase 2 — Real Inventory (the actual OTA part)

1. **Hotelbeds Bedbank** (500k+ properties, day-one inventory). New edge functions `hotelbeds-search`, `hotelbeds-book`, `hotelbeds-cancel`. Hybrid `hotel-search` router merges your direct contracts + Hotelbeds. Map provider response into existing `hotels` / `hotel_rooms` shape — UI doesn't change.
2. **Duffel flights** (you already have `DUFFEL_API_KEY`) — replace AI flight results with real airline offers. Order create → Stripe → Duffel `POST /orders`.
3. **`external_bookings` table** — provider, provider_ref, payload, status. Cancellation calls provider then refunds via Stripe.
4. **Tax/fees toggle** — "includes taxes" vs "+ taxes" matching OTA convention.

Secrets we'd need: `HOTELBEDS_API_KEY`, `HOTELBEDS_SECRET`.

---

## Phase 3 — Web3 Moat (the differentiator)

This is what Booking and Agoda can't copy quickly.

1. **Wallet connect** — `wagmi` + `viem` + RainbowKit on **Base mainnet** (cheap, USDC-native). Sign-In With Ethereum links wallet to `profiles.wallet_address`.
2. **Booking NFTs (soulbound)** — ERC-721, non-transferable. Minted automatically after `payment_intent.succeeded` + booking confirmed. User pays **$0 gas** via Coinbase Paymaster (you sponsor). Metadata: hotel, city, dates, ref, cover image. Store `nft_token_id` + `nft_tx_hash` on booking.
3. **EAS reviews** (Ethereum Attestation Service) — each review is a wallet-signed on-chain attestation with the 6 sub-ratings. Hotel page shows "Verified by EAS · view on-chain" → easscan.org. Off-chain mirror in `hotel_reviews` for fast search.
4. **Loyalty bridge** — keep `user_points` off-chain (legally safe). NFT count drives visible tier perks (silver = 5 stays, gold = 20). Future-proof a `point_balance_snapshots` table so points can later be airdropped as ERC-20 if/when regulation allows.
5. **Optional crypto checkout** — Coinbase Commerce for USDC/USDT/ETH on Base; settles to your treasury in USDC.

Marketing angle: **"Every Aero booking is a verifiable on-chain receipt. Every review is signed by a real guest. No fake reviews. Ever."** — this is the moat.

Secrets we'd need: `BASE_RPC_URL`, `RELAYER_PRIVATE_KEY`, `EAS_SCHEMA_UID`, optionally `COINBASE_COMMERCE_API_KEY`.

---

## Cross-cutting (any phase)

- **Mobile**: wrap with Capacitor late Phase 1 → App Store + Play.
- **PWA push**: VAPID web push for booking confirmations, price drops, check-in reminders.
- **Legal**: rewrite `/terms`, `/privacy`, add `/cookies`, `/cancellation-policy`, DSAR endpoint.
- **Admin**: extend dashboard with revenue, occupancy, refund-rate, NFT mint volume.

---

## Technical Section (for the technical reader)

```text
New tables       support_tickets, external_bookings, hotel_price_history,
                 point_balance_snapshots
New columns      cancellation_policy jsonb, wallet_address, preferred_currency,
                 preferred_locale, nft_token_id, nft_tx_hash
New edge fns     hotelbeds-search/book/cancel, duffel-search/book,
                 submit-verified-review, mint-booking-nft, attest-review-eas,
                 stripe-webhook (extended), crisp-token, daily-price-snapshot (pg_cron)
New packages     react-i18next (already), wagmi, viem, @rainbow-me/rainbowkit,
                 @ethereum-attestation-service/eas-sdk, @sentry/react, posthog-js
Contracts        ERC-721 soulbound BookingNFT (Solidity, deployed once on Base);
                 ABI committed, addresses in env
```

---

## What I Recommend We Build First

**Batch A (1 week of work, biggest trust lift):**
- 1.1 Verified reviews + 6-bar breakdown
- 1.2 Cancellation policy timeline
- 1.3 Currency engine end-to-end via `<Money />`

**Batch B (right after):** Stripe Connect + Sentry + PostHog (turns it into a real business).

**Batch C:** Hotelbeds + Duffel (turns it into a real OTA).

**Batch D:** Wallet + Booking NFT + EAS reviews (turns it into something Booking can't ship).

---

## Decision I Need From You

Pick one to start:
- **A — Trust polish** (verified reviews + cancellation + currency)
- **B — Real money** (Stripe Connect + observability)
- **C — Real inventory** (Hotelbeds + Duffel) — needs Hotelbeds keys
- **D — Web3 moat** (wallet + booking NFTs + EAS) — needs Base RPC + relayer key

Reply with the letter (or letters in order) and I'll switch to build mode and start.
