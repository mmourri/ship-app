import type { Locator, Page } from '@playwright/test'

export class ShipmentsPage {
  readonly heading: Locator = this.page.getByTestId('shipments-heading')
  readonly successMessage: Locator = this.page.getByTestId('shipments-success-message')
  readonly rows: Locator = this.page.getByTestId('shipments-table-row')
  readonly trackingNumberCells: Locator = this.page.getByTestId('shipments-tracking-number-cell')
  readonly senderCells: Locator = this.page.getByTestId('shipments-sender-cell')
  readonly receiverCells: Locator = this.page.getByTestId('shipments-receiver-cell')
  readonly destinationCells: Locator = this.page.getByTestId('shipments-destination-cell')
  readonly typeCells: Locator = this.page.getByTestId('shipments-type-cell')
  readonly statusCells: Locator = this.page.getByTestId('shipments-status-cell')
  readonly promoDialog: Locator = this.page.getByTestId('promo-dialog')
  readonly promoCloseButton: Locator = this.page.getByTestId('promo-close-button')

  constructor(private readonly page: Page) {}

  /** The "Special Offer!" promo pops up at random; close it whenever it blocks the page. */
  async dismissPromoWhenShown() {
    await this.page.addLocatorHandler(this.promoDialog, async () => {
      await this.promoCloseButton.click()
    })
  }
}
