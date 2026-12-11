import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { sharedStyles as s } from './appStyles';
import {
  ProgressFilter,
  QuestionEntry,
  STATUS_LABELS,
} from './learningContent';

type Props = {
  progressFilter: ProgressFilter;
  total: number;
  spoke: number;
  review: number;
  unseen: number;
  visibleQuestions: QuestionEntry[];
  onChangeFilter: (filter: ProgressFilter) => void;
  onOpenQuestion: (entry: QuestionEntry) => void;
  onBack: () => void;
};

export default function ProgressScreen({
  progressFilter,
  total,
  spoke,
  review,
  unseen,
  visibleQuestions,
  onChangeFilter,
  onOpenQuestion,
  onBack,
}: Props) {
  return (
    <SafeAreaView style={s.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={s.home}>
        <Pressable
          accessibilityRole="button"
          style={s.progressBack}
          onPress={onBack}
        >
          <Text style={s.progressLinkText}>Về trang chủ</Text>
        </Pressable>
        <Text accessibilityRole="header" style={s.learnTitle}>
          Tiến độ từng câu
        </Text>
        <Text style={s.progressDescription}>
          Đây là kết quả luyện tập đã lưu. Chọn một câu để luyện hoặc ôn lại.
        </Text>
        <View style={localStyles.filters}>
          {([
            ['all', `Tất cả (${total})`],
            ['spoke', `Đã nói được (${spoke})`],
            ['review', `Cần luyện lại (${review})`],
            ['unseen', `Chưa luyện (${unseen})`],
          ] as const).map(([filter, label]) => (
            <Pressable
              key={filter}
              accessibilityRole="button"
              accessibilityState={{ selected: progressFilter === filter }}
              style={[
                localStyles.filter,
                progressFilter === filter && localStyles.filterSelected,
              ]}
              onPress={() => onChangeFilter(filter)}
            >
              <Text
                style={[
                  localStyles.filterText,
                  progressFilter === filter && localStyles.filterTextSelected,
                ]}
              >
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
              {progressFilter === 'spoke'
                ? 'Các câu bạn đánh dấu “Đã nói được” sẽ xuất hiện ở đây.'
                : progressFilter === 'review'
                  ? 'Các câu bạn đánh dấu “Cần luyện lại” sẽ xuất hiện ở đây.'
                  : progressFilter === 'unseen'
                    ? 'Tất cả câu hiện có đã có kết quả.'
                    : 'Hiện chưa có câu hỏi để luyện.'}
            </Text>
            {progressFilter !== 'all' && (
              <Pressable
                accessibilityRole="button"
                style={s.progressBack}
                onPress={() => onChangeFilter('all')}
              >
                <Text style={s.progressLinkText}>Xem tất cả câu hỏi</Text>
              </Pressable>
            )}
          </View>
        ) : (
          visibleQuestions.map((entry) => (
            <Pressable
              key={entry.key}
              accessibilityRole="button"
              accessibilityLabel={`${entry.lesson.title}, câu ${entry.index + 1}: ${entry.question.question}. ${STATUS_LABELS[entry.status]}. Mở để luyện.`}
              style={s.progressCard}
              onPress={() => onOpenQuestion(entry)}
            >
              <Text style={s.progressMeta}>
                {entry.lesson.title} · Câu {entry.index + 1}
              </Text>
              <Text style={s.progressQuestion}>{entry.question.question}</Text>
              <Text style={s.progressDescription}>
                {entry.question.vietnamese}
              </Text>
              <Text
                style={[
                  s.statusBadge,
                  entry.status === 'spoke' && s.statusSpoke,
                  entry.status === 'review' && s.statusReview,
                ]}
              >
                {STATUS_LABELS[entry.status]}
              </Text>
              <Text style={s.progressLinkText}>
                {entry.status === 'unseen' ? 'Bắt đầu luyện' : 'Ôn lại câu này'}
              </Text>
            </Pressable>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const localStyles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 16 },
  filter: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFF',
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 12,
    justifyContent: 'center',
  },
  filterSelected: { backgroundColor: '#312E81', borderColor: '#312E81' },
  filterText: { color: '#334155', fontSize: 14, fontWeight: '700' },
  filterTextSelected: { color: '#FFF' },
});
