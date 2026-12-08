# 07 — Shipment Lifecycle & Management

## States

```
                 Save draft                 Finalize
 [Booking form] ───────────▶  DRAFT  ─────────────────▶  FINALIZED
                               │ ▲                           │
                          Edit │ │ Save                      ├── Repeat ──▶ [Booking form, pre-filled] → new shipment
                               └─┘                           │
                               │                             │
                         Delete (permanent)          Delete = "Cancel" (permanent)
```

| State | Meaning | Can edit | Can finalize | Can delete | Can repeat |
|---|---|---|---|---|---|
| **Draft** | Work in progress, not committed | ✅ | ✅ | ✅ | — |
| **Finalized** | Confirmed order | ❌ (cannot be changed) | ❌ (already done) | ✅ (counts as a cancellation) | ✅ |

A booking can also be finalized straight from the form without saving a draft first.

## Save as draft (US-077)
- Incomplete data is allowed. Only basic checks run (numbers must be numbers and must not be negative).
- Keeps the price as it was when saved.
- Message: "Draft saved successfully".
- ⚠️ The stories say drafts have **no tracking number**. The system actually gives one when the draft is first saved, and the list shows "Draft" instead.

## Finalize (US-078, US-082)
- **Every business rule** is checked (see [04](04-shipment-data-capture.md), [05](05-compliance-and-route-rules.md), [06](06-services-and-pricing.md)).
- The **price is recalculated** by the system.
- The status becomes Finalized. A tracking number is shown.
- If any rule fails, all errors are returned: "This draft cannot be finalized because it contains data errors".
- Finalizing an already-finalized shipment is rejected: "Shipment is already finalized".
- Can be done from the shipment list (row menu → Finalize) or from the detail page.
- ⚠️ The stories say an **estimated delivery date** is calculated at finalization. The system never sets it.

## Edit (US-079)
- **Drafts only.** For a finalized shipment: "Only drafts can be edited".
- Everything can be edited **except the sender**.
- After editing, the customer can save it again as a draft or finalize it.

## Repeat (US-081)
- Available on finalized shipments (list and detail page).
- Opens the booking form pre-filled with the old shipment's data. Saving creates a **new, independent** shipment.
- Prices are recalculated.

## Delete / cancel (US-080)
- Always needs confirmation: "Are you sure you want to delete this shipment? This action cannot be undone."
- Draft: "Shipment deleted successfully".
- Finalized: "Shipment cancelled successfully".
- ⚠️ In both cases the shipment is **removed permanently**. There is no "Cancelled" state, no audit trail and no refund process.

## Tracking number (US-083)
- Format: `TR` + 9 digits (11 characters), for example `TR123456789`.
- Must be unique. ⚠️ It is generated at random with no retry if a duplicate comes up.

## Shipment list (US-070 – US-075)
- Shows **only the customer's own** shipments.
- Default: newest first, **10 per page**, with Previous/Next and "Page X of Y".
- Empty state: "No shipments found".
- **Summary cards:** Total · Drafts · Finalized.
- **Columns:** Status badge · Tracking number (or "Draft") · From country · To country · Total cost · Created date · Actions menu.

| Control | Options |
|---|---|
| Filter: status | All · Draft · Finalized |
| Filter: type | All · Domestic · IntraGulf · International |
| Sort | Date · Cost · Status, ascending or descending (clicking again reverses) |

Changing a filter goes back to page 1. The two filters can be combined.

## Shipment detail (US-076)
Sections: **Header** (status, tracking number, created date) · **Sender** · **Receiver** · **Package** (weight, L×W×H, description) · **Service** (type, service, pickup method, estimated delivery) · **Options** (Yes/No ×4) · **Cost breakdown** (base, signature, liquid, insurance, packaging, total).

Available actions depend on the state (see the table above).

## Not in the lifecycle (gaps)
The data model includes a default "Pending" status and an "actual delivery date". That suggests a future life after finalization (in transit → delivered), but there is no business process for it yet. See [10](10-open-issues-and-gaps.md).
