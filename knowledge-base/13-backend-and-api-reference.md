# 13 — Backend & API Reference

A complete reference for the ShipTest backend. It covers every HTTP endpoint (request, body, responses, errors), grouped by domain, then the database: its tables, columns, and **exactly when each table is written**.

All behaviour here was checked against the server code, not only the user stories. Where the two differ, the entry is marked ⚠️.

---

## Contents
- [0. Conventions](#0-conventions)
- [1. Authentication & Accounts](#1-authentication--accounts)
- [2. Form Rules (dynamic form configuration)](#2-form-rules)
- [3. Pricing](#3-pricing)
- [4. Shipments](#4-shipments)
- [5. AI Agent](#5-ai-agent)
- [6. Documentation Assistant (RAG)](#6-documentation-assistant-rag)
- [7. Server-rendered pages (non-API)](#7-server-rendered-pages)
- [8. Database](#8-database)
- [9. When each table is written](#9-when-each-table-is-written)
- [10. Endpoint summary](#10-endpoint-summary)
- [11. Backend gaps & risks](#11-backend-gaps--risks)

---

## 0. Conventions

| Item | Value |
|---|---|
| Base URL (dev) | `http://localhost:3000` |
| Format | JSON request and response bodies (`Content-Type: application/json`) |
| Auth mechanism | Cookie **`auth_session`** holding a signed JWT `{ userId, email, iat, exp }` |
| Cookie flags | `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=2592000` (30 days), `Secure` in production only |
| Session check | On **every** request the server reads the cookie, verifies the JWT and loads the user. An invalid or expired token is treated as logged out |
| Country values | **English names**, exactly as in the list: `Saudi Arabia`, `United Arab Emirates`, `Kuwait`, `Bahrain`, `Qatar`, `Oman`, `Egypt`, `Jordan`, `Lebanon`, `Iraq` |
| Service IDs | `domestic_standard`, `domestic_express`, `gulf_standard`, `gulf_express`, `international_economy`, `international_standard` |
| Shipment types | `Domestic`, `IntraGulf`, `International` |
| Pickup methods | `home`, `postal_office` |
| Units | Weight kg, dimensions cm, money USD (2 decimals) |

### Error shapes
| Case | Body |
|---|---|
| Handled error (most endpoints) | `{ "error": "<message>" }`, sometimes with `"details"` and/or `"validationErrors": { field: message }` |
| Not logged in, on endpoints protected by the auth guard | `401` with the framework error body `{ "message": "Unauthorized" }` |
| Not logged in, on `GET /api/auth/me` | `401` `{ "error": "Unauthorized" }` |

### Auth legend used below
🔓 public · 🔒 requires the `auth_session` cookie

---

## 1. Authentication & Accounts

### 1.1 `POST /api/auth/register` 🔓
Creates an account and logs the user in.

**Request body**
```json
{
  "email": "sara@example.com",
  "password": "secret1",
  "fullName": "Sara Ali",
  "phone": "0501234567",
  "country": "Saudi Arabia",
  "city": "Riyadh",
  "street": "King Fahd Road 12",
  "postalCode": "12345"
}
```

**Checks, in order**
1. All 8 fields present → else `400 "All fields are required"` (street is mandatory for every country)
2. Email matches `^[^\s@]+@[^\s@]+\.[^\s@]+$` → else `400 "Invalid email format"`
3. Password ≥ 6 chars → else `400 "Password must be at least 6 characters"`
4. Sender-card field rules (only the **first** error is returned):
   | Field | Rule | Message |
   |---|---|---|
   | fullName | ≥ 2 chars | "Name must be at least 2 characters" |
   | phone | 10–15 **characters** (not digits) | "Phone number must be between 10-15 digits" / "Phone Number must be at most 15 characters" |
   | city | ≥ 2 chars | "City is required" |
   | postalCode | 3–10 chars | "Postal code must be between 3-10 characters" |
   | country | required | "Please select a country" |
5. Email not already used (lower-cased) → else `409 "Email is already registered"`

⚠️ The country value isn't checked against the supported list, and the phone length counts characters, not digits.

**Responses**
| Code | Body |
|---|---|
| `201` | `{ "message": "Registered successfully", "user": User }` + `Set-Cookie: auth_session=…` |
| `400` | `{ "error": "…" }` |
| `409` | `{ "error": "Email is already registered" }` |
| `500` | `{ "error": "Failed to register user" }` |

`User` = `{ id, email, fullName, phone, country, city, street, postalCode, createdAt, updatedAt }` (never includes the password).

**DB effect:** inserts one row into `User` (email lower-cased, password hashed).

---

### 1.2 `POST /api/auth/login` 🔓

**Request body**
```json
{ "email": "ksa@qacart.com", "password": "Test@1234" }
```

| Code | Body |
|---|---|
| `200` | `{ "message": "Logged in successfully", "user": User }` + `Set-Cookie` |
| `400` | `{ "error": "Email and password are required" }` |
| `401` | `{ "error": "Invalid email or password" }` (same for an unknown email and a wrong password) |
| `500` | `{ "error": "Login failed" }` |

Email is matched case-insensitively. **DB effect:** read only.

---

### 1.3 `POST /api/auth/logout` 🔓
No body. Deletes the `auth_session` cookie.

| Code | Body |
|---|---|
| `200` | `{ "message": "Logged out successfully" }` |

The token is stateless, so it isn't revoked on the server. A copied token stays valid until it expires.

---

### 1.4 `GET /api/auth/me` 🔒

| Code | Body |
|---|---|
| `200` | `{ "user": User }` |
| `401` | `{ "error": "Unauthorized" }` |

---

## 2. Form Rules

These endpoints drive the step-by-step booking form. Each returns the **configuration of one form section**: fields, labels, validation and the dynamic rules applied for the context sent. **None of them require auth, and none of them write to the database.**

Common field-rule shape:
```json
{
  "type": "text | select | number | checkbox | radio",
  "label": "…",
  "required": true,
  "validation": { "required": true, "minLength": 2, "maxLength": 15, "min": 0.1, "max": 200, "errorMessage": "…" },
  "placeholder": "…",
  "options": [{ "value": "…", "label": "…" }],
  "visible": true,
  "disabled": false
}
```

### 2.1 `POST /api/rules/sender` 🔓
**Body:** `{ "from": { "country": "Saudi Arabia" } }`

**Dynamic rules**
- `fields.senderCountry.options` = the 10 countries
- `fields.senderStreet.required` = `true` if the sender country is in the Gulf

**200 response:** `{ cardName: "sender", title: "Sender Information", enabled: true, fields: { senderName, senderPhone, senderCountry, senderCity, senderStreet, senderPostalCode } }`
**500:** `{ "error": "Failed to load sender rules" }`

### 2.2 `POST /api/rules/receiver` 🔓
**Body:** `{ "from": { "country": "Saudi Arabia" }, "to": { "country": "Iraq" } }`

**Dynamic rules**
- `fields.receiverCountry.options` = the 10 countries
- `fields.receiverStreet.required` = receiver country is in the Gulf
- `validationErrors.receiverCountry` = "Shipping from Gulf countries to Iraq is not currently available" when the sender is in the Gulf and the receiver is Iraq

**200 response**
```json
{
  "cardName": "receiver", "title": "Receiver Information", "enabled": true,
  "fields": { "receiverName": {}, "receiverPhone": {}, "receiverCountry": {}, "receiverCity": {}, "receiverStreet": {}, "receiverPostalCode": {} },
  "validationErrors": { "receiverCountry": "Shipping from Gulf countries to Iraq is not currently available" },
  "context": { "senderCountry": "Saudi Arabia", "receiverCountry": "Iraq" }
}
```
A blocked route still returns **200**. The block is reported in `validationErrors`.
**500:** `{ "error": "Failed to load receiver rules" }`

### 2.3 `POST /api/rules/package` 🔓
**Body:** `{ "from": { "country": "Egypt" }, "to": { "country": "Saudi Arabia" } }`

**Dynamic rules**
- Shipment type is worked out from the two countries
- `fields.weight.validation.max` = type cap (50 / 30 / 25), message "Weight must be between 0.1 and {max} kg"
- `fields.itemDescription.required` and `.visible` = non-Gulf → Gulf

**200 response**
```json
{
  "cardName": "package", "title": "Package Information", "enabled": true,
  "fields": { "weight": {}, "length": {}, "width": {}, "height": {}, "itemDescription": { "required": true, "visible": true } },
  "shipmentType": "International",
  "maxWeight": 25,
  "maxDimension": 200,
  "context": { "senderCountry": "Egypt", "receiverCountry": "Saudi Arabia" }
}
```
| Code | Body |
|---|---|
| `400` | `{ "error": "Sender and receiver countries are required" }` |
| `400` | `{ "error": "Invalid shipment type" }` |
| `500` | `{ "error": "Failed to load package rules" }` |

### 2.4 `POST /api/rules/service` 🔓
**Body:** `{ "shipmentType": "IntraGulf", "package": { "weight": 25 } }`

Returns the services for the type, **keeping only those with `maxWeight ≥ weight`** (no filtering if the weight is missing or not a number).

**200 response**
```json
{
  "cardName": "service", "title": "Service Information", "enabled": true,
  "shipmentType": "IntraGulf",
  "services": [
    { "id": "gulf_standard", "name": "Gulf Standard", "description": "Standard Gulf shipping (4-5 business days)",
      "maxWeight": 30, "basePrice": 25, "pricePerKg": 1.5, "deliveryDays": 5 }
  ],
  "context": { "weight": 25 }
}
```
An empty `services: []` means no service can carry that weight.

| Code | Body |
|---|---|
| `400` | `{ "error": "shipmentType is required" }` |
| `400` | `{ "error": "Invalid shipment type" }` |
| `404` | `{ "error": "No services found for this shipment type" }` |
| `500` | `{ "error": "Failed to load service rules" }` |

### 2.5 `POST /api/rules/additional-options` 🔓
**Body:** `{ "from": { "country": "Saudi Arabia" }, "to": { "country": "Jordan" }, "package": { "weight": 20 } }`

**Dynamic rules**
- Receiver is Jordan or Egypt → `signatureRequired.checked = true`, `.disabled = true`
- Weight > 17 and sender is not Iraq → `pickupMethod.allowedValues = ["postal_office"]`, `.defaultValue = "postal_office"`, `.disabledValues = ["home"]`
- Otherwise → `allowedValues = ["home","postal_office"]`, `defaultValue = "home"`, `disabledValues = []`

**200 response**
```json
{
  "cardName": "additionalOptions", "title": "Additional Options", "enabled": true,
  "fields": {
    "signatureRequired": { "type": "checkbox", "label": "Signature Required", "checked": true, "disabled": true },
    "containsLiquid":    { "type": "checkbox", "label": "Contains Liquid", "checked": false, "disabled": false },
    "insurance":         { "type": "checkbox", "label": "Insurance ($15.00)", "checked": false, "disabled": false },
    "packaging":         { "type": "checkbox", "label": "Professional Packaging ($8.00)", "checked": false, "disabled": false },
    "pickupMethod":      { "type": "radio", "options": [{ "value": "home" }, { "value": "postal_office" }],
                           "allowedValues": ["postal_office"], "defaultValue": "postal_office", "disabledValues": ["home"] }
  },
  "context": { "senderCountry": "Saudi Arabia", "receiverCountry": "Jordan", "weight": 20 }
}
```
**500:** `{ "error": "Failed to load additional options" }`

---

## 3. Pricing

### 3.1 `POST /api/rates` 🔓
Live price preview. It uses **the same calculation as finalization**. No auth, no database write.

**Request body**
```json
{
  "serviceId": "gulf_standard",
  "weight": 15,
  "senderCountry": "Kuwait",
  "receiverCountry": "Saudi Arabia",
  "pickupMethod": "home",
  "signatureRequired": true,
  "containsLiquid": false,
  "insurance": true,
  "packaging": false
}
```
Required: `serviceId`, `weight`, `senderCountry`, `receiverCountry`, `pickupMethod`. The four options are optional booleans (default `false`).

**Calculation**
```
baseCost  = basePrice + weight × pricePerKg + pickupFee(senderCountry, pickupMethod)
total     = baseCost + signature(5) + liquid(10) + insurance(15) + packaging(8)
```
Unknown sender countries use the fallback pickup fee ($20 home / $8 postal).

**200 response**
```json
{
  "totalPrice": 74.5,
  "breakdown": { "baseCost": 54.5, "signatureCost": 5, "insuranceCost": 15, "packagingCost": 0, "liquidCost": 0 },
  "context": {
    "serviceName": "Gulf Standard", "shipmentType": "IntraGulf", "weight": 15,
    "senderCountry": "Kuwait", "receiverCountry": "Saudi Arabia", "pickupMethod": "home"
  }
}
```
**Note:** `baseCost` **includes the pickup fee**.

| Code | Body |
|---|---|
| `400` | `{ "error": "All required fields must be filled" }` (also returned when `weight` is `0`) |
| `400` | `{ "error": "Weight 40kg exceeds service maximum of 25kg" }` |
| `404` | `{ "error": "Service not found" }` |
| `500` | `{ "error": "Failed to calculate price" }` |

⚠️ This endpoint does **not** apply business rules. It will price a Gulf → Iraq route, a service that doesn't match the route's shipment type (for example `domestic_standard` for SA → Egypt), or home pickup over 17 kg. It also doesn't force the signature for Jordan or Egypt. The caller has to send the right flags.

---

## 4. Shipments

### Shipment response object
All shipment endpoints return this nested shape (the database row is flat; see §8):
```json
{
  "id": 12,
  "trackingNumber": "TR482913057",
  "status": "draft | finalized",
  "from":    { "name": "", "phone": "", "country": "", "city": "", "street": "", "postalCode": "" },
  "to":      { "name": "", "phone": "", "country": "", "city": "", "street": "", "postalCode": "" },
  "package": { "weight": 5, "length": 30, "width": 20, "height": 10, "description": "" },
  "service": { "type": "gulf_standard", "shipmentType": "IntraGulf", "pickupMethod": "home" },
  "options": { "signature": true, "liquid": false, "insurance": true, "packaging": false },
  "rate":    { "base": 39.5, "total": 59.5, "signature": 5, "insurance": 15, "packaging": 0, "liquid": 0 },
  "createdAt": "2026-11-27T10:00:00.000Z",
  "updatedAt": "2026-11-27T10:00:00.000Z"
}
```
- `rate.liquid` is **always 0**. The liquid fee is included in `total` but not stored as its own field.
- `trackingNumber` is present on drafts too.

### Nested request payload ("ShipmentPayload")
Used by `/draft`, `/finalize` and `PUT /[id]`:
```json
{
  "from":    { "name": "Ahmad Saud", "phone": "0501234567", "country": "Saudi Arabia", "city": "Riyadh", "street": "Olaya St 5", "postalCode": "12211" },
  "to":      { "name": "Sara Ali", "phone": "0559876543", "country": "Kuwait", "city": "Kuwait City", "street": "Gulf Rd 9", "postalCode": "13001" },
  "package": { "weight": 5, "length": 30, "width": 20, "height": 10, "description": "" },
  "service": { "type": "gulf_standard", "pickupMethod": "home", "shipmentType": "IntraGulf" },
  "additional": { "signature": true, "liquid": false, "insurance": true, "packaging": false },
  "rates":   { "base": 39.5, "insurance": 15, "signature": 5, "packaging": 0, "total": 59.5 }
}
```
How missing values are handled: missing strings → `""`; missing numbers → `0`; `pickupMethod` → `"home"`; `shipmentType` → **taken from the client if sent**, otherwise worked out from the countries; option flags → `false`. `rates` is only read by `/draft` and `PUT`.

---

### 4.1 `GET /api/shipments` 🔒
Lists the signed-in user's shipments.

| Query param | Values | Default |
|---|---|---|
| `status` | `all` · `draft` · `finalized` | all |
| `shipmentType` | `all` · `Domestic` · `IntraGulf` · `International` | all |
| `sortBy` | `createdAt` · `totalCost` · `status` | `createdAt` |
| `sortOrder` | `asc` · `desc` | `desc` |
| `page` | integer ≥ 1 | 1 |
| `limit` | integer | 10 |

Example: `GET /api/shipments?status=draft&shipmentType=IntraGulf&sortBy=totalCost&sortOrder=asc&page=1&limit=10`

**200 response**
```json
{ "shipments": [Shipment], "total": 23, "page": 1, "limit": 10, "totalPages": 3 }
```
| Code | Body |
|---|---|
| `401` | Unauthorized |
| `500` | `{ "error": "Failed to load shipments" }` |

⚠️ An invalid `sortBy` value, or a non-numeric `page`/`limit`, isn't rejected cleanly and gives a `500`. There is no maximum `limit`. Sorting by `status` is alphabetical (`draft` < `finalized`).

---

### 4.2 `POST /api/shipments` 🔒
Creates a **draft** from a **flat** body (a legacy format, not the nested payload).

**Request body (flat)**
```json
{
  "senderName": "…", "senderPhone": "…", "senderCountry": "…", "senderCity": "…", "senderStreet": "…", "senderPostalCode": "…",
  "receiverName": "…", "receiverPhone": "…", "receiverCountry": "…", "receiverCity": "…", "receiverStreet": "…", "receiverPostalCode": "…",
  "weight": 5, "length": 30, "width": 20, "height": 10, "itemDescription": "",
  "shipmentType": "IntraGulf", "serviceType": "gulf_standard", "pickupMethod": "home",
  "signatureRequired": false, "containsLiquid": false, "insurance": false, "packaging": false,
  "baseCost": 0, "insuranceCost": 0, "signatureCost": 0, "packagingCost": 0, "totalCost": 0
}
```
| Code | Body |
|---|---|
| `201` | `Shipment` (status `draft`) |
| `400` | `{ "error": "Failed to create shipment", "details": "<db error>" }` |
| `401` | Unauthorized |

⚠️ **No validation at all**, and the costs are taken from the client as sent. Missing required columns (for example `weight`) make the database insert fail with a `400` that includes the internal error text.

**DB effect:** inserts into `Shipment` (`status='draft'`, `isDraft=true`, a new `trackingNumber`).

---

### 4.3 `POST /api/shipments/draft` 🔒
Saves a work-in-progress shipment. **Basic validation only.**

**Body:** the nested ShipmentPayload (any part may be missing).

**Validation:** `weight`, `length`, `width` and `height` must be numbers ≥ 0 if present. After the missing-value defaults are applied this almost never fails, because invalid values become `0`.

| Code | Body |
|---|---|
| `201` | `{ "success": true, "message": "Draft saved successfully", "shipment": Shipment }` |
| `400` | `{ "error": "Invalid data format", "validationErrors": { "weight": "Weight must be a valid number" } }` |
| `401` | Unauthorized |
| `500` | `{ "error": "Failed to save draft" }` |

Prices come from `rates` in the request **as sent by the client**. They are corrected at finalization.

**DB effect:** inserts into `Shipment` (`status='draft'`, `isDraft=true`, tracking number generated).

---

### 4.4 `POST /api/shipments/finalize` 🔒
Creates a **new finalized** shipment in one step: full validation, then a server-side price.

**Body:** the nested ShipmentPayload (`rates` is ignored).

**Validation (all errors returned together)**

| Field key | Rule | Message |
|---|---|---|
| `senderName` / `receiverName` | ≥ 2 chars | "Sender/Receiver name must be at least 2 characters" |
| `senderPhone` / `receiverPhone` | present, ≥ 10 digits | "… phone number is required" / "Phone number must contain at least 10 digits" |
| `senderCountry` / `receiverCountry` | present | "… country is required" |
| `senderCity` / `receiverCity` | ≥ 2 chars | "… city must be at least 2 characters" |
| `senderPostalCode` / `receiverPostalCode` | ≥ 3 chars | "… postal code must be at least 3 characters" |
| `senderStreet` / `receiverStreet` | required if that country is in the Gulf | "Street address is required for Gulf countries" |
| `receiverCountry` | Gulf sender + Iraq | "Shipping from Gulf countries to Iraq is not currently available" |
| `weight` | > 0 and ≤ type cap | "Weight must be greater than 0 kg" / "Weight cannot exceed {n} kg for {type} shipments" |
| `length` / `width` / `height` | > 0 and ≤ 200 | "… must be greater than 0 cm" / "… cannot exceed 200 cm" |
| `itemDescription` | non-Gulf → Gulf: ≥ 5 chars | "Item description is required (minimum 5 characters) when shipping from outside the Gulf into a Gulf country" |
| `signatureRequired` | receiver Jordan/Egypt → must be true | "Signature is required when shipping to {country}" |
| `pickupMethod` | weight > 17, sender not Iraq → not `home` | "Home pickup is not available for packages over 17 kg. Please choose drop off at a postal office" |
| `serviceType` | present | "Service type is required" |

Then the price is calculated from the service, weight and options. An unknown service or a weight over the service maximum gives `400 "Failed to calculate cost"`.

| Code | Body |
|---|---|
| `201` | `{ "success": true, "message": "Shipment finalized successfully", "shipment": Shipment, "rateBreakdown": RateBreakdown }` |
| `400` | `{ "error": "Validation failed", "validationErrors": { "<field>": "<message>" } }` |
| `400` | `{ "error": "Failed to calculate cost", "details": "Service not found: xyz" }` |
| `400` | `{ "error": "Failed to finalize shipment", "details": "…" }` |
| `401` | Unauthorized |

**DB effect:** two writes: an INSERT as a draft (with the server-calculated prices), then an UPDATE setting `status='finalized'`, `isDraft=false`.

⚠️ Known gaps (see §11):
- The sender details come from the request body, not the user's profile.
- The service isn't checked against the shipment type (for example `domestic_express` on an International route is accepted).
- A client-supplied `service.shipmentType` is stored as sent.
- The maximum phone and postal-code lengths aren't checked.

---

### 4.5 `GET /api/shipments/{id}` 🔒

| Code | Body |
|---|---|
| `200` | `{ "shipment": Shipment }` |
| `400` | `{ "error": "Invalid shipment ID" }` |
| `401` | Unauthorized |
| `404` | `{ "error": "Shipment not found" }`: also returned for **another user's** shipment |
| `500` | `{ "error": "Failed to load shipment" }` |

---

### 4.6 `PUT /api/shipments/{id}` 🔒
Updates a **draft**, replacing every field.

**Body:** the nested ShipmentPayload, including `rates`. Fields that are left out are **overwritten with blanks or zeros** (it's a full replace).

| Code | Body |
|---|---|
| `200` | `Shipment` |
| `400` | `{ "error": "Invalid shipment ID" }` |
| `400` | `{ "error": "Only drafts can be edited" }` (finalized shipment) |
| `400` | `{ "error": "Failed to update shipment", "details": "…" }` |
| `401` | Unauthorized |
| `404` | `{ "error": "Shipment not found" }` (missing or owned by another user) |

⚠️ No validation is applied, and prices are taken from the client. **DB effect:** UPDATE on every content and cost column. `updatedAt` refreshes.

---

### 4.7 `POST /api/shipments/{id}/finalize` 🔒
Finalizes an **existing draft**. No body.

It rebuilds the form data from the stored row, runs the **same full validation as §4.4**, recalculates the price, saves the corrected prices, and then sets the status.

| Code | Body |
|---|---|
| `200` | `{ "success": true, "message": "Shipment finalized successfully", "shipment": Shipment, "rateBreakdown": RateBreakdown }` |
| `400` | `{ "error": "Invalid shipment ID" }` |
| `400` | `{ "error": "Shipment is already finalized" }` |
| `400` | `{ "error": "Validation failed", "validationErrors": {…}, "message": "This draft cannot be finalized because it contains data errors" }` |
| `400` | `{ "error": "Failed to calculate cost", "details": "…" }` |
| `401` | Unauthorized |
| `404` | `{ "error": "Shipment not found" }` |
| `500` | `{ "error": "Failed to finalize shipment", "details": "…" }` |

**DB effect:** UPDATE (content plus server-calculated prices), then UPDATE `status='finalized'`, `isDraft=false`. The tracking number stays the same.

---

### 4.8 `DELETE /api/shipments/{id}` 🔒
Deletes a draft or "cancels" a finalized shipment. In both cases the row is **removed permanently**.

| Code | Body |
|---|---|
| `200` | `{ "success": true, "message": "Shipment deleted successfully" }` (draft) |
| `200` | `{ "success": true, "message": "Shipment cancelled successfully" }` (finalized) |
| `400` | `{ "error": "Invalid shipment ID" }` |
| `401` | Unauthorized |
| `404` | `{ "error": "Shipment not found" }` (missing or another user's; the stories say `401`) |
| `500` | `{ "error": "Failed to delete shipment" }` |

**DB effect:** DELETE from `Shipment`.

---

## 5. AI Agent

All AI endpoints return `503 { "error": "OPENROUTER_API_KEY is not set. Add your own key to .env — get one at https://openrouter.ai/keys" }` when no key is configured. The rest of the app is unaffected.

### 5.1 `GET /api/agent/health` 🔓
Configuration check. It never calls the AI provider, and it reveals no user data.

**200 response**
```json
{
  "ok": true,
  "apiKeyConfigured": true,
  "model": "openai/gpt-5.6-terra",
  "embeddingModel": "openai/text-embedding-3-small",
  "indexedChunks": 235,
  "hints": []
}
```
`ok` = key configured **and** `indexedChunks > 0`. Possible `hints`: "Set OPENROUTER_API_KEY in .env…", "Run `npm run ingest` to build the documentation index".

⚠️ If `OPENROUTER_MODEL` isn't set, the code's default model is `google/gemini-3.5-flash-lite`, which the README says to **avoid**. `.env.example` sets `openai/gpt-5.6-terra`.

### 5.2 `POST /api/agent/chat` 🔒
One turn of the shipment agent.

**Request body**
```json
{
  "message": "How much to send 12 kg from Saudi Arabia to Egypt, economy, home pickup, with insurance?",
  "history": [
    { "role": "user", "content": "Hi" },
    { "role": "assistant", "content": "Hello! How can I help?" }
  ],
  "formContext": {
    "values": { "receiverCountry": "Jordan", "weight": "5" },
    "completed": { "sender": true, "receiver": false },
    "errors": {},
    "shipmentType": "International"
  }
}
```
| Field | Rule |
|---|---|
| `message` | Required, non-empty string, ≤ 4000 chars |
| `history` | Optional. Only `user`/`assistant` turns with string content are kept; **the last 10 are used** |
| `formContext` | Optional, client-supplied. Only enables `read_form` / `propose_form_values` |

**200 response**
```json
{
  "reply": "**Total:** $87.00 …",
  "toolCalls": [
    { "name": "list_services", "args": { "senderCountry": "Saudi Arabia", "receiverCountry": "Egypt", "weight": 12 }, "result": "{…}" },
    { "name": "quote_price",   "args": { "serviceId": "international_economy", "weight": 12, "...": "..." }, "result": "{…}" }
  ],
  "proposal": null,
  "model": "openai/gpt-5.6-terra",
  "latencyMs": 3120
}
```
`proposal` (when the agent called `propose_form_values`): `{ "values": { "receiverName": "Sara Al-Zoubi", ... }, "violations": { "signatureRequired": "Signature is required when shipping to Jordan" } }`.
If the model returns no text, `reply` explains that instead of being empty.

| Code | Body |
|---|---|
| `400` | `{ "error": "message is required" }` / `{ "error": "message is too long (max 4000 characters)" }` |
| `401` | Unauthorized |
| `503` | Missing API key |
| `500` | `{ "error": "<underlying error message>" }` |

The agent loop is capped at 12 steps. The model runs at temperature 0, so its answers are as repeatable as possible.

#### Agent tools
The user's identity is fixed on the server and is **never** a tool parameter.

| Tool | Reads / writes | Inputs | Notes |
|---|---|---|---|
| `search_shipments` | Reads `Shipment` (own only) | `status?`, `limit?` (1–50, default 10) | |
| `get_shipment` | Reads `Shipment` (own only) | `trackingNumber?` or `id?` | Another user's shipment gets "No such shipment belongs to you." |
| `quote_price` | Pricing engine | `serviceId, weight, senderCountry, receiverCountry, pickupMethod`, option flags | Same calculation as `/api/rates` |
| `check_rules` | Validators | Countries, weight, pickup, signature, description, address fields, dimensions | Same validators as finalization |
| `list_services` | Service config | `senderCountry, receiverCountry, weight?` | Works out the type, filters by weight |
| `list_countries` | Country config | — | |
| `search_policy_docs` | Reads `DocChunk` | `query`, `k?` (1–10) | Search over the documentation index |
| `create_draft_shipment` | **Writes `Shipment`** | Full flat shipment + `serviceId` + `confirm` | Two-step: without `confirm:true` it only validates and prices. With `confirm:true` it inserts a **draft** with server prices. All business rules are applied |
| `read_form` | `formContext` | — | Only when `formContext` is sent |
| `propose_form_values` | Nothing (proposal only) | Receiver fields, dimensions/weight (as strings), description, pickup, option flags | Sender fields can't be proposed. The proposal is checked against receiver and options rules |

⚠️ The AI stories say the agent "has no write access". That is true for the form, but through `create_draft_shipment` the agent **can create draft shipments in the database** after the user confirms.

---

## 6. Documentation Assistant (RAG)

### 6.1 `POST /api/assistant/ask` 🔒
Answers a question using only the indexed documentation, with citations.

**Body:** `{ "question": "Why is home pickup sometimes unavailable?", "k": 4 }` (`k` must be a whole number from 1 to 10, default 4)

**200 response**
```json
{
  "answer": "Home pickup is disabled for packages over 17 kg [1], except for senders in Iraq [2].",
  "sources": [
    { "n": 1, "source": "stories/06-additional-options-stories.md", "heading": "US-058: Home Pickup Weight Restriction", "score": 0.8123 }
  ],
  "model": "openai/gpt-5.6-terra",
  "latencyMs": 1840
}
```
If nothing is indexed: `answer` = "There is no indexed documentation to answer from. Run `npm run ingest`…", `sources: []`, `model: ""`.
If the documentation doesn't cover the question, the model is told to reply "I don't know based on the documentation".

| Code | Body |
|---|---|
| `400` | `{ "error": "question is required" }` |
| `401` | Unauthorized |
| `503` | Missing API key |
| `500` | `{ "error": "<message>" }` |

### 6.2 `POST /api/assistant/search` 🔒
Search only, with **no chat model**. Use it for repeatable assertions on search quality.

**Body:** `{ "query": "shipping from Gulf countries to Iraq", "k": 3, "minScore": 0.3 }`

**200 response**
```json
{
  "query": "shipping from Gulf countries to Iraq",
  "k": 3,
  "minScore": 0.3,
  "indexedChunks": 235,
  "results": [
    { "id": 41, "source": "stories/09-business-rules-stories.md", "heading": "US-092: Block Gulf to Iraq Shipments", "content": "…", "score": 0.86 }
  ]
}
```
Results are sorted by similarity score (highest first). The same query always gives the same order.

| Code | Body |
|---|---|
| `400` | `{ "error": "query is required" }` |
| `401` | Unauthorized |
| `503` | Missing API key |
| `500` | `{ "error": "<message>" }` |

---

## 7. Server-rendered pages

These aren't JSON APIs, but they read the database on the server.

| Route | Auth | Loads | Behaviour |
|---|---|---|---|
| Every page | — | Current user | Not logged in and not on `/login` or `/register` → **303 redirect to `/login`**. Logged in and on `/login` or `/register` → **303 to `/`** |
| `/shipments?status=&type=` | 🔒 | Up to **100** of the user's shipments, newest first | Note: the query param is `type` here, not `shipmentType` as in the API |
| `/shipments/{id}` | 🔒 | One shipment (own only) | Non-numeric id → 400. Not found or not the user's → 404 |
| `/`, `/?edit={id}`, `/?repeat={id}` | 🔒 | Booking form | Edit or repeat pre-fill from an existing shipment |
| `/assistant` | 🔒 | Documentation assistant UI | Calls §6.1 |

---

## 8. Database

**Engine:** SQLite file (`prisma/dev.db`, set by `DATABASE_URL`). Three tables.

```
┌──────────────┐ 1      * ┌───────────────┐        ┌──────────────┐
│     User     │──────────│   Shipment    │        │   DocChunk   │
│ id (PK)      │          │ id (PK)       │        │ id (PK)      │
│ email UNIQUE │          │ userId (FK)───┘        │ (standalone) │
└──────────────┘          │ trackingNumber UNIQUE  └──────────────┘
                          └───────────────┘
   Deleting a User cascades to delete all of their Shipments.
```

### 8.1 `User`
Registered customers. Their address is also their **sender address**.

| Column | Type | Constraints / default | Notes |
|---|---|---|---|
| `id` | Int | PK, auto-increment | |
| `email` | String | **UNIQUE**, indexed | Stored lower-cased |
| `password` | String | | bcrypt hash (10 rounds). Never returned by the API |
| `fullName` | String | | |
| `phone` | String | | |
| `country` | String | | English country name |
| `city` | String | | |
| `street` | String | | |
| `postalCode` | String | | |
| `createdAt` | DateTime | `now()` | |
| `updatedAt` | DateTime | auto-updated | |

### 8.2 `Shipment`
One row per shipment. Stored **flat**, and returned by the API in the nested shape (§4).

| Column | Type | Default | API field | Notes |
|---|---|---|---|---|
| `id` | Int | auto-increment PK | `id` | |
| `trackingNumber` | String | **UNIQUE**, indexed | `trackingNumber` | `TR` + 9 random digits, generated when the row is **created** (drafts included) |
| `userId` | Int | FK → `User.id`, cascade delete, indexed | — | Owner. Every query is filtered by it |
| `senderName` … `senderPhone` (6 cols) | String | | `from.*` | name, street, city, postalCode, country, phone |
| `receiverName` … `receiverPhone` (6 cols) | String | | `to.*` | same six fields |
| `weight` | Float | | `package.weight` | kg |
| `length`, `width`, `height` | Float | | `package.*` | cm |
| `contentDescription` | String | `""` | `package.description` | Item description |
| `shipmentType` | String | `"Domestic"` | `service.shipmentType` | |
| `pickupMethod` | String | `"home"` | `service.pickupMethod` | `home` / `postal_office` |
| `serviceType` | String | | `service.type` | Service id, e.g. `gulf_standard` |
| `signatureRequired` | Boolean | false | `options.signature` | |
| `containsLiquid` | Boolean | false | `options.liquid` | |
| `insurance` | Boolean | false | `options.insurance` | |
| `packaging` | Boolean | false | `options.packaging` | |
| `price` | Float | | — | Copy of `totalCost` (legacy) |
| `baseCost` | Float | 0 | `rate.base` | Service + weight + **pickup fee** |
| `insuranceCost` | Float | 0 | `rate.insurance` | |
| `signatureCost` | Float | 0 | `rate.signature` | |
| `packagingCost` | Float | 0 | `rate.packaging` | |
| `totalCost` | Float | 0 | `rate.total` | Includes the liquid fee (there is **no** `liquidCost` column) |
| `isDraft` | Boolean | false | — | Copy of `status == 'draft'` |
| `status` | String | `"Pending"`, indexed | `status` | In practice only `draft` or `finalized`. The `"Pending"` default is never used |
| `createdAt` | DateTime | `now()`, indexed | `createdAt` | Used for the default sort |
| `updatedAt` | DateTime | auto-updated | `updatedAt` | |
| `estimatedDelivery` | DateTime? | null | — | ⚠️ **Never written** |
| `actualDelivery` | DateTime? | null | — | ⚠️ **Never written** (meant for "Delivered") |

Indexes: `trackingNumber`, `status`, `createdAt`, `userId`.

### 8.3 `DocChunk`
The AI documentation index. It has no relation to the other tables.

| Column | Type | Notes |
|---|---|---|
| `id` | Int PK | |
| `source` | String (indexed) | e.g. `stories/09-business-rules-stories.md`, `src/lib/rules/pricing.json` |
| `heading` | String | The nearest markdown heading, used for citations |
| `content` | String | Chunk text (about 900 chars, 120 overlap). The rules JSON is converted to prose |
| `embedding` | String | JSON array of floats (the vector). Similarity is calculated in memory |
| `createdAt` | DateTime | |

Sources indexed: every `stories/*.md` except `README.md`, plus every `src/lib/rules/*.json`.

### 8.4 Configuration data (not in the database)
Countries, services, fees and field rules live in `src/lib/rules/*.json`. **Changing them changes behaviour without a database migration.** The documentation index has to be rebuilt (`npm run ingest`) for the AI to see the change.

| File | Holds |
|---|---|
| `countries.json` | 10 countries: code, English and Arabic names, `isGulf` |
| `service-card.json` | 6 services by shipment type |
| `pricing.json` | Pickup fees by country + fallback, extra-option fees |
| `package-card.json` | Weight/dimension caps by type, package field rules |
| `sender-card.json` / `receiver-card.json` | Address field rules |
| `additional-options.json` | Option checkboxes + pickup radio |

---

## 9. When each table is written

### 9.1 `User`

| Trigger | Operation | Columns |
|---|---|---|
| `POST /api/auth/register` | **INSERT** | All columns (email lower-cased, password hashed) |
| `npm run seed` / `npm run setup` | **DELETE ALL**, then INSERT 5 seed users | All |
| `npm run reset` | Database file deleted and recreated, then seeded | All |
| Login, `/me`, every request | Read only | — |
| *Profile update* | ❌ No endpoint (an unused update helper exists in the code) | — |
| *Account deletion* | ❌ No endpoint (it would cascade-delete the user's shipments) | — |

### 9.2 `Shipment`

| Trigger | Operation | What changes | Price source |
|---|---|---|---|
| `POST /api/shipments` | **INSERT** | All content; `status='draft'`, `isDraft=true`, new `trackingNumber` | Client |
| `POST /api/shipments/draft` | **INSERT** | Same as above | Client (`rates`) |
| AI tool `create_draft_shipment` (`confirm:true`) | **INSERT** | Same as above | **Server** |
| `POST /api/shipments/finalize` | **INSERT** (draft) → **UPDATE** | Insert all content, then `status='finalized'`, `isDraft=false` | **Server** |
| `PUT /api/shipments/{id}` (drafts only) | **UPDATE** | Every content and cost column (full replace). `trackingNumber`, `status`, `userId` unchanged | Client (`rates`) |
| `POST /api/shipments/{id}/finalize` | **UPDATE** → **UPDATE** | Content + costs recalculated, then `status='finalized'`, `isDraft=false` | **Server** |
| `DELETE /api/shipments/{id}` | **DELETE** | Row removed (draft or finalized) | — |
| User deleted | **CASCADE DELETE** | All of the user's shipments (no endpoint triggers this today) | — |
| `npm run seed` | **DELETE ALL** → INSERT 6 sample shipments | See §9.4 | Hard-coded |
| `updatedAt` | Automatic on every UPDATE | | |
| `estimatedDelivery`, `actualDelivery` | Never | | |

**Status transitions in the data**
```
(INSERT) ──▶ status='draft',  isDraft=true
                │
   finalize ────┘──▶ status='finalized', isDraft=false     (one-way; no route back)
                │
   DELETE ──────┴──▶ row gone
```

### 9.3 `DocChunk`

| Trigger | Operation |
|---|---|
| `npm run ingest` (needs an API key) | Embeds every chunk first, then **DELETE ALL** + bulk INSERT. A failed embedding leaves the old index untouched |
| Retrieval (`/api/assistant/*`, `search_policy_docs`) | Read once per server process and **cached in memory**. Restart the server after ingesting |
| `npm run seed` | ❌ Not touched |
| `npm run reset` | Wiped with the database file. Run `ingest` again |

### 9.4 Seed data (`npm run seed`)
5 users (password `Test@1234`) and 6 shipments:

| Owner | Route | Service | Status | Total |
|---|---|---|---|---|
| ksa@qacart.com | Saudi Arabia → Saudi Arabia | domestic_standard | finalized | $20.50 |
| kwt@qacart.com | Kuwait → UAE | gulf_standard | finalized | $65.00 |
| jor@qacart.com | Jordan → Egypt | international_standard | finalized | $123.00 |
| jor@qacart.com | Jordan → Jordan | domestic_express | **draft** | $45.00 |
| egy@qacart.com | Egypt → Saudi Arabia | international_economy | finalized | $88.00 |
| uae@qacart.com | UAE → Kuwait | gulf_express | finalized | $95.00 |

The seed totals are hard-coded and **weren't produced by the pricing engine**, so they may not match a recalculation.

---

## 10. Endpoint summary

| Domain | Method | Path | Auth | Writes DB |
|---|---|---|---|---|
| Auth | POST | `/api/auth/register` | 🔓 | User INSERT |
| Auth | POST | `/api/auth/login` | 🔓 | — |
| Auth | POST | `/api/auth/logout` | 🔓 | — |
| Auth | GET | `/api/auth/me` | 🔒 | — |
| Rules | POST | `/api/rules/sender` | 🔓 | — |
| Rules | POST | `/api/rules/receiver` | 🔓 | — |
| Rules | POST | `/api/rules/package` | 🔓 | — |
| Rules | POST | `/api/rules/service` | 🔓 | — |
| Rules | POST | `/api/rules/additional-options` | 🔓 | — |
| Pricing | POST | `/api/rates` | 🔓 | — |
| Shipments | GET | `/api/shipments` | 🔒 | — |
| Shipments | POST | `/api/shipments` | 🔒 | Shipment INSERT |
| Shipments | POST | `/api/shipments/draft` | 🔒 | Shipment INSERT |
| Shipments | POST | `/api/shipments/finalize` | 🔒 | Shipment INSERT + UPDATE |
| Shipments | GET | `/api/shipments/{id}` | 🔒 | — |
| Shipments | PUT | `/api/shipments/{id}` | 🔒 | Shipment UPDATE |
| Shipments | POST | `/api/shipments/{id}/finalize` | 🔒 | Shipment UPDATE ×2 |
| Shipments | DELETE | `/api/shipments/{id}` | 🔒 | Shipment DELETE |
| AI | GET | `/api/agent/health` | 🔓 | — |
| AI | POST | `/api/agent/chat` | 🔒 | Shipment INSERT (only via `create_draft_shipment`) |
| AI | POST | `/api/assistant/ask` | 🔒 | — |
| AI | POST | `/api/assistant/search` | 🔒 | — |

---

## 11. Backend gaps & risks

These add to the business-level list in [10-open-issues-and-gaps.md](10-open-issues-and-gaps.md).

| # | Sev | Area | Issue | Example |
|---|---|---|---|---|
| BE1 | 🔴 | Finalize | **Sender details are taken from the request body**, not the user's profile, so the API allows any sender name or address | `POST /api/shipments/finalize` with `from.name: "Someone Else"` succeeds |
| BE2 | 🔴 | Finalize | **The service isn't checked against the shipment type** | `domestic_standard` (cheapest) on an International route is accepted and priced |
| BE3 | 🔴 | Finalize | **A client-supplied `service.shipmentType` is stored as sent.** Validation recalculates the type, but the stored value comes from the client | Sending `"Domestic"` for SA → Egypt stores `Domestic`, so list filters and stats are wrong |
| BE4 | 🟠 | Drafts | `POST /api/shipments` and `PUT /{id}` skip validation and **store prices from the client** | Draft saved with `total: 0.01` shows $0.01 in the list until it's finalized |
| BE5 | 🟠 | Edit | `PUT` is a full replace. Fields left out are wiped | A `PUT` with only `to` blanks the package and sender |
| BE6 | 🟠 | Rates | `/api/rates` applies no business rules (route block, type/service match, forced signature, pickup weight) | It quotes a Gulf → Iraq route |
| BE7 | 🟠 | Tracking | Tracking numbers are random, with no retry if a duplicate comes up | A duplicate makes the insert fail |
| BE8 | 🟠 | List | Bad `sortBy`, `page` or `limit` values cause a `500`, and there's no maximum `limit` | `?sortBy=foo` → 500 |
| BE9 | 🟡 | Errors | Several `400`/`500` responses include internal error text in `details` (and in `error` for the AI endpoints) | Database errors in `POST /api/shipments` |
| BE10 | 🟡 | Auth | 401 bodies are inconsistent (`{message}` vs `{error}`). Logout doesn't revoke the token on the server. If `JWT_SECRET` isn't set, a fallback secret is used | |
| BE11 | 🟡 | Validation | Finalize doesn't check the maximum phone (15) or postal-code (10) length, or the name characters. Registration counts phone **characters**, not digits | `John123` accepted |
| BE12 | 🟡 | Ownership errors | Edit or delete of another user's shipment returns `404`, but the stories say `401` | |
| BE13 | 🟡 | AI | The default model in the code is one the README says to avoid. The agent **can** write drafts, despite "no write access" in the stories | |
| BE14 | 🟡 | Data model | `price` copies `totalCost`, and `isDraft` copies `status`. `status` defaults to "Pending" but is never left that way. The delivery dates are never written. There's no liquid-cost column | |
| BE15 | 🟡 | Rules endpoints | The rules and rates endpoints are public, and the country isn't checked against the supported list | `{ "from": { "country": "Mars" } }` → 200 |
