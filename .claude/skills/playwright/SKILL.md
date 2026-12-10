---
name: playwright
description: Add one positive (happy-path) Playwright E2E test for a ShipTest feature, in the project's Page Object Model style under playwright/. Adds missing data-testid attributes to the Svelte components, creates or extends page objects, components and static API clients (for preparation steps such as login), writes the spec in boxed test.step blocks, runs it until it passes, and stops for the user's approval before committing. Usage `/playwright <feature>`, e.g. `/playwright login flow`, `/playwright create shipment`, `/playwright logout`.
argument-hint: "<feature>"
---

# Add a Playwright happy-path test for ShipTest

**Input:** `$ARGUMENTS`, the feature or flow (for example `login flow`). If it's empty, ask for it and stop.

**Output:** exactly **one positive test** for the main user journey of that feature. No negative tests, no validation-error tests, no edge cases.

Project root: `/home/murry/WorkSpace/vibe_testing/gh/ship-app`

## Rules (non-negotiable)

1. Everything lives under `playwright/`:
   - `playwright/pages/` holds page objects, named `<name>.page.ts` with class `<Name>Page`. The `/` page is `HomePage` in `home.page.ts`.
   - `playwright/components/` holds parts shared across pages, named `<name>.component.ts` with class `<Name>Component`, for example `SidebarComponent`.
   - `playwright/clients/` holds API clients, named `<name>.client.ts` with a static class `<Name>Client`, for example `AuthClient`.
   - `playwright/tests/` holds specs, one per feature, named `<feature>.spec.ts`.
2. **Locators use `getByTestId()` only.** If an element has no `data-testid`, add one to the Svelte component in `src/`. Add the attribute only and change nothing else. Name it `<area>-<element>-<type>`, for example `login-email-input`, `login-submit-button` or `sidebar-user-name`.
3. **Use only auto-retrying assertions:** `await expect(locator).toBeVisible() / toHaveText() / toHaveValue() / toContainText() / toHaveCount()` and `await expect(page).toHaveURL()`. For an API response from a preparation step, use `await expect(response).toBeOK()`. Never `expect(value).toBe(...)`, `isVisible()` checks or `waitForTimeout`.
4. **Test data lives in the test.** Page objects and clients take data as parameters and hold none.
5. **Assertions live in the test.** Page objects only expose locators and actions, clients only send requests and return the `APIResponse`. Neither calls `expect`.
6. **Preparation goes through the API; only the flow under test goes through the UI.** A step that only sets the scene (create a user, log in, create a draft to edit, ...) is not what the test checks, and it already has its own UI test. Do it with an API client, never by clicking through the UI. If no client covers that step, create or extend one (see "API client style"). Examples:

   | Test | Preparation via API | Flow via UI |
   |---|---|---|
   | Create a draft shipment | register a fresh user, log in | fill the shipment form, save as draft |
   | Edit a draft | register, log in, create the draft | open the draft, change it, save |
   | Log out | register, log in | click Log Out |
   | Log in | — (login *is* the flow) | log in through the form |

7. **Use the right request context.**
   - `page.request` shares the browser's cookie jar: use it for the **login**, so the page is logged in automatically, and for any call that must run as the logged-in user.
   - The standalone `request` fixture has its own cookies: use it for pure data setup that must not log the browser in, such as **registering** the user.
8. **Tests are atomic.** No test depends on another or on order. A test that needs a fresh user registers it inside the test with `AuthClient.register(request, …)`, using a unique email made from `Date.now()` and a random suffix. To use an existing account, use the seed accounts (`ksa@qacart.com` / `Test@1234`, see `knowledge-base/03-customer-accounts.md`), but only for read-only checks. A test that creates, edits or deletes data uses a fresh user. Never change seed data in a way another test relies on.
9. **Every spec is split into steps.** Wrap each business action in `await test.step('<business action>', async () => { … }, { box: true })`. Name steps in business language ("Fill in the Jordan receiver", "Log in via API"), put each step's checks inside it, and end with a "Verify …" step for the outcome. `{ box: true }` makes a failure point at the step line in the spec.
10. **Reuse before creating.** Extend an existing page object, component or client instead of duplicating locators or requests.
11. Write in TypeScript and keep it type-clean.

