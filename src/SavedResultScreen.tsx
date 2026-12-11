import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { sharedStyles as s } from './appStyles';
import {
  ProgressFilter,
  QuestionEntry,
  STATUS_LABELS,
  Status,
} from './learningContent';

type Props = {
  savedResult: { question: string; status: Status };
  spoke: number;
  review: number;
  unseen: number;
  total: number;
  recommended: QuestionEntry | undefined;
  hasUnseen: boolean;
  onOpenQuestion: (entry: QuestionEntry) => void;
  onOpenProgress: (filter: ProgressFilter) => void;
  onHome: () => void;
};

export default function SavedResultScreen({
  savedResult,
  spoke,
  review,
  unseen,
  total,
  recommended,
  hasUnseen,
  onOpenQuestion,
  onOpenProgress,
  onHome,
}: Props) {
  return (
    <SafeAreaView style={s.screen}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={s.home}>
        <Text accessibilityRole="header" style={s.learnTitle}>
          Đã lưu kết quả luyện nói
        </Text>
        <View style={s.progressCard}>
          <Text style={s.progressQuestion}>{savedResult.question}</Text>
          <Text
            style={[
              s.statusBadge,
              savedResult.status === 'spoke' ? s.statusSpoke : s.statusReview,
            ]}
          >
            {STATUS_LABELS[savedResult.status]}
          </Text>
          <Text style={s.progressDescription}>
            Trạng thái luyện tập đã được lưu.
          </Text>
        </View>
        <Text style={s.section}>Bước tiếp theo</Text>
        <Text style={s.progressDescription}>
          {spoke}/{total} câu đã nói được · {review} cần luyện lại · {unseen} chưa luyện
        </Text>
        {recommended ? (
          <Pressable
            accessibilityRole="button"
            style={s.progressLink}
            onPress={() => onOpenQuestion(recommended)}
          >
            <Text style={s.progressLinkText}>
              {hasUnseen ? 'Luyện câu chưa thử tiếp theo' : 'Ôn một câu cần luyện lại'}
            </Text>
            <Text style={s.progressQuestion}>
              {recommended.question.question}
            </Text>
            <Text style={s.progressDescription}>
              {recommended.lesson.title}
            </Text>
          </Pressable>
        ) : (
          <View style={s.how}>
            <Text style={s.howTitle}>Bạn đã hoàn thành tất cả câu hiện có</Text>
            <Text style={s.progressDescription}>
              Có thể ôn lại một câu để diễn đạt rõ hơn. Kết quả này không phải chứng nhận năng lực phỏng vấn.
            </Text>
          </View>
        )}
        <Pressable
          accessibilityRole="button"
          style={s.primaryButton}
          onPress={() => onOpenProgress('review')}
        >
          <Text style={s.primaryButtonText}>
            Chọn câu cần luyện lại ({review})
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={s.secondaryButton}
          onPress={() => onOpenProgress('all')}
        >
          <Text style={s.secondaryButtonText}>Xem tiến độ từng câu</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={s.secondaryButton}
          onPress={onHome}
        >
          <Text style={s.secondaryButtonText}>Về trang chủ</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
