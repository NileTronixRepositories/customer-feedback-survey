import {
  customInputTypeName,
  customInputDisplayValue,
} from '../../../../shared/models/custom-input.model';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import {
  DashboardCharts,
  DashboardDetailsNavigation,
  DashboardSummaryActions,
  SatisfactionCategory,
} from '../../../reports/dashboard-drill-down/domain/dashboard-drill-down.model';
import {
  BestRatedQuestion,
  HistoricalAvailability,
  HistoricalDataProvenance,
  HistoricalSurvey,
} from '../../../../shared/models/historical-survey.model';
import { parseScoreCalculationMode } from '../../../../shared/models/score-calculation-mode.model';
import {
  BranchDashboardCriticalResponse,
  BranchDashboardCriticalResponseCustomInput,
  BranchDashboardCustomInputSegment,
  BranchDashboardCustomInputSegmentValue,
  BranchDashboardGroupBy,
  BranchDashboardPeriod,
  BranchDashboardQuery,
  BranchDashboardQuestionInsight,
  BranchDashboardResponse,
  BranchDashboardRiskLevel,
  BranchDashboardSummary,
  BranchDashboardTemplatePerformance,
  BranchDashboardTrendPoint,
  BranchSurveyResponseAnswer,
  BranchSurveyResponseCustomInput,
  BranchSurveyResponseCustomInputPreview,
  BranchSurveyResponseDetails,
  BranchSurveyResponseListItem,
  BranchSurveyResponsesPagination,
  BranchSurveyResponsesQuery,
  BranchSurveyResponseQuestionType,
  BranchSurveyResponseScore,
} from '../domain/branch-dashboard.model';

type ApiRecord = Record<string, unknown>;

@Injectable()
export class BranchDashboardService {
  private readonly http = inject(HttpClient);
  private readonly dashboardUrl = `${environment.apiBaseUrl}/api/reports/branch-dashboard`;
  private readonly branchResponsesUrl = `${environment.apiBaseUrl}/api/reports/branch-responses`;

  getDashboard(query: BranchDashboardQuery): Observable<BranchDashboardResponse> {
    let params = new HttpParams();

    if (query.from) {
      params = params.set('from', query.from);
    }
    if (query.to) {
      params = params.set('to', query.to);
    }
    if (query.templateId) {
      params = params.set('templateId', query.templateId);
    }
    if (query.groupBy) {
      params = params.set('groupBy', query.groupBy);
    }
    if (query.scoreCalculationMode) {
      params = params.set('scoreCalculationMode', String(query.scoreCalculationMode));
    }
    if (query.topQuestionsCount !== undefined) {
      params = params.set('topQuestionsCount', String(query.topQuestionsCount));
    }
    if (query.criticalResponsesCount !== undefined) {
      params = params.set('criticalResponsesCount', String(query.criticalResponsesCount));
    }
    if (query.criticalScoreThreshold !== undefined) {
      params = params.set('criticalScoreThreshold', String(query.criticalScoreThreshold));
    }

    return this.http
      .get<ApiRecord>(this.dashboardUrl, { params })
      .pipe(map((response) => this.toDashboard(response)));
  }

  getResponseDetails(surveyResponseId: string): Observable<BranchSurveyResponseDetails> {
    const responseUrl = `${this.branchResponsesUrl}/${encodeURIComponent(surveyResponseId)}`;
    return this.http
      .get<ApiRecord>(responseUrl)
      .pipe(map((response) => this.toResponseDetails(response)));
  }

