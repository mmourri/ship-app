import type { Locator, Page } from '@playwright/test'

export class LoginPage {
  readonly emailInput: Locator = this.page.getByTestId('login-email-input')
  readonly passwordInput: Locator = this.page.getByTestId('login-password-input')
  readonly submitButton: Locator = this.page.getByTestId('login-submit-button')

  constructor(private readonly page: Page) {}

  async goto() {
    // Wait for SvelteKit to hydrate; submitting earlier does a native form post instead.
    await this.page.goto('/login', { waitUntil: 'networkidle' })
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email)
    await this.passwordInput.fill(password)
    await this.submitButton.click()
  }
}
