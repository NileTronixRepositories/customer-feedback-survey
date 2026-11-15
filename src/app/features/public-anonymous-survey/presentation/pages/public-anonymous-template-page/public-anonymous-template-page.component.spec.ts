import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PublicAnonymousTemplateService } from '../../../data/public-anonymous-template.service';
import { PublicAnonymousTemplateStore } from '../../state/public-anonymous-template.store';
import { PublicAnonymousTemplateApiResponse } from '../../../domain/public-anonymous-template.model';
import { provideHttpClient } from '@angular/common/http';
import { Router, provideRouter } from '@angular/router';
import { PublicAnonymousTemplatePageComponent } from './public-anonymous-template-page.component';

describe('PublicAnonymousTemplatePageComponent', () => {
  let fixture: ComponentFixture<PublicAnonymousTemplatePageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PublicAnonymousTemplatePageComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), PublicAnonymousTemplateService, PublicAnonymousTemplateStore]
    }).compileComponents();

    fixture = TestBed.createComponent(PublicAnonymousTemplatePageComponent);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
  function loadTemplate(overrides: PublicAnonymousTemplateApiResponse = {}) {
    const store = TestBed.inject(PublicAnonymousTemplateStore);
    store.load('template');
    TestBed.inject(HttpTestingController).expectOne((request) => request.method === 'GET').flush({
      anonymousTemplateId: 'template',
      questions: [{ anonymousTemplateQuestionId: 'q1', questionId: 'catalog-q1', type: 3, isRoot: true, isRequired: false }],
      rootAnonymousTemplateQuestionIds: ['q1'],
      ...overrides,
    });
    return fixture.componentInstance;
  }

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('submits no multipart Answers when every visible question is optional and skipped', () => {
    const component = loadTemplate();
    component.submitSurvey();
    const request = TestBed.inject(HttpTestingController).expectOne((request) => request.method === 'POST');
    expect(Array.from((request.request.body as FormData).keys()).some((key) => key.startsWith('Answers['))).toBe(false);
    request.flush({ isScored: false, maxScore: 0, scorePercentage: 0 });
    expect(component.publicAnonymousTemplateStore.submission()?.isScored).toBe(false);
  });

  it('keeps legacy questions required and blocks missing required answers', () => {
    const component = loadTemplate({ questions: [{ anonymousTemplateQuestionId: 'q1', type: 3, isRoot: true }] });
    expect(component.visibleQuestions()[0].isRequired).toBe(true);
    component.submitSurvey();
    expect(component.validationError()).toBeTruthy();
  });

  it('rejects invalid optional answers instead of silently omitting them', () => {
    const component = loadTemplate();
    component.setStarRatingAnswer('q1', 9);
    component.submitSurvey();
    expect(component.validationError()).toBeTruthy();
    expect(component.hasAnswer(component.visibleQuestions()[0])).toBe(true);
  });

  it('validates nested required children only when visible and clears hidden answers', () => {
    const component = loadTemplate({
      questions: [
        { anonymousTemplateQuestionId: 'q1', questionId: 'catalog-q1', type: 3, isRoot: true, isRequired: false },
        { anonymousTemplateQuestionId: 'q2', questionId: 'catalog-q2', type: 3, isRequired: false },
        { anonymousTemplateQuestionId: 'q3', questionId: 'catalog-q3', type: 3, isRequired: true },
      ],
      questionConditions: [
        { parentAnonymousTemplateQuestionId: 'q1', childAnonymousTemplateQuestionId: 'q2', triggerType: 2, triggerValue: 1 },
        { parentAnonymousTemplateQuestionId: 'q2', childAnonymousTemplateQuestionId: 'q3', triggerType: 2, triggerValue: 1 },
      ],
    });
    expect(component.visibleQuestions().length).toBe(1);
    component.setStarRatingAnswer('q1', 1);
    expect(component.visibleQuestions().length).toBe(2);
    expect(component['isFormValid'](component.publicAnonymousTemplateStore.template()!)).toBe(true);
    component.setStarRatingAnswer('q2', 1);
    expect(component.visibleQuestions().length).toBe(3);
    component.submitSurvey();
    expect(component.validationError()).toBeTruthy();
    component.setStarRatingAnswer('q3', 1);
    component.setStarRatingAnswer('q1', 2);
    expect(Object.keys(component.answers())).toEqual(['q1']);
    expect(component['toSubmitPayload']().answers).toEqual([expect.objectContaining({ anonymousTemplateQuestionId: 'q1', starRatingValue: 2 })]);
  });

  it('keeps required custom inputs mandatory in an all optional survey', () => {
    const component = loadTemplate({ customInputs: [{ customInputId: 'input', type: 1, isRequired: true }] });
    component.submitSurvey();
    expect(component.validationError()).toBeTruthy();
  });

  it('submits the assignment ID and preserves a valid score of one', () => {
    const component = loadTemplate();
    component.setStarRatingAnswer('q1', 1);
    component.submitSurvey();
    const request = TestBed.inject(HttpTestingController).expectOne((request) => request.method === 'POST');
    const data = request.request.body as FormData;
    expect(data.get('Answers[0].AnonymousTemplateQuestionId')).toBe('q1');
    expect(data.get('Answers[0].StarRatingValue')).toBe('1');
    expect(data.has('Answers[0].QuestionId')).toBe(false);
    request.flush({ isScored: true, maxScore: 5, scorePercentage: 0 });
    expect(component.publicAnonymousTemplateStore.submission()?.isScored).toBe(true);
  });

  it('supports Rating1To10 (1-10) answering, validation, conditional logic, and omits AnswerDurationSeconds', () => {
    const component = loadTemplate({
      questions: [
        { anonymousTemplateQuestionId: 'q1', questionId: 'cat-1', type: 3, isRoot: true, isRequired: true },
        {
          anonymousTemplateQuestionId: 'q2',
          questionId: 'cat-2',
          type: 'Rating1To10',
          typeName: 'Rating1To10',
          isRequired: true,
        },
      ],
      questionConditions: [
        { parentAnonymousTemplateQuestionId: 'q1', childAnonymousTemplateQuestionId: 'q2', triggerType: 2, triggerValue: 5 },
      ],
    });

    expect(component.visibleQuestions().map((q) => q.anonymousTemplateQuestionId)).toEqual(['q1']);
    component.setStarRatingAnswer('q1', 5);
    expect(component.visibleQuestions().map((q) => q.anonymousTemplateQuestionId)).toEqual(['q1', 'q2']);

    // Out-of-range value rejected
    component.setRating1To10Answer('q2', 11);
    component.submitSurvey();
    expect(component.validationError()).toBeTruthy();

    component.setRating1To10Answer('q2', 9);
    expect(component.isRating1To10Selected('q2', 9)).toBe(true);
    component.submitSurvey();

    const request = TestBed.inject(HttpTestingController).expectOne((req) => req.method === 'POST');
    const data = request.request.body as FormData;
    expect(data.get('Answers[0].StarRatingValue')).toBe('5');
    expect(data.get('Answers[1].Rating1To10Value')).toBe('9');
    expect(data.has('AnswerDurationSeconds')).toBe(false);
    request.flush({ isScored: true, maxScore: 15, scorePercentage: 93.3 });
    expect(component.publicAnonymousTemplateStore.submission()?.maxScore).toBe(15);
  });

});
