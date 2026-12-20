import type { TripResponse } from '@/features/trip/types/trip.types';

const VIETNAM_PROVINCE_COORDS: Record<string, [number, number]> = {
  'ha noi': [21.0285, 105.8542],
  'ho chi minh': [10.8231, 106.6297],
  'sai gon': [10.8231, 106.6297],
  'da nang': [16.0544, 108.2022],
  'hai phong': [20.8449, 106.6881],
  'can tho': [10.0452, 105.7469],
  'da lat': [11.9404, 108.4583],
  'lam dong': [11.9404, 108.4583],
  'bao loc': [11.5479, 107.8077],
  'vung tau': [10.346, 107.0843],
  'ba ria': [10.4964, 107.1684],
  'quy nhon': [13.7829, 109.2197],
  'binh dinh': [13.7829, 109.2197],
  'nha trang': [12.2388, 109.1967],
  'khanh hoa': [12.2388, 109.1967],
  'cam ranh': [11.9214, 109.1591],
  'phu quoc': [10.2899, 103.984],
  'kien giang': [10.0125, 105.0809],
  'rach gia': [10.0125, 105.0809],
  'hoi an': [15.8801, 108.338],
  'quang nam': [15.5736, 108.474],
  'tam ky': [15.5736, 108.474],
  'hue': [16.4637, 107.5909],
  'thua thien hue': [16.4637, 107.5909],
  'sa pa': [22.3364, 103.8438],
  'sapa': [22.3364, 103.8438],
  'lao cai': [22.4809, 103.9755],
  'ha long': [20.9599, 107.0425],
  'quang ninh': [20.9599, 107.0425],
  'ninh binh': [20.2506, 105.9745],
  'trang an': [20.2506, 105.9745],
  'ha giang': [22.8233, 104.9836],
  'phan thiet': [10.9289, 108.1021],
  'mui ne': [10.9333, 108.2833],
  'binh thuan': [10.9289, 108.1021],
  'buon ma thuot': [12.6667, 108.05],
  'dak lak': [12.6667, 108.05],
  'pleiku': [13.9833, 108.0],
  'gia lai': [13.9833, 108.0],
  'kon tum': [14.3498, 108.0005],
  'tuy hoa': [13.0955, 109.3209],
  'phu yen': [13.0955, 109.3209],
  'phan rang': [11.5673, 108.9886],
  'ninh thuan': [11.5673, 108.9886],
  'dong hoi': [17.4689, 106.6223],
  'quang binh': [17.4689, 106.6223],
  'phong nha': [17.5908, 106.2833],
  'vinh': [18.6796, 105.6813],
  'nghe an': [18.6796, 105.6813],
  'ha tinh': [18.3559, 105.8877],
  'thanh hoa': [19.8067, 105.7852],
  'sam son': [19.7444, 105.9022],
  'thai nguyen': [21.5672, 105.8252],
  'lang son': [21.8537, 106.7615],
  'cao bang': [22.6657, 106.2579],
  'dien bien': [21.386, 103.023],
  'son la': [21.3256, 103.9188],
  'moc chau': [20.8492, 104.6406],
  'hoa binh': [20.8133, 105.3383],
  'mai chau': [20.6606, 105.0836],
  'yen bai': [21.7229, 104.9113],
  'mu cang chai': [21.8497, 104.0867],
  'tuyen quang': [21.8236, 105.2142],
  'bac kan': [22.147, 105.8348],
  'lai chau': [22.3964, 103.4582],
  'ca mau': [9.1768, 105.1524],
  'an giang': [10.5216, 105.1259],
  'chau doc': [10.7016, 105.1119],
  'long xuyen': [10.3864, 105.4352],
  'ben tre': [10.2434, 106.3756],
  'my tho': [10.36, 106.36],
  'tien giang': [10.36, 106.36],
  'vinh long': [10.2537, 105.9722],
  'tra vinh': [9.9347, 106.3453],
  'soc trang': [9.6025, 105.9739],
  'bac lieu': [9.2941, 105.7278],
  'tay ninh': [11.3105, 106.0983],
  'binh duong': [11.3254, 106.477],
  'bien hoa': [10.9574, 106.8427],
  'dong nai': [10.9574, 106.8427],
  'long an': [10.533, 106.4053],
  'quang ngai': [15.1214, 108.8044],
  'ly son': [15.3814, 109.1181],
  'quang tri': [16.8163, 107.1003],
  'nam dinh': [20.4388, 106.1621],
  'thai binh': [20.4463, 106.3366],
  'hai duong': [20.9373, 106.3146],
  'hung yen': [20.6464, 106.0511],
  'bac ninh': [21.1861, 106.0763],
  'bac giang': [21.2731, 106.1946],
  'vinh phuc': [21.3089, 105.6049],
  'tam dao': [21.4567, 105.6439],
  'phu tho': [21.3227, 105.402],
  'con dao': [8.6836, 106.6085],
  'phu quy': [10.5177, 108.948],
  'cat ba': [20.7278, 107.0481],
  'co to': [20.9772, 107.7689],
};

function normalizeLocationText(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\b(thanh pho|tp\.?|tinh|thi xa|huyen|quan|viet nam)\b/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isValidCoord(lat?: number | null, lng?: number | null): boolean {
  return (
    typeof lat === 'number' &&
    Number.isFinite(lat) &&
    typeof lng === 'number' &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

export function formatShortProvinceLabel(raw: string): string {
  return raw
    .replace(/^(Thành phố|TP\.?|Tỉnh)\s+/i, '')
    .trim();
}

export function resolveTripCoordinates(trip: TripResponse): [number, number] | null {
  if (isValidCoord(trip.latitude, trip.longitude)) {
    return [trip.latitude as number, trip.longitude as number];
  }

  const candidates = [trip.destination, trip.name].filter(Boolean);
  for (const candidate of candidates) {
    const normalized = normalizeLocationText(candidate);
    if (!normalized) continue;

    if (VIETNAM_PROVINCE_COORDS[normalized]) {
      return VIETNAM_PROVINCE_COORDS[normalized];
    }

    for (const [key, coords] of Object.entries(VIETNAM_PROVINCE_COORDS)) {
      if (normalized.includes(key)) {
        return coords;
      }
    }
  }

  return null;
}
