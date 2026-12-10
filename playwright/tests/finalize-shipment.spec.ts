import { test, expect } from '@playwright/test'
import { ShipmentDetailsPage } from '../pages/shipment-details.page'
import { AuthClient } from '../clients/auth.client'
import { ShipmentClient, type ShipmentPayload } from '../clients/shipment.client'

test('should finalize a domestic Jordan draft from its shipment page', async ({ page, request }) => {
  // Test data: a fresh Jordan sender, so finalizing never touches seed data.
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
  // Domestic Standard $15 + 5 kg x $0.50 + Jordan home pickup $12 = $29.50 base
  // + forced signature for a Jordan receiver $5 = $34.50 total
  const draft: ShipmentPayload = {
    from: {
      name: sender.fullName,
      phone: sender.phone,
      country: sender.country,
      city: sender.city,
      street: sender.street,
      postalCode: sender.postalCode,
    },
    to: {
      name: 'Lina Khoury',
      phone: '0781234567',
      country: 'Jordan',
      city: 'Irbid',
      street: 'University Street 5',
      postalCode: '21110',
    },
    package: { weight: 5, length: 30, width: 20, height: 15, description: '' },
    service: { type: 'domestic_standard', pickupMethod: 'home', shipmentType: 'Domestic' },
    additional: { signature: true, liquid: false, insurance: false, packaging: false },
    rates: { base: 29.5, insurance: 0, signature: 5, packaging: 0, total: 34.5 },
  }
  const expectedTotal = '$34.50'

  const shipmentDetailsPage = new ShipmentDetailsPage(page)
  let shipmentId = 0
  let trackingNumber = ''

  // Preparation via API: login and creating a draft have their own UI tests.
  // Register with the standalone `request` (its cookies never reach the browser),
  // then log in and create the draft with `page.request`, which shares the page's cookies.
  await test.step('Register a new Jordan customer via API', async () => {
    const response = await AuthClient.register(request, sender)
    await expect(response).toBeOK()
  }, { box: true })

  await test.step('Log in via API', async () => {
    const response = await AuthClient.login(page.request, sender.email, sender.password)
    await expect(response).toBeOK()
  }, { box: true })

  await test.step('Create a Jordan to Jordan draft shipment via API', async () => {
    const response = await ShipmentClient.createDraft(page.request, draft)
    await expect(response).toBeOK()
    const { shipment } = await response.json()
    shipmentId = shipment.id
    trackingNumber = shipment.trackingNumber
  }, { box: true })

  // The flow under test, via the UI.
  await test.step('Open the draft shipment page', async () => {
    await shipmentDetailsPage.goto(shipmentId)
    await expect(shipmentDetailsPage.heading).toHaveText(`Draft Shipment #${shipmentId}`)
    await expect(shipmentDetailsPage.statusChip).toHaveText('Draft')
  }, { box: true })

  await test.step('Finalize the shipment', async () => {
    await shipmentDetailsPage.finalize()
  }, { box: true })

  await test.step('Verify the shipment is finalized with its tracking number and price', async () => {
    await expect(page).toHaveURL(`/shipments/${shipmentId}`)
    await expect(shipmentDetailsPage.heading).toHaveText(trackingNumber)
    await expect(shipmentDetailsPage.statusChip).toHaveText('Finalized')
    await expect(shipmentDetailsPage.finalizeButton).toHaveCount(0)
    await expect(shipmentDetailsPage.repeatLink).toBeVisible()
    await expect(shipmentDetailsPage.totalCost).toHaveText(expectedTotal)
  }, { box: true })
})
