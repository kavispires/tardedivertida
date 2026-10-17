import { lazy, Suspense, useSyncExternalStore } from 'react';
// Pages
import { DailyMigrationNotice } from '@pages/Daily/DailyMigrationNotice';
// Internal
import { isDailyUrl, isLegacyUrl, preserveDailyLegacy } from './utils/dailyMigration';

const FullApp = lazy(() => import('./FullApp').then((module) => ({ default: module.FullApp })));

function getLocation() {
  return window.location.href;
}

function subscribeToLocation(onChange: () => void) {
  let previousUrl = new URL(window.location.href);
  const originalPushState = window.history.pushState;
  const originalReplaceState = window.history.replaceState;

  const handlePopState = () => {
    previousUrl = new URL(window.location.href);
    onChange();
  };

  const handleChange = () => {
    const nextUrl = preserveDailyLegacy(previousUrl, new URL(window.location.href));
    if (nextUrl.href !== window.location.href) {
      originalReplaceState.call(window.history, window.history.state, '', nextUrl);
    }
    previousUrl = nextUrl;
    onChange();
  };

  const wrapHistory =
    (original: History['pushState']): History['pushState'] =>
    (data, unused, url) => {
      const nextUrl =
        url == null ? url : preserveDailyLegacy(previousUrl, new URL(url, window.location.href));
      original.call(window.history, data, unused, nextUrl);
      handleChange();
    };

  window.history.pushState = wrapHistory(originalPushState);
  window.history.replaceState = wrapHistory(originalReplaceState);
  window.addEventListener('hashchange', handleChange);
  window.addEventListener('popstate', handlePopState);

  return () => {
    window.history.pushState = originalPushState;
    window.history.replaceState = originalReplaceState;
    window.removeEventListener('hashchange', handleChange);
    window.removeEventListener('popstate', handlePopState);
  };
}

/**
 * Keeps retired Daily routes outside the application's service initialization.
 */
export function Bootstrap() {
  const location = useSyncExternalStore(subscribeToLocation, getLocation);
  const url = new URL(location);

  if (isDailyUrl(url) && !isLegacyUrl(url)) {
    return <DailyMigrationNotice />;
  }

  return (
    <Suspense fallback={null}>
      <FullApp />
    </Suspense>
  );
}
