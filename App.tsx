import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Text } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AuthScreen from './src/AuthScreen';
import HomeScreen from './src/HomeScreen';
import PracticeScreen from './src/PracticeScreen';
import ProgressScreen from './src/ProgressScreen';
import SavedResultScreen from './src/SavedResultScreen';
import { fetchLearningContent } from './src/api';
import { sharedStyles as s } from './src/appStyles';
import {
  AuthSession,
  clearAuthSession,
  isUnauthorizedError,
  ProgressTimestamps,
  readAuthSession,
  saveAuthSession,
  syncProgress,
} from './src/auth';
import {
  isCachedLessons,
  LESSONS,
  Lesson,
  Progress,
  ProgressFilter,
  progressKey,
  QuestionEntry,
  Status,
} from './src/learningContent';
import {
  captureAppError,
  initMonitoring,
  setMonitoringUser,
  trackFeatureEvent,
  wrapRoot,
} from './src/monitoring';

initMonitoring();

const KEY = '@interview-english/software-intern/v1';
const PROGRESS_TIMESTAMPS_KEY = `${KEY}/timestamps`;
// Khóa lưu bản sao bài học tải từ backend.
const CONTENT_CACHE_KEY = '@interview-english/content/v1';

async function clearExpiredSession(
  onCleared: () => void,
  message: string,
  canUpdateUi = true,
) {
  await clearAuthSession().catch(() => {});
  if (!canUpdateUi) return;
  onCleared();
  Alert.alert('Phiên đăng nhập đã hết hạn', message);
}

function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

export default wrapRoot(App);