  getResponses(query: BranchSurveyResponsesQuery): Observable<BranchSurveyResponsesPagination> {
    let params = new HttpParams()
      .set('pageNumber', String(query.pageNumber))
      .set('pageSize', String(query.pageSize));

    if (query.from) {
      params = params.set('from', query.from);
    }
    if (query.to) {
      params = params.set('to', query.to);
    }
    if (query.templateId) {
      params = params.set('templateId', query.templateId);
    }
    if (query.scoreCalculationMode) {
      params = params.set('scoreCalculationMode', String(query.scoreCalculationMode));
    }
    if (query.scoreIncludedOnly !== undefined) {
      params = params.set('scoreIncludedOnly', String(query.scoreIncludedOnly));
    }
    if (query.minScorePercentage !== undefined) {
      params = params.set('minScorePercentage', String(query.minScorePercentage));
    }
    if (query.maxScorePercentage !== undefined) {
      params = params.set('maxScorePercentage', String(query.maxScorePercentage));
    }
    if (query.hasComplaint !== undefined) {
      params = params.set('hasComplaint', String(query.hasComplaint));
    }
    if (query.hasVoice !== undefined) {
      params = params.set('hasVoice', String(query.hasVoice));
    }
    if (query.satisfactionCategory)
      params = params.set('satisfactionCategory', query.satisfactionCategory);
    if (query.isScored !== undefined) params = params.set('isScored', String(query.isScored));
    if (query.questionId) params = params.set('questionId', query.questionId);
    if (query.customInputId) params = params.set('customInputId', query.customInputId);
    if (query.dateBasis !== undefined) params = params.set('dateBasis', String(query.dateBasis));
    if (query.customInputType) params = params.set('customInputType', query.customInputType);
    if (query.customInputValue) params = params.set('customInputValue', query.customInputValue);
    if (query.orderSort) params = params.set('orderSort', query.orderSort);
    if (query.searchText) {
      params = params.set('searchText', query.searchText);
    }

    return this.http
      .get<ApiRecord>(this.branchResponsesUrl, { params })
      .pipe(map((response) => this.toResponsesPagination(response)));
  }

  private toDashboard(response: ApiRecord): BranchDashboardResponse {
    return {
      period: this.toPeriod(this.readRecord(response['period'])),
      summary: this.toSummary(this.readRecord(response['summary'])),
      charts: this.toCharts(this.readRecord(response['charts'])),
      summaryActions: this.toSummaryActions(this.readRecord(response['summaryActions'])),
      satisfactionTrend: this.readArray(response['satisfactionTrend']).map((item) =>
        this.toTrendPoint(item),
      ),
      templatePerformance: this.readArray(response['templatePerformance']).map((item) =>
        this.toTemplatePerformance(item),
      ),
      bestRatedQuestions: this.readArray(response['bestRatedQuestions']).map((item) =>
        this.toBestRatedQuestion(item),
      ),
      lowestRatedQuestions: this.readArray(response['lowestRatedQuestions']).map((item) =>
        this.toQuestionInsight(item),
      ),
      customInputSegments: this.readArray(response['customInputSegments']).map((item) =>
        this.toCustomInputSegment(item),
      ),
      criticalResponses: this.readArray(response['criticalResponses']).map((item) =>
        this.toCriticalResponse(item),
      ),
      scoreCalculationMode: parseScoreCalculationMode(response['scoreCalculationMode']),
      classificationPolicy: this.readNullableString(response, 'classificationPolicy'),
      hasMixedClassificationCriteria: this.readBoolean(response, 'hasMixedClassificationCriteria'),
      storedBaselineResponsesCount: this.readNumber(response, 'storedBaselineResponsesCount'),
      hasCompleteQuestionScoreData: this.readBoolean(response, 'hasCompleteQuestionScoreData'),
      requestedModeAvailable:
        response['requestedModeAvailable'] !== undefined
          ? this.readBoolean(response, 'requestedModeAvailable')
          : true,
      availability: this.toAvailability(this.readRecord(response['availability'])),
    };
  }

  private toPeriod(period: ApiRecord | null): BranchDashboardPeriod {
    return {
      from: this.readString(period, 'from'),
      to: this.readString(period, 'to'),
      isDefaultPeriod: this.readBoolean(period, 'isDefaultPeriod'),
      groupBy: this.toGroupBy(this.readString(period, 'groupBy')),
    };
  }

