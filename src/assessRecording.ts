import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import { API_URL } from './api';
import { trackApiPerformance } from './monitoring';

export type Grade = { score: number; transcript: string; reason: string; suggestion: string };

export async function assessRecording(uri: string, question: string, signal: AbortSignal): Promise<Grade> {
  const body = new FormData();
  body.append('question', question);
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri, { signal })).blob();
    body.append('audio', blob, blob.type.includes('mp4') ? 'answer.m4a' : 'answer.webm');
  } else {
    const file = new File(uri);
    const bytes = await file.bytes();
    const type = file.type && file.type.startsWith('audio/') ? file.type : 'audio/mp4';
    const name = file.name || 'answer.m4a';
    body.append('audio', { name, type, bytes: async () => bytes } as unknown as Blob);
  }
  const startedAt = Date.now();
  const response = await fetch(API_URL + '/api/assessments', { method: 'POST', body, signal });
  trackApiPerformance('/api/assessments', Date.now() - startedAt, response.ok, response.status);
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw Error(typeof result?.message === 'string' && response.status !== 404 ? result.message : 'Chấm điểm AI chưa khả dụng. Hãy thử lại sau.');
  }
  if (!Number.isInteger(result?.score) || result.score < 0 || result.score > 10 ||
      ![result.reason, result.suggestion, result.transcript].every(value => typeof value === 'string' && value.trim()))
    throw Error('Kết quả AI chưa hợp lệ. Hãy thử lại.');
  return result;
}
