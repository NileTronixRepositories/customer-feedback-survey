import { OperatorSurveyFlag } from '../../../../shared/models/response-flag.model';
import { normalizeCustomInputType } from '../../../../shared/models/custom-input.model';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import {
  SKIP_ERROR_TOAST,
  SKIP_SUCCESS_TOAST,
} from '../../../../core/interceptors/error-toast.interceptor';
import { toQuestionAnswerOption } from '../../../../shared/models/question-answer.model';
import { toQuestionCondition } from '../../../../shared/models/question-condition.model';
import { toScopeState } from '../../../../shared/models/resource-scope.model';
import {
  OperatorAssignedTemplate,
  OperatorAssignedTemplateApiResponse,
  OperatorAssignedTemplateCustomInput,
  OperatorAssignedTemplateCustomInputApiResponse,
  OperatorAssignedTemplateQuestion,
  OperatorAssignedTemplateQuestionApiResponse,
  OperatorLatestTemplateAnswer,
  OperatorLatestTemplateAnswerApiResponse,
  OperatorLatestTemplateResponse,
  OperatorLatestTemplateResponseApiResponse,
  OperatorLatestTemplateScore,
  OperatorLatestTemplateScoreApiResponse,
  OperatorTemplateAnswerSubmission,
  OperatorTemplateCustomInputSubmission,
  OperatorTemplateResponseApiResponse,
  OperatorTemplateResponseCustomInput,
  OperatorTemplateResponseCustomInputApiResponse,
  OperatorTemplateResponseResult,
  OperatorMyTemplates,
  OperatorMyTemplatesApiResponse,
} from '../domain/operator-template.model';

@Injectable()
export class OperatorTemplatesService {
  private readonly http = inject(HttpClient);
  private readonly myTemplatesUrl = `${environment.apiBaseUrl}/api/operators/my-templates`;

  myTemplates(): Observable<OperatorMyTemplates> {
    return this.http
      .get<OperatorMyTemplatesApiResponse>(this.myTemplatesUrl)
      .pipe(map((response) => this.toMyTemplates(response)));
  }

  submitResponse(
    templateId: string,
    answers: readonly OperatorTemplateAnswerSubmission[],
    customInputs: readonly OperatorTemplateCustomInputSubmission[],
    flags: readonly OperatorSurveyFlag[] = [],
    answerDurationSeconds: number | null = null,
  ): Observable<OperatorTemplateResponseResult> {
    return this.http
      .post<OperatorTemplateResponseApiResponse>(
        `${this.myTemplatesUrl}/${templateId}/responses`,
        this.toResponseFormData(answers, customInputs, flags, answerDurationSeconds),
        {
          context: new HttpContext().set(SKIP_SUCCESS_TOAST, true).set(SKIP_ERROR_TOAST, true),
        },
      )
      .pipe(map((response) => this.toResponseResult(response, templateId)));
  }

  private toMyTemplates(response: OperatorMyTemplatesApiResponse): OperatorMyTemplates {
    const templates = (response.templates ?? []).map((template) => this.toTemplate(template));

    return {
      operatorId: this.readRecordId(response.operatorId),
      departmentId: this.readRecordId(response.departmentId),
      templatesCount: response.templatesCount ?? templates.length,
      templates,
    };
  }

  private toTemplate(response: OperatorAssignedTemplateApiResponse): OperatorAssignedTemplate {
    const questions = (response.questions ?? []).map((question) => this.toQuestion(question));
    const customInputs = (response.customInputs ?? [])
      .map((customInput) => this.toCustomInput(customInput))
      .filter((customInput) => customInput.customInputId.length > 0)
      .sort((first, second) => first.order - second.order);
    const legacyDescription = response.description ?? '';

    return {
      templateId: this.readRecordId(response.templateId),
      nameEn: response.nameEn ?? '',
      nameAr: response.nameAr ?? '',
      description: legacyDescription,
      descriptionEn: response.descriptionEn ?? legacyDescription,
      descriptionAr: response.descriptionAr ?? '',
      branchId: this.readRecordId(response.branchId),
      branchNameEn: response.branchNameEn ?? '',
      branchNameAr: response.branchNameAr ?? '',
      branchCode: response.branchCode ?? '',
      logoPath: response.logoPath ?? null,
      activeFrom: response.activeFrom ?? '',
      expireTo: response.expireTo ?? null,
      isActive: response.isActive ?? true,
      questionsCount: response.questionsCount ?? questions.length,
      customInputsCount: response.customInputsCount ?? customInputs.length,
      hasAnswered: response.hasAnswered ?? Boolean(response.latestResponse),
      latestResponse: response.latestResponse
        ? this.toLatestResponse(response.latestResponse)
        : null,
      customInputs,
      questions,
      questionConditions: (response.questionConditions ?? [])
        .map((condition) => toQuestionCondition(condition))
        .filter(
          (condition) =>
            condition.parentTemplateQuestionId.length > 0 &&
            condition.childTemplateQuestionId.length > 0,
        ),
    };
  }

