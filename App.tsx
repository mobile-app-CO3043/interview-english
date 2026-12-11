import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AuthScreen from './src/AuthScreen';
import PracticeScreen from './src/PracticeScreen';
import { fetchLearningContent } from './src/api';
import {
  AuthSession,
  clearRemoteProgress,
  clearAuthSession,
  isUnauthorizedError,
  ProgressTimestamps,
  readAuthSession,
  saveAuthSession,
  syncProgress,
} from './src/auth';
type Status = 'spoke' | 'review';
type ProgressFilter = 'all' | Status | 'unseen';
const STATUS_LABELS = {
  spoke: 'Đã nói được',
  review: 'Cần luyện lại',
  unseen: 'Chưa luyện',
} as const;
type Progress = Record<string, Status>;
type Prompt = {
  id: string;
  question: string;
  vietnamese: string;
  phrase: string;
  meaning: string;
  answer: string;
  translation: string;
};
type Lesson = {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  prompts: Prompt[];
};
const KEY = '@interview-english/software-intern/v1';
const PROGRESS_TIMESTAMPS_KEY = `${KEY}/timestamps`;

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

// Kiểm tra các trường bắt buộc có phải chuỗi hay không.
  function hasStringFields(
    value: unknown,
    fields: string[],
  ): boolean {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const record = value as Record<string, unknown>;

    return fields.every((field) => typeof record[field] === 'string');
  }

  // Kiểm tra cấu trúc bản lưu trước khi đưa vào giao diện.
  function isCachedLessons(value: unknown): value is Lesson[] {
    if (!Array.isArray(value)) {
      return false;
    }

    return value.every((lesson) =>
      hasStringFields(lesson, [
        'id', 'number', 'title', 'subtitle', 'icon', 'color',
      ]) &&
      Array.isArray(lesson.prompts) &&
      lesson.prompts.every((prompt: unknown) =>
        hasStringFields(prompt, [
          'id', 'question', 'vietnamese',
          'phrase', 'meaning', 'answer', 'translation',
        ]),
      ),
    );
  }
