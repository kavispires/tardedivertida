function getHashUrl(url: URL) {
  return new URL(url.hash.slice(1) || '/', url.origin);
}

/**
 * Matches only the retired Daily route segments, including deep links.
 */
export function isDailyUrl(url: URL) {
  return /^\/(?:diario|daily)(?:\/|$)/.test(getHashUrl(url).pathname);
}

/**
 * Recognizes an explicit legacy opt-in in either supported query position.
 */
export function isLegacyUrl(url: URL) {
  return url.searchParams.get('legacy') === 'true' || getHashUrl(url).searchParams.get('legacy') === 'true';
}

/**
 * Carries explicit legacy access between Daily routes without storing a preference.
 */
export function preserveDailyLegacy(previousUrl: URL, nextUrl: URL) {
  const previousHash = getHashUrl(previousUrl);
  const nextHash = getHashUrl(nextUrl);

  if (
    previousUrl.origin !== nextUrl.origin ||
    !isDailyUrl(previousUrl) ||
    !isLegacyUrl(previousUrl) ||
    !isDailyUrl(nextUrl) ||
    previousHash.pathname === nextHash.pathname ||
    nextUrl.searchParams.has('legacy') ||
    nextHash.searchParams.has('legacy')
  ) {
    return nextUrl;
  }

  const result = new URL(nextUrl);
  nextHash.searchParams.set('legacy', 'true');
  result.hash = `${nextHash.pathname}${nextHash.search}${nextHash.hash}`;
  return result;
}
