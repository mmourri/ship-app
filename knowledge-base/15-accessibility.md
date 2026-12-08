# 15 — Accessibility: Requirement, First Audit and Test Plan

## Requirement
- Every control must be reachable by its role or accessible name. One that isn't is an **accessibility defect** (see [01](01-business-overview.md), [08](08-booking-experience.md)).
- The assistant story asks for: Enter sends and Shift+Enter adds a line; launcher "Open assistant"; panel is a `dialog`; transcript is a `log`.
- ⚠️ No standard or level is stated. **Proposed target: WCAG 2.2 level AA** (needs a business decision).

## First audit (2026-12-04)
Method: axe-core 4.14.1 on 15 page states, plus scripted keyboard and 320 px width checks in the Playwright browser, signed in as `ksa@qacart.com`. Evidence: `tmp/a11y-audit-20261204/shots/` (local, not in git).

### Defects
| ID | Sev | WCAG | Where | Finding |
|---|---|---|---|---|
| AX1 | 🔴 | 1.4.10 Reflow | Signed-in pages (seen on `/` and `/shipments`) | At 320 px the fixed-width sidebar stays open and leaves a thin strip for content. `/` also scrolls sideways (424 px) |
| AX2 | 🔴 | 2.4.3 Focus order | Delete dialog | No focus trap: Tab leaves the dialog into the page behind. After Escape, focus is lost to the page body |
| AX3 | 🟠 | 2.1.1, 2.4.3 | "Special Offer!" pop-up | Focus doesn't move into it, Tab goes behind it and Escape doesn't close it. The pop-up itself is intentional for training |
| AX4 | 🟠 | 1.4.3 Contrast (needs 4.5:1) | Several pages | Status tags 2.62–2.94; sender hint 3.22; error banner 3.38; active menu link 3.5; field errors 3.72 |
| AX5 | 🟠 | 2.4.3 | Chat drawer | Opening it from the keyboard drops focus to the page body. Escape doesn't close it |
| AX6 | 🟡 | 2.4.2 Page titled | Missing shipment (404) | The page has no title |
| AX7 | 🟡 | Best practice (menu pattern) | Row action menu | Declared as `menu`, but opening it leaves focus on the trigger and an arrow key closes it. Items are reachable with Tab |
| AX8 | 🟡 | Best practice | `/login`, `/register` | No `main` landmark; content sits outside landmarks |
| AX9 | 🟡 | Best practice | Signed-in pages | No "skip to content" link |

### What passed
- Page language is set (`en`).
- Tabbed controls on login, booking and list pages showed a focus style (outline or shadow); how visible it is still needs a manual look.
- Receiver field errors are linked to their fields and marked invalid; the Gulf → Iraq and login errors are announced as alerts.
- The disabled Home Pickup option has a linked explanation.
- Delete dialog: moves focus inside on open and closes with Escape.
- axe found no violations on the shipment detail or assistant pages (some contrast items still need a manual check).

### Not tested yet
Screen readers, 200% zoom and text spacing, Windows high contrast, Firefox and WebKit, touch devices, edit and repeat modes, assistant answers and loading states, server-side errors on registration, Arabic and right-to-left text.

## Test plan

| Step | What to do | Tool | Done when |
|---|---|---|---|
| 1. Agree the scope | Confirm WCAG 2.2 AA, supported browsers and screen readers, and the journeys: register, log in, book, list, detail, delete, assistant | — | Written and approved |
| 2. Automated scan | Run axe on every page **and state** (errors, locked cards, dialogs, empty list) | axe-core, axe DevTools, Lighthouse | No serious or critical violations |
| 3. Keyboard only | Complete each journey without a mouse. Check order, visible focus, no traps, dialogs trap and return focus, Escape | Browser | Every journey completes |
| 4. Screen reader | Check names, roles, headings, error and price announcements, table headers, dialog titles | NVDA + Firefox/Chrome, VoiceOver + Safari, Orca on Linux | A tester completes booking by ear |
| 5. Visual | Contrast (including focus rings and borders), 320 px reflow, 200% zoom, text spacing, meaning not carried by colour alone, targets of at least 24×24 px | DevTools, contrast checker | All AA criteria met |
| 6. Forms and timing | Required fields announced, errors explain the fix, autocomplete on personal fields, password paste allowed, session expiry | Manual | No blocked user |
| 7. Language | Arabic messages and country names carry the right language and direction | Manual, screen reader | Read correctly |
| 8. Report and fix | Log each defect with WCAG criterion, severity, steps and evidence. Fix in the order AX1, AX2, AX4, AX5, then the rest | Issue tracker | Defects triaged |
| 9. Prevent regression | Add `@axe-core/playwright` checks and keyboard tests for dialogs to CI | Playwright | Build fails on new serious violations |
| 10. Real users | Short sessions with people who use assistive technology | — | Findings logged |

Automated tools catch only part of the problems, so steps 3–5 are needed even when the scan is clean.
