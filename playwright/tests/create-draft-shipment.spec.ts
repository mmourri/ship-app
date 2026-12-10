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

  // API setup: login is covered by its own UI test, so skip its UI here.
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
