import { dropdownOptionsError, normalizeQuestionOptions } from './dropdown-options.model';
import { hasQuestionOptions, isScorableQuestionType, toQuestionAnswerOption, toQuestionAnswerType } from './question-answer.model';

describe('Dropdown question contract', () => {
  it('recognizes numeric and string types as option-bearing and unscored', () => {
    for (const type of [9, '9', 'Dropdown']) {
      expect(toQuestionAnswerType(type)).toBe(9);
      expect(hasQuestionOptions(type)).toBe(true);
      expect(isScorableQuestionType(type)).toBe(false);
    }
    expect([1, 3, 5, 8].every(isScorableQuestionType)).toBe(true);
    expect(toQuestionAnswerOption({ value: 0 }).value).toBe(0);
  });

  it('requires a nonblank English label and rejects duplicate labels in either language', () => {
    expect(dropdownOptionsError([])).toBe('questions.dropdownMinOptions');
    for (const options of [
      [{ textEn: '   ' }],
      [{ textEn: ' First ' }, { textEn: 'FIRST' }],
      [{ textEn: 'First', textAr: 'القلب' }, { textEn: 'Second', textAr: ' القلب ' }],
      [{ textEn: 'x'.repeat(301) }],
      [{ textEn: 'First', textAr: 'x'.repeat(301) }],
    ]) expect(dropdownOptionsError(options)).toBe('questions.dropdownLabelsInvalid');
    expect(dropdownOptionsError(Array.from({ length: 100 }, (_, i) => ({ textEn: `Option ${i}` })))).toBe('');
  });

  it('sorts and normalizes Dropdown orders and values without mutating IDs or scored options', () => {
    const options = [{ optionId: 'a', order: 10, value: 5 }, { optionId: 'b', order: 2, value: 3 }];
    expect(normalizeQuestionOptions(9, options)).toEqual([
      { optionId: 'b', order: 1, value: 0 }, { optionId: 'a', order: 2, value: 0 },
    ]);
    expect(normalizeQuestionOptions(1, options)).toBe(options);
    expect(options[0].value).toBe(5);
    expect(normalizeQuestionOptions(7, options)).toEqual([]);
  });
});
