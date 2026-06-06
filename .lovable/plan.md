
# Aero v1 — Compete with Booking.com / Agoda

Goal: take Aero from "feature-rich prototype" to a credible global OTA, then layer a Web3 trust moat (booking NFTs + on-chain reviews) competitors cannot ship.

Sequenced in 3 phases. Each phase is independently shippable.

---

## Phase 1 — Trust & Conversion Polish (OTA-grade UX)

Goal: when a global traveler lands on a hotel page, it feels at least as trustworthy as Booking.com.

### 1.1 Verified Reviews
- Only users with a `hotel_bookings` row where `status = 'completed'` can post a `hotel_reviews` row → enforce via RLS + edge function `submit-verified-review`.
- Display badge: "Verified stay · {month} {year}".
- Aggregate breakdown already exists in `hotel-search` edge function — surface it on the detail page as a 6-bar chart (cleanliness, comfort, location, facilities, staff, value).

### 1.2 Cancellation & Policy Clarity
- Add `cancellation_policy` JSON column on `hotel_rooms` + `business_services` (`free_until`, `partial_refund_until`, `non_refundable_after`).
- Render a 3-step timeline on every booking card + checkout.
- "Free cancellation" filter chip on search.

### 1.3 Multi-Currency + Multi-Language (i18n)
- Add `react-i18next` with namespaces: `common`, `hotels`, `flights`, `rides`, `food`, `auth`.
- Ship EN + ES + FR + DE + PT + JA + AR + ZH (machine-translated via Lovable AI, human-reviewable later).
- Currency selector in header → store in `profiles.preferred_currency` + `profiles.preferred_locale`.
- Live FX via `exchangerate.host` (free, no key) cached 1h in an edge function `fx-rates`.
- All prices rendered through a `<Money amount currency />` component that converts on the fly.

### 1.4 Social Proof & Urgency (honest, not dark-pattern)
- Real signals only, derived from data:
  - "Booked 3 times in the last 24h" — from `hotel_bookings` count.
  - "12 people viewing now" — Supabase Realtime presence channel `hotel:{id}`.
  - "Only 2 rooms left at this price" — from `hotel_room_availability.available_units - booked_units`.

### 1.5 Price Confidence
- Price-match badge on every card.
- "Lowest price in 30 days" / "Prices typically rise next week" — computed from a new `hotel_price_history` table populated by a daily cron edge function.

### 1.6 Performance & Search
- Replace ilike search with **Postgres full-text** index on `hotels(name, city, country, description)` + GIN trigram.
- Defer 3D scenes on mobile (`prefers-reduced-motion` + viewport check) — load static hero image instead.
- Add `<link rel="preconnect">` for image CDN, `loading="lazy"` everywhere, `srcset` on hero images.
- Target Lighthouse mobile ≥ 85.

### 1.7 Observability & Trust Signals
- Sentry (frontend + edge functions) via `@sentry/react` and `@sentry/deno`.
- PostHog for product analytics + session replay (privacy-masked).
- Footer trust strip: PCI-DSS via Stripe, GDPR, SSL lock, 24/7 support.

