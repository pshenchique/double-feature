import type { RatingMap } from "./compatibility";
import { cacheRatings, getCachedRatings } from "./cache";

export const RESERVED_PATHS = new Set([
  "film",
  "films",
  "search",
  "signin",
  "sign-in",
  "register",
  "settings",
  "activity",
  "members",
  "popular",
  "lists",
  "diary",
  "journal",
  "about",
  "pro",
  "help",
  "api",
  "login",
  "logout",
]);

const MAX_RATING_PAGES = 40;
const USERNAME_CACHE_KEY = "double-feature:username";
const USERNAME_PATTERN = /^[A-Za-z0-9_]{2,15}$/;
const RETRYABLE_STATUS_CODES = new Set([403, 429, 503]);

let requestQueue: Promise<unknown> = Promise.resolve();

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function fetchRatingsPage(url: string) {
  // Keep both member crawls from hitting Letterboxd at once. Its floodgate can
  // return a 403 for a valid public page when multiple grid requests overlap.
  const request = requestQueue.then(async () => {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const response = await fetch(url, { credentials: "include" });
      if (response.ok) return response;
      if (!RETRYABLE_STATUS_CODES.has(response.status) || attempt === 3) {
        throw new Error(`Could not load ratings (${response.status}). Please wait a minute and try again.`);
      }

      const delay = 800 * 2 ** attempt + Math.round(Math.random() * 300);
      console.warn("[Double Feature] Letterboxd throttled a request; retrying", {
        status: response.status,
        attempt: attempt + 1,
        delay,
      });
      await wait(delay);
    }
    throw new Error("Could not load ratings.");
  });

  // A rejected request must not permanently block the queue.
  requestQueue = request.catch(() => undefined);
  return request;
}

export function getProfileUsername() {
  const canonical = document.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]',
  )?.href;
  const path = new URL(canonical ?? location.href).pathname
    .split("/")
    .filter(Boolean);
  const username = path[0];
  if (
    !username ||
    path.length !== 1 ||
    RESERVED_PATHS.has(username.toLowerCase())
  )
    return null;
  if (
    !document.body.classList.contains("profile") &&
    !document.querySelector(".profile-header, .profile-stats")
  )
    return null;
  return username;
}

function pageDocument(html: string) {
  return new DOMParser().parseFromString(html, "text/html");
}

function usernameFromSignedInCookie() {
  const value = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith("letterboxd.signed.in.as="))
    ?.split("=")
    .slice(1)
    .join("=");
  if (!value) return null;
  try {
    const username = decodeURIComponent(value).replace(/^"|"$/g, "");
    return USERNAME_PATTERN.test(username) &&
      !RESERVED_PATHS.has(username.toLowerCase())
      ? username
      : null;
  } catch {
    return null;
  }
}

export function isValidUsername(username: string) {
  return (
    USERNAME_PATTERN.test(username) &&
    !RESERVED_PATHS.has(username.toLowerCase())
  );
}

export async function getLoggedInUsername() {
  const cached = sessionStorage.getItem(USERNAME_CACHE_KEY);
  if (cached) return cached;
  const username = usernameFromSignedInCookie();
  if (!username)
    throw new Error(
      "We could not find your Letterboxd username. Refresh the page after signing in and try again.",
    );
  console.info(
    "[Double Feature] Letterboxd username from signed-in cookie:",
    username,
  );
  sessionStorage.setItem(USERNAME_CACHE_KEY, username);
  return username;
}

export function rememberUsername(username: string) {
  sessionStorage.setItem(USERNAME_CACHE_KEY, username);
}

function extractRatings(doc: Document, ratings: RatingMap) {
  const entries = Array.from(doc.querySelectorAll<HTMLElement>(".griditem"));
  let found = 0;

  entries.forEach((entry) => {
    const film = entry.querySelector<HTMLElement>(
      ".react-component[data-target-link], .react-component[data-item-link]",
    );
    // Letterboxd no longer sends `data-film-id` in film grids. Its film path is
    // stable and unique, so it is safe to use as the comparison key.
    const id = film?.dataset.targetLink ?? film?.dataset.itemLink;
    const ratingClass = entry
      .querySelector<HTMLElement>(".poster-viewingdata .rating, .rating")
      ?.className.match(/rated-(\d+)/)?.[1];
    // `rated-10` is Letterboxd's ten-point representation of a five-star score.
    const rating = ratingClass ? Number.parseInt(ratingClass, 10) / 2 : Number.NaN;
    if (id && Number.isFinite(rating) && rating > 0) {
      ratings.set(id, rating);
      found += 1;
      console.log("[Double Feature] rating found", { id, rating });
    }
  });

  console.log("[Double Feature] ratings parsed", {
    gridItems: entries.length,
    entries: entries.length,
    found,
  });
}

export async function getRatings(username: string) {
  const cachedRatings = await getCachedRatings(username);
  if (cachedRatings) {
    console.log("[Double Feature] ratings cache hit", { username, totalRatings: cachedRatings.size });
    return cachedRatings;
  }

  const ratings: RatingMap = new Map();
  let url = new URL(
    `/${encodeURIComponent(username)}/films/`,
    location.origin,
  ).href;

  for (let page = 1; page <= MAX_RATING_PAGES && url; page += 1) {
    console.log("[Double Feature] fetching ratings page", { page, url });

    const response = await fetchRatingsPage(url);
    const doc = pageDocument(await response.text());
    extractRatings(doc, ratings);
    console.log("[Double Feature] ratings page loaded", {
      username,
      page,
      totalRatings: ratings.size,
      title: doc.title,
    });
    const href = doc
      .querySelector<HTMLAnchorElement>(".paginate-nextprev .next, a.next")
      ?.getAttribute("href");
    url = href ? new URL(href, location.origin).href : "";
  }
  await cacheRatings(username, ratings);
  return ratings;
}