## Page object style (follow exactly)

Locators are fields at the top. The constructor is empty and only takes `page`. This relies on `"useDefineForClassFields": false` in `playwright/tsconfig.json`; keep that setting.

```ts
import type { Locator, Page } from '@playwright/test'
import { SidebarComponent } from '../components/sidebar.component'

export class LoginPage {
  readonly emailInput: Locator = this.page.getByTestId('login-email-input')
  readonly passwordInput: Locator = this.page.getByTestId('login-password-input')
  readonly submitButton: Locator = this.page.getByTestId('login-submit-button')

  constructor(private readonly page: Page) {}

  async goto() {
    // Wait for SvelteKit to hydrate; filling earlier can be reset (e.g. <select>).
    await this.page.goto('/login', { waitUntil: 'networkidle' })
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email)
    await this.passwordInput.fill(password)
    await this.submitButton.click()
  }
}
```

Components follow the same shape, as in `playwright/components/sidebar.component.ts`. A page that shows a component exposes it as a field, `readonly sidebar: SidebarComponent = new SidebarComponent(this.page)`, as in `playwright/pages/home.page.ts`.

### Patterns already in the suite (reuse them)

**Parameterized locator.** When one locator depends on data (a service, a row), expose a method that returns a `Locator`, as in `HomePage`:

```ts
/** Service radio by id with dashes, e.g. 'domestic-standard'. */
serviceRadio(serviceId: string): Locator {
  return this.page.getByTestId(`service-${serviceId}-radio`)
}

async selectService(serviceId: string) {
  await this.serviceRadio(serviceId).check()
}
```

**Generated form fields.** The receiver and package cards are drawn by one loop in `src/lib/components/DynamicCard.svelte`, so their testids are built from the field name in kebab case: `receiverName` → `receiver-name-input`, `receiverCountry` → `receiver-country-select`, `weight` → `weight-input`. Don't add per-field testids there; use the generated names. Fill the receiver **country first**, because it decides whether the street is required. A later card unlocks only when the earlier one is complete, and `fill()` waits for that, so no extra wait is needed.

**Random overlay.** The "Special Offer!" promo dialog appears at random on `/shipments` and blocks clicks. Close it with a locator handler in the page object, registered before the action that leads to that page, as in `ShipmentsPage`:

```ts
readonly promoDialog: Locator = this.page.getByTestId('promo-dialog')
readonly promoCloseButton: Locator = this.page.getByTestId('promo-close-button')

/** The "Special Offer!" promo pops up at random; close it whenever it blocks the page. */
async dismissPromoWhenShown() {
  await this.page.addLocatorHandler(this.promoDialog, async () => {
    await this.promoCloseButton.click()
  })
}
```

## API client style (follow exactly)

A client is a **static** class: no constructor, no state. Each method takes the request context (`APIRequestContext`) as its **first argument**, sends one request and returns the `APIResponse`. The test picks the context (`request` or `page.request`, rule 7) and asserts `toBeOK()`. Get each endpoint's body and responses from `knowledge-base/13-backend-and-api-reference.md`.

Existing client, `playwright/clients/auth.client.ts`:

```ts
import type { APIRequestContext, APIResponse } from '@playwright/test'

export type RegisterData = {
  email: string
  password: string
  fullName: string
  phone: string
  country: string
  city: string
  street: string
  postalCode: string
}

export class AuthClient {
  static async register(request: APIRequestContext, user: RegisterData): Promise<APIResponse> {
    return request.post('/api/auth/register', { data: user })
  }

  static async login(request: APIRequestContext, email: string, password: string): Promise<APIResponse> {
    return request.post('/api/auth/login', { data: { email, password } })
  }
}
```

