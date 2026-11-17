import { TemplateCustomInputType } from '../../../shared/models/custom-input.model';
import { ScopeApiFields, ScopeState } from '../../../shared/models/resource-scope.model';

export type PublicCustomInputType = TemplateCustomInputType;
export type PublicQuestionKind =
  | 'dropdown'
  | 'singleChoice'
  | 'starRating'
  | 'rating1To10'
  | 'smiles'
  | 'complain'
  | 'freeText'
  | 'voice'
  | 'image';

export interface PublicAnonymousTemplate extends ScopeState {
  anonymousTemplateId: string;
  branchId: string | null;
  branch: PublicAnonymousTemplateBranch | null;
  logoPath: string | null;
  nameEn: string;
  nameAr: string | null;
  description: string | null;
  activeFrom: string;
  expireTo: string | null;
  customInputs: readonly PublicAnonymousTemplateCustomInput[];
  questions: readonly PublicAnonymousTemplateQuestion[];
  questionConditions: readonly PublicAnonymousTemplateQuestionCondition[];
  rootAnonymousTemplateQuestionIds: readonly string[];
}

export interface PublicAnonymousTemplateBranch {
  branchId: string;
  nameEn: string;
  nameAr: string | null;
}

export interface PublicAnonymousTemplateCustomInput {
  customInputId: string;
  labelEn: string | null;
  labelAr: string | null;
  type: PublicCustomInputType;
  typeName: string;
  isSystemField?: boolean;
  systemFieldKey?: string | null;
  isRequired: boolean;
  minLength: number | null;
  maxLength: number | null;
  minValue: number | null;
  maxValue: number | null;
  startWith: string | null;
  order: number;
}

export interface PublicAnonymousTemplateQuestion extends ScopeState {
  isRequired?: boolean;
  anonymousTemplateQuestionId: string;
  questionId: string;
  groupId: string;
  groupNameEn: string;
  groupNameAr: string | null;
  textEn: string;
  textAr: string | null;
  type: number | null;
  typeName: string;
  order: number;
  isRoot: boolean;
  options: readonly PublicAnonymousTemplateQuestionOption[];
}

export interface PublicAnonymousTemplateQuestionOption {
  optionId: string;
  questionId: string;
  textEn: string;
  textAr: string | null;
  order: number;
  value: number | null;
}

export interface PublicAnonymousTemplateQuestionCondition {
  conditionId: string;
  parentAnonymousTemplateQuestionId: string;
  childAnonymousTemplateQuestionId: string;
  triggerType: number | null;
  triggerTypeName: string;
  selectedQuestionOptionId: string | null;
  triggerValue: number | null;
  order: number;
}

export interface PublicAnonymousTemplateApiResponse extends ScopeApiFields {
  anonymousTemplateId?: string | number;
  branchId?: string | number | null;
  branch?: PublicAnonymousTemplateBranchApiResponse | null;
  logoPath?: string | null;
  nameEn?: string | null;
  nameAr?: string | null;
  description?: string | null;
  activeFrom?: string | null;
  expireTo?: string | null;
  customInputs?: readonly PublicAnonymousTemplateCustomInputApiResponse[];
  questions?: readonly PublicAnonymousTemplateQuestionApiResponse[];
  questionConditions?: readonly PublicAnonymousTemplateQuestionConditionApiResponse[];
  rootAnonymousTemplateQuestionIds?: readonly (string | number)[];
}

export interface PublicAnonymousTemplateBranchApiResponse {
  branchId?: string | number;
  nameEn?: string | null;
  nameAr?: string | null;
}

export interface PublicAnonymousTemplateCustomInputApiResponse {
  customInputId?: string | number;
  labelEn?: string | null;
  labelAr?: string | null;
  type?: number | string | null;
  typeName?: string | null;
  isSystemField?: boolean;
  systemFieldKey?: string | null;
  isRequired?: boolean;
  minLength?: number | null;
  maxLength?: number | null;
  minValue?: number | null;
  maxValue?: number | null;
  startWith?: string | null;
  order?: number | null;
}

export interface PublicAnonymousTemplateQuestionApiResponse extends ScopeApiFields {
  isRequired?: boolean;
  anonymousTemplateQuestionId?: string | number;
  questionId?: string | number;
  groupId?: string | number;
  groupNameEn?: string | null;
  groupNameAr?: string | null;
  textEn?: string | null;
  textAr?: string | null;
  type?: number | string | null;
  typeName?: string | null;
  order?: number | null;
  isRoot?: boolean;
  options?: readonly PublicAnonymousTemplateQuestionOptionApiResponse[];
}

export interface PublicAnonymousTemplateQuestionOptionApiResponse {
  isActive?: boolean;
  optionId?: string | number;
  questionId?: string | number;
  textEn?: string | null;
  textAr?: string | null;
  order?: number | null;
  value?: number | null;
}

export interface PublicAnonymousTemplateQuestionConditionApiResponse {
  conditionId?: string | number;
  parentAnonymousTemplateQuestionId?: string | number;
  childAnonymousTemplateQuestionId?: string | number;
  triggerType?: number | string | null;
  triggerTypeName?: string | null;
  selectedQuestionOptionId?: string | number | null;
  triggerValue?: number | null;
  order?: number | null;
}

export interface PublicAnonymousAnswerDraft {
  selectedQuestionOptionId: string;
  starRatingValue: number | null;
  rating1To10Value: number | null;
  smileValue: number | null;
  textAnswer: string;
  voiceFileName: string;
  imageFileName: string;
  imageFile: File | null;
}

export interface SubmitPublicAnonymousResponsePayload {
  customInputValues: readonly PublicAnonymousCustomInputValuePayload[];
  answers: readonly PublicAnonymousAnswerPayload[];
}

export interface PublicAnonymousCustomInputValuePayload {
  customInputId: string;
  stringValue: string | null;
  integerValue: number | null;
  dateValue?: string | null;
}

export interface PublicAnonymousAnswerPayload {
  anonymousTemplateQuestionId: string;
  selectedQuestionOptionId: string | null;
  starRatingValue: number | null;
  rating1To10Value: number | null;
  smileValue: number | null;
  textAnswer: string | null;
  voiceFileName: string | null;
  imageFile: File | null;
}

export interface PublicAnonymousSubmissionResult {
  isScored?: boolean;
  customInputValues?: readonly PublicAnonymousSubmittedCustomInputValue[];
  anonymousSurveyResponseId: string;
  anonymousTemplateId: string;
  submittedOnUtc: string;
  actualScore: number | null;
  maxScore: number | null;
  scorePercentage: number | null;
  visibleQuestionsCount: number;
  answersCount: number;
  customInputValuesCount: number;
}

export interface PublicAnonymousSubmissionApiResponse {
  isScored?: boolean;
  customInputValues?: readonly PublicAnonymousSubmittedCustomInputValue[];
  anonymousSurveyResponseId?: string | number;
  anonymousTemplateId?: string | number;
  submittedOnUtc?: string | null;
  actualScore?: number | null;
  maxScore?: number | null;
  scorePercentage?: number | null;
  visibleQuestionsCount?: number | null;
  answersCount?: number | null;
  customInputValuesCount?: number | null;
}

export interface PublicAnonymousSubmittedCustomInputValue {
  customInputId?: string;
  type?: PublicCustomInputType;
  typeSnapshot?: PublicCustomInputType;
  labelEnSnapshot?: string | null;
  labelArSnapshot?: string | null;
  stringValue?: string | null;
  integerValue?: number | null;
  dateValue?: string | null;
}
