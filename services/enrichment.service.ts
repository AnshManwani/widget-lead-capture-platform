/**
 * IP → Geo enrichment service with provider fallback chain.
 *
 * Two mock providers for local dev:
 * - MockProviderA: returns realistic geo data (can be toggled "down" via env)
 * - MockProviderB: always returns data as a fallback
 *
 * In production, these would be replaced with real API calls.
 */

export interface GeoData {
  country: string;
  city: string;
  region: string;
  lat: number;
  lon: number;
  provider: string;
}

interface GeoProvider {
  name: string;
  lookup: (ip: string) => Promise<GeoData>;
}

const PROVIDER_TIMEOUT_MS = 2000;

/** Wrap a provider call with a timeout */
async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Provider timeout')), ms)
    ),
  ]);
}

/** Mock Provider A — simulates a primary geo provider */
const mockProviderA: GeoProvider = {
  name: 'MockProviderA',
  async lookup(ip: string): Promise<GeoData> {
    // Check if this provider is "down"
    if (process.env.GEO_PROVIDER_A_DOWN === 'true') {
      throw new Error('MockProviderA is down (simulated)');
    }

    const hash = ip.split('.').reduce((acc, octet) => {
      const parsed = parseInt(octet || '0', 10);
      return acc + (isNaN(parsed) ? 1 : parsed);
    }, 0);
    const cities = [
      { city: 'San Francisco', region: 'California', country: 'US', lat: 37.7749, lon: -122.4194 },
      { city: 'New York', region: 'New York', country: 'US', lat: 40.7128, lon: -74.006 },
      { city: 'London', region: 'England', country: 'GB', lat: 51.5074, lon: -0.1278 },
      { city: 'Tokyo', region: 'Tokyo', country: 'JP', lat: 35.6762, lon: 139.6503 },
      { city: 'Berlin', region: 'Berlin', country: 'DE', lat: 52.52, lon: 13.405 },
    ];
    const selected = cities[hash % cities.length];

    return { ...selected, provider: 'MockProviderA' };
  },
};

/** Mock Provider B — simulates a fallback geo provider */
const mockProviderB: GeoProvider = {
  name: 'MockProviderB',
  async lookup(ip: string): Promise<GeoData> {
    const hash = ip.split('.').reduce((acc, octet) => {
      const parsed = parseInt(octet || '0', 10);
      return acc + (isNaN(parsed) ? 1 : parsed);
    }, 0);
    const cities = [
      { city: 'Sydney', region: 'NSW', country: 'AU', lat: -33.8688, lon: 151.2093 },
      { city: 'Toronto', region: 'Ontario', country: 'CA', lat: 43.6532, lon: -79.3832 },
      { city: 'Paris', region: 'Île-de-France', country: 'FR', lat: 48.8566, lon: 2.3522 },
      { city: 'Mumbai', region: 'Maharashtra', country: 'IN', lat: 19.076, lon: 72.8777 },
      { city: 'São Paulo', region: 'São Paulo', country: 'BR', lat: -23.5505, lon: -46.6333 },
    ];
    const selected = cities[hash % cities.length];

    return { ...selected, provider: 'MockProviderB' };
  },
};

/** The ordered fallback chain of providers */
const providers: GeoProvider[] = [mockProviderA, mockProviderB];

/**
 * Enrich an IP address with geolocation data.
 * Tries each provider in order; returns null if all fail.
 */
export async function enrichIP(ip: string): Promise<GeoData | null> {
  for (const provider of providers) {
    try {
      const result = await withTimeout(provider.lookup(ip), PROVIDER_TIMEOUT_MS);
      return result;
    } catch (error) {
      console.warn(
        `Geo provider ${provider.name} failed for IP ${ip}:`,
        error instanceof Error ? error.message : error
      );
    }
  }

  console.warn(`All geo providers failed for IP ${ip}`);
  return null;
}

// Export for testing
export { providers, mockProviderA, mockProviderB };
