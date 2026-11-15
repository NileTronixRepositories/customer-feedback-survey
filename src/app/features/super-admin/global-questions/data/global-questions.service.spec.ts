import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  GLOBAL_QUESTION_TYPE,
  GLOBAL_QUESTION_TYPE_OPTIONS,
  toGlobalQuestionType,
} from '../domain/global-question.model';
import { GlobalQuestionsService } from './global-questions.service';

describe('GlobalQuestionsService', () => {
  let service: GlobalQuestionsService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), GlobalQuestionsService],
    });

    service = TestBed.inject(GlobalQuestionsService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('loads a group from global-questions using the groupId query parameter', () => {
    service
      .listByGroup('group-id', {
        pageNumber: 1,
        pageSize: 10,
        searchText: ' service ',
        groupId: '',
        orderSort: ' createdOnUtc desc ',
        isActive: true,
      })
      .subscribe();

    const request = httpTesting.expectOne((candidate) =>
      candidate.url.endsWith('/api/global-questions'),
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('groupId')).toBe('group-id');
    expect(request.request.params.get('pageNumber')).toBe('1');
    expect(request.request.params.get('pageSize')).toBe('10');
    expect(request.request.params.get('searchText')).toBe('service');
    expect(request.request.params.get('orderSort')).toBe('createdOnUtc desc');
    expect(request.request.params.get('isActive')).toBe('true');

    request.flush({
      currentPage: 1,
      pageSize: 10,
      totalItems: 0,
      data: [],
    });
  });

  it('maps Rating1To10 enum name and numeric value to GLOBAL_QUESTION_TYPE.Rating1To10', () => {
    expect(toGlobalQuestionType('Rating1To10')).toBe(GLOBAL_QUESTION_TYPE.Rating1To10);
    expect(toGlobalQuestionType(8)).toBe(GLOBAL_QUESTION_TYPE.Rating1To10);
    expect(GLOBAL_QUESTION_TYPE_OPTIONS).toContainEqual({
      value: GLOBAL_QUESTION_TYPE.Rating1To10,
      labelKey: 'questions.typeRating1To10',
    });

    let mappedType: number | null = null;
    service.getById('q-rating-10').subscribe((question) => {
      mappedType = question.type;
    });

    const request = httpTesting.expectOne((candidate) =>
      candidate.url.endsWith('/api/global-questions/q-rating-10'),
    );
    request.flush({
      questionId: 'q-rating-10',
      groupId: 'g-1',
      textEn: 'How likely are you to recommend our services?',
      textAr: 'ما مدى احتمالية أن توصي بخدماتنا للآخرين؟',
      typeName: 'Rating1To10',
      options: [],
    });

    expect(mappedType).toBe(GLOBAL_QUESTION_TYPE.Rating1To10);
  });
});
