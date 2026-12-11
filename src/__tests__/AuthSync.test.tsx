/// <reference types="jest" />
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import App from '../../App';
import AuthScreen from '../AuthScreen';
import {
  AUTH_SESSION_KEY,
  AuthHttpError,
  AuthSession,
  isUnauthorizedError,
  login,
  readAuthSession,
  syncProgress,
} from '../auth';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));
jest.mock('../api', () => ({
  API_URL: 'https://example.test',
  fetchLearningContent: jest.fn(async () => [{
    id: 'intro',
    number: 'BÀI 01',
    title: 'Giới thiệu bản thân',
    subtitle: 'Giới thiệu',
    icon: '',
    color: '#4F46E5',
    prompts: [{
      id: 'q0',
      question: 'Tell me about yourself.',
      vietnamese: 'Giới thiệu bản thân.',
      phrase: '',
      meaning: '',
      answer: '',
      translation: '',
    }],
  }]),
}));
jest.mock('../PracticeScreen', () => {
  const { View } = require('react-native');
  return function MockPractice() {
    return <View />;
  };
});

const PROGRESS_KEY = '@interview-english/software-intern/v1';
const TIMESTAMPS_KEY = `${PROGRESS_KEY}/timestamps`;

const futureSession: AuthSession = {
  token: 'a'.repeat(64),
  user: { id: 'user-1', email: 'user1@example.com' },
  expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(AsyncStorage.getItem).mockResolvedValue(null);
  jest.mocked(AsyncStorage.setItem).mockResolvedValue();
  jest.mocked(AsyncStorage.removeItem).mockResolvedValue();
});

test('readAuthSession returns null for expired or malformed sessions', async () => {
  jest.mocked(AsyncStorage.getItem).mockResolvedValueOnce(JSON.stringify({
    ...futureSession,
    expiresAt: new Date(Date.now() - 1000).toISOString(),
  }));
  expect(await readAuthSession()).toBeNull();

  jest.mocked(AsyncStorage.getItem).mockResolvedValueOnce('{broken-json');
  expect(await readAuthSession()).toBeNull();
});

