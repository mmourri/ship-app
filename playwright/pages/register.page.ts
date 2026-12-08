import type { Locator, Page } from '@playwright/test'

export type PersonalInfo = {
  fullName: string
  phone: string
  country: string
  city: string
  postalCode: string
  street: string
}

export class RegisterPage {
  readonly emailInput: Locator = this.page.getByTestId('register-email-input')
  readonly passwordInput: Locator = this.page.getByTestId('register-password-input')
  readonly confirmPasswordInput: Locator = this.page.getByTestId('register-confirm-password-input')
  readonly fullNameInput: Locator = this.page.getByTestId('register-full-name-input')
  readonly phoneInput: Locator = this.page.getByTestId('register-phone-input')
  readonly countrySelect: Locator = this.page.getByTestId('register-country-select')
  readonly cityInput: Locator = this.page.getByTestId('register-city-input')
  readonly postalCodeInput: Locator = this.page.getByTestId('register-postal-code-input')
  readonly streetInput: Locator = this.page.getByTestId('register-street-input')
  readonly submitButton: Locator = this.page.getByTestId('register-submit-button')

  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/register')
  }

  async fillAccountInfo(email: string, password: string, confirmPassword: string) {
    await this.emailInput.fill(email)
    await this.passwordInput.fill(password)
    await this.confirmPasswordInput.fill(confirmPassword)
  }

  async fillPersonalInfo(info: PersonalInfo) {
    await this.fullNameInput.fill(info.fullName)
    await this.phoneInput.fill(info.phone)
    await this.countrySelect.selectOption(info.country)
    await this.cityInput.fill(info.city)
    await this.postalCodeInput.fill(info.postalCode)
    await this.streetInput.fill(info.street)
  }

  async submit() {
    await this.submitButton.click()
  }
}
