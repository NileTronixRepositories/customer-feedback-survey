import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BranchTemplatesService } from '../../features/branch-admin/templates/data/branch-templates.service';
import { BranchTemplatesStore } from '../../features/branch-admin/templates/presentation/state/branch-templates.store';
import { AnonymousTemplatesService } from '../../features/anonymous-templates/data/anonymous-templates.service';
import { AnonymousTemplatesStore } from '../../features/anonymous-templates/presentation/state/anonymous-templates.store';

describe('Template question requiredness integration', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), BranchTemplatesService,
        BranchTemplatesStore, AnonymousTemplatesService, AnonymousTemplatesStore],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('saves authorized requirements and immediately refreshes persisted optional state', () => {
    const store = TestBed.inject(BranchTemplatesStore);
    store.loadQuestionsSelection('template');
    http.expectOne((request) => request.url.endsWith('/questions-selection')).flush({
      templateId: 'template', groups: [{ groupId: 'group', questions: [
        { questionId: 'q1', templateQuestionId: 'assignment', isSelected: true, order: 1 },
        { questionId: 'q2', isSelected: false, isRequired: null },
      ] }],
    });
    expect(store.questionsSelection()?.groups[0].questions.map((q) => q.isRequired)).toEqual([true, null]);
    const payload = { questionIds: ['q1'], questionRequirements: [{ questionId: 'q1', isRequired: false }] };
    store.updateTemplateQuestions('template', payload, () => {});
    const request = http.expectOne((request) => request.method === 'PUT');
    expect(request.request.body).toEqual(payload);
    request.flush({ templateId: 'template', questions: [
      { questionId: 'q1', templateQuestionId: 'assignment', order: 1, isRequired: false },
    ] });
    expect(store.questionsSelection()?.groups[0].questions[0].isRequired).toBe(false);
  });

  it('preserves anonymous optional settings through save, reordering and removal', () => {
    const store = TestBed.inject(AnonymousTemplatesStore);
    store.loadQuestionsSelection('template');
    http.expectOne((request) => request.url.endsWith('/questions-selection')).flush({
      anonymousTemplateId: 'template', questions: [
        { questionId: 'q1', anonymousTemplateQuestionId: 'a1', isSelected: true, isRequired: true, selectedOrder: 1 },
        { questionId: 'q2', anonymousTemplateQuestionId: 'a2', isSelected: true, isRequired: false, selectedOrder: 2 },
      ],
    });
    const payload = { questions: [{ questionId: 'q2', order: 1, isRequired: false }] };
    store.assignQuestions('template', payload, () => {});
    const request = http.expectOne((request) => request.method === 'PUT');
    expect(request.request.body).toEqual(payload);
    request.flush({ anonymousTemplateId: 'template', questions: [
      { questionId: 'q2', anonymousTemplateQuestionId: 'a2', order: 1, isRequired: false },
    ] });
    const questions = store.questionsSelection()!.questions;
    expect(questions[0].isSelected).toBe(false);
    expect(questions[0].isRequired).toBeNull();
    expect(questions[1].isRequired).toBe(false);
    expect(questions[1].selectedOrder).toBe(1);
  });

  it('sends isScored=false, retains numeric zero and preserves filters across pagination', () => {
    const store = TestBed.inject(AnonymousTemplatesStore);
    store.searchResponses('template', 10, '', null, null, 0, 40, false);
    const request = http.expectOne((request) => request.url.endsWith('/responses'));
    expect(request.request.params.get('isScored')).toBe('false');
    expect(request.request.params.get('minScorePercentage')).toBe('0');
    request.flush({ data: [], currentPage: 1, pageSize: 10, totalItems: 20 });
    store.nextResponsesPage('template');
    const next = http.expectOne((request) => request.url.endsWith('/responses'));
    expect(next.request.params.get('isScored')).toBe('false');
    expect(next.request.params.get('pageNumber')).toBe('2');
    next.flush({ data: [], currentPage: 2, pageSize: 10, totalItems: 20 });
    store.searchResponses('template', 10, '', null, null, null, null);
    const cleared = http.expectOne((request) => request.url.endsWith('/responses'));
    expect(cleared.request.params.has('isScored')).toBe(false);
    cleared.flush({ data: [] });
  });
});