test('requestJson handles non-JSON error responses and preserves HTTP 401 status', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = jest.fn(async () => ({
    ok: false,
    status: 401,
    json: async () => {
      throw new SyntaxError('Unexpected token <');
    },
  })) as unknown as typeof fetch;

  try {
    let caught: unknown;
    try {
      await login('user@example.com', 'password123');
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(AuthHttpError);
    expect(isUnauthorizedError(caught)).toBe(true);
    expect((caught as Error).message).toContain('401');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('syncProgress merges remote and local progress using updatedAt timestamps', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = jest.fn(async (_url, init) => {
    if (init?.method === 'PUT') {
      return { ok: true, status: 200, json: async () => [] };
    }
    return {
      ok: true,
      status: 200,
      json: async () => [
        {
          lessonId: 'intro',
          promptId: 'q0',
          status: 'spoke',
          updatedAt: '2026-12-01T10:00:00.000Z',
        },
        {
          lessonId: 'intro',
          promptId: 'q1',
          status: 'review',
          updatedAt: '2026-11-30T09:00:00.000Z',
        },
      ],
    };
  }) as unknown as typeof fetch;

  try {
    const merged = await syncProgress(
      futureSession,
      { 'intro:q0': 'review', 'intro:q1': 'spoke' },
      {
        'intro:q0': '2026-12-01T08:00:00.000Z',
        'intro:q1': '2026-12-01T09:00:00.000Z',
      },
    );
    expect(merged.progress).toEqual({ 'intro:q0': 'spoke', 'intro:q1': 'spoke' });
    expect(merged.timestamps['intro:q0']).toBe('2026-12-01T10:00:00.000Z');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('AuthScreen validates email and password locally before calling backend', async () => {
  const originalFetch = globalThis.fetch;
  const fetchSpy = jest.fn();
  globalThis.fetch = fetchSpy as unknown as typeof fetch;

  try {
    const onAuthenticated = jest.fn().mockResolvedValue(undefined);
    const onContinueAsGuest = jest.fn();
    await render(<AuthScreen onAuthenticated={onAuthenticated} onContinueAsGuest={onContinueAsGuest} />);

    await fireEvent.changeText(screen.getByLabelText('Email'), 'invalid-email');
    await fireEvent.changeText(screen.getByLabelText('Mật khẩu'), '12345678');
    await fireEvent.press(screen.getByRole('button', { name: 'Đăng nhập' }));
    expect(screen.getByText('Vui lòng nhập địa chỉ email hợp lệ.')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Email'), 'learner@example.com');
    await fireEvent.changeText(screen.getByLabelText('Mật khẩu'), 'short');
    await fireEvent.press(screen.getByRole('button', { name: 'Đăng nhập' }));
    expect(screen.getByText('Mật khẩu cần ít nhất 8 ký tự.')).toBeTruthy();
    expect(fetchSpy).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByText('Tiếp tục không cần tài khoản'));
    expect(onContinueAsGuest).toHaveBeenCalledTimes(1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('logging out clears auth session and local progress so it does not leak to another account', async () => {
  const originalFetch = globalThis.fetch;
  const storage: Record<string, string> = {
    [AUTH_SESSION_KEY]: JSON.stringify(futureSession),
    [PROGRESS_KEY]: JSON.stringify({ 'intro:q0': 'spoke' }),
    [TIMESTAMPS_KEY]: JSON.stringify({ 'intro:q0': '2026-12-01T10:00:00.000Z' }),
  };
  jest.mocked(AsyncStorage.getItem).mockImplementation(async (key) => storage[key] ?? null);
  jest.mocked(AsyncStorage.setItem).mockImplementation(async (key, val) => { storage[key] = val; });
  jest.mocked(AsyncStorage.removeItem).mockImplementation(async (key) => { delete storage[key]; });

  globalThis.fetch = jest.fn(async (_url, init) => ({
    ok: true,
    status: 200,
    json: async () => (init?.method === 'GET' ? [{
      lessonId: 'intro',
      promptId: 'q0',
      status: 'spoke',
      updatedAt: '2026-12-01T10:00:00.000Z',
    }] : []),
  })) as unknown as typeof fetch;

  try {
    await render(<App />);
    await screen.findByText(`Đã đăng nhập: ${futureSession.user.email}`);
    expect(screen.getByLabelText('Xem 1 câu đã nói được')).toBeTruthy();

    await fireEvent.press(screen.getByText('Đăng xuất'));
    await screen.findByText('Đăng nhập / đăng ký');
    expect(storage[AUTH_SESSION_KEY]).toBeUndefined();
    expect(JSON.parse(storage[PROGRESS_KEY])).toEqual({});
    expect(JSON.parse(storage[TIMESTAMPS_KEY])).toEqual({});
    expect(screen.getByLabelText('Xem 0 câu đã nói được')).toBeTruthy();
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('unauthorized 401 during startup sync clears dead session while preserving local progress', async () => {
  const originalFetch = globalThis.fetch;
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const storage: Record<string, string> = {
    [AUTH_SESSION_KEY]: JSON.stringify(futureSession),
    [PROGRESS_KEY]: JSON.stringify({ 'intro:q0': 'review' }),
  };
  jest.mocked(AsyncStorage.getItem).mockImplementation(async (key) => storage[key] ?? null);
  jest.mocked(AsyncStorage.removeItem).mockImplementation(async (key) => { delete storage[key]; });

  globalThis.fetch = jest.fn(async () => ({
    ok: false,
    status: 401,
    json: async () => ({ message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' }),
  })) as unknown as typeof fetch;

  try {
    await render(<App />);
    await screen.findByText('Đăng nhập / đăng ký');
    await waitFor(() => {
      expect(alert).toHaveBeenCalledWith('Phiên đăng nhập đã hết hạn', expect.any(String));
    });
    expect(storage[AUTH_SESSION_KEY]).toBeUndefined();
    expect(screen.getByLabelText('Xem 1 câu cần luyện lại')).toBeTruthy();
  } finally {
    alert.mockRestore();
    globalThis.fetch = originalFetch;
  }
});
