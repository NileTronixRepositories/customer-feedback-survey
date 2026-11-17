import { ResponseDateBasis } from '../../../../shared/models/custom-input.model';
import { ScoreCalculationMode } from '../../../../shared/models/score-calculation-mode.model';
import {
  BestRatedQuestion,
  ClassificationPolicy,
  HistoricalAvailability,
  HistoricalDataProvenance,
  HistoricalSurvey,
} from '../../../../shared/models/historical-survey.model';
import {
  DashboardCharts,
  DashboardDetailsNavigation,
  DashboardSummaryActions,
  SatisfactionCategory,
} from '../../../reports/dashboard-drill-down/domain/dashboard-drill-down.model';

export type BranchDashboardGroupBy = 'Day' | 'Month';
export type BranchDashboardRiskLevel = 'Healthy' | 'MediumRisk' | 'HighRisk';
export type BranchSurveyResponseQuestionType =
  | 'SingleChoice'
  | 'Dropdown'
  | 'StarRating'
  | 'Rating1To10'
  | 'Smiles'
  | 'Complain'
  | 'FreeText'
  | 'Voice'
  | 'Image';

export interface BranchDashboardQuery {
  from?: string;
  to?: string;
  templateId?: string;
  groupBy?: BranchDashboardGroupBy;
  scoreCalculationMode?: ScoreCalculationMode | string;
  topQuestionsCount?: number;
  criticalResponsesCount?: number;
  criticalScoreThreshold?: number;
}

export interface BranchSurveyResponsesQuery {
  from?: string;
  to?: string;
  templateId?: string;
  scoreCalculationMode?: ScoreCalculationMode | string;
  scoreIncludedOnly?: boolean;
  minScorePercentage?: number;
  maxScorePercentage?: number;
  hasComplaint?: boolean;
  hasVoice?: boolean;
  satisfactionCategory?: SatisfactionCategory;
  isScored?: boolean;
  questionId?: string;
  customInputId?: string;
  dateBasis?: ResponseDateBasis | 'SubmittedOnUtc' | 'VisitTime';
  customInputType?: string;
  customInputValue?: string;
  orderSort?: 'Newest' | 'Oldest';
  searchText?: string;
  pageNumber: number;
  pageSize: number;
}

export interface BranchSurveyResponsesPagination {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  requestedModeAvailable?: boolean;
  scoreDerivation?: 'SubmissionSnapshot' | 'StoredRootBaseline' | string;
  data: readonly BranchSurveyResponseListItem[];
}

export interface BranchSurveyResponseListItem {
  surveyResponseId: string;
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
  requestedModeAvailable?: boolean;
  scoreDerivation?: 'SubmissionSnapshot' | 'StoredRootBaseline' | string;
  complaintQuestionId?: string | null;
  complaintText?: string | null;
  customInputsPreview: readonly BranchSurveyResponseCustomInputPreview[];
}

export interface BranchSurveyResponseCustomInputPreview {
  customInputId: string;
  labelEnSnapshot: string | null;
  labelArSnapshot: string | null;
  value: string;
}

export interface BranchDashboardResponse {
  period: BranchDashboardPeriod;
  summary: BranchDashboardSummary;
  charts: DashboardCharts;
  summaryActions: DashboardSummaryActions;
  satisfactionTrend: readonly BranchDashboardTrendPoint[];
  templatePerformance: readonly BranchDashboardTemplatePerformance[];
  bestRatedQuestions: readonly BestRatedQuestion[];
  lowestRatedQuestions: readonly BranchDashboardQuestionInsight[];
  customInputSegments: readonly BranchDashboardCustomInputSegment[];
  criticalResponses: readonly BranchDashboardCriticalResponse[];
  scoreCalculationMode?: ScoreCalculationMode | string;
  classificationPolicy?: ClassificationPolicy | null;
  hasMixedClassificationCriteria?: boolean;
  storedBaselineResponsesCount?: number;
  hasCompleteQuestionScoreData?: boolean;
  requestedModeAvailable?: boolean;
  availability?: HistoricalAvailability;
}

