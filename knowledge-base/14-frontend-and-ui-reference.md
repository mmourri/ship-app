# 14 — Frontend & UI Reference

A complete map of the ShipTest web UI: every URL, page, section, form field, button, dialog and table, with the Playwright locator for each, the conditions that unlock or disable elements, and the messages the UI shows.

Locators were checked against the running app (Playwright accessibility snapshots, 2026-12-02) unless marked *(from source)*. Where the UI and the user stories differ, the entry is marked ⚠️. Business rules and prices are covered in [05](05-compliance-and-route-rules.md) and [06](06-services-and-pricing.md); this document shows **where and how** they appear in the UI.

---

## Contents
- [0. Conventions](#0-conventions)
- [1. Sitemap](#1-sitemap)
- [2. Global layout](#2-global-layout)
- [3. Log In](#3-log-in-login)
- [4. Sign Up](#4-sign-up-register)
- [5. Shipment form](#5-shipment-form)
- [6. My Shipments](#6-my-shipments-shipments)
- [7. Shipment detail](#7-shipment-detail-shipmentsid)
- [8. Shipping Rules Assistant](#8-shipping-rules-assistant-assistant)
- [9. Chat drawer](#9-chat-drawer-shipping-assistant)
- [10. Rule triggers in the UI](#10-rule-triggers-in-the-ui)
- [11. Automation gotchas](#11-automation-gotchas)
- [12. UI gaps & defects](#12-ui-gaps--defects)

---

## 0. Conventions

| Item | Value |
|---|---|
| Base URL (dev) | `http://localhost:3000` (`npm run dev`) |
| Locator style | Playwright. `#id` means `page.locator('#id')` |
| Auth | Every page except `/login` and `/register` needs a session; without one it redirects (303) to `/login` |
| Sender | Always the logged-in account. **It can't be edited in the UI**; to test a route from country X, log in as a user from X |
| Source of truth | `src/routes/**` and `src/lib/components/**` |

### Test accounts (seeded, password `Test@1234`)

| Email | Name | Country (= sender) | Gulf |
|---|---|---|---|
| `ksa@qacart.com` | Khalid Al-Otaibi | Saudi Arabia | ✓ |
| `uae@qacart.com` | – | United Arab Emirates | ✓ |
| `kwt@qacart.com` | – | Kuwait | ✓ |
| `jor@qacart.com` | Ahmad Khalil | Jordan | – (owns draft #4) |
| `egy@qacart.com` | Omar Hassan | Egypt | – |

---

## 1. Sitemap

| URL | Page | Auth |
|---|---|---|
| `/login` | Log In | Public; signed-in users go to `/` |
| `/register` | Sign Up | Public; signed-in users go to `/` |
| `/` | Create a New Shipment | Required |
| `/?edit={id}` | Edit Shipment (drafts only) | Required |
| `/?repeat={id}` | Repeat Shipment (copy into a new shipment) | Required |
| `/shipments` | My Shipments: stats, filters, table | Required |
| `/shipments?status=draft\|finalized&type=Domestic\|IntraGulf\|International` | Filtered list (filters live in the URL) | Required |
| `/shipments?success=true` | List with the "Shipment saved successfully!" banner | Required |
| `/shipments/{id}` | Shipment detail; 404 "Shipment not found" if missing or owned by someone else | Required |
| `/assistant` | Shipping Rules Assistant. ⚠️ **Not linked in the navigation** | Required |

---

## 2. Global layout

`src/routes/+layout.svelte`. Shown only when logged in; login and register have no sidebar.

| Element | Locator | Notes |
|---|---|---|
| Sidebar | `getByRole('complementary')` | Left column |
| Brand link | `getByRole('link', { name: 'QAcart — ShipTest home' })` | → `/` |
| User card | text | Full name + email |
| Main nav | `getByRole('navigation', { name: 'Main' })` | |
| Create Shipment | `getByRole('link', { name: 'Create Shipment' })` | → `/`; `aria-current="page"` when active |
| My Shipments | `getByRole('link', { name: 'My Shipments' })` | → `/shipments` |
| Log Out | `getByRole('button', { name: 'Log Out' })` | → `/login`; shows "Loading..." while busy |
| Main content | `getByRole('main')` | |
| Assistant toggle | `getByRole('button', { name: 'Open assistant' })` | Only on `/` (incl. edit/repeat) |

---

## 3. Log In (`/login`)

Title `Log In - My Shipments`, H1 "Log In".

| Element | Locator | Notes |
|---|---|---|
| Email | `getByLabel('Email')` / `#email` | type=email, HTML `required`; matched case-insensitively |
| Password | `getByLabel('Password')` / `#password` | |
| Submit | `getByRole('button', { name: 'Log In' })` | "Loading..." while submitting |
| Error | `getByRole('alert')` | "Invalid email or password"; "This field is required" if HTML validation is bypassed |
| Sign-up link | `getByRole('link', { name: 'Sign up here' })` | → `/register` |

Success → `/`.

---

## 4. Sign Up (`/register`)

Title `Sign Up - My Shipments`, H1 "Create a New Account". Two fieldsets.

| Group | Field | Locator |
|---|---|---|
| Account Information | Email | `#email` |
| | Password | `#password` / `getByLabel('Password', { exact: true })` ⚠️ without `exact` it also matches Confirm Password |
| | Confirm Password | `#confirmPassword` |
| Personal Information ("used as your default sender details") | Full Name | `#fullName` |
| | Phone Number | `#phone` |
| | Country | `#country` ("Select a country" + the 10 countries) |
| | City | `#city` |
| | Postal Code | `#postalCode` |
| | Street | `#street` (required for **every** country here) |

Submit `getByRole('button', { name: 'Sign Up' })`; link `Log in here` → `/login`. Success logs the user in and goes to `/`.

Errors (`getByRole('alert')`, one at a time):

| Message | When |
|---|---|
| Passwords do not match | Checked in the browser before the API call |
| All fields are required | Any field empty |
| Invalid email format | Bad email |
| Password must be at least 6 characters | Password < 6 |
| Name must be at least 2 characters | Name < 2 |
| Phone number must be between 10-15 digits | ⚠️ counts **characters** here, not digits |
| City is required | City too short |
| Postal code must be between 3-10 characters | Postal < 3 |
| Street address is required | Street < 5 |
| Email is already registered | HTTP 409 |

---

## 5. Shipment form

URLs: `/`, `/?edit={id}`, `/?repeat={id}`.

`src/routes/+page.svelte`, `src/lib/components/ShipmentForm.svelte`, state in `src/lib/state/shipment-form.svelte.ts`.

| Mode | URL | H1 | Eyebrow | Subtitle |
|---|---|---|---|---|
| Create | `/` | Create a New Shipment | New shipment | Fill in the shipment details below |
| Edit | `/?edit=4` | Edit Shipment | Editing | Update the shipment details below |
| Repeat | `/?repeat=8` | Repeat Shipment | Repeating | Review and edit the shipment details below |

Layout: left column — Sender, Receiver, Package; right column — Service Selection, Additional Options, Rate; bottom right — **Save as Draft** and **Finalize Shipment**.

### 5.1 Unlock chain

```
Sender (always complete, from the account)
  └─► Receiver        enabled as soon as sender rules load
        └─► Package   every REQUIRED receiver field non-empty AND no Gulf→Iraq violation
              └─► Service + Options + Rate   weight, length, width, height > 0
                                             (+ Item Description when shown)
```

- "Complete" means **non-empty** only; min/max rules aren't checked. Invalid values (name "A", phone "12345") still unlock the next card. Validation blocks only at Finalize.
- If an earlier card becomes incomplete, every later card locks again. Locked cards keep their old values, disabled.
- Locked cards show "Complete the previous section to unlock this card".
- Every unlock is an async rules call (`/api/rules/{sender|receiver|package|service|additional-options}`), and pricing calls `/api/rates`.

### 5.2 Section locators

| Section | Locator |
|---|---|
| Sender | `getByRole('region', { name: 'Sender Information' })` — read-only "{fullName} - {country}" |
| Receiver | `getByRole('group', { name: 'Receiver Information' })` |
| Package | locked `group 'Package Details'`; unlocked `getByRole('group', { name: /^Package Information/ })` ⚠️ name includes the type tag |
| Service | `getByRole('group', { name: 'Service Selection' })` |
| Options | `getByRole('group', { name: 'Additional Options' })` |
| Pickup | `getByRole('group', { name: 'Pickup Method' })` (inside Options) |
| Rate | `getByRole('region', { name: 'Rate' })`; total `getByRole('status', { name: 'Total Price' })` |
| Save as Draft | `getByRole('button', { name: 'Save as Draft' })` ("Saving...") |
| Finalize | `getByRole('button', { name: 'Finalize Shipment' })` ("Finalizing..."); it's the submit button, so Enter in a field finalizes |
| Error banner | `getByRole('alert')` at the top: e.g. "Please correct the errors in the form", "Shipment not found" (bad `?edit`/`?repeat` id) |

### 5.3 Receiver fields

| Field | ID | Label | Required | Rule → message |
|---|---|---|---|---|
| Full Name | `#receiverName` | Full Name (required) | ✓ | min 2 → "Minimum 2 characters" |
| Phone Number | `#receiverPhone` | Phone Number (required) | ✓ | 10–15 **digits** (non-digits stripped) → "Phone number must be at least 10 digits" / "…cannot exceed 15 digits" |
| Country | `#receiverCountry` | Country (required) | ✓ | Empty → "Please select a country"; Gulf sender + Iraq → "Shipping from Gulf countries to Iraq is not currently available" (blocks the unlock) |
| City | `#receiverCity` | City (required) | ✓ | min 2 |
| Street Address | `#receiverStreet` | "Street Address (required)" if receiver is Gulf, else "Street Address" | Gulf only | min 5 → "Minimum 5 characters"; empty + required → "Street address is required" |
| Postal Code | `#receiverPostalCode` | Postal Code (required) | ✓ | 3–10 chars |

Countries (value = label): Saudi Arabia, United Arab Emirates, Kuwait, Bahrain, Qatar, Oman, Egypt, Jordan, Lebanon, Iraq.

### 5.4 Package fields

| Field | ID | Label | Rule → message |
|---|---|---|---|
| Weight (kg) | `#weight` | Weight (kg) (required) (Max: 50\|30\|25) | min 0.1; > type max → "Value cannot exceed {max}" |
| Length / Width / Height (cm) | `#length` `#width` `#height` | … (Max: 200) | 1–200 |
| Item Description | `#itemDescription` | Item Description (required) | **Shown only for non-Gulf sender → Gulf receiver**; 5–200 chars |

The type tag (Domestic / IntraGulf / International) is set when the receiver is complete. Non-numeric input → "Please enter a valid number".

### 5.5 Service Selection

Native radios `name="serviceType"`, value = service id. The accessible name is the whole card text (e.g. "Domestic Standard 3 days … Base: $15 + $0.5/kg"), so locate with a regex: `getByRole('radio', { name: /Gulf Standard/ })` or `input[name=serviceType][value=gulf_standard]`.

- Only services whose max weight ≥ the package weight are listed; a selected service that drops out gets deselected.
- None left → status "No service can carry this package. Reduce the weight to see options."
- Finalizing with none selected → "Please select a service".

### 5.6 Additional Options & pickup

| Control | ID / locator | Default | Rule |
|---|---|---|---|
| Signature Required | `#signatureRequired` | off | **Forced on + disabled for receiver Jordan or Egypt**, hint "Required for this destination" |
| Contains Liquid | `#containsLiquid` | off | +$10 |
| Insurance | `getByRole('checkbox', { name: 'Insurance ($15.00)' })` | off | +$15 |
| Professional Packaging | `getByRole('checkbox', { name: 'Professional Packaging ($8.00)' })` | off | +$8 |
| Home Pickup | `#pickup-home` | **checked** | **Disabled when weight > 17 kg unless sender is Iraq**; hint "Unavailable for this package"; selection moves to postal office |
| Drop Off at Postal Office | `#pickup-postal_office` | – | Always allowed |

### 5.7 Rate

- Total Price shows "-" until a service is picked, then `$X.XX`. It's `aria-live`; wait on its text.
- Breakdown: "Base Shipping Cost" (⚠️ **includes the pickup fee**), then only non-zero extras: Signature Required, Insurance, Professional Packaging, Liquid Handling.
- Hint "Select a service to see pricing" once unlocked without a service.

### 5.8 Submit behaviour

| Action | Client validation | Request | Success |
|---|---|---|---|
| Save as Draft (create/repeat) | none | POST `/api/shipments/draft` | → `/shipments?success=true` |
| Finalize (create/repeat) | required fields, Iraq rule, weight, service | POST `/api/shipments/finalize` (full server validation, server price) | → `/shipments?success=true`, TR number assigned |
| Save / Finalize in edit mode | Finalize only | PUT `/api/shipments/{id}` | → `/shipments?success=true` ⚠️ stays a **draft** |

**Edit vs Repeat:** Edit loads a draft and updates it in place. Repeat loads any shipment (draft or finalized) and saves it as a **new** shipment; the sender comes from the copied shipment.

### 5.9 Validation timing

- On **blur** per field: error as `getByRole('alert')` under the field, input gets `aria-invalid="true"`. Error element id: `{fieldId}-error`.
- Typing in a field clears its error.
- A server rule violation (Iraq) stays until the country changes.
- Server finalize errors appear under the matching field, e.g. "Street address is required for Gulf countries", "Weight cannot exceed {max} kg for {Type} shipments", "Home pickup is not available for packages over 17 kg…", "Signature is required when shipping to {Jordan|Egypt}".

---

## 6. My Shipments (`/shipments`)

Eyebrow "Dashboard", H1 "My Shipments", subtitle "View and manage all your shipments".

| Element | Locator | Notes |
|---|---|---|
| Create | `getByRole('link', { name: '+ Create Shipment' })` | → `/` |
| Success banner | `getByRole('status')` "Shipment saved successfully!" | Only with `?success=true` |
| Error banner | `getByRole('alert')` | e.g. "Failed to delete shipment" |
| Stats | `getByRole('term')` / `definition` | Total Shipments, Draft, Finalized — of the **filtered** list |
| Status filter | `#status-filter` | All Statuses / Draft / Finalized → `?status=` |
| Type filter | `#type-filter` | All Types / Domestic / Intra-Gulf (value IntraGulf) / International → `?type=` |
| Table | `getByRole('table', { name: 'Your shipments' })` | Newest first, max 100 rows. ⚠️ No sorting or pagination |
| Empty state | heading "No shipments found" + "Create your first shipment!" | |

**Columns:** Actions | Tracking Number (row header: `TR` + 9 digits, "-" for drafts) | Sender | Receiver | Destination ("{city}, {country}") | Type (Domestic / Intra-Gulf / International) | Status (Draft / Finalized).

**Row actions:** trigger `Actions for TR778474786` (finalized) or `Actions for draft shipment 4` (draft); opens `getByRole('menu')`. The menu is fixed-position and closes on outside click, Escape, scroll or resize.

| Item | Draft | Finalized | Effect |
|---|---|---|---|
| View | ✓ | ✓ | → `/shipments/{id}` |
| Edit | ✓ | – | → `/?edit={id}` |
| Finalize Shipment | ✓ | – | Finalizes; failure → "This draft cannot be finalized because it contains data errors" |
| Repeat | – | ✓ | → `/?repeat={id}` |
| Delete | ✓ | ✓ | Opens the delete dialog |

**Delete dialog:** `getByRole('alertdialog', { name: 'Delete Shipment' })`, text "Shipment #{id} … This action cannot be undone.", buttons Cancel / Delete. ⚠️ **Delete has focus on open**, so Enter deletes. Escape cancels.

**Promo modal (random, intentional):** `getByRole('dialog', { name: 'Special Offer!' })`, "Get 20% off express shipping this week only!", button Close. Appears on about 50% of visits, 1.5 s after load, and blocks clicks.

---

## 7. Shipment detail (`/shipments/{id}`)

Scoped to the user: a missing id or someone else's shipment shows a 404 page "Shipment not found".

| Element | Draft | Finalized |
|---|---|---|
| H1 / title | "Draft Shipment #4" | "TR778474786" |
| Subtitle | "Created on M/D/YYYY" | same |
| Status chip | Draft | Finalized |
| Edit link | → `/?edit={id}` | – |
| Finalize button | ✓ | – |
| Repeat link | – | → `/?repeat={id}` |
| Delete button | ⚠️ **deletes immediately, no confirmation** | same |
| Back | `← Back to Shipments` | same |

Regions (`getByRole('region', { name })`, each a `<dl>`):

| Region | Terms |
|---|---|
| Sender Information | Name, Phone, Address ("{street}, {city}, {country} {postal}") |
| Receiver Information | Name, Phone, Address |
| Package Details | Shipment Type, Weight ("26 kg"), Dimensions (L × W × H), Item Description (if set) |
| Service & Options | Service Type (⚠️ raw id, e.g. `gulf_standard`), Pickup Method, Additional Options |
| Cost Details | Base Shipping Cost, non-zero extras, **Total Cost** (⚠️ no liquid line) |

---

## 8. Shipping Rules Assistant (`/assistant`)

Documentation Q&A over the stories (RAG) with citations. Reachable only by URL. Each question is an LLM call.

| Element | Locator |
|---|---|
| Question | `#question` / `getByRole('textbox', { name: 'Your question' })` |
| Ask | `getByRole('button', { name: 'Ask' })` — disabled while empty or loading; Enter submits |
| Example chips | e.g. "Can I ship from Saudi Arabia to Iraq?", "When is a signature mandatory?" — clicking asks at once |
| Loading | `getByRole('status')` "Thinking..." |
| Answer | `getByRole('region', { name: 'Answer' })` |
| Sources | heading "Sources" + numbered list |
| Error | `getByRole('alert')` (e.g. missing API key) |

---

## 9. Chat drawer: Shipping Assistant

Only on `/` (create, edit, repeat). Each message is an LLM call (`/api/agent/chat`).

| Element | Locator |
|---|---|
| Open / Close | `getByRole('button', { name: 'Open assistant' })` / `'Close assistant'` |
| Panel | `getByRole('dialog', { name: 'Shipping Assistant' })` |
| Transcript | `getByRole('log', { name: 'Conversation' })` |
| Message box | `#agent-message` — Enter sends, Shift+Enter newline |
| Send | `getByRole('button', { name: 'Send' })` |
| Tools used | `getByRole('list', { name: 'Tools used' })` |
| Proposal | "Suggested values" + `getByRole('button', { name: 'Apply to form' })` → status "Applied to the form" |

The agent reads the current form with every message but **writes to the form only when the user clicks Apply to form**. It can set receiver fields, dimensions, weight, item description and pickup method — never the sender.

---

## 10. Rule triggers in the UI

How to reproduce each business rule ([05](05-compliance-and-route-rules.md), [06](06-services-and-pricing.md)) in the browser:

| To see… | Log in as | Receiver country | Weight | UI effect |
|---|---|---|---|---|
| Gulf → Iraq block | ksa / uae / kwt | Iraq | any | Alert under Country; later cards locked |
| Item Description field | jor / egy | any Gulf | any | `#itemDescription` appears, required |
| Street required | any | any Gulf | any | Label gains "(required)" |
| Forced signature | any | Jordan / Egypt | any | Checkbox checked + disabled |
| Home pickup disabled | ksa | any allowed | > 17 | Radio disabled, postal selected |
| Iraq pickup exception | a new Iraq user | Iraq | > 17 | Home pickup stays enabled |
| No services | ksa | Egypt | > 25 | "No service can carry this package…" |
| Gulf Express hidden | ksa | UAE | > 20 and ≤ 30 | Only Gulf Standard listed |

**Worked UI example** (verified): ksa → UAE, 5 kg, 30×20×15, Gulf Standard, Postal Office, Insurance → 25 + 7.50 + 3.00 postal fee = $35.50 base + $15 = **$50.50**.

---

## 11. Automation gotchas

| # | Behaviour | Workaround |
|---|---|---|
| G1 | Cards unlock asynchronously | Wait for `expect(locator).toBeEnabled()`; don't sleep |
| G2 | Price recalculates asynchronously | Wait on `getByRole('status', { name: 'Total Price' })` text |
| G3 | Package group name changes when unlocked | Use `#weight` or `/^Package Information/` |
| G4 | Street and Weight labels change at runtime | Use `#receiverStreet`, `#weight` |
| G5 | Service radio names are the whole card text | Regex on the service name |
| G6 | `getByLabel('Password')` on `/register` matches two fields | `{ exact: true }` or `#password` |
| G7 | Random "Special Offer!" dialog on `/shipments` | `page.addLocatorHandler(dialog, d => d.getByRole('button', { name: 'Close' }).click())` |
| G8 | Delete dialog focuses Delete | Click Cancel explicitly; never press Enter blindly |
| G9 | Login/register redirect when already logged in | Log out or use a fresh context |
| G10 | Row action menu closes on scroll/resize | Open it right before clicking an item |
| G11 | Select receiver country before street | Country decides whether street is required |

---

## 12. UI gaps & defects

Also see [10 — Open Issues & Gaps](10-open-issues-and-gaps.md).

| # | Gap / defect | Status |
|---|---|---|
| U1 | ⚠️ Stories (US-074, US-075) promise sort and pagination on the list; neither exists | Verified |
| U2 | ⚠️ Detail page Delete has no confirmation (US-080 requires one) | From source |
| U3 | ⚠️ Finalize in edit mode (`?edit`) sends a PUT; the shipment stays a draft | From source |
| U4 | Stale price, type tag and forced signature after switching receiver to Iraq | Verified |
| U5 | Cards unlock with invalid data; errors appear only at Finalize | Verified |
| U6 | Pickup fee is hidden inside "Base Shipping Cost", so the total exceeds the advertised "Base + per kg" | Verified |
| U7 | Signature and Liquid labels show no price, unlike Insurance and Packaging | Verified |
| U8 | Detail page shows the raw service id (`gulf_standard`) | Verified |
| U9 | Detail page Cost Details has no liquid line, so items don't sum to Total Cost | From source |
| U10 | Register counts phone characters; shipment form counts digits | From source |
| U11 | `/assistant` isn't linked anywhere in the navigation | Verified |
| U12 | Weight over the type max locks nothing; only the service card reports it and `/api/rates` returns 400 | Verified |