// Khóa lưu bản sao bài học tải từ backend.
const CONTENT_CACHE_KEY = '@interview-english/content/v1';
const LESSONS: Lesson[] = [
  {
    id: 'intro',
    number: 'BÀI 01',
    title: 'Giới thiệu bản thân',
    subtitle: 'Bản thân, mục tiêu và điểm mạnh',
    icon: '👋',
    color: '#4F46E5',
    prompts: [
      {
        id: 'yourself',
        question: 'Tell me about yourself.',
        vietnamese: 'Hãy giới thiệu về bản thân bạn.',
        phrase: 'I am a final-year Computer Science student.',
        meaning: 'Tôi là sinh viên năm cuối ngành Khoa học Máy tính.',
        answer:
          'I am a final-year Computer Science student. I am interested in web development, and I have built several small projects using React.',
        translation:
          'Tôi là sinh viên năm cuối ngành Khoa học Máy tính. Tôi quan tâm đến phát triển web và đã làm một số dự án nhỏ bằng React.',
      },
      {
        id: 'why-role',
        question: 'Why are you applying for this Software Intern position?',
        vietnamese: 'Vì sao bạn ứng tuyển vị trí thực tập sinh lập trình này?',
        phrase: 'I am interested in learning from an experienced team.',
        meaning: 'Tôi muốn học hỏi từ một đội ngũ có kinh nghiệm.',
        answer:
          'I am applying because I want to gain practical experience. I am interested in learning from an experienced team and contributing to real products.',
        translation:
          'Tôi ứng tuyển vì muốn có kinh nghiệm thực tế. Tôi muốn học hỏi từ một đội ngũ có kinh nghiệm và đóng góp vào sản phẩm thật.',
      },
      {
        id: 'strength',
        question: 'What is one of your strengths?',
        vietnamese: 'Một điểm mạnh của bạn là gì?',
        phrase: 'My strength is solving problems step by step.',
        meaning: 'Điểm mạnh của tôi là giải quyết vấn đề từng bước.',
        answer:
          'My strength is solving problems step by step. When I face a bug, I first understand the issue, then test possible solutions carefully.',
        translation:
          'Điểm mạnh của tôi là giải quyết vấn đề từng bước. Khi gặp lỗi, tôi tìm hiểu nguyên nhân trước rồi cẩn thận thử các giải pháp.',
      },
    ],
  },
  {
    id: 'projects',
    number: 'BÀI 02',
    title: 'Dự án và kỹ năng kỹ thuật',
    subtitle: 'Kể về sản phẩm bạn đã xây dựng',
    icon: '💻',
    color: '#0EA5E9',
    prompts: [
      {
        id: 'project',
        question: 'Tell me about a project you have worked on.',
        vietnamese: 'Hãy kể về một dự án bạn từng làm.',
        phrase: 'I built a web application using React and Firebase.',
        meaning: 'Tôi đã xây dựng một ứng dụng web bằng React và Firebase.',
        answer:
          'I built a web application using React and Firebase. The app helps students track their study tasks and deadlines.',
        translation:
          'Tôi đã xây dựng một ứng dụng web bằng React và Firebase. Ứng dụng giúp sinh viên theo dõi công việc học tập và hạn chót.',
      },
      {
        id: 'role',
        question: 'What was your role in that project?',
        vietnamese: 'Vai trò của bạn trong dự án đó là gì?',
        phrase: 'I was responsible for the front-end interface.',
        meaning: 'Tôi chịu trách nhiệm cho giao diện front-end.',
        answer:
          'I was responsible for the front-end interface. I designed the screens, connected them to the API, and tested the main user flows.',
        translation:
          'Tôi chịu trách nhiệm cho giao diện front-end. Tôi thiết kế màn hình, kết nối với API và kiểm thử các luồng người dùng chính.',
      },
      {
        id: 'skills',
        question: 'What technologies are you comfortable using?',
        vietnamese: 'Bạn tự tin sử dụng những công nghệ nào?',
        phrase: 'I am comfortable using Java, JavaScript, and Git.',
        meaning: 'Tôi tự tin sử dụng Java, JavaScript và Git.',
        answer:
          'I am comfortable using Java, JavaScript, and Git. I am also learning React Native because I want to build mobile applications.',
        translation:
          'Tôi tự tin sử dụng Java, JavaScript và Git. Tôi cũng đang học React Native vì muốn xây dựng ứng dụng di động.',
      },
    ],
  },
  {
    id: 'teamwork',
    number: 'BÀI 03',
    title: 'Teamwork và giải quyết vấn đề',
    subtitle: 'Phối hợp và xử lý khó khăn',
    icon: '🤝',
    color: '#059669',
    prompts: [
      {
        id: 'teamwork',
        question: 'Tell me about a time you worked in a team.',
        vietnamese: 'Hãy kể về một lần bạn làm việc nhóm.',
        phrase: 'I worked with a team of three to build a mobile app.',
        meaning:
          'Tôi đã làm việc với một nhóm ba người để xây dựng ứng dụng di động.',
        answer:
          'I worked with a team of three to build a mobile app. We divided the tasks, shared updates every week, and helped each other when we had problems.',
        translation:
          'Tôi đã làm việc với nhóm ba người để xây dựng ứng dụng di động. Chúng tôi chia việc, cập nhật hằng tuần và hỗ trợ nhau khi gặp khó khăn.',
      },
      {
        id: 'challenge',
        question: 'Tell me about a challenge you faced in a project.',
        vietnamese: 'Hãy kể về một khó khăn bạn gặp trong dự án.',
        phrase: 'We had a problem with the database connection.',
        meaning: 'Chúng tôi gặp vấn đề với kết nối cơ sở dữ liệu.',
        answer:
          'We had a problem with the database connection. I read the documentation, tested the configuration, and solved the issue with my teammate.',
        translation:
          'Chúng tôi gặp vấn đề với kết nối cơ sở dữ liệu. Tôi đọc tài liệu, kiểm tra cấu hình và cùng đồng đội giải quyết vấn đề.',
      },
      {
        id: 'deadline',
        question: 'How do you work when you have a deadline?',
        vietnamese: 'Bạn làm việc thế nào khi có hạn chót?',
        phrase: 'I break the work into smaller tasks and set priorities.',
        meaning:
          'Tôi chia công việc thành những nhiệm vụ nhỏ và đặt thứ tự ưu tiên.',
        answer:
          'When I have a deadline, I break the work into smaller tasks and set priorities. I focus on the most important features first and communicate early if I need support.',
        translation:
          'Khi có hạn chót, tôi chia công việc thành nhiệm vụ nhỏ và đặt thứ tự ưu tiên. Tôi làm các chức năng quan trọng trước và trao đổi sớm nếu cần hỗ trợ.',
      },
    ],
  },
];

