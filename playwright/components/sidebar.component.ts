import type { Locator, Page } from '@playwright/test'

export class SidebarComponent {
  readonly userName: Locator = this.page.getByTestId('sidebar-user-name')
  readonly userEmail: Locator = this.page.getByTestId('sidebar-user-email')
  readonly logoutButton: Locator = this.page.getByTestId('sidebar-logout-button')

  constructor(private readonly page: Page) {}

  async logout() {
    await this.logoutButton.click()
  }
}
