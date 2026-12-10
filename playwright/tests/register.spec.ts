import { test, expect } from '@playwright/test'
import { RegisterPage } from '../pages/register.page'
import { HomePage } from '../pages/home.page'

test('should register a new customer and log them in automatically', async ({ page }) => {
  // Test data: a unique email keeps every run independent.
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@qacart.com`
  const password = 'Test@1234'
  const personalInfo = {
    fullName: 'Ahmed Alharbi',
    phone: '0501234567',
    country: 'Saudi Arabia',
    city: 'Riyadh',
    postalCode: '12345',
    street: 'King Fahd Road 12',
  }

  const registerPage = new RegisterPage(page)
  const homePage = new HomePage(page)

  await test.step('Open the sign up page', async () => {
    await registerPage.goto()
  }, { box: true })

  await test.step('Fill in the account information', async () => {
    await registerPage.fillAccountInfo(email, password, password)
  }, { box: true })

  await test.step('Fill in the personal information', async () => {
    await registerPage.fillPersonalInfo(personalInfo)
  }, { box: true })

  await test.step('Submit the sign up form', async () => {
    await registerPage.submit()
  }, { box: true })

  await test.step('Verify the customer is logged in on the home page', async () => {
    await expect(page).toHaveURL('/')
    await expect(homePage.heading).toBeVisible()
    await expect(homePage.sidebar.userName).toHaveText(personalInfo.fullName)
    await expect(homePage.sidebar.userEmail).toHaveText(email)
  }, { box: true })
})