const progressKey = (lesson: Lesson, prompt: Prompt) =>
  `${lesson.id}:${prompt.id}`;

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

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

  const [loading, setLoading] = useState(true);
  // Ngăn nhiều thao tác ghi tiến độ chạy cùng lúc.
  const saving = useRef(false);

  // Tải tiến độ trên máy và nội dung từ backend.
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
      } catch {
        if (active) Alert.alert('Không thể tải tiến độ');
        return { progress: {}, timestamps: {} };
      }
    })();

    const authTask = progressTask.then(async (local) => {
      try {
        const session = await readAuthSession();
        if (!session || !active) return;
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
          await clearExpiredSession(
            () => setAuthSession(null),
            'Tiến độ trên thiết bị vẫn được giữ lại. Hãy đăng nhập lại để đồng bộ.',
            active,
          );
        } else if (active) {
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
        await AsyncStorage.setItem(
          CONTENT_CACHE_KEY,
          JSON.stringify(data),
        );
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

  const total = lessons.reduce(
    (sum, item) => sum + item.prompts.length,
    0,
  );

  const questions = lessons.flatMap((item) => item.prompts.map((question, questionIndex) => {
    const key = progressKey(item, question);
    const value = progress[key];
    return {
      key, lesson: item, question, index: questionIndex,
      status: value === 'spoke' || value === 'review' ? value : 'unseen' as const,
    };
  }));
  const spoke = questions.filter((question) => question.status === 'spoke').length;
  const review = questions.filter((question) => question.status === 'review').length;
  const unseen = questions.filter((question) => question.status === 'unseen').length;
  const visibleQuestions = questions.filter((question) =>
    progressFilter === 'all' || question.status === progressFilter,
  );
  const nextUnseen = questions.find((question) => question.status === 'unseen');
  const nextReview = questions.find((question) => question.status === 'review');
  const recommended = nextUnseen ?? nextReview;

  const openQuestion = (entry: typeof questions[number]) => {
    setSavedResult(null);
    setLessonId(entry.lesson.id);
    setIndex(entry.index);
  };

  const openProgress = (filter: ProgressFilter) => {
    setSavedResult(null);
    setProgressFilter(filter);
    setShowProgress(true);
  };

  const openLesson = (item: Lesson) => {
    setSavedResult(null);
    setLessonId(item.id);
    const next = item.prompts.findIndex((p) => !['spoke', 'review'].includes(progress[progressKey(item, p)]));
    const toReview = item.prompts.findIndex((p) => progress[progressKey(item, p)] === 'review');
    setIndex(next >= 0 ? next : toReview >= 0 ? toReview : 0);
  };

  const completedIn = (item: Lesson) =>
    item.prompts.filter((p) => progress[progressKey(item, p)] === 'spoke')
      .length;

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
    setShowAuthScreen(false);
    try {
      await persistSyncedProgress(session, progress, progressTimestamps);
    } catch {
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
      setProgress({});
      setProgressTimestamps({});
    } catch {
      Alert.alert('Không thể đăng xuất', 'Bạn hãy thử lại.');
    } finally {
      saving.current = false;
    }
  };

    // Chỉ chuyển câu sau khi ghi tiến độ thành công.
  const mark = async (status: Status) => {
    if (!lesson || !prompt || saving.current) return;

      // Khóa ngay để tránh bấm xác nhận liên tiếp.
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
        } catch (error) {
          if (isUnauthorizedError(error)) {
            await clearExpiredSession(
              () => setAuthSession(null),
              'Tiến độ đã lưu trên thiết bị. Hãy đăng nhập lại để đồng bộ.',
            );
          } else {
            Alert.alert(
              'Tiến độ đã lưu trên thiết bị',
              'Chưa đồng bộ được với máy chủ. Ứng dụng sẽ thử lại ở lần đăng nhập tiếp theo.',
            );
          }
        }
      }

      // Khi ôn từ danh sách, quay lại đúng bộ lọc thay vì mở câu kế tiếp của bài.
      if (showProgress) {
        setLessonId(null);
        return;
      }

      setSavedResult({ question: prompt.question, status });
      setLessonId(null);
      } catch {
        Alert.alert(
          'Chưa lưu được tiến độ',
          'Bạn vẫn ở câu hiện tại. Hãy bấm xác nhận để thử lại.',
        );
      } finally {
        saving.current = false;
      }
    };

  const reset = () =>
    Alert.alert('Đặt lại tiến độ?', 'Tất cả trạng thái sẽ bị xóa.', [
      {
        text: 'Hủy',
        style: 'cancel',
      },
      {
        text: 'Đặt lại',
        style: 'destructive',
        onPress: () => {
          if (saving.current) return;
          saving.current = true;

          void (async () => {
            if (authSession) await clearRemoteProgress(authSession);
            await Promise.all([
              AsyncStorage.setItem(KEY, JSON.stringify({})),
              AsyncStorage.setItem(PROGRESS_TIMESTAMPS_KEY, JSON.stringify({})),
            ]);
            setProgress({});
            setProgressTimestamps({});
          })().catch(async (error) => {
            if (isUnauthorizedError(error)) {
              await clearExpiredSession(
                () => setAuthSession(null),
                'Hãy đăng nhập lại để đặt lại tiến độ trên tài khoản.',
              );
            } else {
              Alert.alert('Không thể đặt lại tiến độ', 'Bạn hãy thử lại.');
            }
          }).finally(() => {
            saving.current = false;
          });
        },
      },
    ]);

  if (loading)
    return (
      <SafeAreaView style={s.center}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color="#4F46E5" />
        <Text style={s.muted}>Đang tải tiến độ…</Text>
      </SafeAreaView>
    );
  if (showAuthScreen)
    return (
      <AuthScreen
        onAuthenticated={finishAuthentication}
        onContinueAsGuest={() => setShowAuthScreen(false)}
      />
    );
  if (lesson && prompt)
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
  if (savedResult)
    return (
      <SafeAreaView style={s.screen}>
        <StatusBar style="dark" />
        <ScrollView contentContainerStyle={s.home}>
          <Text accessibilityRole="header" style={s.learnTitle}>Đã lưu kết quả luyện nói</Text>
          <View style={s.progressCard}>
            <Text style={s.progressQuestion}>{savedResult.question}</Text>
            <Text style={[s.statusBadge, savedResult.status === 'spoke' ? s.statusSpoke : s.statusReview]}>
              {STATUS_LABELS[savedResult.status]}
            </Text>
            <Text style={s.progressDescription}>Trạng thái luyện tập đã được lưu.</Text>
          </View>
          <Text style={s.section}>Bước tiếp theo</Text>
          <Text style={s.progressDescription}>{spoke}/{total} câu đã nói được · {review} cần luyện lại · {unseen} chưa luyện</Text>
          {recommended ? <Pressable accessibilityRole="button" style={s.progressLink}
            onPress={() => openQuestion(recommended)}>
            <Text style={s.progressLinkText}>{nextUnseen ? 'Luyện câu chưa thử tiếp theo' : 'Ôn một câu cần luyện lại'}</Text>
            <Text style={s.progressQuestion}>{recommended.question.question}</Text>
            <Text style={s.progressDescription}>{recommended.lesson.title}</Text>
          </Pressable> : <View style={s.how}>
            <Text style={s.howTitle}>Bạn đã hoàn thành tất cả câu hiện có</Text>
            <Text style={s.progressDescription}>Có thể ôn lại một câu để diễn đạt rõ hơn. Kết quả này không phải chứng nhận năng lực phỏng vấn.</Text>
          </View>}
          <Pressable accessibilityRole="button" style={s.primaryButton} onPress={() => openProgress('review')}>
            <Text style={s.primaryButtonText}>Chọn câu cần luyện lại ({review})</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={s.secondaryButton} onPress={() => openProgress('all')}>
            <Text style={s.secondaryButtonText}>Xem tiến độ từng câu</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={s.secondaryButton} onPress={() => setSavedResult(null)}>
            <Text style={s.secondaryButtonText}>Về trang chủ</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  if (showProgress)
    return (
      <SafeAreaView style={s.screen}>
        <StatusBar style="dark" />
        <ScrollView contentContainerStyle={s.home}>
          <Pressable accessibilityRole="button" style={s.progressBack}
            onPress={() => setShowProgress(false)}>
            <Text style={s.progressLinkText}>Về trang chủ</Text>
          </Pressable>
          <Text accessibilityRole="header" style={s.learnTitle}>Tiến độ từng câu</Text>
          <Text style={s.progressDescription}>
            Đây là kết quả luyện tập đã lưu. Chọn một câu để luyện hoặc ôn lại.
          </Text>
          <View style={s.filters}>
            {([
              ['all', `Tất cả (${total})`],
              ['spoke', `Đã nói được (${spoke})`],
              ['review', `Cần luyện lại (${review})`],
              ['unseen', `Chưa luyện (${unseen})`],
            ] as const).map(([filter, label]) => (
              <Pressable key={filter} accessibilityRole="button"
                accessibilityState={{ selected: progressFilter === filter }}
                style={[s.filter, progressFilter === filter && s.filterSelected]}
                onPress={() => setProgressFilter(filter)}>
                <Text style={[s.filterText, progressFilter === filter && s.filterTextSelected]}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text accessibilityLiveRegion="polite" style={s.progressDescription}>
            {visibleQuestions.length} câu trong danh sách
          </Text>
          {visibleQuestions.length === 0 ? (
            <View style={s.how}>
              <Text style={s.howTitle}>Chưa có câu trong mục này</Text>
              <Text style={s.progressDescription}>
                {progressFilter === 'spoke' ? 'Các câu bạn đánh dấu “Đã nói được” sẽ xuất hiện ở đây.'
                  : progressFilter === 'review' ? 'Các câu bạn đánh dấu “Cần luyện lại” sẽ xuất hiện ở đây.'
                  : progressFilter === 'unseen' ? 'Tất cả câu hiện có đã có kết quả.'
                  : 'Hiện chưa có câu hỏi để luyện.'}
              </Text>
              {progressFilter !== 'all' && <Pressable accessibilityRole="button"
                style={s.progressBack} onPress={() => setProgressFilter('all')}>
                <Text style={s.progressLinkText}>Xem tất cả câu hỏi</Text>
              </Pressable>}
            </View>
          ) : visibleQuestions.map((entry) => (
            <Pressable key={entry.key} accessibilityRole="button"
              accessibilityLabel={`${entry.lesson.title}, câu ${entry.index + 1}: ${entry.question.question}. ${STATUS_LABELS[entry.status]}. Mở để luyện.`}
              style={s.progressCard} onPress={() => openQuestion(entry)}>
              <Text style={s.progressMeta}>{entry.lesson.title} · Câu {entry.index + 1}</Text>
              <Text style={s.progressQuestion}>{entry.question.question}</Text>
              <Text style={s.progressDescription}>{entry.question.vietnamese}</Text>
              <Text style={[s.statusBadge, entry.status === 'spoke' && s.statusSpoke,
                entry.status === 'review' && s.statusReview]}>{STATUS_LABELS[entry.status]}</Text>
              <Text style={s.progressLinkText}>{entry.status === 'unseen' ? 'Bắt đầu luyện' : 'Ôn lại câu này'}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  return (
    <SafeAreaView style={s.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={s.home}>
        <Text style={s.brand}>Interview English</Text>
        <Text style={s.tagline}>
          Luyện trả lời phỏng vấn cho Software Intern.
        </Text>
        <View style={s.accountCard}>
          <Text style={s.accountText}>
            {authSession
              ? `Đã đăng nhập: ${authSession.user.email}`
              : 'Đồng bộ tiến độ giữa các thiết bị bằng tài khoản.'}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              if (authSession) void logout();
              else setShowAuthScreen(true);
            }}
          >
            <Text style={s.accountAction}>
              {authSession ? 'Đăng xuất' : 'Đăng nhập / đăng ký'}
            </Text>
          </Pressable>
        </View>
        <View style={s.hero}>
          <Text style={s.heroLabel}>MỤC TIÊU HÔM NAY</Text>
          <Text style={s.heroTitle}>Nói được, không chỉ nhớ từ.</Text>
          <Text style={s.heroText}>
            Mỗi bài chỉ 3–5 phút: tự nói trước, xem gợi ý sau.
          </Text>
          <View style={s.statsRow}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Xem ${spoke} câu đã nói được`}
              style={s.statAction} onPress={() => openProgress('spoke')}>
              <Text style={s.statNumber}>{spoke}/{total}</Text>
              <Text style={s.statLabel}>câu đã nói được</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Xem ${review} câu cần luyện lại`}
              style={s.statAction} onPress={() => openProgress('review')}>
              <Text style={s.statNumber}>{review}</Text>
              <Text style={s.statLabel}>câu cần luyện lại</Text>
            </Pressable>
          </View>
        </View>
        <View style={s.hiddenHomeActions}>
          <Pressable accessibilityRole="button" onPress={() => openProgress('all')}>
            <Text>Xem tiến độ từng câu</Text>
            <Text>{unseen} câu chưa luyện · Chọn câu để ôn lại</Text>
          </Pressable>
          {recommended && <Pressable accessibilityRole="button" onPress={() => openQuestion(recommended)}>
            <Text>{nextUnseen ? 'Tiếp tục câu chưa luyện' : 'Ôn câu cần luyện lại'}</Text>
            <Text>{recommended.question.question}</Text>
          </Pressable>}
        </View>
        <Text style={s.section}>Lộ trình Software Intern</Text>
        {lessons.map((item) => (
          <Pressable
            key={item.id}
            style={s.lessonCard}
            onPress={() => openLesson(item)}
          >
            <View
              style={[
                s.lessonIcon,
                {
                  backgroundColor: item.color,
                },
              ]}
            >
              <Text style={s.iconText}>{item.icon}</Text>
            </View>
            <View style={s.lessonInfo}>
              <Text style={[s.number, { color: item.color }]}>
                {item.number} · {completedIn(item)}/{item.prompts.length} câu
              </Text>
              <Text style={s.lessonTitle}>{item.title}</Text>
              <Text style={s.muted}>{item.subtitle}</Text>
            </View>
            <Text
              style={[
                s.arrow,
                {
                  color: item.color,
                },
              ]}
            >
              ›
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  accountCard: {
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    padding: 14,
    gap: 12,
  },
  accountText: { color: '#334155', flex: 1, fontSize: 13, lineHeight: 19 },
  accountAction: { color: '#4338CA', fontSize: 14, fontWeight: '800' },
  progressLink: { backgroundColor: '#EEF2FF', borderRadius: 16, padding: 16, marginTop: 14, gap: 6 },
  progressLinkText: { color: '#4338CA', fontSize: 15, fontWeight: '700' },
  progressBack: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start', marginBottom: 8 },
  progressDescription: { color: '#475569', fontSize: 15, lineHeight: 22 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 16 },
  filter: { minHeight: 48, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: '#FFF',
    borderRadius: 13, paddingHorizontal: 12, paddingVertical: 12, justifyContent: 'center' },
  filterSelected: { backgroundColor: '#312E81', borderColor: '#312E81' },
  filterText: { color: '#334155', fontSize: 14, fontWeight: '700' },
  filterTextSelected: { color: '#FFF' },
  progressCard: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0',
    borderRadius: 18, padding: 18, gap: 8, marginTop: 12 },
  progressMeta: { color: '#475569', fontSize: 14 },
  progressQuestion: { color: '#1E293B', fontSize: 18, lineHeight: 26, fontWeight: '700' },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 8, backgroundColor: '#F1F5F9', color: '#475569', fontSize: 14, fontWeight: '700' },
  statusSpoke: { backgroundColor: '#ECFDF5', color: '#065F46' },
  statusReview: { backgroundColor: '#FFF7ED', color: '#9A3412' },
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#F8FAFC',
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#312E81',
    borderRadius: 13,
    justifyContent: 'center',
    marginTop: 14,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  primaryButtonText: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  secondaryButton: {
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderColor: '#CBD5E1',
    borderRadius: 13,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: 10,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  secondaryButtonText: { color: '#334155', fontSize: 15, fontWeight: '800' },
  home: {
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
  },
  brand: {
    color: '#4F46E5',
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 31,
  },
  tagline: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 6,
  },
  hero: {
    backgroundColor: '#312E81',
    borderRadius: 18,
    marginTop: 14,
    padding: 20,
    gap: 8,
  },
  heroLabel: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 16,
  },
  heroTitle: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 31,
  },
  heroText: {
    color: '#FFF',
    fontSize: 14,
    lineHeight: 21,
  },
  hiddenHomeActions: {
    height: 0,
    opacity: 0,
    overflow: 'hidden',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 24,
    marginTop: 4,
  },
  statAction: {
    minHeight: 44,
    justifyContent: 'center',
    gap: 2,
  },
  statNumber: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 24,
  },
  statLabel: {
    color: '#FFF',
    fontSize: 14,
    lineHeight: 21,
  },
  section: {
    color: '#1E293B',
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 24,
    marginTop: 14,
    marginBottom: 14,
  },
  lessonCard: {
    alignItems: 'flex-start',
    backgroundColor: '#FFF',
    borderRadius: 18,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
    minHeight: 100,
    padding: 14,
  },
  lessonIcon: {
    alignItems: 'center',
    borderRadius: 18,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  iconText: {
    fontSize: 20,
  },
  lessonInfo: {
    flex: 1,
    gap: 2,
  },
  number: {
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 16,
  },
  lessonTitle: {
    color: '#1E293B',
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 24,
  },
  muted: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 21,
  },
  arrow: {
    color: '#4F46E5',
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 31,
  },
  how: {
    backgroundColor: '#EEF2FF',
    borderRadius: 16,
    marginTop: 12,
    padding: 17,
  },
  howTitle: {
    color: '#3730A3',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },
  howText: {
    color: '#4F46E5',
    fontSize: 13,
    lineHeight: 20,
  },
  reset: {
    alignSelf: 'center',
    marginTop: 10,
    padding: 14,
  },
  resetText: {
    color: '#64748B',
    fontWeight: '700',
  },
  learnHeader: {
    padding: 20,
    paddingBottom: 13,
  },
  back: {
    color: '#4F46E5',
    fontWeight: '800',
    marginBottom: 13,
  },
  learnTitle: {
    color: '#1E293B',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  track: {
    backgroundColor: '#E2E8F0',
    height: 6,
  },
  trackFill: {
    height: '100%',
  },
  learnContent: {
    padding: 20,
    paddingBottom: 34,
  },
  questionCard: {
    backgroundColor: '#FFF',
    borderRadius: 18,
    borderWidth: 2,
    padding: 20,
  },
  label: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 7,
  },
  question: {
    color: '#1E293B',
    fontSize: 23,
    fontWeight: '800',
    lineHeight: 31,
    marginTop: 4,
  },
  questionVi: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 9,
  },
  recallCard: {
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    borderRadius: 18,
    marginTop: 16,
    padding: 24,
  },
  recallIcon: {
    fontSize: 34,
  },
  recallTitle: {
    color: '#312E81',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 9,
    textAlign: 'center',
  },
  recallText: {
    color: '#4F46E5',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    textAlign: 'center',
  },
  showButton: {
    borderRadius: 13,
    marginTop: 20,
    paddingHorizontal: 17,
    paddingVertical: 14,
  },
  showText: {
    color: '#FFF',
    fontWeight: '800',
  },
  answerArea: {
    marginTop: 17,
  },
  phraseCard: {
    backgroundColor: '#FFF',
    borderRadius: 15,
    padding: 17,
  },
  phrase: {
    color: '#1E293B',
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 24,
  },
  phraseMeaning: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 7,
  },
  answerCard: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderRadius: 15,
    borderWidth: 1,
    padding: 17,
    marginBottom: 14,
  },
  answer: {
    color: '#065F46',
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 24,
  },
  translation: {
    color: '#047857',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 9,
  },
  selfCheck: {
    color: '#475569',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  reviewButton: {
    alignItems: 'center',
    borderColor: '#CBD5E1',
    borderRadius: 13,
    borderWidth: 1,
    flex: 1,
    padding: 14,
  },
  reviewText: {
    color: '#475569',
    fontWeight: '800',
  },
  spokeButton: {
    alignItems: 'center',
    borderRadius: 13,
    flex: 1,
    padding: 14,
  },
  spokeText: {
    color: '#FFF',
    fontWeight: '800',
  },
});
