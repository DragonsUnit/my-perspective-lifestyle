# Making Aero Competitive with Booking.com & Agoda

Aero already has a rich UI, AI agents, multi-vertical coverage (hotels/flights/rides/food), and the Hotelbeds + Duffel edge functions are scaffolded. To actually compete with Booking.com and Agoda, the gaps are: **real bookable inventory end-to-end, trust signals, conversion polish, real payouts, and observability.**

Below is a prioritized, ship-in-order roadmap. Pick a batch (A / B / C / D) and I'll build it.

---

## Batch A — Trust & Conversion Polish (biggest UX lift, ~1 week)

What Booking/Agoda do that we don't yet do consistently:

1. **Verified reviews everywhere**
   - Only users with `hotel_bookings.status = 'completed'` can post
   - "Verified stay · Month YYYY" badge (component already exists — wire it into every review surface)
   - 6-bar rating breakdown: cleanliness, comfort, location, facilities, staff, value
2. **Cancellation clarity**
   - `cancellation_policy` jsonb on `hotel_rooms` / `business_services`
   - 3-step visual timeline on every hotel card, checkout, and confirmation
   - "Free cancellation" filter chip in Services + Hotels
3. **Currency + language end-to-end**
   - Wire `<Money />` into every price (hotels, flights, food, rides, checkout, receipts)
   - Persist `preferred_currency` / `preferred_locale` on `profiles`
   - Language switcher already exists — audit missing translation keys
4. **Honest urgency signals** (no fake pressure)
   - "X booked in the last 24h" from `hotel_bookings`
   - Realtime presence: "3 people viewing now"
   - "Only 2 rooms left" from `hotel_room_availability`
5. **Price confidence**
   - New `hotel_price_history` table + daily snapshot cron
   - "Lowest price in 30 days" badge on hotel cards

## Batch B — Real Money & Observability

1. **Stripe Connect** — real payouts to hotels/restaurants/riders, `application_fee_amount` for our commission, Apple/Google Pay, Klarna, 3DS2
2. **Sentry** — frontend + edge function error tracking
3. **PostHog** — funnels, retention, masked session replay
4. **Support** — Crisp live chat + `support_tickets` table with auto-tickets on refund/cancel/payment fail

## Batch C — Real Inventory (the actual OTA layer)

The edge functions are already scaffolded — this batch wires them into the UI.

1. **Hotelbeds Bedbank** (500k+ properties)
   - Requires `HOTELBEDS_API_KEY` + `HOTELBEDS_SECRET` (I'll request these)
   - Hybrid search: merge direct-contract hotels + Hotelbeds results into one list
   - Book → confirmation → `external_bookings` row → email + calendar
2. **Duffel flights** (`DUFFEL_API_KEY` already present)
   - Replace AI-generated flight results with real airline offers
   - Order create → Stripe → Duffel confirm
3. **Tax/fees toggle** — "includes taxes" vs "+ taxes" (OTA standard)
4. **Postgres FTS** on `hotels` + GIN trigram for fast, typo-tolerant search

## Batch D — Web3 Moat (differentiator Booking/Agoda can't ship quickly)

1. **Wallet connect** on Base mainnet (wagmi + RainbowKit), Sign-In With Ethereum
2. **Soulbound Booking NFTs** — auto-minted on booking, gas sponsored via Paymaster (user pays $0)
3. **EAS on-chain reviews** — every review is a wallet-signed attestation
4. **Loyalty bridge** — NFT count drives tier perks (silver = 5 stays, gold = 20)

Marketing angle: *"Every booking is a verifiable on-chain receipt. Every review is signed by a real guest. No fake reviews. Ever."*

---

## Cross-cutting (any batch)

- **Mobile perf**: defer 3D scenes on mobile / `prefers-reduced-motion`; `loading="lazy"`, `srcset`, preconnect → Lighthouse mobile ≥85
- **PWA + push**: home-screen install + VAPID push for confirmations, price drops, check-in reminders
- **Legal**: refresh `/terms`, `/privacy`, add `/cookies` + `/cancellation-policy`
- **Admin**: revenue, occupancy, refund-rate, NFT mint volume

---

## Technical section

```text
New tables       support_tickets, hotel_price_history, point_balance_snapshots
                 (external_bookings already exists)
New columns      cancellation_policy jsonb, wallet_address,
                 preferred_currency, preferred_locale, nft_token_id
New edge fns     submit-verified-review (exists), daily-price-snapshot (pg_cron),
                 stripe-connect-webhook, crisp-token, mint-booking-nft,
                 attest-review-eas
New packages     wagmi, viem, @rainbow-me/rainbowkit,
                 @ethereum-attestation-service/eas-sdk,
                 @sentry/react, posthog-js
Secrets needed   HOTELBEDS_API_KEY, HOTELBEDS_SECRET (Batch C)
                 BASE_RPC_URL, RELAYER_PRIVATE_KEY, EAS_SCHEMA_UID (Batch D)
```

---

## Decision needed

Reply with a letter (or letters in order):

- **A** — Trust polish (verified reviews + cancellation timeline + currency everywhere)
- **B** — Real money + observability (Stripe Connect + Sentry + PostHog)
- **C** — Real inventory (wire up Hotelbeds + Duffel end-to-end) — needs Hotelbeds keys
- **D** — Web3 moat (wallet + booking NFTs + on-chain reviews)

**My recommendation: start with A**, because it's the biggest visible trust lift, requires no new secrets, and makes the site immediately feel like a real OTA.
