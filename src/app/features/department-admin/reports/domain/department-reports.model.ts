import { ResponseDateBasis } from '../../../../shared/models/custom-input.model';
import {
  DashboardCharts,
  DashboardDetailsNavigation,
  DashboardSummaryActions,
  SatisfactionCategory,
} from '../../../reports/dashboard-drill-down/domain/dashboard-drill-down.model';
import { ScoreCalculationMode } from '../../../../shared/models/score-calculation-mode.model';
import {
  BestRatedQuestion,
  ClassificationPolicy,
  HistoricalAvailability,
  HistoricalSurvey,
} from '../../../../shared/models/historical-survey.model';

export type DepartmentReportsGroupBy = 'Day' | 'Month';
export type DepartmentReportsRiskLevel = 'Healthy' | 'MediumRisk' | 'HighRisk' | 'NoData';
export type DepartmentReportsOrderSort = 'Newest' | 'Oldest';
export type DepartmentResponseQuestionType =
  | 'SingleChoice'
  | 'Dropdown'
  | 'StarRating'
  | 'Rating1To10'
  | 'Smiles'
  | 'Complain'
  | 'FreeText'
  | 'Voice'
  | 'Image';

export interface DepartmentDashboardQuery {
  from?: string;
  to?: string;
  templateId?: string;
  groupBy?: DepartmentReportsGroupBy;
  scoreCalculationMode?: ScoreCalculationMode;
  topQuestionsCount?: number;
  criticalResponsesCount?: number;
  criticalScoreThreshold?: number;
}

export interface DepartmentDashboardResponse {
  period: DepartmentDashboardPeriod;
  summary: DepartmentDashboardSummary;
  charts: DashboardCharts;
  summaryActions: DashboardSummaryActions;
  satisfactionTrend: readonly DepartmentDashboardTrendPoint[];
  operatorPerformance: readonly DepartmentOperatorPerformance[];
  templatePerformance: readonly DepartmentTemplatePerformance[];
  lowestRatedQuestions: readonly DepartmentQuestionInsight[];
  customInputSegments: readonly DepartmentCustomInputSegment[];
  criticalResponses: readonly DepartmentCriticalResponse[];
  scoreCalculationMode?: ScoreCalculationMode;
  classificationPolicy?: ClassificationPolicy | null;
  hasMixedClassificationCriteria?: boolean;
  storedBaselineResponsesCount?: number;
  hasCompleteQuestionScoreData?: boolean;
  requestedModeAvailable?: boolean;
  availability?: HistoricalAvailability | null;
  bestRatedQuestions?: readonly BestRatedQuestion[];
}

export interface DepartmentDashboardPeriod {
  from: string;
  to: string;
  isDefaultPeriod: boolean;
  groupBy: DepartmentReportsGroupBy;
}

export interface DepartmentDashboardSummary {
  totalOperators: number;
  activeOperators: number;
  totalAssignedTemplates: number;
  activeAssignedTemplates: number;
  templatesWithResponsesCount: number;
  totalResponses: number;
  averageScorePercentage: number;
  complaintsCount: number;
  suggestionsCount?: number;
  commentsCount?: number;
  voiceAnswersCount: number;
  satisfiedResponses: number;
  neutralResponses: number;
  unhappyResponses: number;
  scoredResponses: number;
  unscoredResponses: number;
  hasScoreData?: boolean;
  satisfactionPercentage?: number | null;
}

export interface DepartmentDashboardTrendPoint {
  period: string;
  responsesCount: number;
  averageAnswerDurationSeconds: number | null;
  averageScorePercentage: number;
  detailsNavigation: DashboardDetailsNavigation | null;
}

export interface DepartmentOperatorPerformance {
  operatorId: string;
  operatorNameEn: string;
  operatorNameAr: string | null;
  status: string;
  responsesCount: number;
  averageAnswerDurationSeconds: number | null;
  averageScorePercentage: number;
  complaintsCount: number;
  suggestionsCount?: number;
  commentsCount?: number;
  voiceAnswersCount: number;
  lastResponseOnUtc: string | null;
  riskLevel: DepartmentReportsRiskLevel;
  detailsNavigation: DashboardDetailsNavigation | null;
}

export interface DepartmentTemplatePerformance {
  templateId: string;
  templateNameEn: string;
  templateNameAr: string | null;
  branchId: string;
  branchNameEn: string;
  branchNameAr: string | null;
  branchCode: string;
  responsesCount: number;
  averageAnswerDurationSeconds: number | null;
  averageScorePercentage: number;
  complaintsCount: number;
  suggestionsCount?: number;
  commentsCount?: number;
  riskLevel: DepartmentReportsRiskLevel;
  detailsNavigation: DashboardDetailsNavigation | null;
}

export interface DepartmentQuestionInsight {
  templateId: string;
  templateNameEn: string;
  templateNameAr: string | null;
  questionId: string;
  questionTextEn: string;
  questionTextAr: string | null;
  questionType: string;
  questionTypeName: string;
  answersCount: number;
  averageValue: number;
  averageScorePercentage: number;
  detailsNavigation: DashboardDetailsNavigation | null;
}

export interface DepartmentCustomInputSegment {
  customInputId: string;
  labelEn: string | null;
  labelAr: string | null;
  type: 'String' | 'Integer' | string;
  typeName: string;
  segments: readonly DepartmentCustomInputSegmentValue[];
}

