# 16 — Security Test Report

Date: 2026-12-04. Branch: `main` (447c72c).

> The GitHub repository is **public**. This report describes working weaknesses, so do not commit it unless you intend to publish them. If some are deliberate training bugs, mark them as accepted.

## Scope and method

- Source review of the server, API routes, AI assistant, configuration and git history.
- Dynamic tests against a production build (`node build`) in an isolated copy with a re-seeded copy of the database. Your database was not modified.
- Browser tests (Playwright) for chat rendering, cookie flags and framing.
- `npm audit`.

**Not tested:** live model behaviour (prompt injection, tool misuse, RAG answers), because `OPENROUTER_API_KEY` is empty. The chat rendering test used a mocked model reply. No load testing, no TLS or hosting review.

## Findings by priority

| ID | Priority | Finding | Verified |
|----|----------|---------|----------|
| S-01 | P1 Critical | `npm start` can run with a public signing key, allowing login as any user | Yes |
| S-02 | P1 Critical | Shipments can be finalized for $0 or at a cheaper service's price | Yes |
| S-03 | P2 High | Route rules and sender protection can be bypassed through the API | Yes |
| S-04 | P2 High | No rate limit on login or registration; weak passwords accepted | Yes |
| S-05 | P2 High | Session cookie has no `Secure` flag under `npm start` | Yes |
| S-06 | P3 Medium | Draft endpoints store any data and any price | Yes |
| S-07 | P3 Medium | API errors return internal Prisma details | Yes |
| S-08 | P3 Medium | Chat renders external images, forms and full-screen overlays | Yes (mocked reply) |
| S-09 | P3 Medium | No CSP or anti-framing headers | Yes |
| S-10 | P3 Medium | Logout does not revoke the token (30-day lifetime) | Yes |
| S-11 | P3 Medium | AI endpoints have no usage limits; draft creation consent is prompt-only | Code review |
| S-12 | P4 Low | Account enumeration | Yes |
| S-13 | P4 Low | Missing input limits and query validation | Yes |
| S-14 | P4 Low | Vulnerable dependencies | `npm audit` |
| S-15 | P4 Low | Old `.env` and database files remain in public git history | Yes |
| S-16 | Info | Public health endpoint shows AI configuration | Yes |

## Details

### S-01 Public signing key (Critical)
- `src/lib/server/auth.ts` (`jwtSecret`) falls back to `fallback-secret-change-in-production`. `.env.example` ships `change-me-to-a-long-random-string`, and the README says to copy it without saying to change it.
- `node build` does not load `.env` into the app's settings. With `JWT_SECRET` not exported, a token signed with the fallback string returned another user's account from `/api/auth/me`.
- With the placeholder configured as the secret, a forged token was also accepted.
- User IDs are sequential, so every account is reachable.
- **Fix:** refuse to start when `JWT_SECRET` is missing, short or equal to the placeholder; remove the fallback; start with `node --env-file=.env build`; add a "generate a secret" step to the README.
- Your current local `JWT_SECRET` is 64 characters and not the placeholder, so `npm run dev` on this machine is not affected.

### S-02 Price manipulation (Critical)
Request: `POST /api/shipments/finalize`, Jordan to UAE, 10 kg. Correct price: $92.

| Change | Result |
|--------|--------|
| `service.pickupMethod: "free"` | Finalized, **$0** |
| `pickupMethod: "x"`, 24 kg | Finalized, **$0**, 17 kg home-pickup rule skipped |
| `service.type: "domestic_standard"` | Finalized, **$32** |
| `service.shipmentType: "Domestic"` | Stored as Domestic on an international route |

- Causes: `pickupMethod` is not checked against an allowed list, so the fee is `undefined`, the total is `NaN`, and `rates.total || 0` stores 0. `findService` (`rate-calculator.ts`) searches all shipment types. `shipment-payload.ts` trusts the client's `shipmentType`.
- Client-sent prices are correctly ignored on finalize.
- **Fix:** allow only `home` and `postal_office`; require the service to belong to the server-derived shipment type; always derive `shipmentType` on the server; reject a total that is not a number.

### S-03 Rule and sender bypass (High)
- Kuwait to Iraq is blocked, but `"iraq"` and `"Iraq "` are finalized.
- An unknown country (`Narnia`) is accepted.
- Sender name and country can differ from the account, although the UI locks sender fields. Sender country changes the pickup fee and which rules apply.
- A name of digits and symbols, a 50-character postal code and a phone with letters are accepted, contrary to US-116.
- **Fix:** match countries exactly against `countries.json`; take sender fields from the signed-in account; enforce US-116 formats on the server.

### S-04 Brute force and passwords (High)
- 200 wrong logins in 2.5 s, all 401, then the correct password still worked. No lockout or delay.
- 50 parallel registrations all succeeded.
- `123456` is accepted. Characters after byte 72 of a password are ignored (bcrypt).
- **Fix:** rate limit per IP and per account; raise the minimum length to 8 or more and block common passwords; cap at 72 bytes.

