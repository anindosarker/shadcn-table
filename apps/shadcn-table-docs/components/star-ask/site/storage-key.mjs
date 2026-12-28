/**
 * The localStorage key that keeps the star ask closed in this browser
 * (spec 17, D40). The docs E2E sets it before a page loads.
 */
export const STAR_ASK_KEY = 'star-ask:dismissed';

/**
 * The localStorage key of the kept star count: `{ count?: number; at: number }`
 * as JSON, `at` in milliseconds (spec 21, D46). The docs E2E sets it before a
 * page loads.
 */
export const STAR_COUNT_KEY = 'star-ask:count';
