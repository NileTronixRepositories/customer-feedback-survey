import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { DashboardDrillDownService } from '../../../../../reports/dashboard-drill-down/data/dashboard-drill-down.service';
import { DepartmentReportsService } from '../../../data/department-reports.service';
import { DepartmentDashboardStore } from '../../state/department-dashboard.store';
import { DepartmentDashboardPageComponent } from './department-dashboard-page.component';

describe('DepartmentDashboardPageComponent', () => {
  let fixture: ComponentFixture<DepartmentDashboardPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DepartmentDashboardPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        DepartmentReportsService,
        DepartmentDashboardStore,
        DashboardDrillDownService,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DepartmentDashboardPageComponent);
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('formats averageAnswerDurationSeconds cleanly and preserves null vs zero', () => {
    const component = fixture.componentInstance;
    expect(component.formatAnswerDuration(45)).toBe('45s');
    expect(component.formatAnswerDuration(90)).toBe('1m 30s');
    expect(component.formatAnswerDuration(150)).toBe('2m 30s');
    expect(component.formatAnswerDuration(3600)).toBe('1h 0m');
    expect(component.formatAnswerDuration(0)).toBe('0s');
    expect(component.formatAnswerDuration(null)).toBe('—');
    expect(component.formatAnswerDuration(undefined)).toBe('—');
  });

  it('maps and renders operator averageAnswerDurationSeconds in Operator Performance table', () => {
    const httpTesting = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    const templatesReq = httpTesting.expectOne(
      (req) => req.method === 'GET' && req.url.includes('/api/templates/selection'),
    );
    templatesReq.flush([]);

    const dashboardReq = httpTesting.expectOne(
      (req) => req.method === 'GET' && req.url.endsWith('/api/reports/department-dashboard'),
    );
    dashboardReq.flush({
      summary: { totalResponses: 15 },
      operatorPerformance: [
        {
          operatorId: 'op-1',
          operatorNameEn: 'Mohamed Ahmed',
          operatorNameAr: 'محمد أحمد',
          status: 'Active',
          responsesCount: 10,
          averageAnswerDurationSeconds: 150.0,
          averageScorePercentage: 85.5,
        },
        {
          operatorId: 'op-2',
          operatorNameEn: 'Ahmed Ali',
          operatorNameAr: 'أحمد علي',
          status: 'Active',
          responsesCount: 5,
          averageAnswerDurationSeconds: null,
          averageScorePercentage: 78.0,
        },
        {
          operatorId: 'op-3',
          operatorNameEn: 'Zero Operator',
          operatorNameAr: null,
          status: 'Active',
          responsesCount: 2,
          averageAnswerDurationSeconds: 0,
          averageScorePercentage: 90.0,
        },
      ],
    });

    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const text = compiled.textContent ?? '';
    expect(text).toContain('2m 30s');
    expect(text).toContain('0s');
    expect(text).toContain('—');
    expect(fixture.componentInstance.store.dashboard()?.operatorPerformance[1].averageAnswerDurationSeconds).toBeNull();
  });

  it('translates Rating1To10 question type label', () => {
    expect(
      fixture.componentInstance.questionTypeLabel({
        templateId: 't1',
        templateNameEn: 'T1',
        templateNameAr: null,
        questionId: 'q1',
        questionTextEn: 'NPS',
        questionTextAr: null,
        questionType: 'Rating1To10',
        questionTypeName: 'Rating1To10',
        answersCount: 1,
        averageValue: 8,
        averageScorePercentage: 80,
        detailsNavigation: null,
      }),
    ).toBeTruthy();
  });
});