  private toLatestResponse(
    response: OperatorLatestTemplateResponseApiResponse,
  ): OperatorLatestTemplateResponse {
    const answers = (response.answers ?? []).map((answer) => this.toLatestAnswer(answer));
    const customInputs = (response.customInputs ?? []).map((customInput) =>
      this.toResponseCustomInput(customInput),
    );

    return {
      surveyResponseId: this.readRecordId(response.surveyResponseId),
      submittedOnUtc: response.submittedOnUtc ?? '',
      answersCount: response.answersCount ?? answers.length,
      customInputsCount: response.customInputsCount ?? customInputs.length,
      score: response.score ? this.toLatestScore(response.score) : null,
      customInputs,
      answers,
    };
  }

  private toCustomInput(
    response: OperatorAssignedTemplateCustomInputApiResponse,
  ): OperatorAssignedTemplateCustomInput {
    const type = normalizeCustomInputType(response.type ?? response.typeName);

    return {
      customInputId: this.readRecordId(response.customInputId),
      labelEn: response.labelEn ?? null,
      labelAr: response.labelAr ?? null,
      type,
      typeName: response.typeName ?? (type === 3 ? 'Date' : type === 2 ? 'Integer' : 'String'),
      isSystemField: response.isSystemField === true,
      systemFieldKey: response.systemFieldKey ?? null,
      isRequired:
        response.isSystemField || response.systemFieldKey === 'VisitTime'
          ? false
          : (response.isRequired ?? false),
      minLength: response.minLength ?? null,
      maxLength: response.maxLength ?? null,
      minValue: response.minValue ?? null,
      maxValue: response.maxValue ?? null,
      startWith: response.startWith ?? null,
      order: response.order ?? 0,
    };
  }

  private toLatestScore(
    response: OperatorLatestTemplateScoreApiResponse,
  ): OperatorLatestTemplateScore {
    return {
      actualScore: response.actualScore ?? 0,
      maxScore: response.maxScore ?? 0,
      percentage: response.percentage ?? 0,
      isScored: response.isScored ?? (response.maxScore ?? 0) > 0,
    };
  }

  private toLatestAnswer(
    response: OperatorLatestTemplateAnswerApiResponse,
  ): OperatorLatestTemplateAnswer {
    return {
      templateQuestionId: this.readRecordId(response.templateQuestionId),
      questionId: this.readRecordId(response.questionId),
      questionType:
        response.questionType !== null && response.questionType !== undefined
          ? String(response.questionType)
          : '',
      selectedQuestionOptionId: this.readNullableRecordId(response.selectedQuestionOptionId),
      selectedOptionTextEn: response.selectedOptionTextEn ?? null,
      selectedOptionTextAr: response.selectedOptionTextAr ?? null,
      starRatingValue: response.starRatingValue ?? null,
      rating1To10Value: response.rating1To10Value ?? null,
      smileValue: response.smileValue ?? null,
      textAnswer: response.textAnswer ?? null,
      voiceFileName: response.voiceFileName ?? null,
      voiceFileUrl: response.voiceFileUrl ? this.toMediaUrl(response.voiceFileUrl) : null,
      imageFileName: response.imageFileName ?? null,
      imageFileUrl: response.imageFileUrl ? this.toMediaUrl(response.imageFileUrl) : null,
    };
  }

  private toQuestion(
    response: OperatorAssignedTemplateQuestionApiResponse,
  ): OperatorAssignedTemplateQuestion {
    const questionId = this.readRecordId(response.questionId);

    return {
      isRequired: response.isRequired ?? true,
      ...toScopeState(response),
      templateQuestionId: this.readRecordId(response.templateQuestionId),
      questionId,
      questionBranchId: this.readNullableRecordId(response.questionBranchId),
      order: response.order ?? null,
      textEn: response.textEn ?? '',
      textAr: response.textAr ?? '',
      type:
        response.type !== null && response.type !== undefined
          ? String(response.type)
          : (response.typeName ?? ''),
      groupId: this.readRecordId(response.groupId),
      groupBranchId: this.readNullableRecordId(response.groupBranchId),
      groupNameEn: response.groupNameEn ?? '',
      groupNameAr: response.groupNameAr ?? '',
      options: (response.options ?? [])
        .map((option) => toQuestionAnswerOption(option, questionId))
        .filter((option) => option.isActive)
        .sort((first, second) => first.order - second.order),
    };
  }

