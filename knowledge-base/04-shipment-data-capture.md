# 04 — Shipment Data Capture

A shipment has three information sections: **Sender**, **Receiver** and **Package**. Options and service are covered in [05](05-compliance-and-route-rules.md) and [06](06-services-and-pricing.md).

## Sender (US-010 – US-017)
- **Pre-filled from the customer's profile and read-only.** The customer cannot edit it in the booking.
- Normally complete as soon as the form loads, which opens the Receiver section.

| Field | Rule |
|---|---|
| Name | At least 2 characters |
| Phone | At least 10 digits (formatting ignored); up to 15 per configuration |
| Country | Required (the customer's registered country) |
| City | At least 2 characters |
| Street | **Required if the sender country is in the Gulf**; optional otherwise |
| Postal code | 3–10 characters |

## Receiver (US-020 – US-029)
Fully editable. Checked when the customer leaves each field.

| Field | Rule |
|---|---|
| Name | At least 2 characters; the stories say letters, spaces, hyphens and apostrophes only (⚠️ not enforced) |
| Phone | At least 10 digits |
| Country | Required; selecting it triggers the Gulf → Iraq check and sets the shipment type |
| City | At least 2 characters |
| Street | **Required if the receiver country is in the Gulf**; optional otherwise |
| Postal code | 3–10 characters |

**Name examples (per stories):** `Ahmad` ✅, `Al-Hassan` ✅, `O'Brien` ✅, `John Smith` ✅, `A` ❌, `John123` ❌, `User@Name` ❌

**Phone examples:** `555-012-3456` ✅ (10 digits), `(555) 012-3456` ✅, `+966501234567` ✅ (12 digits), `12345` ❌

The Receiver section is complete when all fields are valid **and** the route is not blocked. That opens the Package section.

## Package (US-030 – US-035)

| Field | Rule |
|---|---|
| Weight (kg) | > 0 and ≤ the cap for the shipment type: Domestic 50, IntraGulf 30, International 25 |
| Length (cm) | > 0 and ≤ 200 |
| Width (cm) | > 0 and ≤ 200 |
| Height (cm) | > 0 and ≤ 200 |
| Item description | **Shown and required only for non-Gulf → Gulf**, 5–200 characters; hidden otherwise |

### Weight boundaries
| Type | Pass | Fail |
|---|---|---|
| Domestic | 50 kg | 51 kg |
| IntraGulf | 30 kg | 31 kg |
| International | 25 kg | 26 kg |
| Any | 0.1 kg | 0 kg, negative |

### Item description visibility
| Sender | Receiver | Description |
|---|---|---|
| Egypt | Saudi Arabia | Required |
| Jordan | Kuwait | Required |
| Lebanon | Qatar | Required |
| Saudi Arabia | UAE | Hidden |
| Saudi Arabia | Egypt | Hidden |
| Egypt | Jordan | Hidden |

The Package section is complete when weight, dimensions and (if needed) the description are valid. That opens both the Service and the Options sections.

## Validation strictness
| Moment | Checks applied |
|---|---|
| Leaving a field | That field's rules |
| **Save as draft** | Basic checks only (numbers must be numbers and must not be negative); business rules not applied |
| **Finalize** | Every rule in this document plus [05](05-compliance-and-route-rules.md) and [06](06-services-and-pricing.md) |

⚠️ At finalization, the maximum phone length (15) and maximum postal-code length (10) are **not** checked again. See [10](10-open-issues-and-gaps.md).
