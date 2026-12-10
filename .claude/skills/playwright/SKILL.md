---
name: playwright
description: Add one positive (happy-path) Playwright E2E test for a ShipTest feature, in the project's Page Object Model style under playwright/. Adds missing data-testid attributes to the Svelte components, creates or extends page objects and components, writes the spec, runs it until it passes, and stops for the user's approval before committing. Usage `/playwright <feature>`, e.g. `/playwright login flow`, `/playwright create shipment`, `/playwright logout`.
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
   - `playwright/tests/` holds specs, one per feature, named `<feature>.spec.ts`.
2. **Locators use `getByTestId()` only.** If an element has no `data-testid`, add one to the Svelte component in `src/`. Add the attribute only and change nothing else. Name it `<area>-<element>-<type>`, for example `login-email-input`, `login-submit-button` or `sidebar-user-name`.
3. **Use only auto-retrying assertions:** `await expect(locator).toBeVisible() / toHaveText() / toHaveValue() / toContainText() / toHaveCount()` and `await expect(page).toHaveURL()`. Never `expect(value).toBe(...)`, `isVisible()` checks or `waitForTimeout`.
4. **Test data lives in the test.** Page objects take data as parameters and hold none.
5. **Assertions live in the test.** Page objects only expose locators and actions, and never call `expect`.
6. **Tests are atomic.** No test depends on another or on order. A test that needs a fresh user registers it inside the test, through the UI or with `page.request.post('/api/auth/register', …)`, using a unique email made from `Date.now()` and a random suffix. To use an existing account, use the seed accounts (`ksa@qacart.com` / `Test@1234`, see `knowledge-base/03-customer-accounts.md`), but only for read-only checks. Never change seed data in a way another test relies on.
7. **Reuse before creating.** Extend an existing page object or component instead of duplicating locators.
8. Write in TypeScript and keep it type-clean.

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

## Spec style (follow exactly)

Model it on `playwright/tests/register.spec.ts`:

```ts
import { test, expect } from '@playwright/test'
import { LoginPage } from '../pages/login.page'
import { HomePage } from '../pages/home.page'

test('should log in with valid credentials and land on the home page', async ({ page }) => {
  // Test data
  const email = 'ksa@qacart.com'
  const password = 'Test@1234'

  const loginPage = new LoginPage(page)
  const homePage = new HomePage(page)

  await loginPage.goto()
  await loginPage.login(email, password)

  await expect(page).toHaveURL('/')
  await expect(homePage.heading).toBeVisible()
  await expect(homePage.sidebar.userEmail).toHaveText(email)
})
```

- Name the test `should <outcome> …`, in business language.
- Use a flat `test(...)`. Add a `test.describe` only when the file holds more than one test.
- Assert the **business outcome** of the journey: the URL, the page shown and the data visible to the user. Don't only check that a click happened.

## Workflow

1. **Understand the flow.**
   - Read `knowledge-base/README.md`, then grep the feature in `knowledge-base/` for its happy path and valid data.
   - `14-frontend-and-ui-reference.md` gives the pages, fields and buttons. Business rules such as routes, fees and limits tell you which data is valid.
   - Find the Svelte files involved: `src/routes/**` and `src/lib/components/**`.
2. **Take stock of what exists.**
   - List `playwright/pages`, `playwright/components` and `playwright/tests`.
   - Grep `src/` for `data-testid`.
   - Decide what to reuse, what to extend and what to create.
3. **Add any missing `data-testid`** to the components, then run `npm run check`. It must stay at 0 errors.
4. **Write or extend the page objects and components**, then the spec, using the styles above.
5. **Verify, all three must pass:**
   - `npx tsc -p playwright/tsconfig.json` type-checks clean.
   - `npm run test:e2e -- <feature>.spec.ts --reporter=list` passes.
   - `npm run test:e2e -- <feature>.spec.ts --reporter=list --repeat-each=3` passes, which shows the test isn't flaky and doesn't depend on another.

   If a run fails, read the screenshot and `error-context.md` under `playwright/test-results/`, find the root cause and fix it. Never add sleeps and never weaken an assertion to make it pass.
6. **Stop for approval. Don't commit.** Report:
   - files created or changed, including any `src/` testid changes
   - the test name and what it asserts
   - the pass result
   - how to run it: `npm run test:e2e`, or the "Playwright Test for VSCode" extension, never Code Runner

   Commit only when the user says so, on the current feature branch, with a short message such as `Add login main-journey Playwright test`.
