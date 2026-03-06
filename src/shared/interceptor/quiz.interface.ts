export interface QuizAnswerRecord {
  questionId: string;
  questionText: string;
  selectedOptionId: string;
  selectedOptionText: string;
  isCorrect: boolean;
}