export interface BranchDashboardPeriod {
  from: string;
  to: string;
  isDefaultPeriod: boolean;
  groupBy: BranchDashboardGroupBy;
}

export interface BranchDashboardSummary {
  branchId: string;
  branchNameEn: string;
  branchNameAr: string | null;
  totalResponses: number;
  scoredResponses: number;
  unscoredResponses: number;
  averageScorePercentage: number;
  hasScoreData?: boolean;
  satisfactionPercentage?: number | null;
  satisfiedResponses: number;
  neutralResponses: number;
  unhappyResponses: number;
  activeTemplatesCount: number;
  templatesWithResponsesCount: number;
  complaintsCount: number;
  suggestionsCount?: number;
  commentsCount?: number;
  voiceAnswersCount: number;
}

export interface BranchDashboardTrendPoint {
  period: string;
  responsesCount: number;
  averageScorePercentage: number;
  hasScoreData?: boolean;
  detailsNavigation: DashboardDetailsNavigation | null;
}

export interface BranchDashboardTemplatePerformance {
  templateId: string;
  templateNameEn: string;
  templateNameAr: string | null;
  responsesCount: number;
  scoredResponsesCount: number;
  averageScorePercentage: number;
  hasScoreData?: boolean;
  complaintsCount: number;
  suggestionsCount?: number;
  commentsCount?: number;
  riskLevel: BranchDashboardRiskLevel;
  detailsNavigation: DashboardDetailsNavigation | null;
}

export interface BranchDashboardQuestionInsight {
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
  hasScoreData?: boolean;
  detailsNavigation: DashboardDetailsNavigation | null;
}

export interface BranchDashboardCustomInputSegment {
  customInputId: string;
  labelEn: string | null;
  labelAr: string | null;
  type: 'String' | 'Integer' | string;
  typeName: string;
  segments: readonly BranchDashboardCustomInputSegmentValue[];
}

export interface BranchDashboardCustomInputSegmentValue {
  value: string;
  responsesCount: number;
  averageScorePercentage: number;
  detailsNavigation: DashboardDetailsNavigation | null;
}

export interface BranchDashboardCriticalResponse {
  surveyResponseId: string;
  templateId: string;
  templateNameEn: string;
  templateNameAr: string | null;
  submittedOnUtc: string;
  scorePercentage: number;
  complaintText: string | null;
  customInputs: readonly BranchDashboardCriticalResponseCustomInput[];
  detailsNavigation: DashboardDetailsNavigation | null;
}

export interface BranchDashboardCriticalResponseCustomInput {
  customInputId: string;
  labelEnSnapshot: string | null;
  labelArSnapshot: string | null;
  value: string;
}

export interface BranchSurveyResponseDetails {
  surveyResponseId: string;
  templateId: string;
  templateNameEn: string;
  templateNameAr: string | null;
  operatorId: string;
  operatorNameEn: string;
  operatorNameAr: string | null;
  submittedOnUtc: string;
  score: BranchSurveyResponseScore;
  customInputsCount: number;
  answersCount: number;
  requestedModeAvailable?: boolean;
  scoreDerivation?: 'SubmissionSnapshot' | 'StoredRootBaseline' | string;
  historicalSurvey?: HistoricalSurvey | null;
  historicalDataProvenance?: HistoricalDataProvenance | null;
  isHistoricalDataVerified?: boolean;
  customInputs: readonly BranchSurveyResponseCustomInput[];
  answers: readonly BranchSurveyResponseAnswer[];
}

export interface BranchSurveyResponseScore {
  actualScore: number;
  maxScore: number;
  scorePercentage: number;
  isScored: boolean;
}

export interface BranchSurveyResponseCustomInput {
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

export interface BranchSurveyResponseAnswer {
  templateQuestionId: string;
  questionId: string;
  questionTextEn: string;
  questionTextAr: string | null;
  questionType: BranchSurveyResponseQuestionType;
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
  children: readonly BranchSurveyResponseAnswer[];
}
