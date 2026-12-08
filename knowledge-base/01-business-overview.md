# 01 — Business Overview

## What the business does
ShipTest lets a registered customer **book parcel shipments** between 10 countries in the Gulf and the wider Middle East. The customer:

1. enters receiver and package details (the sender is always the customer),
2. chooses a delivery service,
3. adds optional extras such as insurance or a signature,
4. sees an itemised price,
5. saves the shipment as a draft or confirms (finalizes) it,
6. manages their shipment history: view, filter, edit drafts, repeat, cancel.

An optional **AI assistant** answers questions about shipments and rules, gives exact quotes, and suggests values for the booking form.

## Real purpose: a training product
The app is built for **teaching software testing**. This shapes the business requirements:
- The rules are deliberately rich, with conditional fields, country exceptions and weight thresholds, so there are many boundary conditions to test.
- Some features exist only to be tested. One example is a "Special Offer" pop-up that appears at random (see [10](10-open-issues-and-gaps.md)).
- Every control must be findable through accessible labels. A control that can't be found that way counts as an accessibility defect.
- No automated tests come with the product. Writing them is the learner's exercise.
- The five seed accounts are each based in a different country (KSA, UAE, Kuwait, Jordan, Egypt), so different rule sets apply to each.

## Actors

| Actor | Needs |
|---|---|
| **Customer** | Book shipments quickly, know the cost up front, avoid blocked or invalid bookings, reuse past shipments |
| **System** | Apply route, weight, compliance and pricing rules consistently, on screen and at confirmation |
| **AI Assistant** | Help the customer with accurate, sourced answers. It never acts without the customer's consent |
| **Platform owner** | Keep customer data separate, keep prices tamper-proof, give away little information in error messages |
| **Tester / learner** | Predictable rules to test against, plus visibility into how the AI behaves |

## Value proposition
- **Price transparency:** an itemised breakdown before the customer commits.
- **Guided booking:** sections open in order, so the customer can't skip ahead with incomplete data.
- **Compliance built in:** blocked routes, customs descriptions and mandatory signatures are enforced automatically.
- **Reuse:** the "Repeat" action turns a past shipment into a new booking.

## In scope / out of scope

| In scope | Out of scope (not present) |
|---|---|
| Booking, pricing, drafts, confirmation | Payment collection / checkout |
| Shipment history and management | Live tracking, delivery status updates, proof of delivery |
| Country-specific rules for 10 countries | Countries outside the list (fallback fees exist, but they can't be selected) |
| Profile-based sender | Editing the profile from inside the app (no profile-edit screen is described) |
| AI help (optional) | Refunds, claims, insurance payouts (the assistant must say these are undocumented) |
| Single currency (USD) | Multi-currency, taxes, discounts or promotions |
