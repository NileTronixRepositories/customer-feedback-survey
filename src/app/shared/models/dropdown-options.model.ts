import { QUESTION_ANSWER_TYPE, QuestionAnswerType, hasQuestionOptions } from './question-answer.model';

interface DropdownOptionLabel {
  textEn: string;
  textAr?: string | null;
}

export function normalizeQuestionOptions<T extends { order: number; value: number }>(
  type: QuestionAnswerType,
  options: readonly T[],
): readonly T[] {
  if (!hasQuestionOptions(type)) return [];
  if (type !== QUESTION_ANSWER_TYPE.Dropdown) return options;
  return [...options]
    .sort((first, second) => first.order - second.order)
    .map((option, index) => ({ ...option, order: index + 1, value: 0 }));
}

export function dropdownOptionsError(options: readonly DropdownOptionLabel[]): string {
  if (options.length === 0) return 'questions.dropdownMinOptions';
  const english = options.map((option) => option.textEn.trim().toLowerCase());
  const arabic = options.map((option) => option.textAr?.trim().toLowerCase() ?? '').filter(Boolean);
  if (
    english.some((label) => !label) ||
    options.some((option) =>
      option.textEn.trim().length > 300 || (option.textAr?.trim().length ?? 0) > 300
    ) ||
    new Set(english).size !== english.length ||
    new Set(arabic).size !== arabic.length
  ) {
    return 'questions.dropdownLabelsInvalid';
  }
  return '';
}
