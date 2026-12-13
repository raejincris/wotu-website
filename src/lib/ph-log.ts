/**
 * Dedicated PostHog log emitter. Only lines sent through `phLog` leave the browser —
 * console output and the app's other code are NOT forwarded (no `captureConsoleLogs`).
 *
 * The snippet loads posthog-js asynchronously, so `posthog.logger` may not exist yet when a
 * line is emitted; retry a few times in the background and never block or throw.
 * Attributes must never contain PII, form contents or secrets.
 */
type Level = 'info' | 'warn' | 'error';

export function phLog(level: Level, message: string, attributes: Record<string, unknown> = {}, attempt = 0): void {
  try {
    const logger = (window as any).posthog?.logger;
    if (logger && typeof logger[level] === 'function') {
      logger[level](message, { page_path: location.pathname, ...attributes });
    } else if (attempt < 5 && (window as any).posthog) {
      setTimeout(() => phLog(level, message, attributes, attempt + 1), 1000);
    }
  } catch {
    // Logging must never affect the page.
  }
}
