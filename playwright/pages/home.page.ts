import type { Locator, Page } from '@playwright/test'
import { SidebarComponent } from '../components/sidebar.component'

export class HomePage {
  readonly heading: Locator = this.page.getByTestId('home-heading')
  readonly sidebar: SidebarComponent = new SidebarComponent(this.page)

  constructor(private readonly page: Page) {}
}
