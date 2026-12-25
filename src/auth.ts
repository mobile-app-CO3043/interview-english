import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from './api';
import { trackApiPerformance } from './monitoring';

export type AuthSession = {
  token: string;
  user: { id: string; email: string };
  expiresAt: string;
};

export type ProgressStatus = 'spoke' | 'review';
export type ProgressMap = Record<string, ProgressStatus>;
export type ProgressTimestamps = Record<string, string>;

export const AUTH_SESSION_KEY = '@interview-english/auth/v1';

export class AuthHttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'AuthHttpError';
  }
}

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof AuthHttpError && error.status === 401;
}

type ProgressRecord = {
  lessonId: string;
  promptId: string;
  status: ProgressStatus;
  updatedAt: string;
};

function isAuthSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  const user = record.user;
  return typeof record.token === 'string' &&
    typeof record.expiresAt === 'string' &&
    typeof user === 'object' && user !== null &&
    typeof (user as Record<string, unknown>).id === 'string' &&
    typeof (user as Record<string, unknown>).email === 'string';
}

export async function readAuthSession(): Promise<AuthSession | null> {
  const stored = await AsyncStorage.getItem(AUTH_SESSION_KEY);
  if (!stored) return null;
  try {
    const parsed: unknown = JSON.parse(stored);
    if (!isAuthSession(parsed)) return null;
    const expiresAt = Date.parse(parsed.expiresAt);
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveAuthSession(session: AuthSession): Promise<void> {
  return AsyncStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
}

export function clearAuthSession(): Promise<void> {
  return AsyncStorage.removeItem(AUTH_SESSION_KEY);
}

async function requestJson<T>(
  path: string,
  method: 'POST' | 'GET' | 'PUT' | 'DELETE',
  body?: unknown,
  token?: string,
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90_000);
  const startedAt = Date.now();
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    trackApiPerformance(path, Date.now() - startedAt, response.ok, response.status);
  } catch (error) {
    if (controller.signal.aborted) {
      trackApiPerformance(path, Date.now() - startedAt, false, 408);
      throw new Error('Máy chủ phản hồi quá lâu. Bạn hãy thử lại.');
    }
    trackApiPerformance(path, Date.now() - startedAt, false);
    throw error;
  } finally {
    clearTimeout(timeout);
  }
  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message = typeof payload === 'object' && payload !== null &&
      'message' in payload
      ? (payload as { message?: unknown }).message
      : undefined;
    throw new AuthHttpError(
      response.status,
      Array.isArray(message)
        ? message.join(' ')
        : typeof message === 'string'
          ? message
          : `Yêu cầu thất bại. Mã HTTP: ${response.status}`,
    );
  }

  return payload as T;
}

export function register(email: string, password: string): Promise<AuthSession> {
  return requestJson<AuthSession>('/api/auth/register', 'POST', { email, password });
}

export function login(email: string, password: string): Promise<AuthSession> {
  return requestJson<AuthSession>('/api/auth/login', 'POST', { email, password });
}

export async function syncProgress(
  session: AuthSession,
  localProgress: ProgressMap,
  localTimestamps: ProgressTimestamps,
): Promise<{ progress: ProgressMap; timestamps: ProgressTimestamps }> {
  const localRecords: ProgressRecord[] = Object.entries(localProgress).map(
    ([key, status]) => {
      const separator = key.indexOf(':');
      const updatedAt = localTimestamps[key];
      return {
        lessonId: key.slice(0, separator),
        promptId: key.slice(separator + 1),
        status,
        updatedAt: updatedAt && Number.isFinite(Date.parse(updatedAt))
          ? updatedAt
          : new Date(0).toISOString(),
      };
    },
  ).filter((item) => item.lessonId && item.promptId);

  await requestJson<ProgressRecord[]>(
    '/api/progress',
    'PUT',
    { progress: localRecords },
    session.token,
  );
  const remoteRecords = await requestJson<ProgressRecord[]>(
    '/api/progress',
    'GET',
    undefined,
    session.token,
  );
  const progress = { ...localProgress };
  const timestamps = { ...localTimestamps };

  for (const item of remoteRecords) {
    if (
      typeof item.lessonId !== 'string' ||
      typeof item.promptId !== 'string' ||
      (item.status !== 'spoke' && item.status !== 'review') ||
      !Number.isFinite(Date.parse(item.updatedAt))
    ) {
      throw new Error('Dữ liệu tiến độ từ máy chủ không hợp lệ.');
    }
    const key = `${item.lessonId}:${item.promptId}`;
    const localDate = timestamps[key] ? Date.parse(timestamps[key]) : 0;
    if (Date.parse(item.updatedAt) >= localDate) {
      progress[key] = item.status;
      timestamps[key] = item.updatedAt;
    }
  }

  return { progress, timestamps };
}

export function clearRemoteProgress(session: AuthSession): Promise<{ deleted: boolean }> {
  return requestJson<{ deleted: boolean }>(
    '/api/progress',
    'DELETE',
    undefined,
    session.token,
  );
}
