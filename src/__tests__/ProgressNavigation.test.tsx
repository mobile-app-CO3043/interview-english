import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import App from '../../App';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(), setItem: jest.fn(),
}));
jest.mock('../api', () => ({
  fetchLearningContent: jest.fn(async () => [{
    id: 'intro', number: 'BÀI 01', title: 'Giới thiệu bản thân',
    subtitle: 'Giới thiệu', icon: '', color: '#4F46E5',
    prompts: ['First question?', 'Second question?', 'Third question?'].map((question, i) => ({
      id: `q${i}`, question, vietnamese: `Câu ${i + 1}`, phrase: '', meaning: '', answer: '', translation: '',
    })),
  }]),
}));
jest.mock('../PracticeScreen', () => {
  const { View, Text, Pressable } = require('react-native');
  return function MockPractice({ prompt, onMark, onBack }: {
    prompt: { question: string }; onMark: (status: string) => Promise<void>; onBack: () => void;
  }) {
    return <View><Text>{`Đang luyện: ${prompt.question}`}</Text>
      <Pressable onPress={() => { void onMark('spoke'); }}><Text>Lưu đã nói được</Text></Pressable>
      <Pressable onPress={onBack}><Text>Trở về danh sách</Text></Pressable>
    </View>;
  };
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(AsyncStorage.getItem).mockResolvedValue(JSON.stringify({
    'intro:q0': 'spoke', 'intro:q1': 'review', 'deleted:old': 'spoke',
  }));
  jest.mocked(AsyncStorage.setItem).mockResolvedValue();
});

test('filters saved statuses, excludes obsolete progress and opens the exact selected question', async () => {
  await render(<App />);
  await screen.findByText('Xem tiến độ từng câu');
  await fireEvent.press(screen.getByLabelText('Xem 1 câu cần luyện lại'));
  expect(screen.getByText('Cần luyện lại (1)')).toBeTruthy();
  expect(screen.getByText('Đã nói được (1)')).toBeTruthy();
  expect(screen.getByText('Chưa luyện (1)')).toBeTruthy();
  expect(screen.queryByText('First question?')).toBeNull();
  await fireEvent.press(screen.getByText('Second question?'));
  expect(screen.getByText('Đang luyện: Second question?')).toBeTruthy();
  await fireEvent.press(screen.getByText('Trở về danh sách'));
  expect(screen.getByText('Second question?')).toBeTruthy();
  expect(screen.queryByText('First question?')).toBeNull();
});

test('saving from a filtered list returns to that filter and persists the changed result', async () => {
  await render(<App />);
  await screen.findByText('Xem tiến độ từng câu');
  await fireEvent.press(screen.getByLabelText('Xem 1 câu cần luyện lại'));
  await fireEvent.press(screen.getByText('Second question?'));
  await fireEvent.press(screen.getByText('Lưu đã nói được'));
  await screen.findByText('Chưa có câu trong mục này');
  expect(screen.getByText('Cần luyện lại (0)')).toBeTruthy();
  await fireEvent.press(screen.getByText('Đã nói được (2)'));
  expect(screen.getByText('Second question?')).toBeTruthy();
  const writes = jest.mocked(AsyncStorage.setItem).mock.calls.filter(([key]) =>
    key === '@interview-english/software-intern/v1');
  expect(JSON.parse(writes[0][1])).toMatchObject({ 'intro:q0': 'spoke', 'intro:q1': 'spoke' });
});

test('failed save stays in practice and leaves the existing result unchanged', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  try {
    await render(<App />);
    await screen.findByText('Xem tiến độ từng câu');
    await fireEvent.press(screen.getByLabelText('Xem 1 câu cần luyện lại'));
    await fireEvent.press(screen.getByText('Second question?'));
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('Storage full'));
    await fireEvent.press(screen.getByText('Lưu đã nói được'));
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Chưa lưu được tiến độ', expect.any(String)));
    expect(screen.getByText('Đang luyện: Second question?')).toBeTruthy();
    await fireEvent.press(screen.getByText('Trở về danh sách'));
    expect(screen.getByText('Cần luyện lại (1)')).toBeTruthy();
    expect(screen.getByText('Second question?')).toBeTruthy();
  } finally { alert.mockRestore(); }
});

test('resumes an unseen question, then recommends review after a successful save', async () => {
  await render(<App />);
  await screen.findByText('Tiếp tục câu chưa luyện');
  await fireEvent.press(screen.getByText('Giới thiệu bản thân'));
  expect(screen.getByText('Đang luyện: Third question?')).toBeTruthy();
  await fireEvent.press(screen.getByText('Lưu đã nói được'));
  await screen.findByText('Đã lưu kết quả luyện nói');
  expect(screen.getByText('Ôn một câu cần luyện lại')).toBeTruthy();
  await fireEvent.press(screen.getByText('Ôn một câu cần luyện lại'));
  expect(screen.getByText('Đang luyện: Second question?')).toBeTruthy();
  await fireEvent.press(screen.getByText('Lưu đã nói được'));
  await screen.findByText('Bạn đã hoàn thành tất cả câu hiện có');
  expect(screen.queryByText('Ôn một câu cần luyện lại')).toBeNull();
});