### S-05 Cookie `Secure` flag (High)
- `setAuthCookie` sets `secure` only when `NODE_ENV === 'production'`. `npm start` does not set it. Observed: `HttpOnly; SameSite=Lax`, no `Secure`.
- On an HTTPS deployment the cookie could still be sent over plain HTTP. Contradicts US-112.
- **Fix:** remove the override (SvelteKit defaults to secure except on localhost).

### S-06 Draft endpoints (Medium)
- `POST /api/shipments` stored weight 99999, service `nonsense` and total **-500**, with no validation.
- `POST /api/shipments/draft` and `PUT /api/shipments/{id}` store client prices (0.01, -99).
- Finalize rejects or recalculates these, so the impact is bad data and misleading totals in the list.
- **Fix:** compute draft prices on the server; remove `POST /api/shipments` if the UI does not need it.

### S-07 Error leakage (Medium)
- `POST /api/shipments` with `{}` returns about 1 KB of Prisma call text, including field names and the user ID. `finalize` does the same for a wrongly typed field. AI endpoints return the raw provider error (code review).
- A non-string `email`, an array `password` and `page=-1` return 500.
- **Fix:** return generic messages, log details on the server, validate bodies with `zod`.

### S-08 Chat rendering (Medium)
No script ran: `<script>`, `onerror` and `javascript:` links were stripped. With a mocked model reply, however:
- an external image was requested automatically, with data in its URL;
- a `<form>` with a password field posting to an external site survived;
- an inline-styled `div` covered the whole page.

If a prompt injection steers the model, this allows data leakage and phishing. Evidence: `tmp/security-chat-injection.png`.
- **Fix:** in `Markdown.svelte`, restrict DOMPurify to a text-formatting allow list (no `img`, `form`, `input`, `button` or `style` attribute).

### S-09 Headers (Medium)
- No `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` or HSTS. The login page loaded inside a cross-origin iframe.
- **Fix:** set `kit.csp` and add headers in `hooks.server.ts`.

### S-10 Session revocation (Medium)
- A token still returned 200 from `/api/auth/me` after logout.
- **Fix:** shorter lifetime plus a per-user token version checked on each request.

### S-11 AI assistant (Medium, code review only)
- No rate limit on `/api/agent/chat`, `/api/assistant/ask` or `/api/assistant/search`. Any registered user can spend the API key.
- The 4000-character cap covers `message` only; `history` content and `formContext` are limited only by the request body size.
- Client-supplied `history` can contain forged assistant turns.
- `create_draft_shipment` relies on the model setting `confirm: true`; the server does not verify that the user agreed. It also accepts any sender details.
- Good: tools are bound to the signed-in user's ID, and shipment lookups are scoped to it.

### S-12 Enumeration (Low)
- Registration answers `409 Email is already registered` (required by US-115).
- Login takes about 51 ms for a known email and 3 ms for an unknown one.
- **Fix:** compare against a dummy hash when the user is not found.

### S-13 Limits and validation (Low)
- A 200,000-character receiver name and a 100,000-character full name are stored.
- `limit=100000000` and `limit=-5` are accepted.
- Ten parallel finalize requests on one draft gave two successes.

### S-14 Dependencies (Low)
- 18 advisories: 1 critical, 11 high, 5 moderate, 1 low. The critical one (`cross-spawn`) is a transitive package and its advisory is Windows-specific.
- Production tree: 3 high (`devalue`, `dompurify`, `zod`). The `dompurify` advisory summaries concern `IN_PLACE` mode, which this app does not use (only the first entries were checked). Exploitability of the others was not tested.
- **Fix:** `npm audit fix`, then retest.

### S-15 Git history (Low)
- `.env` is in history with placeholder-looking values; your current `JWT_SECRET` differs from the old one.
- `prisma/dev.db-wal` is in history; the email addresses found use the seed domain, and it contains at least one password-hash string.
- A pattern search of history showed no real API key.

## What passed

| Control | Result |
|---------|--------|
| Authentication on shipment, AI and page routes | Unauthenticated calls got 401 or a redirect |
| Access to another user's shipment (read, edit, delete, finalize, page) | All 404 |
| `userId`, `status` or `trackingNumber` injected in the body | Ignored |
| Tampered tokens (`alg: none`, wrong key, expired) | 401 |
| SQL injection in the status filter | No effect |
| Stored XSS in shipment fields | Payload not present unescaped in pages |
| Cross-origin form posts | 403; cross-origin JSON from a browser would fail preflight (no CORS headers) |
| Passwords | bcrypt; hash not returned |
| Editing a finalized shipment | Rejected |
| Cookie | `HttpOnly`, `SameSite=Lax` |

## Differences from the stories

- US-113 expects 401 for editing or deleting another user's shipment; the app returns 404, which is the safer choice.
- US-117 asks for rate mismatches to be logged; this is not implemented.
- The checklist in `stories/10-security-stories.md` marks server-side pricing and validation as done; S-02 and S-03 contradict that.

## Suggested fix order

1. S-01, S-02
2. S-03, S-05, S-07
3. S-04, S-08, S-09, S-11
4. The rest
