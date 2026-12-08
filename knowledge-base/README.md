# ShipTest — Business Knowledge Base

Business knowledge for **ShipTest** (`github.com/mmourri/ship-app`), a parcel-shipping platform for the Gulf and the wider Middle East. It covers business rules, requirements and behaviour only, not technology.

> **Product purpose:** ShipTest is a **training product for software testers** (manual, UI automation, API, and AI/agent testing). The business rules are deliberately rich, and a few features exist purely to be tested.

## Sources
- `stories/*.md`: 12 user-story documents (US-001 to US-162)
- `src/lib/rules/*.json`: rule configuration (countries, services, fees, field rules)
- Server-side validation, pricing and lifecycle code, read to confirm actual behaviour

Where the documentation and the running system disagree, it is flagged with ⚠️ and collected in [10-open-issues-and-gaps.md](10-open-issues-and-gaps.md).

## Domains

| # | Document | What it covers |
|---|---|---|
| 01 | [Business Overview](01-business-overview.md) | Purpose, actors, value proposition, scope |
| 02 | [Geography & Shipment Classification](02-geography-and-classification.md) | Countries, Gulf grouping, Domestic / IntraGulf / International |
| 03 | [Customer Accounts](03-customer-accounts.md) | Registration, login, sessions, profile as sender |
| 04 | [Shipment Data Capture](04-shipment-data-capture.md) | Sender, receiver and package information, field rules |
| 05 | [Compliance & Route Rules](05-compliance-and-route-rules.md) | Gulf→Iraq block, customs description, mandatory signature, pickup limits |
| 06 | [Services & Pricing](06-services-and-pricing.md) | Service catalogue, fees, price formula, worked examples |
| 07 | [Shipment Lifecycle & Management](07-shipment-lifecycle-and-management.md) | Draft → Finalized, edit, repeat, delete, list, tracking |
| 08 | [Booking Experience](08-booking-experience.md) | Guided step-by-step form, validation timing, errors |
| 09 | [AI Assistant](09-ai-assistant.md) | Chat agent, rules assistant, consent, trust rules |
| 10 | [Open Issues & Gaps](10-open-issues-and-gaps.md) | Contradictions, defects, decisions needed |
| 11 | [Trust, Privacy & Data Protection](11-trust-privacy-and-data-protection.md) | Data isolation, price integrity, safe messaging |
| 12 | [Glossary](12-glossary.md) | Business terms |
| 13 | [Backend & API Reference](13-backend-and-api-reference.md) | Every endpoint (request, body, responses, errors) by domain, plus the database tables and when each is written |
| 14 | [Frontend & UI Reference](14-frontend-and-ui-reference.md) | Every page, section, field, button and dialog with Playwright locators, unlock conditions, UI messages and UI defects |
| 15 | [Accessibility](15-accessibility.md) | Accessibility requirement, first WCAG audit findings and the test plan |
| 16 | [Security Test Report](16-security-test.md) | Security findings by priority, evidence and fixes (2026-12-04) |

## Rules at a glance

| Rule | Trigger | Effect |
|---|---|---|
| Gulf street | Sender or receiver in the Gulf | Street address required |
| Gulf → Iraq | Gulf sender + Iraq receiver | **Blocked** |
| Customs description | Non-Gulf sender → Gulf receiver | Item description required (5–200 chars) |
| Mandatory signature | Receiver in Jordan or Egypt | Signature forced (+$5) |
| Heavy pickup | Weight > 17 kg | Home pickup unavailable → postal office |
| Iraq exception | Sender in Iraq | Home pickup always available |
| Weight caps | Shipment type | Domestic 50 / IntraGulf 30 / International 25 kg |
| Dimension caps | Any | Each side > 0 and ≤ 200 cm |
