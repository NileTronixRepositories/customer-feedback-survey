import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { OperatorTemplatesService } from '../../../data/operator-templates.service';
import { OperatorTemplatesStore } from '../../state/operator-templates.store';
import { OperatorMyTemplatesPageComponent } from './operator-my-templates-page.component';

describe('OperatorMyTemplatesPageComponent', () => {
  let fixture: ComponentFixture<OperatorMyTemplatesPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OperatorMyTemplatesPageComponent],
      providers: [provideHttpClient(), provideRouter([]), OperatorTemplatesService, OperatorTemplatesStore]
    }).compileComponents();

    fixture = TestBed.createComponent(OperatorMyTemplatesPageComponent);
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
  function question(isRequired?: boolean) {
    const model = TestBed.inject(OperatorTemplatesService)['toQuestion']({
      templateQuestionId: 'assignment', questionId: 'catalog', type: 3, isRequired,
    });
    return fixture.componentInstance['toQuestionView'](model, false);
  }

  it('allows skipping optional questions but requires legacy questions', () => {
    expect(fixture.componentInstance.isQuestionValid(question(false))).toBe(true);
    expect(fixture.componentInstance.isQuestionValid(question())).toBe(false);
    expect(fixture.componentInstance['hasQuestionAnswer'](question(false))).toBe(false);
  });

  it('validates optional answers and accepts the minimum rating', () => {
    const component = fixture.componentInstance;
    const item = question(false);
    component.answers.set({ assignment: { ...component['createEmptyDraft'](item), starRatingValue: 8 } });
    expect(component.isQuestionValid(item)).toBe(false);
    component.answers.set({ assignment: { ...component['createEmptyDraft'](item), starRatingValue: 1 } });
    expect(component.isQuestionValid(item)).toBe(true);
    expect(component['hasQuestionAnswer'](item)).toBe(true);
  });

  it('respects explicit unscored state and falls back to maxScore for older responses', () => {
    const service = TestBed.inject(OperatorTemplatesService);
    expect(service['toLatestScore']({ isScored: false, maxScore: 5 }).isScored).toBe(false);
    expect(service['toLatestScore']({ maxScore: 0 }).isScored).toBe(false);
    expect(service['toLatestScore']({ maxScore: 5, percentage: 0 }).isScored).toBe(true);
  });

  it('omits empty optional answers and submits catalog question IDs for answered items', () => {
    const component = fixture.componentInstance;
    const model = TestBed.inject(OperatorTemplatesService)['toTemplate']({
      templateId: 'template',
      questions: [{ templateQuestionId: 'assignment', questionId: 'catalog', type: 3, isRequired: false }],
    });
    const template = component['toTemplateView'](model);
    vi.spyOn(component, 'visibleQuestions').mockReturnValue(template.questions);
    expect(component['toSubmissions'](template)).toEqual([]);
    component.answers.set({ assignment: {
      ...component['createEmptyDraft'](template.questions[0]), starRatingValue: 1,
    } });
    expect(component['toSubmissions'](template)).toEqual([{ questionId: 'catalog', starRatingValue: 1 }]);
  });

});
