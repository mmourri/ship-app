# 05 — Compliance & Route Rules

These are the operational and regulatory rules the business enforces. They are checked on screen as the customer types **and** again when a shipment is finalized.

---

## CR-1: Gulf → Iraq is blocked (US-025, US-092)
**Rule:** if the sender is in a Gulf country and the receiver is in Iraq, the shipment cannot be booked.

- Message (EN): "Shipping from Gulf countries to Iraq is not currently available"
- Message (AR): "الشحن من دول الخليج إلى العراق غير متاح حالياً"
- Shown as soon as Iraq is selected. The form can't continue.

| Sender | Receiver | Allowed |
|---|---|---|
| Any of the 6 Gulf countries | Iraq | ❌ |
| Egypt / Jordan / Lebanon | Iraq | ✅ |
| Iraq | Saudi Arabia (or any Gulf) | ✅ (the block only applies in one direction) |
| Iraq | Iraq | ✅ (Domestic) |

---

## CR-2: Street address required in the Gulf (US-014, US-024, US-091)
**Rule:** any address (sender or receiver) in a Gulf country must include a street. Elsewhere it is optional.
**Why:** so that pickups and deliveries can be made accurately.
Message: "Street address is required for Gulf countries"

---

## CR-3: Customs item description (US-033, US-093)
**Rule:** when a **non-Gulf sender** ships to a **Gulf receiver**, the item description is shown and required (at least 5 characters, up to 200).
**Why:** customs documentation when goods enter the Gulf.
Message (AR): "وصف المحتويات مطلوب (5 أحرف على الأقل)"

---

## CR-4: Mandatory signature for Jordan & Egypt (US-052, US-053, US-099)
**Rule:** if the receiver is in **Jordan** or **Egypt**, a delivery signature is required. It is ticked automatically, the customer can't untick it, and the **$5 fee is always charged**.
**Why:** regulatory requirements in those destinations.

| Destination | Signature | Customer can change |
|---|---|---|
| Jordan, Egypt | Forced | No |
| All others | Optional | Yes |

At finalization, a Jordan or Egypt shipment without a signature is rejected: "Signature is required when shipping to {country}".

---

## CR-5: Home-pickup weight limit (US-058, US-098)
**Rule:** packages **over 17 kg** can't be collected from home. Postal-office drop-off is selected automatically and home pickup is disabled, with an explanation.
**Why:** pickup logistics (what a courier can collect).

| Weight | Home pickup |
|---|---|
| 10 kg | ✅ |
| 17 kg | ✅ (the boundary is "greater than 17") |
| 17.1 / 18 kg | ❌ |

At finalization, home pickup over 17 kg is rejected: "Home pickup is not available for packages over 17 kg. Please choose drop off at a postal office".

---

## CR-6: Iraq pickup exception (US-059)
**Rule:** if the **sender** is in Iraq, home pickup is **always** available, whatever the weight.
**Why:** logistics specific to Iraq.

| Sender | Weight | Home pickup |
|---|---|---|
| Iraq | 18 / 25 / 50 kg | ✅ |
| Saudi Arabia | 18 kg | ❌ |

Note: the exception depends on the **sender** country, not the receiver.

---

## CR-7: Service capacity (US-035, US-096)
**Rule:** a service is offered only if its maximum weight is at least the package weight. If none qualify, the customer sees "No services available" with advice to reduce the weight, and can't continue. See [06](06-services-and-pricing.md).

---

## Combined examples
| Scenario | Rules triggered |
|---|---|
| Egypt → Saudi Arabia, 20 kg | Street required for the receiver; description required; International (25 kg cap); home pickup disabled |
| Saudi Arabia → Jordan, 10 kg | Street required for the sender; signature forced; International |
| Iraq → Kuwait, 22 kg | Street required for the receiver; description required; home pickup still allowed |
| UAE → Iraq | Blocked |
