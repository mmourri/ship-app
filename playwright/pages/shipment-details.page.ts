import type { Locator, Page } from '@playwright/test'

/** Shipment detail page, `/shipments/{id}`. */
export class ShipmentDetailsPage {
  readonly heading: Locator = this.page.getByTestId('shipment-details-heading')
  readonly statusChip: Locator = this.page.getByTestId('shipment-details-status-chip')
  readonly finalizeButton: Locator = this.page.getByTestId('shipment-details-finalize-button')
  readonly repeatLink: Locator = this.page.getByTestId('shipment-details-repeat-link')
  readonly totalCost: Locator = this.page.getByTestId('shipment-details-total-text')

  constructor(private readonly page: Page) {}

  async goto(id: number) {
    // Wait for SvelteKit to hydrate, so the Finalize click runs its handler.
    await this.page.goto(`/shipments/${id}`, { waitUntil: 'networkidle' })
  }

  async finalize() {
    await this.finalizeButton.click()
  }
}
