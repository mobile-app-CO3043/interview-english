import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthSession } from './auth';
import { sharedStyles as s } from './appStyles';
import { Lesson, ProgressFilter, QuestionEntry } from './learningContent';

type Props = {
  authSession: AuthSession | null;
  lessons: Lesson[];
  spoke: number;
  review: number;
  unseen: number;
  total: number;
  recommended: QuestionEntry | undefined;
  hasUnseen: boolean;
  completedIn: (lesson: Lesson) => number;
  onAuthPress: () => void;
  onOpenProgress: (filter: ProgressFilter) => void;
  onOpenQuestion: (entry: QuestionEntry) => void;
  onOpenLesson: (lesson: Lesson) => void;
};

export default function HomeScreen({
  authSession,
  lessons,
  spoke,
  review,
  unseen,
  total,
  recommended,
  hasUnseen,
  completedIn,
  onAuthPress,
  onOpenProgress,
  onOpenQuestion,
  onOpenLesson,
}: Props) {
  return (
    <SafeAreaView style={s.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={s.home}>
        <Text style={localStyles.brand}>Interview English</Text>
        <Text style={localStyles.tagline}>
          Luyện trả lời phỏng vấn cho Software Intern.
        </Text>
        <View style={localStyles.accountCard}>
          <Text style={localStyles.accountText}>
            {authSession
              ? `Đã đăng nhập: ${authSession.user.email}`
              : 'Đồng bộ tiến độ giữa các thiết bị bằng tài khoản.'}
          </Text>
          <Pressable accessibilityRole="button" onPress={onAuthPress}>
            <Text style={localStyles.accountAction}>
              {authSession ? 'Đăng xuất' : 'Đăng nhập / đăng ký'}
            </Text>
          </Pressable>
        </View>
        <View style={localStyles.hero}>
          <Text style={localStyles.heroLabel}>MỤC TIÊU HÔM NAY</Text>
          <Text style={localStyles.heroTitle}>Nói được, không chỉ nhớ từ.</Text>
          <Text style={localStyles.heroText}>
            Mỗi bài chỉ 3–5 phút: tự nói trước, xem gợi ý sau.
          </Text>
          <View style={localStyles.statsRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Xem ${spoke} câu đã nói được`}
              style={localStyles.statAction}
              onPress={() => onOpenProgress('spoke')}
            >
              <Text style={localStyles.statNumber}>{spoke}/{total}</Text>
              <Text style={localStyles.statLabel}>câu đã nói được</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Xem ${review} câu cần luyện lại`}
              style={localStyles.statAction}
              onPress={() => onOpenProgress('review')}
            >
              <Text style={localStyles.statNumber}>{review}</Text>
              <Text style={localStyles.statLabel}>câu cần luyện lại</Text>
            </Pressable>
          </View>
        </View>
        <View style={localStyles.hiddenHomeActions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => onOpenProgress('all')}
          >
            <Text>Xem tiến độ từng câu</Text>
            <Text>{unseen} câu chưa luyện · Chọn câu để ôn lại</Text>
          </Pressable>
          {recommended && (
            <Pressable
              accessibilityRole="button"
              onPress={() => onOpenQuestion(recommended)}
            >
              <Text>
                {hasUnseen ? 'Tiếp tục câu chưa luyện' : 'Ôn câu cần luyện lại'}
              </Text>
              <Text>{recommended.question.question}</Text>
            </Pressable>
          )}
        </View>
        <Text style={s.section}>Lộ trình Software Intern</Text>
        {lessons.map((item) => (
          <Pressable
            key={item.id}
            style={localStyles.lessonCard}
            onPress={() => onOpenLesson(item)}
          >
            <View
              style={[localStyles.lessonIcon, { backgroundColor: item.color }]}
            >
              <Text style={localStyles.iconText}>{item.icon}</Text>
            </View>
            <View style={localStyles.lessonInfo}>
              <Text style={[localStyles.number, { color: item.color }]}>
                {item.number} · {completedIn(item)}/{item.prompts.length} câu
              </Text>
              <Text style={localStyles.lessonTitle}>{item.title}</Text>
              <Text style={s.muted}>{item.subtitle}</Text>
            </View>
            <Text style={[localStyles.arrow, { color: item.color }]}>›</Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const localStyles = StyleSheet.create({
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
  arrow: {
    color: '#4F46E5',
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 31,
  },
});