  private toSummary(summary: ApiRecord | null): BranchDashboardSummary {
    const totalResponses = this.readNumber(summary, 'totalResponses');
    const hasScoreData =
      summary?.['hasScoreData'] !== undefined
        ? this.readBoolean(summary, 'hasScoreData')
        : totalResponses > 0;

    return {
      branchId: this.readString(summary, 'branchId'),
      branchNameEn: this.readString(summary, 'branchNameEn'),
      branchNameAr: this.readNullableString(summary, 'branchNameAr'),
      totalResponses,
      scoredResponses: this.readNumber(summary, 'scoredResponses'),
      unscoredResponses: this.readNumber(summary, 'unscoredResponses'),
      averageScorePercentage: this.readNumber(summary, 'averageScorePercentage'),
      hasScoreData,
      satisfactionPercentage:
        this.readNullableNumber(summary, 'satisfactionPercentage') ??
        (hasScoreData ? this.readNullableNumber(summary, 'averageScorePercentage') : null),
      satisfiedResponses: this.readNumber(summary, 'satisfiedResponses'),
      neutralResponses: this.readNumber(summary, 'neutralResponses'),
      unhappyResponses: this.readNumber(summary, 'unhappyResponses'),
      activeTemplatesCount: this.readNumber(summary, 'activeTemplatesCount'),
      templatesWithResponsesCount: this.readNumber(summary, 'templatesWithResponsesCount'),
      complaintsCount: this.readNumber(summary, 'complaintsCount'),
      suggestionsCount: this.readNumber(summary, 'suggestionsCount'),
      commentsCount: this.readNumber(summary, 'commentsCount'),
      voiceAnswersCount: this.readNumber(summary, 'voiceAnswersCount'),
    };
  }

  private toTrendPoint(point: ApiRecord): BranchDashboardTrendPoint {
    const responsesCount = this.readNumber(point, 'responsesCount');
    const hasScoreData =
      point['hasScoreData'] !== undefined
        ? this.readBoolean(point, 'hasScoreData')
        : responsesCount > 0;

    return {
      period: this.readString(point, 'period'),
      responsesCount,
      averageScorePercentage: this.readNumber(point, 'averageScorePercentage'),
      hasScoreData,
      detailsNavigation: this.toNavigation(this.readRecord(point['detailsNavigation'])),
    };
  }

  private toTemplatePerformance(item: ApiRecord): BranchDashboardTemplatePerformance {
    const scoredCount = this.readNumber(item, 'scoredResponsesCount');
    const hasScoreData =
      item['hasScoreData'] !== undefined ? this.readBoolean(item, 'hasScoreData') : scoredCount > 0;

    return {
      templateId: this.readString(item, 'templateId'),
      templateNameEn: this.readString(item, 'templateNameEn'),
      templateNameAr: this.readNullableString(item, 'templateNameAr'),
      responsesCount: this.readNumber(item, 'responsesCount'),
      scoredResponsesCount: scoredCount,
      averageScorePercentage: this.readNumber(item, 'averageScorePercentage'),
      hasScoreData,
      complaintsCount: this.readNumber(item, 'complaintsCount'),
      suggestionsCount: this.readNumber(item, 'suggestionsCount'),
      commentsCount: this.readNumber(item, 'commentsCount'),
      riskLevel: this.toRiskLevel(this.readString(item, 'riskLevel')),
      detailsNavigation: this.toNavigation(this.readRecord(item['detailsNavigation'])),
    };
  }

