/**
 * Sports Data Service — Provider Factory
 *
 * Selects the active data provider based on the SPORTS_DATA_PROVIDER env var.
 *
 * Supported values:
 *   mock  (default) — reads from the local database
 *   live            — calls an external sports API (see liveProvider.js)
 *
 * Fallback behaviour:
 *   If SPORTS_DATA_PROVIDER=live but the live provider throws (e.g. not yet
 *   implemented, key missing, API down), the service automatically falls back
 *   to the mock provider and logs a warning. This means the sports page always
 *   has something to show, even when the live API is misconfigured.
 *
 * Usage (inside a route handler):
 *   import { getSportsData } from '../services/sportsData/index.js';
 *   const matches = await getSportsData.getMatches();
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * TO ADD A NEW PROVIDER
 * ─────────────────────────────────────────────────────────────────────────────
 * 1. Create providers/yourProvider.js that exports getMatches() (and any
 *    other methods you want to support).
 * 2. Add a case for it in the switch block below.
 * 3. Set SPORTS_DATA_PROVIDER=your-name in .env.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import * as mockProvider from './providers/mockProvider.js';
import * as liveProvider from './providers/liveProvider.js';

const PROVIDER_NAME = (process.env.SPORTS_DATA_PROVIDER || 'mock').toLowerCase().trim();

function resolveProvider() {
  switch (PROVIDER_NAME) {
    case 'live':
      return liveProvider;

    case 'mock':
    default:
      return mockProvider;
  }
}

const activeProvider = resolveProvider();

/* Log which provider is active at startup (once, not per request) */
console.log(`[sportsData] provider="${PROVIDER_NAME}"`);

/**
 * Wraps the active provider so every method has automatic mock fallback.
 * If the live provider fails for any reason, mock data is returned and
 * the error is printed — the request never returns a 500 due to an API outage.
 */
export const getSportsData = {
  /**
   * Returns all available matches, normalized to the standard Match shape.
   * @returns {Promise<import('./providers/mockProvider.js').Match[]>}
   */
  async getMatches() {
    try {
      return await activeProvider.getMatches();
    } catch (err) {
      if (PROVIDER_NAME !== 'mock') {
        console.warn(
          `[sportsData] Live provider failed — falling back to mock. Reason: ${err.message}`
        );
        return await mockProvider.getMatches();
      }
      throw err; /* mock itself failing is a real error, propagate it */
    }
  },
};
