import type { APIRequestContext, APIResponse } from '@playwright/test'

export type ShipmentAddress = {
  name: string
  phone: string
  country: string
  city: string
  street: string
  postalCode: string
}

/** Nested request body for /api/shipments/draft (13-backend-and-api-reference.md §4.3). */
export type ShipmentPayload = {
  from: ShipmentAddress
  to: ShipmentAddress
  package: { weight: number; length: number; width: number; height: number; description: string }
  service: { type: string; pickupMethod: 'home' | 'postal'; shipmentType: 'Domestic' | 'IntraGulf' | 'International' }
  additional: { signature: boolean; liquid: boolean; insurance: boolean; packaging: boolean }
  rates: { base: number; insurance: number; signature: number; packaging: number; total: number }
}

/**
 * Shipment API steps for UI tests. Pass `page.request` after the API login,
 * so the request runs as the logged-in user.
 */
export class ShipmentClient {
  static async createDraft(request: APIRequestContext, shipment: ShipmentPayload): Promise<APIResponse> {
    return request.post('/api/shipments/draft', { data: shipment })
  }
}