export interface DepartmentCustomInputSegmentValue {
  value: string;
  responsesCount: number;
  averageAnswerDurationSeconds: number | null;
  averageScorePercentage: number;
  detailsNavigation: DashboardDetailsNavigation | null;
}

export interface DepartmentCriticalResponse {
  surveyResponseId: string;
  operatorId: string;
  operatorNameEn: string;
  operatorNameAr: string | null;
  templateId: string;
  templateNameEn: string;
  templateNameAr: string | null;
  branchId: string;
  branchNameEn: string;
  branchNameAr: string | null;
  branchCode: string;
  submittedOnUtc: string;
  scorePercentage: number;
  complaintText: string | null;
  customInputs: readonly DepartmentCriticalResponseCustomInput[];
  detailsNavigation: DashboardDetailsNavigation | null;
}

export interface DepartmentCriticalResponseCustomInput {
  customInputId: string;
  labelEnSnapshot: string | null;
  labelArSnapshot: string | null;
  value: string;
}

export interface DepartmentOperatorResponsesQuery {
  pageNumber: number;
  pageSize: number;
  searchText?: string;
  orderSort?: DepartmentReportsOrderSort;
  from?: string;
  to?: string;
  templateId?: string;
  minScorePercentage?: number;
  maxScorePercentage?: number;
  hasComplaint?: boolean;
  hasVoice?: boolean;
  satisfactionCategory?: SatisfactionCategory;
  isScored?: boolean;
  questionId?: string;
  scoreCalculationMode?: ScoreCalculationMode;
  scoreIncludedOnly?: boolean;
  customInputId?: string;
  dateBasis?: ResponseDateBasis | 'SubmittedOnUtc' | 'VisitTime';
  customInputType?: string;
  customInputValue?: string;
}

export interface DepartmentOperatorResponsesPagination {
  currentPage: number;
  pageSize: number;
  totalPages: number;
  totalItems: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  data: readonly DepartmentOperatorResponseListItem[];
}

export interface DepartmentOperatorResponseListItem {
  surveyResponseId: string;
  branchId: string;
  branchNameEn: string;
  branchNameAr: string | null;
  branchCode: string;
  templateId: string;
  templateNameEn: string;
  templateNameAr: string | null;
  operatorId: string;
  operatorNameEn: string;
  operatorNameAr: string | null;
  submittedOnUtc: string;
  actualScore: number;
  maxScore: number;
  scorePercentage: number;
  isScored: boolean;
  hasComplaint: boolean;
  hasVoice: boolean;
  customInputsPreview: readonly DepartmentResponseCustomInputPreview[];
  requestedModeAvailable?: boolean;
  scoreDerivation?: 'SubmissionSnapshot' | 'StoredRootBaseline' | string;
}

export interface DepartmentResponseCustomInputPreview {
  customInputId: string;
  labelEnSnapshot: string | null;
  labelArSnapshot: string | null;
  value: string;
}

export interface DepartmentResponseDetails {
  surveyResponseId: string;
  branch: DepartmentResponseBranch;
  template: DepartmentResponseTemplate;
  operator: DepartmentResponseOperator;
  submittedOnUtc: string;
  score: DepartmentResponseScore;
  customInputsCount: number;
  answersCount: number;
  customInputs: readonly DepartmentResponseCustomInput[];
  answers: readonly DepartmentResponseAnswer[];
  historicalSurvey?: HistoricalSurvey | null;
  historicalDataProvenance?:
    'CapturedAtSubmission' | 'LegacyReconstructed' | 'LegacyIncomplete' | string;
  isHistoricalDataVerified?: boolean;
  scoreDerivation?: 'SubmissionSnapshot' | 'StoredRootBaseline' | string | null;
}

export interface DepartmentResponseBranch {
  branchId: string;
  nameEn: string;
  nameAr: string | null;
  code: string;
}

export interface DepartmentResponseTemplate {
  templateId: string;
  nameEn: string;
  nameAr: string | null;
}

export interface DepartmentResponseOperator {
  operatorId: string;
  nameEn: string;
  nameAr: string | null;
}

export interface DepartmentResponseScore {
  actualScore: number;
  maxScore: number;
  scorePercentage: number;
  isScored: boolean;
}

export interface DepartmentResponseCustomInput {
  customInputId: string;
  labelEnSnapshot: string | null;
  labelArSnapshot: string | null;
  type: 'String' | 'Integer' | string;
  typeName: string;
  stringValue: string | null;
  integerValue: number | null;
  dateValue?: string | null;
  displayValue: string;
}

export interface DepartmentResponseAnswer {
  templateQuestionId: string;
  questionId: string;
  questionTextEn: string;
  questionTextAr: string | null;
  questionType: DepartmentResponseQuestionType;
  questionTypeName: string;
  questionOrder: number;
  selectedQuestionOptionId: string | null;
  selectedOptionTextEn: string | null;
  selectedOptionTextAr: string | null;
  selectedOptionValue: number | null;
  starRatingValue: number | null;
  rating1To10Value?: number | null;
  smileValue: number | null;
  textAnswer: string | null;
  voiceFileName: string | null;
  voiceFileUrl: string | null;
  imageFileName: string | null;
  imageFileUrl: string | null;
  displayValue: string;
  children: readonly DepartmentResponseAnswer[];
}

export interface DepartmentReportTemplateOption {
  id: string;
  nameEn: string;
  nameAr: string | null;
  branchId: string;
  branchNameEn: string;
  branchNameAr: string | null;
  branchCode: string;
}