Example of a new client, created when a test needs a prepared shipment (e.g. an "edit draft" test). Define `ShipmentPayload` from `13-backend-and-api-reference.md` (§4.3 `POST /api/shipments/draft`, nested ShipmentPayload):

```ts
// playwright/clients/shipment.client.ts
import type { APIRequestContext, APIResponse } from '@playwright/test'

export class ShipmentClient {
  static async createDraft(request: APIRequestContext, shipment: ShipmentPayload): Promise<APIResponse> {
    return request.post('/api/shipments/draft', { data: shipment })
  }

  static async delete(request: APIRequestContext, id: number): Promise<APIResponse> {
    return request.delete(`/api/shipments/${id}`)
  }
}
```

Call it with `page.request` after the API login, so it runs as that user. Read the created id from the response in the test: `const { shipment } = await response.json()`.

## Spec style (follow exactly)

Two models: `playwright/tests/login.spec.ts` (a UI-only flow) and `playwright/tests/create-draft-shipment.spec.ts` (API preparation, then the UI flow).

UI-only flow, when the feature itself is the first step:

```ts
import { test, expect } from '@playwright/test'
import { LoginPage } from '../pages/login.page'
import { HomePage } from '../pages/home.page'

test('should log in an existing customer and show their account on the home page', async ({ page }) => {
  // Test data: a seed account, used read-only.
  const email = 'ksa@qacart.com'
  const password = 'Test@1234'
  const fullName = 'Khalid Al-Otaibi'

  const loginPage = new LoginPage(page)
  const homePage = new HomePage(page)

  await test.step('Open the login page', async () => {
    await loginPage.goto()
  }, { box: true })

  await test.step('Log in with valid credentials', async () => {
    await loginPage.login(email, password)
  }, { box: true })

  await test.step('Verify the customer lands on the home page', async () => {
    await expect(page).toHaveURL('/')
    await expect(homePage.heading).toBeVisible()
    await expect(homePage.sidebar.userName).toHaveText(fullName)
    await expect(homePage.sidebar.userEmail).toHaveText(email)
  }, { box: true })
})
```

API preparation, then the flow under test:

```ts
import { test, expect } from '@playwright/test'
import { HomePage } from '../pages/home.page'
import { ShipmentsPage } from '../pages/shipments.page'
import { AuthClient } from '../clients/auth.client'

test('should save a domestic Jordan to Jordan shipment as a draft', async ({ page, request }) => {
  // Test data: a fresh Jordan sender, so the new draft never touches seed data.
  const sender = {
    email: `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@qacart.com`,
    password: 'Test@1234',
    fullName: 'Omar Haddad',
    phone: '0791234567',
    country: 'Jordan',
    city: 'Amman',
    street: 'Rainbow Street 10',
    postalCode: '11118',
  }
  const receiver = {
    fullName: 'Lina Khoury',
    phone: '0781234567',
    country: 'Jordan',
    city: 'Irbid',
    street: 'University Street 5',
    postalCode: '21110',
  }
  const pkg = { weight: '5', length: '30', width: '20', height: '15' }
  const service = 'domestic-standard'
  // Domestic Standard $15 + 5 kg x $0.50 + Jordan home pickup $12 + forced signature $5
  const expectedTotal = '$34.50'

  const homePage = new HomePage(page)
  const shipmentsPage = new ShipmentsPage(page)

  // Preparation via API: login is covered by its own UI test, so skip its UI here.
  // Register with the standalone `request` (its cookies never reach the browser),
  // then log in with `page.request`, which shares the page's cookies.
  await test.step('Register a new Jordan customer via API', async () => {
    const response = await AuthClient.register(request, sender)
    await expect(response).toBeOK()
  }, { box: true })

  await test.step('Log in via API', async () => {
    const response = await AuthClient.login(page.request, sender.email, sender.password)
    await expect(response).toBeOK()
  }, { box: true })

  // The flow under test, via the UI.
  await test.step('Open the create shipment page', async () => {
    await homePage.goto()
  }, { box: true })

  await test.step('Fill in the Jordan receiver', async () => {
    await homePage.fillReceiver(receiver)
  }, { box: true })

  await test.step('Fill in the package details', async () => {
    await homePage.fillPackage(pkg)
  }, { box: true })

  await test.step('Select Domestic Standard and check the price', async () => {
    await homePage.selectService(service)
    await expect(homePage.totalPrice).toHaveText(expectedTotal)
  }, { box: true })

  await test.step('Save the shipment as a draft', async () => {
    await shipmentsPage.dismissPromoWhenShown()
    await homePage.saveAsDraft()
  }, { box: true })

  await test.step('Verify the draft appears in My Shipments', async () => {
    await expect(page).toHaveURL('/shipments?success=true')
    await expect(shipmentsPage.successMessage).toHaveText('Shipment saved successfully!')
    await expect(shipmentsPage.rows).toHaveCount(1)
    await expect(shipmentsPage.trackingNumberCells).toHaveText('-')
    await expect(shipmentsPage.senderCells).toHaveText(sender.fullName)
    await expect(shipmentsPage.receiverCells).toHaveText(receiver.fullName)
    await expect(shipmentsPage.destinationCells).toHaveText(`${receiver.city}, ${receiver.country}`)
    await expect(shipmentsPage.typeCells).toHaveText('Domestic')
    await expect(shipmentsPage.statusCells).toHaveText('Draft')
  }, { box: true })
})
```