  private toResponseFormData(
    answers: readonly OperatorTemplateAnswerSubmission[],
    customInputs: readonly OperatorTemplateCustomInputSubmission[],
    flags: readonly OperatorSurveyFlag[] = [],
    answerDurationSeconds: number | null = null,
  ): FormData {
    const formData = new FormData();
    if (
      answerDurationSeconds !== null &&
      answerDurationSeconds !== undefined &&
      Number.isFinite(answerDurationSeconds)
    ) {
      formData.append(
        'AnswerDurationSeconds',
        String(Math.max(0, Math.floor(answerDurationSeconds))),
      );
    }
    flags.forEach((flag, index) => {
      formData.append(`Flags[${index}].Type`, String(flag.type));
      if (flag.brief?.trim()) formData.append(`Flags[${index}].Brief`, flag.brief.trim());
    });

    customInputs.forEach((customInput, index) => {
      const prefix = `CustomInputs[${index}]`;
      formData.append(`${prefix}.CustomInputId`, customInput.customInputId);
      formData.append(`${prefix}.Value`, customInput.value);
    });

    answers.forEach((answer, index) => {
      const prefix = `Answers[${index}]`;
      formData.append(`${prefix}.QuestionId`, answer.questionId);

      if (answer.selectedQuestionOptionId) {
        formData.append(`${prefix}.SelectedQuestionOptionId`, answer.selectedQuestionOptionId);
      }
      if (answer.starRatingValue !== undefined) {
        formData.append(`${prefix}.StarRatingValue`, String(answer.starRatingValue));
      }
      if (answer.rating1To10Value !== undefined) {
        formData.append(`${prefix}.Rating1To10Value`, String(answer.rating1To10Value));
      }
      if (answer.smileValue !== undefined) {
        formData.append(`${prefix}.SmileValue`, String(answer.smileValue));
      }
      if (answer.textAnswer) {
        formData.append(`${prefix}.TextAnswer`, answer.textAnswer);
      }
      if (answer.voiceFile) {
        formData.append(`${prefix}.VoiceFile`, answer.voiceFile, answer.voiceFile.name);
      }
      if (answer.imageFile) {
        formData.append(`${prefix}.ImageFile`, answer.imageFile, answer.imageFile.name);
      }
    });

    return formData;
  }

  private toResponseResult(
    response: OperatorTemplateResponseApiResponse,
    fallbackTemplateId: string,
  ): OperatorTemplateResponseResult {
    const customInputs = (response.customInputs ?? []).map((customInput) =>
      this.toResponseCustomInput(customInput),
    );

    return {
      surveyResponseId: this.readRecordId(response.surveyResponseId),
      operatorId: this.readRecordId(response.operatorId),
      templateId: this.readRecordId(response.templateId) || fallbackTemplateId,
      customInputsCount: response.customInputsCount ?? customInputs.length,
      answersCount: response.answersCount ?? 0,
      actualScore: response.actualScore ?? 0,
      maxScore: response.maxScore ?? 0,
      scorePercentage: response.scorePercentage ?? 0,
      isScored: response.isScored ?? (response.maxScore ?? 0) > 0,
      submittedOnUtc: response.submittedOnUtc ?? '',
      customInputs,
    };
  }

  private toResponseCustomInput(
    response: OperatorTemplateResponseCustomInputApiResponse,
  ): OperatorTemplateResponseCustomInput {
    const type = normalizeCustomInputType(
      response.typeSnapshot ?? response.type ?? response.typeName,
    );

    return {
      customInputId: this.readRecordId(response.customInputId),
      labelEnSnapshot: response.labelEnSnapshot ?? null,
      labelArSnapshot: response.labelArSnapshot ?? null,
      type,
      typeName: response.typeName ?? (type === 3 ? 'Date' : type === 2 ? 'Integer' : 'String'),
      stringValue: response.stringValue ?? null,
      integerValue: response.integerValue ?? null,
      dateValue: response.dateValue ?? null,
    };
  }

  private readRecordId(id: string | number | null | undefined): string {
    return typeof id === 'string' || typeof id === 'number' ? String(id) : '';
  }

  private readNullableRecordId(id: string | number | null | undefined): string | null {
    return typeof id === 'string' || typeof id === 'number' ? String(id) : null;
  }

  private toMediaUrl(url: string): string {
    if (/^https?:\/\//i.test(url)) {
      return url;
    }

    const baseUrl = environment.apiBaseUrl.replace(/\/$/, '');
    const mediaPath = url.replace(/^\//, '');
    return `${baseUrl}/${mediaPath}`;
  }
}