### 1.8 Stripe Connect (real payouts)
- Onboard hotels/restaurants/riders via Stripe Connect Express (KYC handled by Stripe).
- Booking checkout → `payment_intent` with `application_fee_amount` (your commission) + `transfer_data.destination` (host's connected account).
- 3DS2, Apple Pay, Google Pay, Klarna enabled in PaymentElement.

### 1.9 Customer Support
- In-app live chat widget (Crisp free tier) + ticket table `support_tickets`.
- Auto-create ticket on cancellation, refund, payment failure.

---

## Phase 2 — Real Inventory via Hotelbeds Bedbank

Goal: replace AI-generated hotels with 500k+ real, bookable properties on day one.

### 2.1 Hotelbeds Integration
- New edge function `hotelbeds-search` → calls Hotelbeds Hotel Content API + Booking API.
- Auth headers: `Api-Key` + SHA256 signature (`Api-Key + Secret + timestamp`).
- Map Hotelbeds response → existing `hotels` / `hotel_rooms` shape so the UI doesn't change.
- Cache static content (descriptions, images, amenities) in `hotels` table nightly; fetch live availability + price on every search.

### 2.2 Hybrid Search Router
- `hotel-search` edge function becomes a router:
  - Source A: local `hotels` table (your direct contracts).
  - Source B: Hotelbeds live.
  - Merge, dedupe by `(name, city, lat, lng)` proximity, sort by price/rating.

### 2.3 Bookable Flow
- New `external_bookings` table (provider, provider_ref, payload, status).
- On checkout: confirm Hotelbeds rate-key → charge customer via Stripe → call Hotelbeds `POST /bookings` → store confirmation.
- Cancellation: call Hotelbeds cancel endpoint, refund via Stripe.

### 2.4 Duffel Flights (already have `DUFFEL_API_KEY`)
- Replace AI flight results with Duffel offers (real airlines, real prices).
- Order create → Stripe charge → Duffel `POST /orders`.
- Keeps current FlightSearch UI; only the data source changes.

### 2.5 Currency & Tax
- Hotelbeds returns EUR — convert via `fx-rates` to user currency.
- Show "includes taxes & fees" vs "+ taxes" toggle, matching OTA convention.

---

## Phase 3 — Web3 Layer: Booking NFTs + EAS Reviews

Goal: every confirmed booking mints an on-chain proof; every review is a signed attestation. This is the moat.

### 3.1 Wallet Connect
- `wagmi` + `viem` + `@rainbow-me/rainbowkit`.
- Chain: **Base mainnet** (Coinbase L2, cheap, USDC-native) + Base Sepolia for test.
- Optional: link wallet to `profiles.wallet_address` (SIWE — Sign-In With Ethereum).

### 3.2 Booking NFT (soulbound, non-transferable)
- Solidity ERC-721 with `_beforeTokenTransfer` revert on non-mint.
- Metadata: hotel name, city, check-in, check-out, booking ref, image (hotel cover).
- Mint trigger: after Stripe webhook `payment_intent.succeeded` AND booking status `confirmed`, edge function `mint-booking-nft` calls contract via a relayer wallet (user pays $0 gas; you sponsor it via Coinbase Paymaster).
- Store `token_id` + `tx_hash` on `hotel_bookings`.

### 3.3 EAS Reviews (Ethereum Attestation Service)
- Schema: `bytes32 bookingRef, uint8 rating, string review, uint8 cleanliness, uint8 comfort, uint8 location, uint8 facilities, uint8 staff, uint8 value`.
- User signs attestation with their wallet → posted to EAS on Base.
- Hotel page shows badge "Verified by EAS · view on-chain" linking to easscan.org.
- Off-chain mirror still in `hotel_reviews` for fast search.

### 3.4 Loyalty Bridge
- Keep `user_points` off-chain (legally safe — no token issuance).
- Each booking NFT grants visible "tier" perks (silver = 5 stays, gold = 20).
- Future-proof a `point_balance_snapshots` table so points can later be airdropped as ERC-20 if regulation allows.

### 3.5 Crypto Checkout (optional add-on, same phase)
- Coinbase Commerce checkout for USDC/USDT/ETH on Base.
- Settles in USDC to your treasury; refund flow documented (manual for v1).

---

## Cross-cutting

- **Mobile**: wrap with Capacitor → submit to App Store + Play late Phase 1.
- **PWA**: web push via VAPID for booking confirmations, price drops, check-in reminders.
- **Legal**: rewrite `/terms`, `/privacy`, add `/cookies`, `/cancellation-policy`, DSAR endpoint.
- **Admin**: extend admin dashboard with revenue, occupancy, refund-rate, NFT mint volume.

---

## Technical Notes (for the technical reader)

- New tables: `support_tickets`, `external_bookings`, `hotel_price_history`, `point_balance_snapshots`, plus columns `cancellation_policy` (jsonb), `wallet_address`, `preferred_currency`, `preferred_locale`, `nft_token_id`, `nft_tx_hash`.
- New edge functions: `hotelbeds-search`, `hotelbeds-book`, `hotelbeds-cancel`, `duffel-search`, `duffel-book`, `fx-rates`, `submit-verified-review`, `mint-booking-nft`, `attest-review-eas`, `stripe-webhook` (extended), `crisp-token`, `daily-price-snapshot` (pg_cron).
- New secrets needed (will request after approval): `HOTELBEDS_API_KEY`, `HOTELBEDS_SECRET`, `SENTRY_DSN`, `POSTHOG_API_KEY`, `CRISP_WEBSITE_ID`, `BASE_RPC_URL`, `RELAYER_PRIVATE_KEY`, `EAS_SCHEMA_UID`, `COINBASE_COMMERCE_API_KEY`.
- New packages: `react-i18next`, `i18next`, `i18next-browser-languagedetector`, `wagmi`, `viem`, `@rainbow-me/rainbowkit`, `@ethereum-attestation-service/eas-sdk`, `@sentry/react`, `posthog-js`.
- Solidity contracts deployed once (you keep source in `/contracts`); ABI committed to repo, addresses in env.

---

## Suggested Build Order (first commits per phase)

```text
P1 →  i18n + currency + Money component       (foundational)
      Verified reviews + cancellation timeline  (trust)
      Stripe Connect + Sentry + PostHog         (production)
      FTS search + perf pass                    (conversion)

P2 →  Hotelbeds content sync (nightly)
      hotel-search router (local + bedbank)
      Bookable flow + Duffel flights

P3 →  Wallet connect + SIWE
      Booking NFT contract + mint webhook
      EAS review attestations
```

Approve to start with **Phase 1.1–1.3** (verified reviews, cancellation policy, i18n + multi-currency) as the first build batch.
