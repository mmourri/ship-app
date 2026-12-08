# 12 — Glossary

| Term | Meaning |
|---|---|
| **Gulf country** | Saudi Arabia, UAE, Kuwait, Bahrain, Qatar, Oman. Triggers the street, route, customs and classification rules |
| **Non-Gulf country** | Egypt, Jordan, Lebanon, Iraq |
| **Shipment type** | Automatic classification: Domestic, IntraGulf or International. Sets the weight cap and the service list |
| **Domestic** | Sender and receiver in the same country. Max 50 kg |
| **IntraGulf** | Between two different Gulf countries. Max 30 kg |
| **International** | Every other route. Max 25 kg |
| **Service** | A delivery product with a base price, per-kg rate, delivery days and max weight (for example Gulf Express) |
| **Base price** | Fixed part of the service price |
| **Per-kg rate** | Price added per kilogram of package weight |
| **Pickup method** | **Home pickup** (courier collects) or **Postal office** drop-off. The fee depends on the sender country |
| **Additional options** | Signature ($5), Contains liquid ($10), Insurance ($15), Professional packaging ($8) |
| **Mandatory signature** | Forced signature for receivers in Jordan and Egypt |
| **Heavy package** | Over 17 kg. Home pickup not allowed, except for senders in Iraq |
| **Iraq exception** | Senders in Iraq can always use home pickup |
| **Blocked route** | Gulf sender → Iraq receiver. Can't be booked |
| **Item description** | Contents description (5–200 chars), required for non-Gulf → Gulf shipments, for customs |
| **Rate card** | The itemised price panel shown before saving or finalizing |
| **Preview price** | Price shown while booking. Not binding |
| **Server recalculation** | The binding price the system works out at finalization |
| **Draft** | A saved, unconfirmed shipment. Can be edited, has only basic checks, its price can be out of date |
| **Finalize** | Confirm a shipment: all rules checked, price recalculated, and it can no longer be changed |
| **Finalized** | A confirmed shipment. Can be repeated or cancelled, not edited |
| **Repeat** | Start a new booking pre-filled from a past finalized shipment |
| **Cancel / Delete** | Permanently remove a shipment (called "cancel" for finalized ones) |
| **Tracking number** | `TR` + 9 digits, for example `TR123456789` |
| **Progressive form** | Booking form whose sections open one after another as each is completed |
| **Shipping Assistant** | AI chat on the booking pages. Answers, quotes, checks rules, suggests form values |
| **Shipping Rules Assistant** | AI page at `/assistant` that answers only from the documentation, with sources |
| **Propose / Apply** | The assistant *proposes* (suggests) values. Only the customer's "Apply to form" writes them |
| **Seed accounts** | Five training logins, one per country (KSA, UAE, KWT, JOR, EGY) |