  private toBestRatedQuestion(item: ApiRecord): BestRatedQuestion {
    return {
      templateId: this.readString(item, 'templateId'),
      questionId: this.readString(item, 'questionId'),
      questionTextEn: this.readString(item, 'questionTextEn'),
      questionTextAr: this.readNullableString(item, 'questionTextAr'),
      questionType: this.readString(item, 'questionType'),
      questionTypeName: this.readString(item, 'questionTypeName'),
      answersCount: this.readNumber(item, 'answersCount'),
      averageValue: this.readNullableNumber(item, 'averageValue'),
      averageScorePercentage: this.readNullableNumber(item, 'averageScorePercentage'),
      detailsNavigation: this.toNavigation(this.readRecord(item['detailsNavigation'])),
    };
  }

  private toQuestionInsight(item: ApiRecord): BranchDashboardQuestionInsight {
    return {
      templateId: this.readString(item, 'templateId'),
      templateNameEn: this.readString(item, 'templateNameEn'),
      templateNameAr: this.readNullableString(item, 'templateNameAr'),
      questionId: this.readString(item, 'questionId'),
      questionTextEn: this.readString(item, 'questionTextEn'),
      questionTextAr: this.readNullableString(item, 'questionTextAr'),
      questionType: this.readString(item, 'questionType'),
      questionTypeName: this.readString(item, 'questionTypeName'),
      answersCount: this.readNumber(item, 'answersCount'),
      averageValue: this.readNumber(item, 'averageValue'),
      averageScorePercentage: this.readNumber(item, 'averageScorePercentage'),
      hasScoreData: this.readNumber(item, 'answersCount') > 0,
      detailsNavigation: this.toNavigation(this.readRecord(item['detailsNavigation'])),
    };
  }

  private toCustomInputSegment(item: ApiRecord): BranchDashboardCustomInputSegment {
    return {
      customInputId: this.readString(item, 'customInputId'),
      labelEn: this.readNullableString(item, 'labelEn'),
      labelAr: this.readNullableString(item, 'labelAr'),
      type: this.readString(item, 'type'),
      typeName: this.readString(item, 'typeName'),
      segments: this.readArray(item['segments']).map((segment) =>
        this.toCustomInputSegmentValue(segment),
      ),
    };
  }

  private toCustomInputSegmentValue(item: ApiRecord): BranchDashboardCustomInputSegmentValue {
    return {
      value: customInputDisplayValue(item),
      responsesCount: this.readNumber(item, 'responsesCount'),
      averageScorePercentage: this.readNumber(item, 'averageScorePercentage'),
      detailsNavigation: this.toNavigation(this.readRecord(item['detailsNavigation'])),
    };
  }

  private toCriticalResponse(item: ApiRecord): BranchDashboardCriticalResponse {
    return {
      surveyResponseId: this.readString(item, 'surveyResponseId'),
      templateId: this.readString(item, 'templateId'),
      templateNameEn: this.readString(item, 'templateNameEn'),
      templateNameAr: this.readNullableString(item, 'templateNameAr'),
      submittedOnUtc: this.readString(item, 'submittedOnUtc'),
      scorePercentage: this.readNumber(item, 'scorePercentage'),
      complaintText: this.readNullableString(item, 'complaintText'),
      customInputs: this.readArray(item['customInputs']).map((input) =>
        this.toCriticalCustomInput(input),
      ),
      detailsNavigation: this.toNavigation(this.readRecord(item['detailsNavigation'])),
    };
  }

  private toAvailability(item: ApiRecord | null): HistoricalAvailability | undefined {
    if (!item) return undefined;
    return {
      availableTemplatesDuringPeriod: this.readNumber(item, 'availableTemplatesDuringPeriod'),
      templatesWithResponsesCount: this.readNumber(item, 'templatesWithResponsesCount'),
      currentlyAvailableTemplatesCount: this.readNumber(item, 'currentlyAvailableTemplatesCount'),
      isHistoryComplete: this.readBoolean(item, 'isHistoryComplete'),
      coverageStartsOnUtc: this.readNullableString(item, 'coverageStartsOnUtc'),
    };
  }

