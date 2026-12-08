# 10 — Open Issues & Gaps

Places where the business documentation, its examples and the running system disagree, or where a business process is missing. In a training setting these make good **"find the defect"** exercises. In a real product they are **decisions or fixes the business owner needs to make**.

Severity: 🔴 affects money or compliance · 🟠 affects customer outcome · 🟡 documentation / consistency

## A. Contradictions between the documentation and the system

| # | Sev | Topic | Documentation | Actual behaviour | Decision needed |
|---|---|---|---|---|---|
| A1 | 🔴 | Non-Gulf → Gulf shipment type | README and one test table: **IntraGulf** (30 kg, Gulf services). Detailed stories: **International** | **International** (25 kg, International services) | Which classification and price list applies? |
| A2 | 🟠 | Tracking number on drafts | Drafts have none | A tracking number is given when the draft is first saved (hidden as "Draft" in the list) | Should drafts have a reference number? |
| A3 | 🟠 | Tracking number uniqueness | Guaranteed unique | Random digits with no retry, so a duplicate would make the save fail | Accept the risk or guarantee uniqueness |
| A4 | 🟠 | Estimated delivery date | Calculated at finalization | Never calculated | Is a delivery promise shown to customers? |
| A5 | 🟡 | Name characters | Letters, spaces, hyphens, apostrophes only | Only a minimum of 2 characters, so `John123` and `User@Name` are accepted | Enforce or relax the rule |
| A6 | 🟡 | Phone max 15 / postal-code max 10 | Enforced | Not checked again at finalization | Enforce at finalization |
| A7 | 🟡 | Street at registration | "Depends on country" | Mandatory for every country | Pick one |
| A8 | 🟡 | Accessing another customer's shipment | Edit/delete → "not authorised" | "Not found" (hides whether it exists, which is arguably better) | Update the docs |
| A9 | 🟡 | Liquid fee in the stored breakdown | Its own line | Included in the total but not stored as its own line | Is a full itemised record needed (for invoicing)? |

## B. Wrong expected values in the documentation's test data

Checked against the published price formula and fee tables:

| # | Sev | Example | Docs say | Formula gives | Likely cause |
|---|---|---|---|---|---|
| B1 | 🔴 | Int'l Economy, 20 kg, Egypt sender, postal, all options | $113.00 | **$118.00** | Signature left out |
| B2 | 🔴 | Int'l Standard, 25 kg, Lebanon sender, postal, all options | $163.00 | **$167.00** | Pickup fee left out |
| B3 | 🔴 | Gulf Standard, 10 kg, "Jordan", home, forced signature | $52.00 | **$57.00** (Jordan sender) / **$58.00** (SA sender → Jordan, and that route is International, not Gulf) | The scenario itself is impossible |
| B4 | 🔴 | AI quote: 12 kg SA → Egypt, Economy, home, insurance | $82.00 | **$87.00** at finalization | Ignores the forced Egypt signature |
| B5 | 🟡 | Test scenarios "Egypt → Qatar → IntraGulf" | IntraGulf | International | Same as A1 |
| B6 | 🟡 | Story numbering | US-070 is used twice (pricing and shipment list) | — | Renumber |

## C. Missing business processes

| # | Sev | Gap | Impact |
|---|---|---|---|
| C1 | 🔴 | **Cancellation = permanent deletion.** No "Cancelled" state, history, reason or refund | No audit trail of confirmed orders that were cancelled |
| C2 | 🔴 | **No payment step.** Finalizing confirms an order without taking payment | Real-world revenue collection isn't defined |
| C3 | 🟠 | **No post-finalization lifecycle.** The data model hints at Pending → Delivered with a delivery date, but no process exists | No tracking, delivery confirmation or proof of signature |
| C4 | 🟠 | **No profile editing.** The sender always comes from the profile, but there's no way to change it | A customer who moves can't ship from the new address |
| C5 | 🟠 | **Misleading promotion.** The "20% off express" pop-up appears at random, but no discount exists | Would breach advertising and consumer rules in production; here it's a training aid for handling surprise pop-ups |
| C6 | 🟡 | **Insurance is a flat $15** with no declared value, cover limit or claims process | Cover terms aren't defined ("coverage info" is a criterion with no content) |
| C7 | 🟡 | **No refund / claims / returns policy.** The AI is explicitly expected to say it's undocumented | Expected gap, deliberately tested |
| C8 | 🟡 | **Fallback pickup fees** ($20 / $8) exist for unlisted countries, but only 10 countries can be selected | Unused rule unless new countries are added |
| C9 | 🟡 | **Drafts keep stale prices** until finalization | The list could show an outdated total for drafts |
| C10 | 🟡 | **Sessions are never renewed** (hard 30-day expiry) | A customer gets logged out even while using the app |

## Recommended priorities
1. Decide **A1** (classification), because it changes the price and weight cap for every non-Gulf → Gulf customer.
2. Fix the test data in **B1–B4** so testers aren't measuring against wrong expected totals.
3. Define cancellation (**C1**) and the delivery promise (**A4**) before any real-world use.
