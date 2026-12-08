# 06 — Services & Pricing

## Service catalogue (US-040 – US-046)

| Shipment type | Service | Base | Per kg | Delivery | Max weight | Customer description |
|---|---|---|---|---|---|---|
| Domestic | Domestic Standard | $15.00 | $0.50 | 3 days | 50 kg | 2–3 business days |
| Domestic | Domestic Express | $30.00 | $1.00 | 1 day | 30 kg | 1 business day |
| IntraGulf | Gulf Standard | $25.00 | $1.50 | 5 days | 30 kg | 4–5 business days |
| IntraGulf | Gulf Express | $45.00 | $2.50 | 2 days | 20 kg | 2 business days |
| International | International Economy | $35.00 | $2.00 | 10 days | 25 kg | 8–10 business days |
| International | International Standard | $50.00 | $3.00 | 7 days | 25 kg | 5–7 business days |

**Which services are offered:** services of the shipment type whose maximum weight is at least the package weight. The customer picks exactly one.

| Type | Weight | Offered |
|---|---|---|
| Domestic | 10 / 30 kg | Standard, Express |
| Domestic | 35 / 50 kg | Standard only |
| Domestic | 51 kg | None |
| IntraGulf | 15 / 20 kg | Standard, Express |
| IntraGulf | 25 / 30 kg | Standard only |
| International | 20 / 25 kg | Economy, Standard |
| International | 26 kg | None |

## Optional extras (US-050 – US-056)

| Option | Fee | Default | Notes |
|---|---|---|---|
| Signature required | $5.00 | Off | **Forced on** for Jordan and Egypt receivers |
| Contains liquid | $10.00 | Off | Special handling |
| Insurance | $15.00 | Off | Flat fee, whatever the item's value |
| Professional packaging | $8.00 | Off | |

## Pickup / drop-off fee (US-057, US-062)
Charged according to the **sender** country and method. Home pickup is the default, unless the package is over 17 kg (see [05](05-compliance-and-route-rules.md)).

| Sender country | Home pickup | Postal office |
|---|---|---|
| Saudi Arabia | $8.00 | $3.00 |
| UAE | $10.00 | $3.00 |
| Kuwait | $7.00 | $2.50 |
| Bahrain | $6.00 | $2.00 |
| Qatar | $8.00 | $3.00 |
| Oman | $7.00 | $2.50 |
| Jordan | $12.00 | $4.00 |
| Lebanon | $12.00 | $4.00 |
| Egypt | $15.00 | $5.00 |
| Iraq | $18.00 | $6.00 |
| Any other (fallback) | $20.00 | $8.00 |

## Price formula (US-061, US-067)

```
Shipping  = Service base + (Weight × Per-kg rate)
Total     = Shipping + Pickup fee + Signature + Liquid + Insurance + Packaging
```
- Currency: **USD**, shown as `$XX.XX`, rounded to 2 decimal places.
- No taxes, discounts or promotions are applied.

### Rate card lines
Service base · Weight cost · Pickup fee · Signature · Liquid · Insurance · Packaging · **Total**

(When stored, "base cost" = shipping + pickup fee.)

## Worked examples (checked against the formula)

| Route | Service | kg | Pickup | Extras | Calculation | Total |
|---|---|---|---|---|---|---|
| Kuwait → Saudi Arabia | Gulf Standard | 5 | Home | Sig + Ins | 25 + 7.50 + 7 + 5 + 15 | **$59.50** |
| Kuwait → Saudi Arabia | Gulf Standard | 15 | Home | Sig + Ins | 25 + 22.50 + 7 + 5 + 15 | **$74.50** |
| SA → SA | Domestic Standard | 10 | Home | — | 15 + 5 + 8 | **$28.00** |
| UAE → UAE | Domestic Express | 10 | Postal | — | 30 + 10 + 3 | **$43.00** |
| SA → Kuwait | Gulf Standard | 20 | Postal | — | 25 + 30 + 3 | **$58.00** |
| Egypt → Jordan | Int'l Economy | 20 | Postal | All four | 35 + 40 + 5 + 5+10+15+8 | **$118.00** ⚠️ docs say $113 |
| Lebanon → Jordan | Int'l Standard | 25 | Postal | All four | 50 + 75 + 4 + 5+10+15+8 | **$167.00** ⚠️ docs say $163 |
| SA → Egypt | Int'l Economy | 12 | Home | Ins (+ forced Sig) | 35 + 24 + 8 + 15 + 5 | **$87.00** ⚠️ AI story says $82 |

## Price integrity (US-068 – US-070, US-117)
- The price shown while filling in the form is a **preview only**.
- At **finalization** the system **recalculates the price itself** from the shipment details and ignores any price sent from the screen. The recalculated price is the one stored.
- A **draft** keeps whatever price it had when it was saved. That price is corrected at finalization.
- Finalization fails if: the service doesn't exist ("Service not found"), the weight is over the service maximum, or the price can't be calculated.
- A **repeated** shipment is always priced fresh, because prices may have changed.

## Promotions
⚠️ A "Special Offer! Get 20% off express shipping this week only!" pop-up appears at random on the shipments page (about half of visits). **No discount exists in pricing.** It is there only to train testers on surprise pop-ups. A real business would treat it as misleading advertising. See [10](10-open-issues-and-gaps.md).
