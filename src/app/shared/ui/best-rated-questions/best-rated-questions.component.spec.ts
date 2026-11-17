import { TestBed } from '@angular/core/testing';
import { BestRatedQuestionsComponent } from './best-rated-questions.component';

describe('BestRatedQuestionsComponent', () => {
  it('excludes Dropdown questions while retaining scored question types', () => {
    const fixture = TestBed.createComponent(BestRatedQuestionsComponent);
    fixture.componentRef.setInput('questions', [1, 3, 5, 8, 9, 'Dropdown'].map((type) => ({
      templateId: 'template', questionId: String(type), questionType: type,
      questionTypeName: '', questionTextEn: 'Question', questionTextAr: null,
      answersCount: 1, averageValue: 0, averageScorePercentage: 0, detailsNavigation: null,
    })));
    expect(fixture.componentInstance.safeQuestions().map((question) => question.questionType))
      .toEqual([1, 3, 5, 8]);
  });
});
