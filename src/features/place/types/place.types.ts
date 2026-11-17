export interface Attribution { provider: string; providerUri: string }
export interface PlaceResult { provider: string; externalPlaceId: string; name: string; address: string; latitude: number | null; longitude: number | null; mapUri: string | null; categories: string[]; attributions: Attribution[] }
export interface Place { id: string; place: PlaceResult; updatedAt: string }
export interface Destination { areaId: string; name: string; address: string; latitude: number; longitude: number }
export interface SearchParams { q: string; areaId?: string; latitude?: number; longitude?: number; radiusMeters?: number; offset?: number; limit?: number }
