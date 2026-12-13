/** Where the hub listens when REACT_APP_HUB_URL is not set. */
export const DEFAULT_HUB_URL = 'http://localhost:8080';

/** The settings hubBaseUrl reads. */
export interface HubEnvironment {
  REACT_APP_HUB_URL?: string;
}

/**
 * The hub's base URL from REACT_APP_HUB_URL, without a trailing slash. The
 * default argument names the variable literally so react-scripts inlines it
 * at build time.
 */
export const hubBaseUrl = (
  env: HubEnvironment = { REACT_APP_HUB_URL: process.env.REACT_APP_HUB_URL }
): string => (env.REACT_APP_HUB_URL?.trim() || DEFAULT_HUB_URL).replace(/\/+$/, '');