Compute the expected price from the business rules (`knowledge-base/06-services-and-pricing.md`), write the formula as a comment, and assert it.

- Name the test `should <outcome> …`, in business language.
- Use a flat `test(...)`. Add a `test.describe` only when the file holds more than one test.
- Assert the **business outcome** of the journey: the URL, the page shown and the data visible to the user. Don't only check that a click happened.

## Workflow

1. **Understand the flow.**
   - Read `knowledge-base/README.md`, then grep the feature in `knowledge-base/` for its happy path and valid data.
   - `14-frontend-and-ui-reference.md` gives the pages, fields and buttons. Business rules such as routes, fees and limits tell you which data is valid.
   - Find the Svelte files involved: `src/routes/**` and `src/lib/components/**`.
   - Split the journey into **preparation** (API) and the **flow under test** (UI). For each preparation step, find its endpoint in `13-backend-and-api-reference.md`.
2. **Take stock of what exists.**
   - List `playwright/pages`, `playwright/components`, `playwright/clients` and `playwright/tests`.
   - Grep `src/` for `data-testid`.
   - Decide what to reuse, what to extend and what to create, including any missing client method.
3. **Add any missing `data-testid`** to the components, then run `npm run check`. It must stay at 0 errors.
4. **Write or extend the clients, page objects and components**, then the spec in boxed steps, using the styles above.
5. **Verify, all three must pass:**
   - `npx tsc -p playwright/tsconfig.json` type-checks clean.
   - `npm run test:e2e -- <feature>.spec.ts --reporter=list` passes.
   - `npm run test:e2e -- <feature>.spec.ts --reporter=list --repeat-each=3` passes, which shows the test isn't flaky and doesn't depend on another.

   If a run fails, read the screenshot and `error-context.md` under `playwright/test-results/`, find the root cause and fix it. Never add sleeps and never weaken an assertion to make it pass.
6. **Stop for approval. Don't commit.** Report:
   - files created or changed, including any `src/` testid changes and new clients
   - the test name, its steps, which ones run via API, and what it asserts
   - the pass result
   - how to run it: `npm run test:e2e`, or the "Playwright Test for VSCode" extension, never Code Runner

   Commit only when the user says so, on the current feature branch, with a short message such as `Add login main-journey Playwright test`.
