import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { OperatorTemplatesService } from '../../../data/operator-templates.service';
import { OperatorTemplatesStore } from '../../state/operator-templates.store';
import { OperatorMyTemplatesPageComponent } from './operator-my-templates-page.component';

describe('OperatorMyTemplatesPageComponent', () => {
  let fixture: ComponentFixture<OperatorMyTemplatesPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OperatorMyTemplatesPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        OperatorTemplatesService,
        OperatorTemplatesStore,
      ]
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

  it('supports Rating1To10 selection, validation (1-10), conditional hiding, and latest response formatting', () => {
    const component = fixture.componentInstance;
    const service = TestBed.inject(OperatorTemplatesService);
    const model = service['toTemplate']({
      templateId: 'tpl-rating-10',
      questions: [
        { templateQuestionId: 'q1', questionId: 'cat-1', type: 3, isRequired: true },
        { templateQuestionId: 'q2', questionId: 'cat-2', type: 'Rating1To10', isRequired: true },
      ],
      questionConditions: [
        {
          parentTemplateQuestionId: 'q1',
          childTemplateQuestionId: 'q2',
          triggerType: 2,
          triggerValue: 5,
        },
      ],
    });
    const template = component['toTemplateView'](model);
    component.startTemplateResponse(template);

    expect(component.visibleQuestions().map((item) => item.id)).toEqual(['q1']);
    component.selectStarRating(template.questions[0], 5);
    expect(component.visibleQuestions().map((item) => item.id)).toEqual(['q1', 'q2']);

    const rating10Question = template.questions[1];
    expect(component.isRating1To10(rating10Question)).toBe(true);
    expect(component.isQuestionValid(rating10Question)).toBe(false);

    component.answers.update((answers) => ({
      ...answers,
      q2: { ...component['createEmptyDraft'](rating10Question), rating1To10Value: 11 },
    }));
    expect(component.isQuestionValid(rating10Question)).toBe(false);

    component.selectRating1To10(rating10Question, 9);
    expect(component.isQuestionValid(rating10Question)).toBe(true);
    expect(component['answerSummary'](rating10Question)).toBe('9 / 10');
    expect(component['toSubmissions'](template)).toEqual([
      { questionId: 'cat-1', starRatingValue: 5 },
      { questionId: 'cat-2', rating1To10Value: 9 },
    ]);

    // Switching parent condition hides child and excludes its Rating1To10 answer
    component.selectStarRating(template.questions[0], 2);
    expect(component.visibleQuestions().map((item) => item.id)).toEqual(['q1']);
    expect(component['toSubmissions'](template)).toEqual([{ questionId: 'cat-1', starRatingValue: 2 }]);

    const latestView = component['toLatestAnswerView'](
      service['toLatestAnswer']({
        templateQuestionId: 'q2',
        questionId: 'cat-2',
        questionType: 8,
        rating1To10Value: 9,
      }),
      0,
      false,
      new Map([[rating10Question.id, rating10Question]]),
    );
    expect(latestView.answer).toBe('9 / 10');
  });

  it('tracks AnswerDurationSeconds across answers, preserves start time on submit error, and resets for a new session', () => {
    const component = fixture.componentInstance;
    const service = TestBed.inject(OperatorTemplatesService);
    const httpTesting = TestBed.inject(HttpTestingController);
    vi.spyOn(component['flagAuth'], 'hasPermission').mockReturnValue(true);

    let nowMs = 10_000;
    vi.spyOn(performance, 'now').mockImplementation(() => nowMs);

    const model = service['toTemplate']({
      templateId: 'tpl-duration',
      isActive: true,
      questions: [{ templateQuestionId: 'q1', questionId: 'cat-1', type: 'Rating1To10', isRequired: true }],
    });
    const template = component['toTemplateView'](model);

    component.startTemplateResponse(template);
    expect(component.getAnswerDurationSeconds()).toBe(0);

    // Changing answers must NOT restart the timer
    nowMs = 45_500;
    component.selectRating1To10(template.questions[0], 9);
    expect(component.getAnswerDurationSeconds()).toBe(35);

    // First submission at +225.8s -> floors to 225s
    nowMs = 235_800;
    component.submitResponse();

    const firstReq = httpTesting.expectOne(
      (req) => req.method === 'POST' && req.url.endsWith('/api/operators/my-templates/tpl-duration/responses'),
    );
    const firstBody = firstReq.request.body as FormData;
    expect(firstBody.get('AnswerDurationSeconds')).toBe('225');
    expect(firstBody.get('Answers[0].Rating1To10Value')).toBe('9');

    // Duplicate submit while request in flight is blocked
    component.submitResponse();
    httpTesting.expectNone((req) => req.method === 'POST');

    // Fail first attempt; original start time must remain intact
    firstReq.flush({ detail: 'Server error' }, { status: 500, statusText: 'Server Error' });
    expect(component.responseSubmitted()).toBe(false);
    expect(component.rating1To10Value(template.questions[0])).toBe(9);

    // Retry 15 seconds later -> 240s
    nowMs = 250_000;
    component.submitResponse();
    const retryReq = httpTesting.expectOne(
      (req) => req.method === 'POST' && req.url.endsWith('/api/operators/my-templates/tpl-duration/responses'),
    );
    expect((retryReq.request.body as FormData).get('AnswerDurationSeconds')).toBe('240');
    retryReq.flush({ surveyResponseId: 'resp-1', answersCount: 1, customInputsCount: 0 });
    expect(component.responseSubmitted()).toBe(true);

    // Starting another response initializes a new timer
    nowMs = 300_000;
    component.submitAnotherResponse();
    expect(component.getAnswerDurationSeconds()).toBe(0);
    nowMs = 312_000;
    expect(component.getAnswerDurationSeconds()).toBe(12);

    httpTesting.verify();
  });


  it('supports string Dropdown types, multipart IDs, and historical labels without a score', () => {
    const component = fixture.componentInstance;
    const service = TestBed.inject(OperatorTemplatesService);
    const model = service['toTemplate']({ templateId: 'dropdown', questions: [{
      templateQuestionId: 'assignment', questionId: 'catalog', type: 'Dropdown', isRequired: true,
      options: [{ optionId: 'option', textEn: 'Current label', order: 1, value: 0 }],
    }] });
    const template = component['toTemplateView'](model);
    component.startTemplateResponse(template);
    const item = template.questions[0];
    expect(component.isDropdown(item)).toBe(true);
    expect(component.isQuestionValid(item)).toBe(false);
    component.selectSingleChoice(item, 'foreign');
    expect(component.isQuestionValid(item)).toBe(false);
    component.selectSingleChoice(item, 'option');
    expect(component.isQuestionValid(item)).toBe(true);
    const answers = component['toSubmissions'](template);
    expect(answers).toEqual([{ questionId: 'catalog', selectedQuestionOptionId: 'option' }]);
    service.submitResponse('dropdown', answers, []).subscribe();
    const request = TestBed.inject(HttpTestingController).expectOne(req => req.method === 'POST');
    const body = request.request.body as FormData;
    expect(body.get('Answers[0].QuestionId')).toBe('catalog');
    expect(body.get('Answers[0].SelectedQuestionOptionId')).toBe('option');
    expect(body.has('Answers[0].StarRatingValue')).toBe(false);
    request.flush({});
    const latest = component['toLatestAnswerView'](service['toLatestAnswer']({
      templateQuestionId: 'assignment', questionType: 'Dropdown', selectedOptionTextEn: 'Historical label',
    }), 0, false, new Map([[item.id, item]]));
    expect(latest.answer).toBe('Historical label');
  });

});
