# 11 — Trust, Privacy & Data Protection

These are business-level guarantees the platform makes to customers and to the platform owner (US-110 – US-120, US-157).

## T-1: Each customer's data is separate
- Every shipment belongs to exactly one customer.
- A customer can only **see, edit, finalize, delete or repeat their own** shipments.
- Asking for someone else's shipment behaves as if it **doesn't exist** ("Shipment not found"). This doesn't even confirm that the shipment exists.
- The same applies to the AI assistant: no wording of a question can reach another customer's data.

## T-2: Prices can't be changed by the customer
- Prices shown while booking are previews.
- At confirmation the system **always recalculates** the price from the shipment details and ignores any price sent from the customer's screen.
- The documentation also asks for **price mismatches to be logged** for audit.

## T-3: Credentials are protected
- Passwords are never stored in readable form and are **never shown or returned**.
- One account per email address.
- Login errors never say whether the email or the password was wrong.

## T-4: Sessions are limited
- Sessions last 30 days, then the customer must log in again.
- Every page except Login and Register requires a logged-in customer.
- Logging out ends the session on that device.
- Sessions are protected against use from other websites (cross-site requests).

## T-5: Error messages give little away
| Situation | Customer sees |
|---|---|
| Wrong password / unknown email | "Invalid email or password" |
| Someone else's shipment | "Not found" |
| Unexpected failure | A generic server error with no technical detail |

## T-6: All inputs are checked again when the shipment is finalized
Everything checked on screen (email, password, names, phone, postal code, weight, dimensions and all compliance rules) is checked again when the shipment is finalized. What the customer's screen allowed is never trusted on its own.

## T-7: The AI assistant can be trusted
- Its answers come from real data and real rules, never invented.
- It can't act on the customer's form without explicit consent ("Apply to form").
- It can never change the sender identity or details.
- If it doesn't know, it says so.

## Checklist

| Guarantee | Status per documentation | Observed |
|---|---|---|
| Customer data kept separate | ✓ | ✓ |
| Server-side price authority | ✓ | ✓ (mismatch logging exists as a capability; how it's used isn't defined) |
| Credentials protected | ✓ | ✓ |
| Unique accounts | ✓ | ✓ |
| Session expiry | ✓ | ✓ |
| Generic errors | ✓ | ✓ (some error responses include technical details; see the open issues) |
| Full checks at finalization | ✓ | Mostly; the gaps are listed in [10](10-open-issues-and-gaps.md) (A5, A6) |
| AI cannot cross accounts | ✓ | ✓ by design |