  private toCharts(charts: ApiRecord | null): DashboardCharts {
    return {
      satisfactionDistribution: this.readArray(charts?.['satisfactionDistribution']).map(
        (item) => ({
          category: this.toSatisfactionCategory(this.readString(item, 'category')),
          responsesCount: this.readNumber(item, 'responsesCount'),
          percentage: this.readNumber(item, 'percentage'),
          detailsNavigation: this.toNavigation(this.readRecord(item['detailsNavigation'])),
        }),
      ),
    };
  }

  private toSummaryActions(actions: ApiRecord | null): DashboardSummaryActions {
    return {
      allResponses: this.toNavigation(this.readRecord(actions?.['allResponses'])),
      complaints: this.toNavigation(this.readRecord(actions?.['complaints'])),
      suggestions: this.toNavigation(this.readRecord(actions?.['suggestions'])),
      comments: this.toNavigation(this.readRecord(actions?.['comments'])),
      voiceAnswers: this.toNavigation(this.readRecord(actions?.['voiceAnswers'])),
    };
  }

  private toNavigation(item: ApiRecord | null): DashboardDetailsNavigation | null {
    const path = this.readString(item, 'path');
    if (!path || this.readString(item, 'method').toUpperCase() !== 'GET') return null;
    return { routeType: this.readString(item, 'routeType'), method: 'GET', path };
  }

  private toSatisfactionCategory(value: string): SatisfactionCategory {
    return value === 'Neutral' || value === 'Unhappy' ? value : 'Satisfied';
  }

  private toCriticalCustomInput(item: ApiRecord): BranchDashboardCriticalResponseCustomInput {
    return {
      customInputId: this.readString(item, 'customInputId'),
      labelEnSnapshot: this.readNullableString(item, 'labelEnSnapshot'),
      labelArSnapshot: this.readNullableString(item, 'labelArSnapshot'),
      value: customInputDisplayValue(item),
    };
  }

  private toResponseDetails(response: ApiRecord): BranchSurveyResponseDetails {
    return {
      surveyResponseId: this.readString(response, 'surveyResponseId'),
      templateId: this.readString(response, 'templateId'),
      templateNameEn: this.readString(response, 'templateNameEn'),
      templateNameAr: this.readNullableString(response, 'templateNameAr'),
      operatorId: this.readString(response, 'operatorId'),
      operatorNameEn: this.readString(response, 'operatorNameEn'),
      operatorNameAr: this.readNullableString(response, 'operatorNameAr'),
      submittedOnUtc: this.readString(response, 'submittedOnUtc'),
      score: this.toResponseScore(this.readRecord(response['score'])),
      customInputsCount: this.readNumber(response, 'customInputsCount'),
      answersCount: this.readNumber(response, 'answersCount'),
      requestedModeAvailable:
        response['requestedModeAvailable'] !== undefined
          ? this.readBoolean(response, 'requestedModeAvailable')
          : undefined,
      scoreDerivation: this.readNullableString(response, 'scoreDerivation') ?? undefined,
      historicalSurvey: (response['historicalSurvey'] as HistoricalSurvey) ?? null,
      historicalDataProvenance:
        (response['historicalDataProvenance'] as HistoricalDataProvenance) ?? null,
      isHistoricalDataVerified:
        response['isHistoricalDataVerified'] !== undefined
          ? this.readBoolean(response, 'isHistoricalDataVerified')
          : true,
      customInputs: this.readArray(response['customInputs']).map((input) =>
        this.toResponseCustomInput(input),
      ),
      answers: this.readArray(response['answers']).map((answer) => this.toResponseAnswer(answer)),
    };
  }

  private toResponseScore(score: ApiRecord | null): BranchSurveyResponseScore {
    return {
      actualScore: this.readNumber(score, 'actualScore'),
      maxScore: this.readNumber(score, 'maxScore'),
      scorePercentage: this.readNumber(score, 'scorePercentage'),
      isScored: this.readBoolean(score, 'isScored'),
    };
  }

