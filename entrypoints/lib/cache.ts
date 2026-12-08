import type { Comparison, RatingMap } from "./compatibility";

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const RATING_CACHE_PREFIX = "double-feature:ratings:";
const COMPARISON_CACHE_PREFIX = "double-feature:comparison:";

type RatingsCacheEntry = {
  createdAt: number;
  ratings: Array<[string, number]>;
};

type ComparisonCacheEntry = {
  createdAt: number;
  result: Comparison;
};

function isFresh(createdAt: unknown) {
  return typeof createdAt === "number" && Date.now() - createdAt < CACHE_TTL_MS;
}

function ratingsKey(username: string) {
  return `${RATING_CACHE_PREFIX}${username.toLowerCase()}`;
}

function comparisonKey(firstUsername: string, secondUsername: string) {
  const pair = [firstUsername.toLowerCase(), secondUsername.toLowerCase()].sort();
  return `${COMPARISON_CACHE_PREFIX}${pair.join(":")}`;
}

export async function getCachedRatings(username: string): Promise<RatingMap | null> {
  const key = ratingsKey(username);
  const data = await browser.storage.local.get(key);
  const entry = data[key] as RatingsCacheEntry | undefined;
  if (!entry || !isFresh(entry.createdAt) || !Array.isArray(entry.ratings)) return null;
  return new Map(entry.ratings);
}

export async function cacheRatings(username: string, ratings: RatingMap) {
  if (!ratings.size) return;
  await browser.storage.local.set({
    [ratingsKey(username)]: { createdAt: Date.now(), ratings: Array.from(ratings.entries()) } satisfies RatingsCacheEntry,
  });
}

export async function getCachedComparison(firstUsername: string, secondUsername: string) {
  const key = comparisonKey(firstUsername, secondUsername);
  const data = await browser.storage.local.get(key);
  const entry = data[key] as ComparisonCacheEntry | undefined;
  return entry && isFresh(entry.createdAt) ? entry.result : null;
}

export async function cacheComparison(firstUsername: string, secondUsername: string, result: Comparison) {
  await browser.storage.local.set({
    [comparisonKey(firstUsername, secondUsername)]: { createdAt: Date.now(), result } satisfies ComparisonCacheEntry,
  });
}
