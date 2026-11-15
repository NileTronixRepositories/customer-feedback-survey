import { describe, expect, it } from 'vitest';
import {
  QUESTION_ANSWER_TYPE,
  RATING_1_TO_10_VALUES,
  questionAnswerTypeLabelKey,
  toQuestionAnswerType,
} from './question-answer.model';

describe('question answer types', () => {
  it('keeps FreeText distinct from Complain', () => {
    expect(toQuestionAnswerType(7)).toBe(QUESTION_ANSWER_TYPE.FreeText);
    expect(toQuestionAnswerType('FreeText')).toBe(QUESTION_ANSWER_TYPE.FreeText);
    expect(toQuestionAnswerType('textarea')).toBe(QUESTION_ANSWER_TYPE.FreeText);
    expect(toQuestionAnswerType('Complain')).toBe(QUESTION_ANSWER_TYPE.Complain);
  });

  it('uses the FreeText translation key', () => {
    expect(questionAnswerTypeLabelKey(QUESTION_ANSWER_TYPE.FreeText)).toBe(
      'questions.typeFreeText',
    );
  });

  it('supports Rating1To10 from enum name, numeric value, and label key', () => {
    expect(toQuestionAnswerType(8)).toBe(QUESTION_ANSWER_TYPE.Rating1To10);
    expect(toQuestionAnswerType('Rating1To10')).toBe(QUESTION_ANSWER_TYPE.Rating1To10);
    expect(toQuestionAnswerType('rating-1-to-10')).toBe(QUESTION_ANSWER_TYPE.Rating1To10);
    expect(questionAnswerTypeLabelKey(QUESTION_ANSWER_TYPE.Rating1To10)).toBe(
      'questions.typeRating1To10',
    );
    expect(RATING_1_TO_10_VALUES).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
});