  private toResponseCustomInput(item: ApiRecord): BranchSurveyResponseCustomInput {
    return {
      customInputId: this.readString(item, 'customInputId'),
      labelEnSnapshot: this.readNullableString(item, 'labelEnSnapshot'),
      labelArSnapshot: this.readNullableString(item, 'labelArSnapshot'),
      type: this.readString(item, 'typeSnapshot') || this.readString(item, 'type'),
      typeName:
        this.readString(item, 'typeName') ||
        customInputTypeName(item['typeSnapshot'] ?? item['type']),
      stringValue: this.readNullableString(item, 'stringValue'),
      integerValue: this.readNullableNumber(item, 'integerValue'),
      dateValue: this.readNullableString(item, 'dateValue'),
      displayValue: customInputDisplayValue(item),
    };
  }

  private toResponseAnswer(item: ApiRecord): BranchSurveyResponseAnswer {
    return {
      templateQuestionId: this.readString(item, 'templateQuestionId'),
      questionId: this.readString(item, 'questionId'),
      questionTextEn: this.readString(item, 'questionTextEn'),
      questionTextAr: this.readNullableString(item, 'questionTextAr'),
      questionType: this.toResponseQuestionType(this.readString(item, 'questionType')),
      questionTypeName: this.readString(item, 'questionTypeName'),
      questionOrder: this.readNumber(item, 'questionOrder') || this.readNumber(item, 'order'),
      selectedQuestionOptionId: this.readNullableString(item, 'selectedQuestionOptionId'),
      selectedOptionTextEn: this.readNullableString(item, 'selectedOptionTextEn'),
      selectedOptionTextAr: this.readNullableString(item, 'selectedOptionTextAr'),
      selectedOptionValue: this.readNullableNumber(item, 'selectedOptionValue'),
      starRatingValue: this.readNullableNumber(item, 'starRatingValue'),
      rating1To10Value: this.readNullableNumber(item, 'rating1To10Value'),
      smileValue: this.readNullableNumber(item, 'smileValue'),
      textAnswer: this.readNullableString(item, 'textAnswer'),
      voiceFileName: this.readNullableString(item, 'voiceFileName'),
      voiceFileUrl: this.readNullableString(item, 'voiceFileUrl'),
      imageFileName: this.readNullableString(item, 'imageFileName'),
      imageFileUrl:
        this.readNullableString(item, 'imageFileUrl') ?? this.readNullableString(item, 'imageUrl'),
      displayValue: this.readString(item, 'displayValue'),
      children: this.readResponseAnswerChildren(item).map((answer) =>
        this.toResponseAnswer(answer),
      ),
    };
  }

  private readResponseAnswerChildren(item: ApiRecord): ApiRecord[] {
    const children = this.readArray(item['children']);
    if (children.length > 0) {
      return children;
    }

    return this.readArray(item['childAnswers']);
  }

  private toResponsesPagination(response: ApiRecord): BranchSurveyResponsesPagination {
    return {
      currentPage: this.readNumber(response, 'currentPage') || 1,
      pageSize: this.readNumber(response, 'pageSize') || 10,
      totalItems: this.readNumber(response, 'totalItems'),
      totalPages: this.readNumber(response, 'totalPages'),
      requestedModeAvailable:
        response['requestedModeAvailable'] !== undefined
          ? this.readBoolean(response, 'requestedModeAvailable')
          : undefined,
      scoreDerivation: this.readNullableString(response, 'scoreDerivation') ?? undefined,
      data: this.readArray(response['data']).map((item) => this.toResponseListItem(item)),
    };
  }