function AppContent() {
  const [progress, setProgress] = useState<Progress>({});
  const [progressTimestamps, setProgressTimestamps] = useState<ProgressTimestamps>({});
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const [showAuthScreen, setShowAuthScreen] = useState(false);
  // Dùng nội dung có sẵn làm dự phòng, thay bằng API khi tải thành công.
  const [lessons, setLessons] = useState<Lesson[]>(LESSONS);
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [showProgress, setShowProgress] = useState(false);
  const [progressFilter, setProgressFilter] = useState<ProgressFilter>('all');
  const [savedResult, setSavedResult] = useState<{ question: string; status: Status } | null>(null);
  const [loading, setLoading] = useState(true);
  // Ngăn nhiều thao tác ghi tiến độ chạy cùng lúc.
  const saving = useRef(false);

  useEffect(() => {
    if (!showAuthScreen) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setShowAuthScreen(false);
      return true;
    });
    return () => subscription.remove();
  }, [showAuthScreen]);

  useEffect(() => {
    if ((!showProgress && !savedResult) || lessonId !== null) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setSavedResult(null);
      setShowProgress(false);
      return true;
    });
    return () => subscription.remove();
  }, [showProgress, savedResult, lessonId]);

  // Tải tiến độ trên máy, đồng bộ tài khoản (nếu có) và nội dung từ backend.
  useEffect(() => {
    let active = true;

    const progressTask = (async () => {
      try {
        const [value, timestampValue] = await Promise.all([
          AsyncStorage.getItem(KEY),
          AsyncStorage.getItem(PROGRESS_TIMESTAMPS_KEY),
        ]);
        let savedProgress: Progress = {};
        let savedTimestamps: ProgressTimestamps = {};

        if (value) {
          const parsed: unknown = JSON.parse(value);
          if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            throw new Error('Dữ liệu tiến độ đã lưu không hợp lệ.');
          }
          savedProgress = Object.fromEntries(
            Object.entries(parsed).filter((entry): entry is [string, Status] =>
              entry[1] === 'spoke' || entry[1] === 'review',
            ),
          );
        }

        if (timestampValue) {
          try {
            const parsed: unknown = JSON.parse(timestampValue);
            if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
              savedTimestamps = Object.fromEntries(
                Object.entries(parsed).filter((entry): entry is [string, string] =>
                  typeof entry[1] === 'string' && Number.isFinite(Date.parse(entry[1])),
                ),
              );
            }
          } catch {
            savedTimestamps = {};
          }
        }
        if (active) {
          setProgress(savedProgress);
          setProgressTimestamps(savedTimestamps);
        }
        return { progress: savedProgress, timestamps: savedTimestamps };
      } catch (error) {
        captureAppError('load_local_progress', error);
        if (active) Alert.alert('Không thể tải tiến độ');
        return { progress: {}, timestamps: {} };
      }
    })();

    const authTask = progressTask.then(async (local) => {
      try {
        const session = await readAuthSession();
        if (!session || !active) {
          setMonitoringUser(null);
          return;
        }
        setMonitoringUser(session.user.id);
        if (active) setAuthSession(session);

        const synced = await syncProgress(session, local.progress, local.timestamps);
        await Promise.all([
          AsyncStorage.setItem(KEY, JSON.stringify(synced.progress)),
          AsyncStorage.setItem(PROGRESS_TIMESTAMPS_KEY, JSON.stringify(synced.timestamps)),
        ]);
        if (active) {
          setProgress(synced.progress);
          setProgressTimestamps(synced.timestamps);
        }
      } catch (error) {
        if (isUnauthorizedError(error)) {
          setMonitoringUser(null);
          trackFeatureEvent('auth.session_expired');
          await clearExpiredSession(
            () => setAuthSession(null),
            'Tiến độ trên thiết bị vẫn được giữ lại. Hãy đăng nhập lại để đồng bộ.',
            active,
          );
        } else if (active) {
          captureAppError('startup_progress_sync', error);
          Alert.alert(
            'Chưa đồng bộ được tiến độ',
            'Tiến độ trên thiết bị vẫn được giữ lại. Hãy kiểm tra kết nối và thử đăng nhập lại.',
          );
        }
      }
    });

    const contentTask = fetchLearningContent()
      .then(async (data) => {
        if (!active) return;
        setLessons(data);

        // Lưu riêng nội dung bài học, không ghi đè tiến độ.
        try {
          await AsyncStorage.setItem(CONTENT_CACHE_KEY, JSON.stringify(data));
        } catch {
          Alert.alert(
            'Chưa lưu được bài học trên máy',
            'Bạn vẫn có thể học nội dung vừa tải, nhưng bản mới chưa được lưu để dùng khi mất mạng.',
          );
        }
      })
      .catch(async () => {
        if (!active) return;
        try {
          const saved = await AsyncStorage.getItem(CONTENT_CACHE_KEY);
          if (!active) return;
          if (saved !== null) {
            const cached: unknown = JSON.parse(saved);
            if (!isCachedLessons(cached)) {
              throw new Error('Bản lưu bài học không hợp lệ.');
            }
            setLessons(cached);
            Alert.alert(
              'Đang dùng bài học đã lưu',
              'Chưa kết nối được server. Bạn vẫn có thể học nội dung đã tải trước đó.',
            );
            return;
          }
        } catch {
          // Không đọc được bản lưu thì dùng nội dung có sẵn.
        }

        if (active) {
          setLessons(LESSONS);
          Alert.alert(
            'Đang dùng nội dung có sẵn',
            'Chưa tải được từ server và chưa có bản lưu hợp lệ trên máy.',
          );
        }
      });

    void Promise.all([authTask, contentTask]).finally(() => {
      if (active) {
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const lesson = useMemo(
    () => lessons.find((item) => item.id === lessonId) ?? null,
    [lessons, lessonId],
  );
  const prompt = lesson?.prompts[index];

  const total = lessons.reduce((sum, item) => sum + item.prompts.length, 0);
  const questions: QuestionEntry[] = lessons.flatMap((item) =>
    item.prompts.map((question, questionIndex) => {
      const key = progressKey(item, question);
      const value = progress[key];
      return {
        key,
        lesson: item,
        question,
        index: questionIndex,
        status: value === 'spoke' || value === 'review' ? value : ('unseen' as const),
      };
    }),
  );
  const spoke = questions.filter((q) => q.status === 'spoke').length;
  const review = questions.filter((q) => q.status === 'review').length;
  const unseen = questions.filter((q) => q.status === 'unseen').length;
  const visibleQuestions = questions.filter(
    (q) => progressFilter === 'all' || q.status === progressFilter,
  );
  const nextUnseen = questions.find((q) => q.status === 'unseen');
  const nextReview = questions.find((q) => q.status === 'review');
  const recommended = nextUnseen ?? nextReview;

  const openQuestion = (entry: QuestionEntry) => {
    trackFeatureEvent('question.opened', {
      lessonId: entry.lesson.id,
      promptId: entry.question.id,
    });
    setSavedResult(null);
    setLessonId(entry.lesson.id);
    setIndex(entry.index);
  };

  const openProgress = (filter: ProgressFilter) => {
    trackFeatureEvent('progress.viewed', { filter });
    setSavedResult(null);
    setProgressFilter(filter);
    setShowProgress(true);
  };

  const openLesson = (item: Lesson) => {
    trackFeatureEvent('lesson.opened', { lessonId: item.id });
    setSavedResult(null);
    setLessonId(item.id);
    const next = item.prompts.findIndex(
      (p) => !['spoke', 'review'].includes(progress[progressKey(item, p)]),
    );
    const toReview = item.prompts.findIndex(
      (p) => progress[progressKey(item, p)] === 'review',
    );
    setIndex(next >= 0 ? next : toReview >= 0 ? toReview : 0);
  };

  const completedIn = (item: Lesson) =>
    item.prompts.filter((p) => progress[progressKey(item, p)] === 'spoke').length;

  const persistSyncedProgress = async (
    session: AuthSession,
    currentProgress: Progress,
    timestamps: ProgressTimestamps,
  ) => {
    const synced = await syncProgress(session, currentProgress, timestamps);
    await Promise.all([
      AsyncStorage.setItem(KEY, JSON.stringify(synced.progress)),
      AsyncStorage.setItem(PROGRESS_TIMESTAMPS_KEY, JSON.stringify(synced.timestamps)),
    ]);
    setProgress(synced.progress);
    setProgressTimestamps(synced.timestamps);
  };

  const finishAuthentication = async (session: AuthSession) => {
    await saveAuthSession(session);
    setAuthSession(session);
    setMonitoringUser(session.user.id);
    trackFeatureEvent('auth.authenticated');
    setShowAuthScreen(false);
    try {
      await persistSyncedProgress(session, progress, progressTimestamps);
    } catch (error) {
      captureAppError('post_login_sync', error);
      Alert.alert(
        'Đăng nhập thành công, chưa đồng bộ được tiến độ',
        'Tiến độ trên thiết bị vẫn được giữ lại. Hãy thử lại khi có kết nối.',
      );
    }
  };

  const logout = async () => {
    if (saving.current) return;
    saving.current = true;
    try {
      await Promise.all([
        clearAuthSession(),
        AsyncStorage.setItem(KEY, JSON.stringify({})),
        AsyncStorage.setItem(PROGRESS_TIMESTAMPS_KEY, JSON.stringify({})),
      ]);
      setAuthSession(null);
      setMonitoringUser(null);
      trackFeatureEvent('auth.logout');
      setProgress({});
      setProgressTimestamps({});
    } catch (error) {
      captureAppError('logout', error);
      Alert.alert('Không thể đăng xuất', 'Bạn hãy thử lại.');
    } finally {
      saving.current = false;
    }
  };

  // Chỉ chuyển câu sau khi ghi tiến độ thành công.
  const mark = async (status: Status) => {
    if (!lesson || !prompt || saving.current) return;
    saving.current = true;

    const nextProgress: Progress = {
      ...progress,
      [progressKey(lesson, prompt)]: status,
    };
    const nextTimestamps: ProgressTimestamps = {
      ...progressTimestamps,
      [progressKey(lesson, prompt)]: new Date().toISOString(),
    };

    try {
      await Promise.all([
        AsyncStorage.setItem(KEY, JSON.stringify(nextProgress)),
        AsyncStorage.setItem(PROGRESS_TIMESTAMPS_KEY, JSON.stringify(nextTimestamps)),
      ]);
      setProgress(nextProgress);
      setProgressTimestamps(nextTimestamps);

      if (authSession) {
        try {
          await persistSyncedProgress(authSession, nextProgress, nextTimestamps);
          trackFeatureEvent('practice.progress_saved', {
            status,
            synced: true,
          });
        } catch (error) {
          trackFeatureEvent('practice.progress_saved', {
            status,
            synced: false,
          });
          if (isUnauthorizedError(error)) {
            setMonitoringUser(null);
            await clearExpiredSession(
              () => setAuthSession(null),
              'Tiến độ đã lưu trên thiết bị. Hãy đăng nhập lại để đồng bộ.',
            );
          } else {
            captureAppError('save_progress_sync', error);
            Alert.alert(
              'Tiến độ đã lưu trên thiết bị',
              'Chưa đồng bộ được với máy chủ. Ứng dụng sẽ thử lại ở lần đăng nhập tiếp theo.',
            );
          }
        }
      } else {
        trackFeatureEvent('practice.progress_saved', {
          status,
          synced: false,
        });
      }

      // Khi ôn từ danh sách, quay lại đúng bộ lọc thay vì mở câu kế tiếp của bài.
      if (showProgress) {
        setLessonId(null);
        return;
      }

      setSavedResult({ question: prompt.question, status });
      setLessonId(null);
    } catch (error) {
      captureAppError('save_local_progress', error);
      Alert.alert(
        'Chưa lưu được tiến độ',
        'Bạn vẫn ở câu hiện tại. Hãy bấm xác nhận để thử lại.',
      );
    } finally {
      saving.current = false;
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={s.center}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={s.muted}>Đang tải tiến độ…</Text>
      </SafeAreaView>
    );
  }
  if (showAuthScreen) {
    return (
      <AuthScreen
        onAuthenticated={finishAuthentication}
        onContinueAsGuest={() => {
          trackFeatureEvent('auth.guest_selected');
          setShowAuthScreen(false);
        }}
      />
    );
  }
  if (lesson && prompt) {
    return (
      <PracticeScreen
        key={progressKey(lesson, prompt)}
        title={lesson.title}
        number={lesson.number}
        color={lesson.color}
        index={index}
        total={lesson.prompts.length}
        prompt={prompt}
        onBack={() => setLessonId(null)}
        onMark={mark}
      />
    );
  }
  if (savedResult) {
    return (
      <SavedResultScreen
        savedResult={savedResult}
        spoke={spoke}
        review={review}
        unseen={unseen}
        total={total}
        recommended={recommended}
        hasUnseen={!!nextUnseen}
        onOpenQuestion={openQuestion}
        onOpenProgress={openProgress}
        onHome={() => setSavedResult(null)}
      />
    );
  }
  if (showProgress) {
    return (
      <ProgressScreen
        progressFilter={progressFilter}
        total={total}
        spoke={spoke}
        review={review}
        unseen={unseen}
        visibleQuestions={visibleQuestions}
        onChangeFilter={setProgressFilter}
        onOpenQuestion={openQuestion}
        onBack={() => setShowProgress(false)}
      />
    );
  }
  return (
    <HomeScreen
      authSession={authSession}
      lessons={lessons}
      spoke={spoke}
      review={review}
      unseen={unseen}
      total={total}
      recommended={recommended}
      hasUnseen={!!nextUnseen}
      completedIn={completedIn}
      onAuthPress={() => {
        if (authSession) void logout();
        else setShowAuthScreen(true);
      }}
      onOpenProgress={openProgress}
      onOpenQuestion={openQuestion}
      onOpenLesson={openLesson}
    />
  );
}
