import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePracticeAudio } from './usePracticeAudio';
import { assessRecording, Grade } from './assessRecording';
import { captureAppError, trackFeatureEvent } from './monitoring';
import { getPracticeGuidance, PracticeGuidance } from './practiceGuidance';

type Props = {
  title: string;
  number: string;
  color: string;
  index: number;
  total: number;
  prompt: {
    question: string;
    vietnamese: string;
    phrase: string;
    meaning: string;
    answer: string;
    translation: string;
    guidance?: PracticeGuidance | null;
  };
  onBack: () => void;
  onMark: (status: 'spoke' | 'review') => Promise<void>;
};

function Action({ label, onPress, disabled = false, primary = false, color = '#4F46E5' }: {
  label: string; onPress: () => void; disabled?: boolean; primary?: boolean; color?: string;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
    onPress={onPress} style={[s.button, primary && { backgroundColor: color, borderColor: color }, disabled && s.disabled]}>
    <Text style={[s.buttonText, primary && s.white]}>{label}</Text>
  </Pressable>;
}

export default function PracticeScreen({ title, number, color, index, total, prompt, onBack, onMark }: Props) {
  const [showAnswer, setShowAnswer] = useState(false);
  const [showTools, setShowTools] = useState(false);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const guidance = getPracticeGuidance(prompt.question, prompt.guidance);
  const [isSaving, setIsSaving] = useState(false);
  const savingLock = useRef(false);
  const audio = usePracticeAudio();
  const back = useRef(() => {});
  back.current = () => {
    if (savingLock.current) return;
    request.current?.abort();
    void audio.leave(onBack);
   };
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      back.current();
      return true;
    });
    return () => subscription.remove();
  }, []);
  const blocked = audio.busy || audio.isRecording || isSaving || grading;
  const compactQuestion = audio.isRecording || grading;
  const seconds = Math.floor(audio.durationMillis / 1000);
  const timer = `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
  const listen = (key: string, text: string, label: string) => <Action
    label={audio.speakingKey === key ? '■ Dừng đọc mẫu' : label}
    disabled={blocked} onPress={() => { void audio.speak(key, text); }} />;

  async function submitRecording() {
    if (!audio.recordingUri || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setGrading(true);
    setGradeError('');
    const timeout = setTimeout(() => controller.abort(), 90000);
    try {
      const result = await assessRecording(audio.recordingUri, prompt.question, controller.signal);
      if (!controller.signal.aborted) {
        setGrade(result);
        trackFeatureEvent('practice.grade_submitted', { status: 'success', score: result.score });
      }
    } catch (error) {
      if (controller.signal.aborted) {
        trackFeatureEvent('practice.grade_submitted', { status: 'aborted' });
      } else {
        trackFeatureEvent('practice.grade_submitted', { status: 'error' });
        captureAppError('assess_recording', error);
      }
      setGradeError(controller.signal.aborted ? 'Đã dừng yêu cầu chấm điểm. Bạn có thể gửi lại.' :
        error instanceof Error ? error.message : 'Chưa kết nối được với máy chủ.');
    } finally {
      clearTimeout(timeout);
      request.current = null;
      setGrading(false);
    }
  }

  async function saveGrade() {
    if (!grade || savingLock.current) return;
    savingLock.current = true;
    setIsSaving(true);
    try {
      await onMark(grade.score >= 7 ? 'spoke' : 'review');
    } finally {
      savingLock.current = false;
      setIsSaving(false);
    }
  }
  return <SafeAreaView style={s.screen}>
    <StatusBar style="dark" />
    <View style={s.header}>
      <Pressable accessibilityRole="button" onPress={() => back.current()} hitSlop={10} disabled={audio.busy || isSaving}>
        <Text style={s.back}>‹ Quay lại bài học</Text>
      </Pressable>
      <Text style={[s.number, { color }]}>{number}</Text>
      <Text style={s.title}>{title}</Text>
      <Text style={s.muted}>Câu {index + 1}/{total}</Text>
    </View>
    <View style={s.track}><View style={[s.fill, { width: `${((index + 1) / total) * 100}%`, backgroundColor: color }]} /></View>
    <ScrollView contentContainerStyle={s.content}>
      <View style={[s.card, { borderWidth: 2, borderColor: color }]}>
        {/* Khi ghi âm, giữ câu hỏi và ẩn các phần phụ. */}
        {!compactQuestion && (
          <Text style={s.label}>CÂU HỎI PHỎNG VẤN</Text>
        )}

        <Text style={compactQuestion ? s.phrase : s.question}>
          {prompt.question}
        </Text>

        {!compactQuestion && (
          <>
            <Text style={s.translation}>{prompt.vietnamese}</Text>
            {listen('question', prompt.question, '🔊 Nghe câu hỏi')}
          </>
        )}
      </View>

      {!showAnswer && <View style={[s.card, s.recorder]}>
        {/* Đổi màu và hướng dẫn theo trạng thái ghi âm. */}
        <Text
          style={[
            s.cardTitle,
            audio.isRecording && { color: '#DC2626' },
          ]}
        >
          {audio.isRecording
            ? '● Đang ghi âm'
            : grading
              ? '⏳ AI đang chấm điểm…'
              : audio.recordingUri
                ? '✓ Đã có bản thu'
                : '🎙️ Luyện câu trả lời của bạn'}
        </Text>

        {!grade && <Text style={s.body}>
          {audio.isRecording
            ? 'Bạn có thể dừng bất cứ lúc nào để nghe lại câu trả lời.'
            : grading
              ? 'Hệ thống đang chuyển bản thu thành văn bản và đánh giá nội dung câu trả lời.'
              : audio.recordingUri
                ? 'Bấm gửi để chuyển bản thu qua máy chủ đến Gemini và chấm nội dung câu trả lời.'
                : 'Thử nói 20–30 giây bằng trải nghiệm của bạn. Mỗi lượt ghi âm tối đa 60 giây.'}
        </Text>}
        {grading && <ActivityIndicator size="small" color={color} style={s.spinner} />}
        {audio.isRecording && <Text style={s.timer}>{timer} / 01:00</Text>}
        {!!audio.recordingUri && !audio.isRecording && (grade ? <View style={s.gradeCard} accessibilityLiveRegion="polite">
          <View style={s.gradeHeader}>
            <Text accessibilityRole="header" style={s.cardTitle}>Điểm nội dung: {grade.score}/10</Text>
            <Text style={[s.gradeBadge, grade.score >= 7 ? s.gradeBadgeSpoke : s.gradeBadgeReview]}>
              {grade.score >= 7 ? 'Đã nói được' : 'Cần luyện lại'}
            </Text>
          </View>
          <Text style={s.translation}>{grade.reason}</Text>
          <Text style={s.phrase}>Thử ở lượt sau</Text>
          <Text style={s.translation}>{grade.suggestion}</Text>
          <Text style={s.notice}>AI nghe được: {grade.transcript}</Text>
          <Text style={s.notice}>Trạng thái: {grade.score >= 7 ? 'Đã nói được' : 'Cần luyện lại'} · Ngưỡng 7/10</Text>
          <Action label="Lưu trạng thái luyện tập" primary color={color} disabled={blocked} onPress={() => void saveGrade()} />
        </View> : <Action label={grading ? 'Đang chấm điểm…' : 'Gửi bản thu để AI chấm điểm'} primary color={color}
          disabled={blocked} onPress={() => void submitRecording()} />)}
        {!!gradeError && <Text accessibilityRole="alert" style={s.error}>{gradeError}</Text>}
        <Action label={audio.isRecording ? '■ Dừng ghi âm' : audio.recordingUri ? '🎙️ Ghi âm lại' : '🎙️ Bắt đầu ghi âm'}
          disabled={audio.busy || isSaving || grading}
          primary={!audio.recordingUri || audio.isRecording}
          color={audio.isRecording ? '#DC2626' : color}
          onPress={() => {
            setShowTools(false);
            setGrade(null);
            setGradeError('');
            trackFeatureEvent(audio.isRecording ? 'practice.recording_stopped' : 'practice.recording_started');
            void (audio.isRecording ? audio.stopRecording() : audio.startRecording());
          }} />
        {!!audio.recordingUri && !audio.isRecording && <Action label={showTools ? 'Ẩn tùy chọn bản thu' : 'Tùy chọn bản thu'} disabled={blocked} onPress={() => setShowTools(!showTools)} />}
        {!!audio.recordingUri && showTools && <View style={s.row}>
          <Action label={audio.playing ? '■ Dừng nghe' : '▶ Nghe lại bản thu'} disabled={blocked || !audio.playbackReady}
            onPress={() => { void audio.replay(); }} />
          <Action label="Xóa bản thu" disabled={blocked} onPress={() => { setShowTools(false); setGrade(null); setGradeError(''); void audio.removeRecording(); }} />
        </View>}
        {!!audio.error && (
          <Text style={s.error} accessibilityRole="alert">
            {audio.error}
          </Text>
        )}
        {audio.busy && <Text style={s.notice} accessibilityLiveRegion="polite">Đang xử lý âm thanh…</Text>}

        </View>}

        {/* Hiện lỗi âm thanh khi đang mở phần xem gợi ý/câu mẫu. */}
        {showAnswer && !!audio.error && (
          <Text style={s.error} accessibilityRole="alert">
            {audio.error}
          </Text>
        )}

        {/* Nút phụ mở câu trả lời mẫu. */}
      {!showAnswer ? (!audio.isRecording && (!audio.recordingUri || showTools) && <Action label="Xem câu trả lời mẫu" disabled={blocked}
        onPress={() => {
          trackFeatureEvent('practice.sample_viewed');
          setShowAnswer(true);
        }} />) : <View>
        <View style={s.card}>
          <Text style={s.cardTitle}>Khung trả lời của bạn</Text>
          <Text style={s.translation}>Dùng các bước này để sắp xếp ý, thay dấu … bằng trải nghiệm thật. Không cần học thuộc mẫu.</Text>
          {guidance.steps.map((step, i) => <View key={step.title} style={s.guideStep}>
            <Text style={s.phrase}>{i + 1}. {step.title}</Text>
            <Text style={s.translation}>{step.starter}</Text>
          </View>)}
        </View>
        <View style={s.card}>
          <Text style={s.label}>CỤM TỪ TRỌNG TÂM</Text>
          <Text style={s.phrase}>{prompt.phrase}</Text>
          <Text style={s.translation}>{prompt.meaning}</Text>
          {listen('phrase', prompt.phrase, '🔊 Nghe cụm từ')}
        </View>
        <View style={[s.card, s.sample]}>
          <Text style={s.label}>MẪU TRẢ LỜI THAM KHẢO</Text>
          <Text style={s.answer}>{prompt.answer}</Text>
          <Text style={s.translation}>{prompt.translation}</Text>
          {listen('answer', prompt.answer, '🔊 Nghe câu trả lời mẫu')}
          <Text style={s.notice}>Giọng đọc tổng hợp tiếng Anh. Hãy thay nội dung bằng kinh nghiệm thật của bạn.</Text>
        </View>
        <Action label="Ẩn gợi ý để tự nói lại" disabled={blocked} onPress={() => {
          void audio.stopListening();
          setShowAnswer(false);
        }} />
      </View>}
      {Platform.OS === 'ios' && <Text style={s.notice}>Nếu không nghe được mẫu trên iPhone, hãy tắt chế độ im lặng và tăng âm lượng.</Text>}
    </ScrollView>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  guideStep: { paddingVertical: 10, gap: 6 },
  screen: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { padding: 20, paddingBottom: 13 },
  back: { color: '#4F46E5', fontWeight: '800', marginBottom: 13 },
  number: { fontSize: 12, fontWeight: '800', marginBottom: 3 },
  title: { color: '#1E293B', fontSize: 22, fontWeight: '800', marginBottom: 4 },
  muted: { color: '#64748B', fontSize: 13 },
  track: {
    backgroundColor: '#E2E8F0',
    height: 6,
    marginHorizontal: 20,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  content: { padding: 20, paddingBottom: 34, gap: 14 },
  card: { backgroundColor: '#FFF', borderRadius: 18, padding: 20, gap: 8 },
  label: { color: '#64748B', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  question: { color: '#1E293B', fontSize: 23, fontWeight: '800', lineHeight: 31 },
  translation: { color: '#475569', fontSize: 14, lineHeight: 21 },
  recorder: { backgroundColor: '#EEF2FF' },
  cardTitle: { color: '#312E81', fontSize: 18, fontWeight: '800' },
  body: { color: '#4338CA', fontSize: 14, lineHeight: 21 },
  timer: { color: '#B91C1C', fontSize: 24, fontWeight: '800', textAlign: 'center' },
  button: {
    backgroundColor: '#FFF',
    minHeight: 52,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  buttonText: { color: '#334155', fontWeight: '800', textAlign: 'center' },
  white: { color: '#FFF' },
  disabled: { opacity: 0.45 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  notice: { color: '#64748B', fontSize: 12, lineHeight: 18, marginTop: 6 },
  error: { color: '#B91C1C', fontSize: 14, lineHeight: 21 },
  phrase: { color: '#1E293B', fontSize: 17, fontWeight: '800', lineHeight: 24 },
  sample: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0', borderWidth: 1, marginTop: 14 },
  answer: { color: '#065F46', fontSize: 16, fontWeight: '700', lineHeight: 24 },
  spinner: { alignSelf: 'flex-start', marginVertical: 4 },
  gradeCard: { backgroundColor: '#FFF', borderRadius: 16, padding: 16, gap: 8 },
  gradeHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  gradeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, fontSize: 12, fontWeight: '800' },
  gradeBadgeSpoke: { backgroundColor: '#ECFDF5', color: '#065F46' },
  gradeBadgeReview: { backgroundColor: '#FFF7ED', color: '#9A3412' },
});
