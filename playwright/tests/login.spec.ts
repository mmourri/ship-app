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
