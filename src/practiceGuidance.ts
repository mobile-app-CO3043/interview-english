type Step = { title: string; starter: string };
export type PracticeGuidance = { steps: Step[]; checks: string[] };

// Nội dung biên soạn sẵn, không phân tích bản thu hoặc gọi mô hình AI.
const GUIDANCE: Record<string, PracticeGuidance> = {
  'Tell me about yourself.': {
    steps: [
      { title: 'Bạn đang ở đâu trong hành trình học tập?', starter: 'I am a … student, majoring in …' },
      { title: 'Một kỹ năng hoặc dự án có liên quan', starter: 'In a recent project, I worked on …' },
      { title: 'Bạn muốn học và đóng góp gì ở vị trí intern?', starter: 'I am looking for an internship where I can …' },
    ], checks: ['Tôi nêu được ngành học hoặc nền tảng của mình.', 'Tôi kể một kỹ năng hoặc dự án thật có liên quan.', 'Tôi nói được mục tiêu ứng tuyển, không chỉ đọc lại mẫu.'],
  },
  'Why are you applying for this Software Intern position?': {
    steps: [
      { title: 'Điều cụ thể khiến bạn quan tâm vị trí', starter: 'I am interested in this role because …' },
      { title: 'Kinh nghiệm phù hợp của bạn', starter: 'My experience with … would help me …' },
      { title: 'Điều muốn học và đóng góp', starter: 'I hope to learn … and contribute by …' },
    ], checks: ['Tôi nêu lý do cụ thể cho vị trí này.', 'Tôi liên hệ một kỹ năng hoặc kinh nghiệm thật.', 'Tôi nói được điều muốn học hoặc đóng góp bằng lời của mình.'],
  },
  'What is one of your strengths?': {
    steps: [
      { title: 'Chọn một điểm mạnh liên quan công việc', starter: 'One of my strengths is …' },
      { title: 'Kể một lần bạn thể hiện điểm mạnh đó', starter: 'For example, when …, I …' },
      { title: 'Kết quả hoặc giá trị đem lại', starter: 'This helped the team …' },
    ], checks: ['Tôi chọn một điểm mạnh rõ ràng.', 'Tôi có ví dụ thật chứng minh điểm mạnh.', 'Tôi giải thích kết quả thay vì chỉ liệt kê tính từ.'],
  },
  'Tell me about a project you have worked on.': {
    steps: [
      { title: 'Dự án giải quyết vấn đề gì?', starter: 'I worked on … to help …' },
      { title: 'Bạn làm phần nào và dùng công nghệ gì?', starter: 'I was responsible for …, using …' },
      { title: 'Kết quả hoặc điều bạn học được', starter: 'As a result, … / I learned …' },
    ], checks: ['Tôi mô tả được mục tiêu dự án.', 'Tôi phân biệt việc mình làm với việc cả nhóm làm.', 'Tôi nêu một kết quả hoặc bài học thật, không bịa số liệu.'],
  },
  'What was your role in that project?': {
    steps: [
      { title: 'Trách nhiệm chính của bạn', starter: 'I was responsible for …' },
      { title: 'Một việc cụ thể bạn đã thực hiện', starter: 'For example, I implemented …' },
      { title: 'Cách phối hợp hoặc kết quả', starter: 'I worked with … to …' },
    ], checks: ['Tôi nói rõ trách nhiệm cá nhân.', 'Tôi kể một công việc cụ thể đã làm.', 'Tôi giải thích được cách phối hợp hoặc kết quả của phần việc đó.'],
  },
  'What technologies are you comfortable using?': {
    steps: [
      { title: 'Chọn công nghệ bạn thật sự đã dùng', starter: 'I am comfortable using …' },
      { title: 'Ví dụ bạn áp dụng công nghệ đó', starter: 'I used … to build …' },
      { title: 'Giới hạn hiện tại hoặc hướng học tiếp', starter: 'I am still learning …' },
    ], checks: ['Tôi chọn công nghệ mình có trải nghiệm thật.', 'Tôi nêu được đã dùng công nghệ đó làm gì.', 'Tôi diễn đạt trung thực mức độ tự tin và điều còn đang học.'],
  },
  'Tell me about a time you worked in a team.': {
    steps: [
      { title: 'Bối cảnh và mục tiêu chung', starter: 'In a team project, we needed to …' },
      { title: 'Bạn phối hợp như thế nào?', starter: 'My role was …, and I coordinated with …' },
      { title: 'Kết quả hoặc điều học được về làm nhóm', starter: 'We achieved … / I learned to …' },
    ], checks: ['Tôi nêu một tình huống làm nhóm cụ thể.', 'Tôi kể cách mình phối hợp, không chỉ nói “we”.', 'Tôi nêu kết quả hoặc bài học từ trải nghiệm đó.'],
  },
  'Tell me about a challenge you faced in a project.': {
    steps: [
      { title: 'Vấn đề và ảnh hưởng', starter: 'We faced …, which affected …' },
      { title: 'Hành động cụ thể của bạn', starter: 'I investigated … and tried …' },
      { title: 'Kết quả và bài học', starter: 'This resolved … / Next time, I would …' },
    ], checks: ['Tôi mô tả được khó khăn và ảnh hưởng.', 'Tôi kể hành động của mình để xử lý.', 'Tôi nói được kết quả hoặc điều sẽ làm khác lần sau.'],
  },
  'How do you work when you have a deadline?': {
    steps: [
      { title: 'Cách chia việc và đặt ưu tiên', starter: 'I break the work into … and prioritize …' },
      { title: 'Một ví dụ có hạn chót thật', starter: 'For example, in …, I …' },
      { title: 'Cách theo dõi và báo rủi ro', starter: 'If I am at risk of missing the deadline, I …' },
    ], checks: ['Tôi giải thích cách ưu tiên công việc.', 'Tôi có ví dụ từ trải nghiệm thật.', 'Tôi nói được cách trao đổi khi có nguy cơ trễ hạn.'],
  },
};

export function isPracticeGuidance(value: unknown): value is PracticeGuidance {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  if (!Array.isArray(record.steps) || record.steps.length === 0) return false;

  const validSteps = record.steps.every((step) => {
    if (typeof step !== 'object' || step === null) return false;
    const s = step as Record<string, unknown>;
    return (
      typeof s.title === 'string' && s.title.trim().length > 0 &&
      typeof s.starter === 'string' && s.starter.trim().length > 0
    );
  });
  if (!validSteps) return false;

  if (record.checks !== undefined) {
    if (!Array.isArray(record.checks)) return false;
    if (!record.checks.every((check) => typeof check === 'string')) return false;
  }

  return true;
}

export function getPracticeGuidance(
  question: string,
  customGuidance?: PracticeGuidance | null,
): PracticeGuidance {
  if (isPracticeGuidance(customGuidance)) {
    return {
      steps: customGuidance.steps,
      checks: customGuidance.checks ?? [],
    };
  }

  return GUIDANCE[question.trim()] ?? {
    steps: [
      { title: 'Trả lời trực tiếp ý chính của câu hỏi', starter: 'In my experience, …' },
      { title: 'Nêu một ví dụ và hành động của bạn', starter: 'For example, I …' },
      { title: 'Kết lại bằng kết quả hoặc bài học', starter: 'I learned …' },
    ], checks: ['Tôi trả lời đúng trọng tâm câu hỏi.', 'Tôi có ví dụ hoặc chi tiết từ trải nghiệm thật.', 'Tôi tự diễn đạt được, không cần đọc nguyên mẫu.'],
  };
}
