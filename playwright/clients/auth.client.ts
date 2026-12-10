import type { APIRequestContext, APIResponse } from '@playwright/test'

export type RegisterData = {
  email: string
  password: string
  fullName: string
  phone: string
  country: string
  city: string
  street: string
  postalCode: string
}

/**
 * Auth API steps for UI tests. Pass `page.request` to log the browser in:
 * it shares the page's cookie jar, so the session cookie reaches the page.
 */
export class AuthClient {
  static async register(request: APIRequestContext, user: RegisterData): Promise<APIResponse> {
    return request.post('/api/auth/register', { data: user })
  }

  static async login(request: APIRequestContext, email: string, password: string): Promise<APIResponse> {
    return request.post('/api/auth/login', { data: { email, password } })
  }
}
