# 02 — Geography & Shipment Classification

## Supported countries
These 10 countries are the only ones that can be selected, for both sender and receiver.

| Country | Code | Arabic name | Gulf? |
|---|---|---|---|
| Saudi Arabia | SA | المملكة العربية السعودية | ✅ |
| United Arab Emirates | AE | الإمارات العربية المتحدة | ✅ |
| Kuwait | KW | الكويت | ✅ |
| Bahrain | BH | البحرين | ✅ |
| Qatar | QA | قطر | ✅ |
| Oman | OM | عُمان | ✅ |
| Egypt | EG | مصر | ❌ |
| Jordan | JO | الأردن | ❌ |
| Lebanon | LB | لبنان | ❌ |
| Iraq | IQ | العراق | ❌ |

## Why "Gulf" matters
Whether a country is in the Gulf drives four business outcomes:
1. **Street address requirement** (see [04](04-shipment-data-capture.md))
2. **Gulf → Iraq route block** (see [05](05-compliance-and-route-rules.md))
3. **Customs item description** (see [05](05-compliance-and-route-rules.md))
4. **Shipment type**, which in turn sets the weight caps and available services

Jordan, Egypt and Iraq also have rules specific to that one country (mandatory signature; the home-pickup exception).

## Shipment type
The system sets the type automatically from the two countries. The customer never chooses it.

| Rule (checked in order) | Type | Max weight | Services |
|---|---|---|---|
| Sender country = receiver country | **Domestic** | 50 kg | Domestic Standard, Domestic Express |
| Both countries in the Gulf | **IntraGulf** | 30 kg | Gulf Standard, Gulf Express |
| Anything else | **International** | 25 kg | International Economy, International Standard |

### Classification matrix (actual behaviour)

| Sender | Receiver | Type |
|---|---|---|
| Saudi Arabia | Saudi Arabia | Domestic |
| Egypt | Egypt | Domestic |
| Saudi Arabia | UAE | IntraGulf |
| UAE | Kuwait | IntraGulf |
| Saudi Arabia | Egypt | International |
| Egypt | Saudi Arabia | International ⚠️ |
| Lebanon | Qatar | International ⚠️ |
| Egypt | Jordan | International |
| Lebanon | Iraq | International |

⚠️ **Contradiction:** the README summary and one test table say *non-Gulf → Gulf* is **IntraGulf** (30 kg cap). The detailed stories and the running system classify it as **International** (25 kg cap). The business needs to confirm which is intended. See [10](10-open-issues-and-gaps.md).

## Notes
- Domestic shipments within a non-Gulf country (for example Egypt → Egypt) are allowed and get Domestic services.
- Some dropdown text appears in both Arabic and English, and some rule messages are documented in Arabic (for example the Gulf → Iraq message). So bilingual messaging is a requirement.