  private toResponseListItem(item: ApiRecord): BranchSurveyResponseListItem {
    return {
      surveyResponseId: this.readString(item, 'surveyResponseId'),
      templateId: this.readString(item, 'templateId'),
      templateNameEn: this.readString(item, 'templateNameEn'),
      templateNameAr: this.readNullableString(item, 'templateNameAr'),
      operatorId: this.readString(item, 'operatorId'),
      operatorNameEn: this.readString(item, 'operatorNameEn'),
      operatorNameAr: this.readNullableString(item, 'operatorNameAr'),
      submittedOnUtc: this.readString(item, 'submittedOnUtc'),
      actualScore: this.readNumber(item, 'actualScore'),
      maxScore: this.readNumber(item, 'maxScore'),
      scorePercentage: this.readNumber(item, 'scorePercentage'),
      isScored: this.readBoolean(item, 'isScored'),
      hasComplaint: this.readBoolean(item, 'hasComplaint'),
      hasVoice: this.readBoolean(item, 'hasVoice'),
      requestedModeAvailable:
        item['requestedModeAvailable'] !== undefined
          ? this.readBoolean(item, 'requestedModeAvailable')
          : undefined,
      scoreDerivation: this.readNullableString(item, 'scoreDerivation') ?? undefined,
      complaintQuestionId: this.readNullableString(item, 'complaintQuestionId'),
      complaintText: this.readNullableString(item, 'complaintText'),
      customInputsPreview: this.readArray(item['customInputsPreview']).map((input) =>
        this.toResponseCustomInputPreview(input),
      ),
    };
  }

  private toResponseCustomInputPreview(item: ApiRecord): BranchSurveyResponseCustomInputPreview {
    return {
      customInputId: this.readString(item, 'customInputId'),
      labelEnSnapshot: this.readNullableString(item, 'labelEnSnapshot'),
      labelArSnapshot: this.readNullableString(item, 'labelArSnapshot'),
      value: customInputDisplayValue(item),
    };
  }

  private toGroupBy(value: string): BranchDashboardGroupBy {
    return value === 'Month' ? 'Month' : 'Day';
  }

  private toRiskLevel(value: string): BranchDashboardRiskLevel {
    if (value === 'HighRisk' || value === 'MediumRisk' || value === 'Healthy') {
      return value;
    }
    return 'Healthy';
  }

  private toResponseQuestionType(value: string): BranchSurveyResponseQuestionType {
    const normalized = value.replace(/[\s_\-\u2013\u2014]/g, '').toLowerCase();
    if (normalized === 'dropdown' || value === '9') return 'Dropdown';
    if (normalized === 'rating1to10' || normalized === 'rating110' || value === '8') {
      return 'Rating1To10';
    }

    if (
      value === 'Dropdown' ||
      value === 'SingleChoice' ||
      value === 'StarRating' ||
      value === 'Rating1To10' ||
      value === 'Smiles' ||
      value === 'Complain' ||
      value === 'FreeText' ||
      value === 'Voice' ||
      value === 'Image'
    ) {
      return value;
    }

    return 'SingleChoice';
  }

  private readRecord(value: unknown): ApiRecord | null {
    return typeof value === 'object' && value !== null ? (value as ApiRecord) : null;
  }

  private readArray(value: unknown): ApiRecord[] {
    return Array.isArray(value)
      ? value.filter((item): item is ApiRecord => typeof item === 'object' && item !== null)
      : [];
  }

  private readString(record: ApiRecord | null, key: string): string {
    const value = record?.[key];
    return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  }

  private readNullableString(record: ApiRecord | null, key: string): string | null {
    const value = record?.[key];
    return typeof value === 'string' && value.length > 0 ? value : null;
  }

  private readNumber(record: ApiRecord | null, key: string): number {
    const value = record?.[key];
    return typeof value === 'number' && Number.isFinite(value) ? value : 0;
  }

  private readNullableNumber(record: ApiRecord | null, key: string): number | null {
    const value = record?.[key];
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  }

  private readBoolean(record: ApiRecord | null, key: string): boolean {
    return record?.[key] === true;
  }
}
