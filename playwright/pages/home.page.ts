import type { Locator, Page } from '@playwright/test'
import { SidebarComponent } from '../components/sidebar.component'

export type ReceiverInfo = {
  fullName: string
  phone: string
  country: string
  city: string
  street: string
  postalCode: string
}

export type PackageInfo = {
  weight: string
  length: string
  width: string
  height: string
}

export class HomePage {
  readonly heading: Locator = this.page.getByTestId('home-heading')
  readonly sidebar: SidebarComponent = new SidebarComponent(this.page)

  // Receiver card
  readonly receiverNameInput: Locator = this.page.getByTestId('receiver-name-input')
  readonly receiverPhoneInput: Locator = this.page.getByTestId('receiver-phone-input')
  readonly receiverCountrySelect: Locator = this.page.getByTestId('receiver-country-select')
  readonly receiverCityInput: Locator = this.page.getByTestId('receiver-city-input')
  readonly receiverStreetInput: Locator = this.page.getByTestId('receiver-street-input')
  readonly receiverPostalCodeInput: Locator = this.page.getByTestId('receiver-postal-code-input')

  // Package card
  readonly weightInput: Locator = this.page.getByTestId('weight-input')
  readonly lengthInput: Locator = this.page.getByTestId('length-input')
  readonly widthInput: Locator = this.page.getByTestId('width-input')
  readonly heightInput: Locator = this.page.getByTestId('height-input')

  // Rate and actions
  readonly totalPrice: Locator = this.page.getByTestId('rate-total-price-text')
  readonly saveDraftButton: Locator = this.page.getByTestId('shipment-save-draft-button')

  constructor(private readonly page: Page) {}

  async goto() {
    // Wait for SvelteKit to hydrate; filling earlier can be reset (the country select).
    await this.page.goto('/', { waitUntil: 'networkidle' })
  }

  /** Service radio by id with dashes, e.g. 'domestic-standard'. */
  serviceRadio(serviceId: string): Locator {
    return this.page.getByTestId(`service-${serviceId}-radio`)
  }

  async fillReceiver(receiver: ReceiverInfo) {
    // Country first: it decides whether the street is required.
    await this.receiverCountrySelect.selectOption(receiver.country)
    await this.receiverNameInput.fill(receiver.fullName)
    await this.receiverPhoneInput.fill(receiver.phone)
    await this.receiverCityInput.fill(receiver.city)
    await this.receiverStreetInput.fill(receiver.street)
    await this.receiverPostalCodeInput.fill(receiver.postalCode)
  }

  async fillPackage(pkg: PackageInfo) {
    // These fields unlock once the receiver card is complete; fill() waits for that.
    await this.weightInput.fill(pkg.weight)
    await this.lengthInput.fill(pkg.length)
    await this.widthInput.fill(pkg.width)
    await this.heightInput.fill(pkg.height)
  }

  async selectService(serviceId: string) {
    await this.serviceRadio(serviceId).check()
  }

  async saveAsDraft() {
    await this.saveDraftButton.click()
  }
}
