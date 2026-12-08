# 03 — Customer Accounts

## Registration (US-001)
A new customer creates an account with their personal and address details. **These details become the sender details on every shipment they create.**

| Field | Rule |
|---|---|
| Email | Required, valid format (`name@domain.tld`), **unique** (not case-sensitive) |
| Password | Required, at least **6 characters** |
| Full name | Required, at least 2 characters |
| Phone | Required, at least **10 digits** (spaces, dashes, brackets and `+` are ignored when counting) |
| Country | Required, one of the 10 supported countries |
| City | Required, at least 2 characters |
| Street | **Required for everyone at registration** (⚠️ see below) |
| Postal code | Required, 3–10 characters |

**Outcomes**
- Success: the account is created, the customer is **logged in automatically** and goes to the booking page.
- Email already used: "Email is already registered".
- Any other invalid field: the first error found is shown.

⚠️ The story's business note says the street "depends on country (required for Gulf countries)", but the acceptance criteria and the system make it mandatory for every country.

## Login (US-002)
- Email and password are both required.
- Wrong email **or** wrong password gives the same message: **"Invalid email or password"**. The system never reveals which one was wrong.
- A loading indicator shows while the login is being checked.

## Session (US-005, US-006, US-118)
- A login lasts **30 days** and survives closing the browser.
- There is **no automatic renewal**. After 30 days the customer must log in again.
- Only `/login` and `/register` are public. Every other page sends a visitor who isn't logged in to the login page. After logging in, the customer returns to the page they first asked for.

## Logout (US-003)
- Ends the session on that device and goes back to the login page.

## Profile (US-004)
- The customer can view their registered details. The password is never shown or returned.
- The profile is the **only source of sender information**. Sender fields are read-only in the booking form. To change them, the customer has to change their profile.
- ⚠️ No profile-edit feature is described or implemented, so in practice a customer cannot change their sender address after registering.

## Seed accounts (training data)

| Account | Country | Password |
|---|---|---|
| ksa@qacart.com | Saudi Arabia | Test@1234 |
| uae@qacart.com | UAE | Test@1234 |
| kwt@qacart.com | Kuwait | Test@1234 |
| jor@qacart.com | Jordan | Test@1234 |
| egy@qacart.com | Egypt | Test@1234 |

Each account's country changes which rules apply to it, for example the Gulf street rule, the Gulf → Iraq block and the pickup fees.

## Test scenarios
| Scenario | Expected |
|---|---|
| Register with valid data | Account created, logged in |
| Register with existing email | Rejected: already registered |
| 5-character password | Rejected |
| "notanemail" | Rejected: invalid email |
| Login with wrong password / unknown email | Same generic error |
| Visit /shipments when logged out | Sent to login |
| 31 days after login | Must log in again |
