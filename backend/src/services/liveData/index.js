/**
 * Live Data Service — Provider Factory
 *
 * Selects the active in-play data provider via LIVE_DATA_PROVIDER in .env.
 *
 * Supported values:
 *   mock  (default) — in-memory simulation of live matches
 *   real            — connects to an external in-play API (see realLiveProvider.js)
 *
 * Fallback behaviour:
 *   If LIVE_DATA_PROVIDER=real but the real provider throws (e.g. API key missing,
 *   service down), the service automatically falls back to mock data and logs a warning.
 *   The endpoint always returns something — never a 500 due to a third-party outage.
 *
 * Usage in a route handler:
 *   import { getLiveData } from '../services/liveData/index.js';
 *   const matches = await getLiveData.getLiveMatches();
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * TO ADD A NEW PROVIDER
 * ─────────────────────────────────────────────────────────────────────────────
 * 1. Create providers/yourProvider.js that exports getLiveMatches().
 * 2. Add a case for it in the switch block below.
 * 3. Set LIVE_DATA_PROVIDER=your-name in .env.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import * as mockProvider from './providers/mockLiveProvider.js';
import * as realProvider from './providers/realLiveProvider.js';

const PROVIDER_NAME = (process.env.LIVE_DATA_PROVIDER || 'mock').toLowerCase().trim();

function resolveProvider() {
  switch (PROVIDER_NAME) {
    case 'real':
      return realProvider;
    case 'mock':
    default:
      return mockProvider;
  }
}

const activeProvider = resolveProvider();

console.log(`[liveData] provider="${PROVIDER_NAME}"`);

/**
 * Wraps the active provider with automatic mock fallback.
 * If the real provider fails for any reason, mock data is returned and
 * the error is printed — the request never 500s due to an API outage.
 */
export const getLiveData = {
  /**
   * Returns all currently live matches with their in-play markets.
   * @returns {Promise<import('./providers/mockLiveProvider.js').LiveMatch[]>}
   */
  async getLiveMatches() {
    try {
      return await activeProvider.getLiveMatches();
    } catch (err) {
      if (PROVIDER_NAME !== 'mock') {
        console.warn(
          `[liveData] Real provider failed — falling back to mock. Reason: ${err.message}`
        );
        return await mockProvider.getLiveMatches();
      }
      throw err;
    }
  },
};
