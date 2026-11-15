import { ResponseFlagDetails } from '../../../../shared/models/response-flag.model';
import {
  HistoricalDataProvenance,
  HistoricalSurvey,
} from '../../../../shared/models/historical-survey.model';

export type SatisfactionCategory = 'Satisfied' | 'Neutral' | 'Unhappy';

export interface DashboardDetailsNavigation {
  routeType: string;
  method: 'GET';
  path: string;
}

export interface DashboardSatisfactionItem {
  category: SatisfactionCategory;
  responsesCount: number;
  percentage: number;
  detailsNavigation: DashboardDetailsNavigation | null;
}

export interface DashboardCharts {
  satisfactionDistribution: readonly DashboardSatisfactionItem[];
}

export interface DashboardSummaryActions {
  suggestions?: DashboardDetailsNavigation | null;
  comments?: DashboardDetailsNavigation | null;
  allResponses: DashboardDetailsNavigation | null;
  complaints: DashboardDetailsNavigation | null;
  voiceAnswers: DashboardDetailsNavigation | null;
}

export interface DashboardResponseMetadataFallback {
  templateNameEn?: string | null;
  templateNameAr?: string | null;
  branchNameEn?: string | null;
  branchNameAr?: string | null;
  operatorNameEn?: string | null;
  operatorNameAr?: string | null;
}

export interface DashboardDrillDownContext {
  title: string;
  navigation: DashboardDetailsNavigation;
  fallbackMetadata?: DashboardResponseMetadataFallback;
}

export type DashboardResponseSource = 'Internal' | 'Anonymous' | null;

export interface DashboardResponseCustomInputPreview {
  customInputId: string;
  labelEnSnapshot: string | null;
  labelArSnapshot: string | null;
  value: string;
}

export interface DashboardResponseListItem {
  itemKind?: 'QuestionAnswer' | 'ResponseFlag';
  flagId?: string | null;
  flag?: ResponseFlagDetails | null;
  responseId: string;
  source: DashboardResponseSource;
  branchNameEn: string;
  branchNameAr: string | null;
  branchCode: string;
  templateId: string;
  templateNameEn: string;
  templateNameAr: string | null;
  operatorId: string | null;
  operatorNameEn: string | null;
  operatorNameAr: string | null;
  submittedOnUtc: string;
  scorePercentage: number | null;
  isScored: boolean;
  hasComplaint: boolean;
  hasVoice: boolean;
  requestedModeAvailable?: boolean;
  scoreDerivation?: 'SubmissionSnapshot' | 'StoredRootBaseline' | string;
  complaintQuestionId?: string | null;
  complaintText?: string | null;
  customInputsPreview: readonly DashboardResponseCustomInputPreview[];
  detailsNavigation: DashboardDetailsNavigation | null;
}

export interface DashboardResponsesPage {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
  requestedModeAvailable?: boolean;
  scoreDerivation?: string;
  data: readonly DashboardResponseListItem[];
}

export interface DashboardResponseDetailItem {
  labelEn: string;
  labelAr: string | null;
  value: string;
  selectedOptionTextEn: string | null;
  selectedOptionTextAr: string | null;
  type: string;
  voiceUrl: string | null;
  imageUrl: string | null;
  children: readonly DashboardResponseDetailItem[];
  questionType?: string;
  starRatingValue?: number | null;
  rating1To10Value?: number | null;
  smileValue?: number | null;
  selectedOptionValue?: number | null;
  questionOrder?: number;
}

export interface DashboardResponseDetails {
  responseId: string;
  templateNameEn: string;
  templateNameAr: string | null;
  branchNameEn: string;
  branchNameAr: string | null;
  operatorNameEn: string | null;
  operatorNameAr: string | null;
  submittedOnUtc: string;
  scorePercentage: number | null;
  isScored: boolean;
  requestedModeAvailable?: boolean;
  scoreDerivation?: 'SubmissionSnapshot' | 'StoredRootBaseline' | string;
  historicalSurvey?: HistoricalSurvey | null;
  historicalDataProvenance?: HistoricalDataProvenance | null;
  isHistoricalDataVerified?: boolean;
  customInputs: readonly DashboardResponseDetailItem[];
  answers: readonly DashboardResponseDetailItem[];
}
