import * as Sentry from '@sentry/react-native';
import type { ComponentType } from 'react';

type AttributeValue = string | number | boolean;
export type TelemetryAttributes = Record<string, AttributeValue>;

let initialized = false;

function isTestEnvironment(): boolean {
  return typeof process !== 'undefined' && process.env?.NODE_ENV === 'test';
}

export function initMonitoring(): void {
  if (initialized || isTestEnvironment()) return;
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim();
  if (!dsn) return;

  Sentry.init({
    dsn,
    tracesSampleRate: 1.0,
    enableAutoSessionTracking: true,
    sendDefaultPii: false,
    environment: typeof __DEV__ !== 'undefined' && __DEV__ ? 'development' : 'production',
  });
  initialized = true;
}

export function wrapRoot<P extends Record<string, unknown>>(
  RootComponent: ComponentType<P>,
): ComponentType<P> {
  if (isTestEnvironment()) return RootComponent;
  return Sentry.wrap(RootComponent);
}

export function setMonitoringUser(userId: string | null): void {
  if (isTestEnvironment()) return;
  Sentry.setUser(userId ? { id: userId } : null);
  Sentry.setTag('auth_mode', userId ? 'authenticated' : 'guest');
}

export function trackFeatureEvent(
  eventName: string,
  attributes?: TelemetryAttributes,
): void {
  if (isTestEnvironment()) return;
  Sentry.addBreadcrumb({
    category: 'feature',
    message: eventName,
    data: attributes,
    level: 'info',
  });
  Sentry.metrics?.count?.(
    eventName,
    1,
    attributes ? { attributes } : undefined,
  );
}

export function trackApiPerformance(
  endpoint: string,
  durationMs: number,
  ok: boolean,
  status?: number,
): void {
  if (isTestEnvironment()) return;
  const attributes: TelemetryAttributes = {
    endpoint,
    ok,
    ...(status !== undefined ? { status } : {}),
  };
  Sentry.addBreadcrumb({
    category: 'api',
    message: `${endpoint} (${durationMs}ms)`,
    data: attributes,
    level: ok ? 'info' : 'warning',
  });
  Sentry.metrics?.distribution?.('api.response_time', durationMs, {
    unit: 'millisecond',
    attributes,
  });
  Sentry.metrics?.count?.('api.requests', 1, { attributes });
}

export function captureAppError(
  context: string,
  error: unknown,
  extra?: TelemetryAttributes,
): void {
  if (isTestEnvironment()) return;
  const normalized =
    error instanceof Error ? error : new Error(String(error));
  Sentry.captureException(normalized, {
    tags: { context },
    extra,
  });
}
