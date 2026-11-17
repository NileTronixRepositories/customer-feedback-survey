import { AuthStore } from '../../../../../auth/presentation/state/auth.store';
import {
  FLAG_PERMISSIONS,
  flagType,
  operatorFlagsValid,
} from '../../../../../../shared/models/response-flag.model';
import {
  OperatorFlagsInputComponent,
  OperatorFlagDraft,
} from '../../../../../response-flags/presentation/operator-flags-input.component';
import {
  customInputHtmlType,
  customInputDisplayValue,
  isValidDateOnly,
} from '../../../../../../shared/models/custom-input.model';
import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  FileText,
  HelpCircle,
  Image as ImageIcon,
  Mic,
  RefreshCw,
  Send,
  Square,
  Star,
  Trash2,
} from 'lucide-angular';
import { I18nService } from '../../../../../../core/services/i18n.service';
import {
  QUESTION_ANSWER_TYPE,
  QuestionAnswerOption,
  QuestionAnswerType,
  QuestionAnswerTypeInput,
  RATING_1_TO_10_VALUES,
  SMILE_LEVELS,
  questionAnswerTypeLabelKey,
  toQuestionAnswerType,
} from '../../../../../../shared/models/question-answer.model';
import {
  ConditionalQuestionAnswerState,
  QuestionCondition,
  buildVisibleQuestionIds,
  buildVisibleQuestionOrder,
} from '../../../../../../shared/models/question-condition.model';
import { TranslatePipe } from '../../../../../../shared/pipes/translate.pipe';
import { resolveMediaUrl } from '../../../../../../shared/utils/media-url.util';
import { ButtonComponent } from '../../../../../../shared/ui/button/button.component';
import { IconComponent } from '../../../../../../shared/ui/icon/icon.component';
import { PageHeaderComponent } from '../../../../../../shared/ui/page-header/page-header.component';
import {
  OperatorAssignedTemplate,
  OperatorAssignedTemplateCustomInput,
  OperatorAssignedTemplateQuestion,
  OperatorLatestTemplateAnswer,
  OperatorLatestTemplateResponse,
  OperatorLatestTemplateScore,
  OperatorTemplateAnswerSubmission,
  OperatorTemplateCustomInputSubmission,
  OperatorTemplateResponseCustomInput,
  OperatorTemplateResponseResult,
} from '../../../domain/operator-template.model';
import { OperatorTemplatesStore } from '../../state/operator-templates.store';

interface OperatorQuestionView {
  isRequired: boolean;
  id: string;
  questionId: string;
  questionBranchId: string | null;
  order: number | null;
  text: string;
  secondaryText: string;
  type: string;
  scopeName: string;
  isGlobal: boolean;
  answerType: QuestionAnswerType | null;
  options: readonly QuestionAnswerOption[];
  groupId: string;
  groupBranchId: string | null;
  groupName: string;
}

interface OperatorCustomInputView {
  customInputId: string;
  label: string;
  secondaryLabel: string;
  type: 1 | 2 | 3;
  typeName: string;
  isRequired: boolean;
  minLength: number | null;
  maxLength: number | null;
  minValue: number | null;
  maxValue: number | null;
  startWith: string | null;
  order: number;
}

interface OperatorTemplateView {
  templateId: string;
  name: string;
  secondaryName: string;
  description: string;
  branchId: string;
  branchName: string;
  branchCode: string;
  logoUrl: string | null;
  activeFrom: string;
  expireTo: string | null;
  isActive: boolean;
  questionsCount: number;
  customInputsCount: number;
  hasAnswered: boolean;
  latestResponse: OperatorLatestResponseView | null;
  latestResponseSource: OperatorLatestTemplateResponse | null;
  customInputs: readonly OperatorCustomInputView[];
  questions: readonly OperatorQuestionView[];
  questionConditions: readonly QuestionCondition[];
}

interface OperatorBranchFilterOption {
  id: string;
  label: string;
  secondaryLabel: string;
  code: string;
}

interface OperatorLatestResponseView {
  surveyResponseId: string;
  submittedOnUtc: string;
  answersCount: number;
  customInputsCount: number;
  score: OperatorLatestTemplateScore | null;
  customInputs: readonly OperatorLatestCustomInputValueView[];
  answers: readonly OperatorLatestAnswerView[];
}

interface OperatorLatestCustomInputValueView {
  customInputId: string;
  label: string;
  typeName: string;
  value: string;
}

interface OperatorLatestAnswerView {
  id: string;
  templateQuestionId: string;
  questionId: string;
  questionText: string;
  questionSecondaryText: string;
  groupName: string;
  typeLabel: string;
  answer: string;
  voiceFileName: string;
  voiceFileUrl: string;
  imageFileName: string;
  imageFileUrl: string;
}

interface OperatorAnswerDraft extends ConditionalQuestionAnswerState {
  templateQuestionId: string;
  questionId: string;
  questionType: string;
  rating1To10Value: number | null;
  textAnswer: string;
  voiceFile: File | null;
  imageFile: File | null;
}

interface OperatorSummaryAnswer {
  question: OperatorQuestionView;
  answer: string;
}

type ScaleSelectionKind = 'star' | 'smile' | 'rating1To10';

interface ScaleSelectionAnimation {
  questionId: string;
  value: number;
  kind: ScaleSelectionKind;
}

type AudioContextConstructor = typeof AudioContext;
type WindowWithWebkitAudioContext = Window &
  typeof globalThis & {
    webkitAudioContext?: AudioContextConstructor;
  };

const VOICE_EXTENSIONS = new Set(['mp3', 'wav', 'm4a', 'aac', 'ogg']);
const MAX_VOICE_FILE_BYTES = 10 * 1024 * 1024;
const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);
const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_FILE_BYTES = 5 * 1024 * 1024;
const RATING_VALUES = [1, 2, 3, 4, 5] as const;
const ALL_BRANCHES_FILTER_ID = 'all';

@Component({
  selector: 'app-operator-my-templates-page',
  standalone: true,
  imports: [
    OperatorFlagsInputComponent,
    ButtonComponent,
    DatePipe,
    IconComponent,
    PageHeaderComponent,
    TranslatePipe,
  ],
  templateUrl: './operator-my-templates-page.component.html',
  styleUrl: './operator-my-templates-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OperatorMyTemplatesPageComponent implements OnInit, OnDestroy {
  private readonly flagAuth = inject(AuthStore);
  readonly canSubmitSurvey = computed(() =>
    this.flagAuth.hasPermission('OperatorTemplates.SubmitResponse'),
  );
  readonly canSubmitFlags = computed(
    () =>
      this.flagAuth.role() === 'OPERATOR' && this.flagAuth.hasPermission(FLAG_PERMISSIONS.submit),
  );
  readonly flagDrafts = signal<readonly OperatorFlagDraft[]>([]);

  readonly customInputHtmlType = customInputHtmlType;
  readonly customInputDisplayValue = customInputDisplayValue;

  readonly operatorTemplatesStore = inject(OperatorTemplatesStore);
  readonly i18n = inject(I18nService);
  private audioContext: AudioContext | null = null;
  private audioSource: MediaStreamAudioSourceNode | null = null;
  private audioProcessor: ScriptProcessorNode | null = null;
  private silentGain: GainNode | null = null;
  private recordingStream: MediaStream | null = null;
  private recordedBuffers: Float32Array[] = [];
  private recordedSampleRate = 44100;
  private recordingTimerId: ReturnType<typeof setInterval> | null = null;
  private recordingStartedAt = 0;
  private scaleSelectionAnimationTimer: ReturnType<typeof setTimeout> | null = null;
  private surveyStartedAt: number | null = null;

  readonly arrowLeftIcon = ArrowLeft;
  readonly arrowRightIcon = ArrowRight;
  readonly branchIcon = Building2;
  readonly checkIcon = CheckCircle2;
  readonly clipboardIcon = ClipboardList;
  readonly fileTextIcon = FileText;
  readonly imageIcon = ImageIcon;
  readonly micIcon = Mic;
  readonly questionIcon = HelpCircle;
  readonly refreshIcon = RefreshCw;
  readonly sendIcon = Send;
  readonly stopIcon = Square;
  readonly starIcon = Star;
  readonly trashIcon = Trash2;
  readonly ratingValues = RATING_VALUES;
  readonly rating1To10Values = RATING_1_TO_10_VALUES;
  readonly smileLevels = SMILE_LEVELS;

  readonly templates = computed<readonly OperatorTemplateView[]>(() =>
    this.operatorTemplatesStore.templates().map((template) => this.toTemplateView(template)),
  );
  readonly branchOptions = computed<readonly OperatorBranchFilterOption[]>(() => {
    const branches = new Map<string, OperatorBranchFilterOption>();

    for (const template of this.templates()) {
      const id = this.branchFilterId(template);
      if (!id || branches.has(id)) {
        continue;
      }

      branches.set(id, {
        id,
        label:
          template.branchName ||
          template.branchCode ||
          this.i18n.translate('operatorTemplates.branch'),
        secondaryLabel: template.branchCode,
        code: template.branchCode,
      });
    }

    return [...branches.values()].sort((first, second) => first.label.localeCompare(second.label));
  });
  readonly filteredTemplates = computed<readonly OperatorTemplateView[]>(() => {
    const selectedBranchId = this.selectedBranchId();
    if (selectedBranchId === ALL_BRANCHES_FILTER_ID) {
      return this.templates();
    }

    return this.templates().filter(
      (template) => this.branchFilterId(template) === selectedBranchId,
    );
  });
  readonly displayedTemplatesCount = computed(() => this.filteredTemplates().length);
  readonly displayedQuestionsCount = computed(() =>
    this.filteredTemplates().reduce((total, template) => total + template.questionsCount, 0),
  );
  readonly activeTemplate = signal<OperatorTemplateView | null>(null);
  readonly pendingRuntimeRefreshTemplateId = signal('');
  readonly activeTemplateInactive = computed(() => {
    const template = this.activeTemplate();
    return (
      template !== null &&
      (!template.isActive ||
        this.operatorTemplatesStore.inactiveTemplateIds().has(template.templateId))
    );
  });
  readonly selectedBranchId = signal(ALL_BRANCHES_FILTER_ID);
  readonly failedLogoTemplateIds = signal<ReadonlySet<string>>(new Set());
  readonly expandedLatestResponseTemplateIds = signal<ReadonlySet<string>>(new Set());
  readonly currentQuestionIndex = signal(0);
  readonly customInputsOpen = signal(false);
  readonly summaryOpen = signal(false);
  readonly responseSubmitted = signal(false);
  readonly customInputValues = signal<Record<string, string>>({});
  readonly touchedCustomInputIds = signal<ReadonlySet<string>>(new Set());
  readonly answers = signal<Record<string, OperatorAnswerDraft>>({});
  readonly touchedQuestionIds = signal<ReadonlySet<string>>(new Set());
  readonly submittedResponse = signal<OperatorTemplateResponseResult | null>(null);
  readonly recordingQuestionId = signal<string | null>(null);
  readonly recordingElapsedSeconds = signal(0);
  readonly recordingError = signal('');
  readonly voicePreviewUrls = signal<Record<string, string>>({});
  readonly imagePreviewUrls = signal<Record<string, string>>({});
  readonly animatedScaleSelection = signal<ScaleSelectionAnimation | null>(null);
  readonly visibleQuestions = computed<readonly OperatorQuestionView[]>(() => {
    const template = this.activeTemplate();
    if (!template) {
      return [];
    }

    const questionsByTemplateQuestionId = new Map(
      template.questions.map((question) => [question.id, question]),
    );
    const visibleQuestionIds = buildVisibleQuestionOrder(
      template.questions.map((question) => ({
        templateQuestionId: question.id,
        order: question.order,
      })),
      template.questionConditions,
      this.answers(),
    );

    return visibleQuestionIds
      .map((templateQuestionId) => questionsByTemplateQuestionId.get(templateQuestionId))
      .filter((question): question is OperatorQuestionView => question !== undefined);
  });
  readonly answeredQuestionsCount = computed(() => {
    return this.visibleQuestions().filter((question) => this.hasQuestionAnswer(question)).length;
  });
  readonly allCustomInputsValid = computed(() => {
    const template = this.activeTemplate();
    return (
      template === null ||
      template.customInputs.every((customInput) => this.customInputError(customInput).length === 0)
    );
  });
  readonly allQuestionsValid = computed(() => {
    return (
      this.activeTemplate() !== null &&
      this.visibleQuestions().every((question) => this.isQuestionValid(question)) &&
      this.allCustomInputsValid()
    );
  });
  readonly currentQuestion = computed(() => {
    if (!this.activeTemplate() || this.summaryOpen() || this.customInputsOpen()) {
      return null;
    }

    return this.visibleQuestions()[this.currentQuestionIndex()] ?? null;
  });
  readonly currentQuestionValid = computed(() => {
    const question = this.currentQuestion();
    return question !== null && this.isQuestionValid(question);
  });
  readonly summaryAnswers = computed<readonly OperatorSummaryAnswer[]>(() => {
    const template = this.activeTemplate();
    if (!template) {
      return [];
    }

    return this.visibleQuestions().map((question) => ({
      question,
      answer: this.answerSummary(question),
    }));
  });

  constructor() {
    effect(() => {
      const activeTemplate = this.activeTemplate();
      if (!activeTemplate) {
        return;
      }

      const localizedTemplate = this.templates().find(
        (template) => template.templateId === activeTemplate.templateId,
      );
      if (!localizedTemplate || localizedTemplate === activeTemplate) {
        return;
      }

      this.activeTemplate.set(localizedTemplate);
    });

    effect(() => {
      const templateId = this.pendingRuntimeRefreshTemplateId();
      if (templateId.length === 0) {
        return;
      }

      if (this.operatorTemplatesStore.loading()) {
        return;
      }

      const refreshedTemplate = this.templates().find(
        (template) => template.templateId === templateId,
      );
      if (
        !refreshedTemplate ||
        !refreshedTemplate.isActive ||
        refreshedTemplate.questions.length === 0
      ) {
        this.closeRuntimeRefreshTemplate();
        return;
      }

      this.activeTemplate.set(refreshedTemplate);
      this.resetResponseState(refreshedTemplate, false);
      this.pendingRuntimeRefreshTemplateId.set('');
    });
  }

  ngOnInit(): void {
    this.operatorTemplatesStore.load();
  }

  ngOnDestroy(): void {
    this.clearScaleSelectionAnimation();
    this.stopRecordingResources();
    this.revokeAllVoicePreviews();
    this.revokeAllImagePreviews();
  }

  reloadTemplates(): void {
    this.failedLogoTemplateIds.set(new Set());
    this.operatorTemplatesStore.load();
  }

  updateBranchFilter(event: Event): void {
    const target = event.target;
    const branchId = target instanceof HTMLSelectElement ? target.value : ALL_BRANCHES_FILTER_ID;
    this.selectedBranchId.set(branchId || ALL_BRANCHES_FILTER_ID);
    this.expandedLatestResponseTemplateIds.set(new Set());
  }

  toggleLatestResponse(template: OperatorTemplateView): void {
    this.expandedLatestResponseTemplateIds.update((expandedTemplateIds) => {
      const nextExpandedTemplateIds = new Set(expandedTemplateIds);
      if (nextExpandedTemplateIds.has(template.templateId)) {
        nextExpandedTemplateIds.delete(template.templateId);
      } else {
        nextExpandedTemplateIds.add(template.templateId);
      }

      return nextExpandedTemplateIds;
    });
  }

  isLatestResponseExpanded(template: OperatorTemplateView): boolean {
    return this.expandedLatestResponseTemplateIds().has(template.templateId);
  }

  hasTemplateLogo(template: OperatorTemplateView): boolean {
    return Boolean(template.logoUrl && !this.failedLogoTemplateIds().has(template.templateId));
  }

  handleTemplateLogoError(templateId: string): void {
    this.failedLogoTemplateIds.update((failedTemplateIds) => {
      if (failedTemplateIds.has(templateId)) {
        return failedTemplateIds;
      }

      return new Set(failedTemplateIds).add(templateId);
    });
  }

  startTemplateResponse(template: OperatorTemplateView): void {
    if (!template.isActive || template.questions.length === 0) {
      return;
    }

    this.operatorTemplatesStore.clearSubmitState();
    this.activeTemplate.set(template);
    this.resetResponseState(template, false);
  }

  closeResponseWizard(): void {
    this.surveyStartedAt = null;
    this.clearScaleSelectionAnimation();
    this.stopRecordingResources();
    this.revokeAllVoicePreviews();
    this.revokeAllImagePreviews();
    this.activeTemplate.set(null);
    this.currentQuestionIndex.set(0);
    this.customInputsOpen.set(false);
    this.summaryOpen.set(false);
    this.responseSubmitted.set(false);
    this.flagDrafts.set([]);
    this.customInputValues.set({});
    this.touchedCustomInputIds.set(new Set());
    this.answers.set({});
    this.touchedQuestionIds.set(new Set());
    this.submittedResponse.set(null);
    this.operatorTemplatesStore.clearSubmitState();
  }

  goToPreviousStep(): void {
    if (this.preventNavigationWhileRecording()) {
      return;
    }

    if (this.summaryOpen()) {
      this.summaryOpen.set(false);
      this.currentQuestionIndex.set(Math.max(this.visibleQuestions().length - 1, 0));
      return;
    }

    const template = this.activeTemplate();
    if (this.currentQuestionIndex() === 0 && template && template.customInputs.length > 0) {
      this.customInputsOpen.set(true);
      return;
    }

    this.currentQuestionIndex.update((index) => Math.max(index - 1, 0));
  }

  goToNextStep(): void {
    if (this.customInputsOpen()) {
      this.markAllCustomInputsTouched();
      if (!this.allCustomInputsValid()) {
        return;
      }
      this.customInputsOpen.set(false);
      this.currentQuestionIndex.set(0);
      return;
    }

    const question = this.currentQuestion();
    const template = this.activeTemplate();
    if (!question || !template) {
      return;
    }

    if (this.preventNavigationWhileRecording()) {
      return;
    }

    this.markQuestionTouched(question.id);
    if (!this.isQuestionValid(question)) {
      return;
    }

    const nextIndex = this.currentQuestionIndex() + 1;
    if (nextIndex >= this.visibleQuestions().length) {
      this.summaryOpen.set(true);
      return;
    }

    this.currentQuestionIndex.set(nextIndex);
  }

  scrollToElement(elementId: string): void {
    if (typeof document !== 'undefined') {
      const element = document.getElementById(elementId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }

  navigateToNextUnanswered(fromIndex?: number): void {
    const template = this.activeTemplate();
    if (!template || this.responseSubmitted() || this.recordingQuestionId()) {
      return;
    }

    // 1. If custom inputs exist and any is invalid, focus custom inputs first
    if (template.customInputs.length > 0 && !this.allCustomInputsValid()) {
      this.currentQuestionIndex.set(-1);
      this.scrollToElement('custom-inputs-section');
      return;
    }

    const questions = this.visibleQuestions();
    if (questions.length === 0) {
      return;
    }

    // 2. Find next unanswered question after fromIndex
    const startIndex = fromIndex !== undefined ? fromIndex + 1 : 0;
    let nextInvalidIndex = -1;

    for (let i = startIndex; i < questions.length; i++) {
      if (!this.isQuestionValid(questions[i])) {
        nextInvalidIndex = i;
        break;
      }
    }

    // 3. If none found ahead, wrap around from beginning
    if (nextInvalidIndex === -1 && startIndex > 0) {
      for (let i = 0; i < startIndex; i++) {
        if (!this.isQuestionValid(questions[i])) {
          nextInvalidIndex = i;
          break;
        }
      }
    }

    if (nextInvalidIndex !== -1) {
      this.currentQuestionIndex.set(nextInvalidIndex);
      this.scrollToElement('question-step-' + nextInvalidIndex);
    } else if (this.allQuestionsValid()) {
      // 4. All answered! Scroll to submit section
      this.scrollToElement('summary-section');
    }
  }

  goToQuestion(index: number): void {
    const template = this.activeTemplate();
    if (
      !template ||
      index < 0 ||
      index >= this.visibleQuestions().length ||
      this.responseSubmitted()
    ) {
      return;
    }

    if (this.preventNavigationWhileRecording()) {
      return;
    }

    this.currentQuestionIndex.set(index);
    this.scrollToElement('question-step-' + index);
  }

  openSummary(): void {
    const template = this.activeTemplate();
    if (!template || this.responseSubmitted()) {
      return;
    }

    if (this.preventNavigationWhileRecording()) {
      return;
    }

    this.scrollToElement('summary-section');
  }

  submitResponse(): void {
    const template = this.activeTemplate();
    if (
      !template ||
      this.activeTemplateInactive() ||
      !this.canSubmitSurvey() ||
      this.operatorTemplatesStore.submitting() ||
      this.responseSubmitted()
    ) {
      return;
    }

    if (this.preventNavigationWhileRecording()) {
      return;
    }

    if (this.canSubmitFlags() && !operatorFlagsValid(this.flagDrafts())) {
      this.scrollToElement('operator-flags-section');
      return;
    }
    this.clearHiddenQuestionState(template);
    this.markAllCustomInputsTouched();
    this.markAllQuestionsTouched();
    if (!this.allQuestionsValid()) {
      if (!this.allCustomInputsValid()) {
        this.scrollToElement('custom-inputs-section');
      } else {
        const firstInvalidIndex = this.visibleQuestions().findIndex(
          (q) => !this.isQuestionValid(q),
        );
        if (firstInvalidIndex >= 0) {
          this.currentQuestionIndex.set(firstInvalidIndex);
          this.scrollToElement('question-step-' + firstInvalidIndex);
        }
      }
      return;
    }

    const duration = this.getAnswerDurationSeconds();

    this.operatorTemplatesStore.submitTemplateResponse(
      template.templateId,
      this.toSubmissions(template),
      this.toCustomInputSubmissions(template),
      (response) => {
        this.surveyStartedAt = null;
        this.submittedResponse.set(response);
        this.responseSubmitted.set(true);
        this.flagDrafts.set([]);
        this.customInputsOpen.set(false);
        this.summaryOpen.set(true);
        this.expandedLatestResponseTemplateIds.update((templateIds) =>
          new Set(templateIds).add(template.templateId),
        );
      },
      (submitError) => {
        if (this.isTemplateAvailabilitySubmitError(submitError)) {
          this.closeUnavailableTemplateResponse();
          return;
        }

        if (this.shouldRefreshRuntimeTemplate(submitError)) {
          this.pendingRuntimeRefreshTemplateId.set(template.templateId);
        }
      },
      this.canSubmitFlags()
        ? this.flagDrafts().map((flag) => ({
            type: flagType(flag.type)!,
            brief: flag.brief.trim() || null,
          }))
        : [],
      duration,
    );
  }

  submitAnotherResponse(): void {
    const template = this.activeTemplate();
    if (!template) {
      return;
    }

    this.clearScaleSelectionAnimation();
    this.stopRecordingResources();
    this.revokeAllVoicePreviews();
    this.revokeAllImagePreviews();
    this.operatorTemplatesStore.clearSubmitState();
    this.resetResponseState(template, false);
  }

  openCustomInputsStep(): void {
    const template = this.activeTemplate();
    if (!template || template.customInputs.length === 0 || this.responseSubmitted()) {
      return;
    }

    if (this.preventNavigationWhileRecording()) {
      return;
    }

    this.currentQuestionIndex.set(-1);
    this.scrollToElement('custom-inputs-section');
  }

  updateCustomInputValue(customInput: OperatorCustomInputView, event: Event): void {
    const target = event.target;
    const value = target instanceof HTMLInputElement ? target.value : '';
    this.customInputValues.update((values) => ({
      ...values,
      [customInput.customInputId]: value,
    }));
    this.markCustomInputTouched(customInput.customInputId);
  }

  customInputValue(customInput: OperatorCustomInputView): string {
    return this.customInputValues()[customInput.customInputId] ?? '';
  }

  visibleCustomInputError(customInput: OperatorCustomInputView): string {
    return this.touchedCustomInputIds().has(customInput.customInputId)
      ? this.customInputError(customInput)
      : '';
  }

  onCustomInputChange(customInput: OperatorCustomInputView): void {
    if (this.allCustomInputsValid()) {
      setTimeout(() => {
        this.navigateToNextUnanswered();
      }, 250);
    }
  }

  onCustomInputKeydown(event: KeyboardEvent, customInput: OperatorCustomInputView): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.markCustomInputTouched(customInput.customInputId);
      if (this.allCustomInputsValid()) {
        this.navigateToNextUnanswered();
      } else {
        const template = this.activeTemplate();
        if (template && typeof document !== 'undefined') {
          const nextInvalid = template.customInputs.find(
            (ci) => this.customInputError(ci).length > 0,
          );
          if (nextInvalid) {
            const el = document.getElementById('custom-input-' + nextInvalid.customInputId);
            el?.focus();
          }
        }
      }
    }
  }

  selectSingleChoice(question: OperatorQuestionView, optionId: string): void {
    this.updateAnswer(question, { selectedQuestionOptionId: optionId });
    this.markQuestionTouched(question.id);
    const index = this.visibleQuestions().findIndex((q) => q.id === question.id);
    setTimeout(() => {
      this.navigateToNextUnanswered(index);
    }, 280);
  }

  selectStarRating(question: OperatorQuestionView, value: number): void {
    this.updateAnswer(question, { starRatingValue: value });
    this.markQuestionTouched(question.id);
    this.playScaleSelectionAnimation(question.id, value, 'star');
    const index = this.visibleQuestions().findIndex((q) => q.id === question.id);
    setTimeout(() => {
      this.navigateToNextUnanswered(index);
    }, 280);
  }

  selectRating1To10(question: OperatorQuestionView, value: number): void {
    this.updateAnswer(question, { rating1To10Value: value });
    this.markQuestionTouched(question.id);
    this.playScaleSelectionAnimation(question.id, value, 'rating1To10');
    const index = this.visibleQuestions().findIndex((q) => q.id === question.id);
    setTimeout(() => {
      this.navigateToNextUnanswered(index);
    }, 280);
  }

  selectSmileValue(question: OperatorQuestionView, value: number): void {
    this.updateAnswer(question, { smileValue: value });
    this.markQuestionTouched(question.id);
    this.playScaleSelectionAnimation(question.id, value, 'smile');
    const index = this.visibleQuestions().findIndex((q) => q.id === question.id);
    setTimeout(() => {
      this.navigateToNextUnanswered(index);
    }, 280);
  }

  updateTextAnswer(question: OperatorQuestionView, event: Event): void {
    const target = event.target;
    const textAnswer = target instanceof HTMLTextAreaElement ? target.value : '';
    this.updateAnswer(question, { textAnswer });
    this.markQuestionTouched(question.id);
  }

  onTextAnswerBlur(question: OperatorQuestionView): void {
    if (this.isQuestionValid(question) && this.textAnswer(question).trim().length > 0) {
      const index = this.visibleQuestions().findIndex((q) => q.id === question.id);
      setTimeout(() => {
        this.navigateToNextUnanswered(index);
      }, 250);
    }
  }

  updateVoiceFile(question: OperatorQuestionView, event: Event): void {
    const target = event.target;
    const voiceFile = target instanceof HTMLInputElement ? (target.files?.[0] ?? null) : null;
    this.setVoiceFile(question, voiceFile);
    this.markQuestionTouched(question.id);

    if (target instanceof HTMLInputElement) {
      target.value = '';
    }

    const index = this.visibleQuestions().findIndex((q) => q.id === question.id);
    setTimeout(() => {
      this.navigateToNextUnanswered(index);
    }, 300);
  }

  updateImageFile(question: OperatorQuestionView, event: Event): void {
    const target = event.target;
    const imageFile = target instanceof HTMLInputElement ? (target.files?.[0] ?? null) : null;
    this.setImageFile(question, imageFile);
    this.markQuestionTouched(question.id);

    if (target instanceof HTMLInputElement) {
      target.value = '';
    }

    const index = this.visibleQuestions().findIndex((q) => q.id === question.id);
    setTimeout(() => {
      this.navigateToNextUnanswered(index);
    }, 300);
  }

  async startVoiceRecording(question: OperatorQuestionView): Promise<void> {
    if (this.recordingQuestionId()) {
      return;
    }

    const mediaDevices = globalThis.navigator?.mediaDevices;
    const audioContextConstructor =
      globalThis.AudioContext ?? (globalThis as WindowWithWebkitAudioContext).webkitAudioContext;

    if (!mediaDevices?.getUserMedia || !audioContextConstructor) {
      this.recordingError.set('operatorTemplates.recordingNotSupported');
      this.markQuestionTouched(question.id);
      return;
    }

    try {
      this.recordingError.set('');
      this.recordingStream = await mediaDevices.getUserMedia({ audio: true });
      this.audioContext = new audioContextConstructor();
      this.recordedSampleRate = this.audioContext.sampleRate;
      this.recordedBuffers = [];
      this.audioSource = this.audioContext.createMediaStreamSource(this.recordingStream);
      this.audioProcessor = this.audioContext.createScriptProcessor(4096, 1, 1);
      this.silentGain = this.audioContext.createGain();
      this.silentGain.gain.value = 0;
      this.audioProcessor.onaudioprocess = (event) => {
        const input = event.inputBuffer.getChannelData(0);
        this.recordedBuffers.push(new Float32Array(input));
      };

      this.audioSource.connect(this.audioProcessor);
      this.audioProcessor.connect(this.silentGain);
      this.silentGain.connect(this.audioContext.destination);
      this.recordingQuestionId.set(question.id);
      this.recordingElapsedSeconds.set(0);
      this.recordingStartedAt = Date.now();
      this.recordingTimerId = setInterval(() => {
        this.recordingElapsedSeconds.set(Math.floor((Date.now() - this.recordingStartedAt) / 1000));
      }, 500);
    } catch {
      this.stopRecordingResources();
      this.recordingError.set('operatorTemplates.microphonePermissionDenied');
      this.markQuestionTouched(question.id);
    }
  }

  stopVoiceRecording(question: OperatorQuestionView): void {
    if (this.recordingQuestionId() !== question.id) {
      return;
    }

    const buffers = [...this.recordedBuffers];
    const sampleRate = this.recordedSampleRate;
    this.stopRecordingResources();

    if (buffers.length === 0) {
      this.recordingError.set('operatorTemplates.recordingEmpty');
      this.markQuestionTouched(question.id);
      return;
    }

    const voiceFile = this.toWavFile(buffers, sampleRate, question.id);
    this.setVoiceFile(question, voiceFile);
    this.markQuestionTouched(question.id);

    const index = this.visibleQuestions().findIndex((q) => q.id === question.id);
    setTimeout(() => {
      this.navigateToNextUnanswered(index);
    }, 300);
  }

  discardVoiceAnswer(question: OperatorQuestionView): void {
    if (this.recordingQuestionId() === question.id) {
      this.stopRecordingResources();
    }

    this.setVoiceFile(question, null);
    this.markQuestionTouched(question.id);
  }

  discardImageAnswer(question: OperatorQuestionView): void {
    this.setImageFile(question, null);
    this.markQuestionTouched(question.id);
  }

  visibleQuestionError(question: OperatorQuestionView): string {
    return this.touchedQuestionIds().has(question.id) ? this.questionError(question) : '';
  }

  selectedOptionId(question: OperatorQuestionView): string {
    return this.answerDraft(question).selectedQuestionOptionId;
  }

  starRatingValue(question: OperatorQuestionView): number | null {
    return this.answerDraft(question).starRatingValue;
  }

  rating1To10Value(question: OperatorQuestionView): number | null {
    return this.answerDraft(question).rating1To10Value;
  }

  smileValue(question: OperatorQuestionView): number | null {
    return this.answerDraft(question).smileValue;
  }

  textAnswer(question: OperatorQuestionView): string {
    return this.answerDraft(question).textAnswer;
  }

  voiceFileName(question: OperatorQuestionView): string {
    return this.answerDraft(question).voiceFile?.name ?? '';
  }

  voicePreviewUrl(question: OperatorQuestionView): string {
    return this.voicePreviewUrls()[question.id] ?? '';
  }

  imageFileName(question: OperatorQuestionView): string {
    return this.answerDraft(question).imageFile?.name ?? '';
  }

  imagePreviewUrl(question: OperatorQuestionView): string {
    return this.imagePreviewUrls()[question.id] ?? '';
  }

  isRecording(question: OperatorQuestionView): boolean {
    return this.recordingQuestionId() === question.id;
  }

  recordingDurationLabel(): string {
    const totalSeconds = this.recordingElapsedSeconds();
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
  }

  isScaleSelectionAnimating(
    question: OperatorQuestionView,
    value: number,
    kind: ScaleSelectionKind,
  ): boolean {
    const animation = this.animatedScaleSelection();
    return (
      animation?.questionId === question.id && animation.value === value && animation.kind === kind
    );
  }

  optionLabel(option: QuestionAnswerOption): string {
    const isArabic = this.i18n.language() === 'ar';
    const text = this.localizedText(option.textEn, option.textAr ?? '', isArabic);
    return option.value === 0 ? text : this.toCustomerFacingOptionText(text);
  }

  private toCustomerFacingOptionText(value: string): string {
    return value.replace(/\s*(?:[-–—|]\s*)?(?:Value|Score)\s+[1-5]\s*$/i, '').trim();
  }

  isDropdown(question: OperatorQuestionView): boolean {
    return question.answerType === QUESTION_ANSWER_TYPE.Dropdown;
  }

  isSingleChoice(question: OperatorQuestionView): boolean {
    return question.answerType === QUESTION_ANSWER_TYPE.SingleChoice;
  }

  isVoice(question: OperatorQuestionView): boolean {
    return question.answerType === QUESTION_ANSWER_TYPE.Voice;
  }

  isImage(question: OperatorQuestionView): boolean {
    return question.answerType === QUESTION_ANSWER_TYPE.Image;
  }

  isStarRating(question: OperatorQuestionView): boolean {
    return question.answerType === QUESTION_ANSWER_TYPE.StarRating;
  }

  isRating1To10(question: OperatorQuestionView): boolean {
    return question.answerType === QUESTION_ANSWER_TYPE.Rating1To10;
  }

  isComplain(question: OperatorQuestionView): boolean {
    return question.answerType === QUESTION_ANSWER_TYPE.Complain;
  }

  isFreeText(question: OperatorQuestionView): boolean {
    return question.answerType === QUESTION_ANSWER_TYPE.FreeText;
  }

  isTextAnswer(question: OperatorQuestionView): boolean {
    return this.isComplain(question) || this.isFreeText(question);
  }

  isSmiles(question: OperatorQuestionView): boolean {
    return question.answerType === QUESTION_ANSWER_TYPE.Smiles;
  }

  answerTypeLabel(type: QuestionAnswerTypeInput): string {
    const labelKey = questionAnswerTypeLabelKey(type);
    if (labelKey) {
      return this.i18n.translate(labelKey);
    }

    return typeof type === 'string' || typeof type === 'number' ? String(type) : '';
  }

  responseCustomInputLabel(input: OperatorTemplateResponseCustomInput): string {
    return this.localizedText(
      input.labelEnSnapshot ?? '',
      input.labelArSnapshot ?? '',
      this.i18n.language() === 'ar',
    );
  }

  private toTemplateView(template: OperatorAssignedTemplate): OperatorTemplateView {
    const isArabic = this.i18n.language() === 'ar';
    const name = this.localizedText(template.nameEn, template.nameAr, isArabic);
    const questions = [...template.questions]
      .filter((question) => question.templateQuestionId.length > 0)
      .sort(
        (first, second) =>
          (first.order ?? Number.MAX_SAFE_INTEGER) - (second.order ?? Number.MAX_SAFE_INTEGER),
      )
      .map((question) => this.toQuestionView(question, isArabic));
    const templateQuestionIds = new Set(questions.map((question) => question.id));
    const questionConditions = template.questionConditions.filter(
      (condition) =>
        templateQuestionIds.has(condition.parentTemplateQuestionId) &&
        templateQuestionIds.has(condition.childTemplateQuestionId),
    );

    return {
      templateId: template.templateId,
      name,
      secondaryName: this.alternateLocalizedText(template.nameEn, template.nameAr, isArabic, name),
      description: this.localizedOptionalText(
        template.descriptionEn,
        template.descriptionAr,
        isArabic,
      ),
      branchId: template.branchId,
      branchName: this.localizedText(template.branchNameEn, template.branchNameAr, isArabic),
      branchCode: template.branchCode,
      logoUrl: resolveMediaUrl(template.logoPath),
      activeFrom: template.activeFrom,
      expireTo: template.expireTo,
      isActive: template.isActive,
      questionsCount: template.questionsCount,
      customInputsCount: template.customInputsCount,
      hasAnswered: template.hasAnswered,
      latestResponse: template.latestResponse
        ? this.toLatestResponseView(template.latestResponse, isArabic, questions)
        : null,
      latestResponseSource: template.latestResponse,
      customInputs: template.customInputs.map((customInput) =>
        this.toCustomInputView(customInput, isArabic),
      ),
      questions,
      questionConditions,
    };
  }

  private toCustomInputView(
    customInput: OperatorAssignedTemplateCustomInput,
    isArabic: boolean,
  ): OperatorCustomInputView {
    return {
      customInputId: customInput.customInputId,
      label: this.localizedText(customInput.labelEn ?? '', customInput.labelAr ?? '', isArabic),
      secondaryLabel: '',
      type: customInput.type,
      typeName:
        customInput.type === 3
          ? this.i18n.translate('branchTemplates.customInputTypeDate')
          : customInput.type === 2
            ? this.i18n.translate('branchTemplates.customInputTypeInteger')
            : this.i18n.translate('branchTemplates.customInputTypeString'),
      isRequired: customInput.isRequired,
      minLength: customInput.minLength,
      maxLength: customInput.maxLength,
      minValue: customInput.minValue,
      maxValue: customInput.maxValue,
      startWith: customInput.startWith,
      order: customInput.order,
    };
  }

  private toQuestionView(
    question: OperatorAssignedTemplateQuestion,
    isArabic: boolean,
  ): OperatorQuestionView {
    return {
      id: question.templateQuestionId,
      questionId: question.questionId,
      questionBranchId: question.questionBranchId,
      order: question.order,
      text: this.localizedText(question.textEn, question.textAr, isArabic),
      secondaryText: '',
      type: question.type,
      scopeName: question.scopeName,
      isGlobal: question.isGlobal,
      answerType: toQuestionAnswerType(question.type),
      isRequired: question.isRequired ?? true,
      options: question.options,
      groupId: question.groupId,
      groupBranchId: question.groupBranchId,
      groupName: this.localizedText(question.groupNameEn, question.groupNameAr, isArabic),
    };
  }

  private branchFilterId(template: OperatorTemplateView): string {
    return template.branchId || template.branchCode || template.branchName;
  }

  private toLatestResponseView(
    response: OperatorLatestTemplateResponse,
    isArabic: boolean,
    questions: readonly OperatorQuestionView[],
  ): OperatorLatestResponseView {
    const questionsByTemplateQuestionId = new Map(
      questions.map((question) => [question.id, question]),
    );
    const runtimeAnswers = response.answers.filter(
      (answer) =>
        answer.templateQuestionId.length > 0 &&
        questionsByTemplateQuestionId.has(answer.templateQuestionId),
    );

    return {
      surveyResponseId: response.surveyResponseId,
      submittedOnUtc: response.submittedOnUtc,
      answersCount: response.answersCount,
      customInputsCount: response.customInputsCount,
      score: response.score,
      customInputs: response.customInputs.map((customInput) =>
        this.toLatestCustomInputValueView(customInput, isArabic),
      ),
      answers: runtimeAnswers.map((answer, index) =>
        this.toLatestAnswerView(answer, index, isArabic, questionsByTemplateQuestionId),
      ),
    };
  }

  private toLatestCustomInputValueView(
    customInput: OperatorLatestTemplateResponse['customInputs'][number],
    isArabic: boolean,
  ): OperatorLatestCustomInputValueView {
    return {
      customInputId: customInput.customInputId,
      label: this.localizedText(
        customInput.labelEnSnapshot ?? '',
        customInput.labelArSnapshot ?? '',
        isArabic,
      ),
      typeName: customInput.typeName,
      value: customInputDisplayValue(customInput),
    };
  }

  private toLatestAnswerView(
    answer: OperatorLatestTemplateAnswer,
    index: number,
    isArabic: boolean,
    questionsByTemplateQuestionId: ReadonlyMap<string, OperatorQuestionView>,
  ): OperatorLatestAnswerView {
    const question = questionsByTemplateQuestionId.get(answer.templateQuestionId);
    const questionType = answer.questionType || question?.type || '';
    const answerType = toQuestionAnswerType(questionType);
    const fallbackAnswer = this.i18n.translate('operatorTemplates.noAnswer');
    let displayAnswer = fallbackAnswer;

    if (answerType === QUESTION_ANSWER_TYPE.SingleChoice || answerType === QUESTION_ANSWER_TYPE.Dropdown) {
      displayAnswer =
        this.localizedText(
          answer.selectedOptionTextEn ?? '',
          answer.selectedOptionTextAr ?? '',
          isArabic,
        ) || fallbackAnswer;
    } else if (answerType === QUESTION_ANSWER_TYPE.Voice) {
      displayAnswer =
        answer.voiceFileName || this.i18n.translate('operatorTemplates.voiceFileAnswer');
    } else if (answerType === QUESTION_ANSWER_TYPE.Image) {
      displayAnswer =
        answer.imageFileName || this.i18n.translate('operatorTemplates.imageFileAnswer');
    } else if (answerType === QUESTION_ANSWER_TYPE.StarRating) {
      displayAnswer =
        answer.starRatingValue !== null ? `${answer.starRatingValue} / 5` : fallbackAnswer;
    } else if (answerType === QUESTION_ANSWER_TYPE.Rating1To10) {
      displayAnswer =
        answer.rating1To10Value !== null ? `${answer.rating1To10Value} / 10` : fallbackAnswer;
    } else if (
      answerType === QUESTION_ANSWER_TYPE.Complain ||
      answerType === QUESTION_ANSWER_TYPE.FreeText
    ) {
      displayAnswer = answer.textAnswer?.trim() || fallbackAnswer;
    } else if (answerType === QUESTION_ANSWER_TYPE.Smiles) {
      displayAnswer =
        answer.smileValue !== null
          ? `${this.smileEmoji(answer.smileValue)} ${answer.smileValue} / 5`
          : fallbackAnswer;
    }

    return {
      id: answer.templateQuestionId || answer.questionId || `${questionType}-${index}`,
      templateQuestionId: answer.templateQuestionId,
      questionId: answer.questionId,
      questionText: question?.text ?? '',
      questionSecondaryText: question?.secondaryText ?? '',
      groupName: question?.groupName ?? '',
      typeLabel: this.answerTypeLabel(questionType),
      answer: displayAnswer,
      voiceFileName: answer.voiceFileName ?? '',
      voiceFileUrl: answer.voiceFileUrl ?? '',
      imageFileName: answer.imageFileName ?? '',
      imageFileUrl: answer.imageFileUrl ?? '',
    };
  }

  startSurveyTimer(): void {
    this.surveyStartedAt = performance.now();
  }

  getAnswerDurationSeconds(): number | null {
    if (this.surveyStartedAt === null) {
      return null;
    }

    return Math.max(0, Math.floor((performance.now() - this.surveyStartedAt) / 1000));
  }

  private resetResponseState(
    template: OperatorTemplateView,
    hydrateLatestResponse = template.latestResponseSource !== null,
  ): void {
    this.startSurveyTimer();
    const answers = this.createInitialAnswerDrafts(template);

    if (hydrateLatestResponse) {
      Object.assign(
        answers,
        this.hydrateLatestAnswerDrafts(template.latestResponseSource, template.questions),
      );
    }

    this.answers.set(answers);
    this.customInputValues.set(
      this.createInitialCustomInputValues(template, hydrateLatestResponse),
    );
    this.touchedCustomInputIds.set(new Set());
    this.touchedQuestionIds.set(new Set());
    this.currentQuestionIndex.set(0);
    this.customInputsOpen.set(template.customInputs.length > 0);
    this.summaryOpen.set(false);
    this.responseSubmitted.set(false);
    this.flagDrafts.set([]);
    this.submittedResponse.set(null);
    this.clearHiddenQuestionState(template);
  }

  private createInitialCustomInputValues(
    template: OperatorTemplateView,
    hydrateLatestResponse: boolean,
  ): Record<string, string> {
    const latestValues = new Map(
      (hydrateLatestResponse ? (template.latestResponseSource?.customInputs ?? []) : []).map(
        (customInput) => [customInput.customInputId, customInputDisplayValue(customInput)],
      ),
    );

    return Object.fromEntries(
      template.customInputs.map((customInput) => [
        customInput.customInputId,
        latestValues.get(customInput.customInputId) ?? '',
      ]),
    );
  }

  private closeUnavailableTemplateResponse(): void {
    this.surveyStartedAt = null;
    this.clearScaleSelectionAnimation();
    this.stopRecordingResources();
    this.revokeAllVoicePreviews();
    this.revokeAllImagePreviews();
    this.activeTemplate.set(null);
    this.currentQuestionIndex.set(0);
    this.summaryOpen.set(false);
    this.responseSubmitted.set(false);
    this.flagDrafts.set([]);
    this.customInputsOpen.set(false);
    this.customInputValues.set({});
    this.touchedCustomInputIds.set(new Set());
    this.answers.set({});
    this.touchedQuestionIds.set(new Set());
    this.submittedResponse.set(null);
  }

  private closeRuntimeRefreshTemplate(): void {
    this.surveyStartedAt = null;
    this.clearScaleSelectionAnimation();
    this.stopRecordingResources();
    this.revokeAllVoicePreviews();
    this.revokeAllImagePreviews();
    this.activeTemplate.set(null);
    this.currentQuestionIndex.set(0);
    this.summaryOpen.set(false);
    this.responseSubmitted.set(false);
    this.flagDrafts.set([]);
    this.customInputsOpen.set(false);
    this.customInputValues.set({});
    this.touchedCustomInputIds.set(new Set());
    this.answers.set({});
    this.touchedQuestionIds.set(new Set());
    this.submittedResponse.set(null);
    this.pendingRuntimeRefreshTemplateId.set('');
  }

  private shouldRefreshRuntimeTemplate(errorKey: string): boolean {
    return (
      errorKey === 'operatorTemplates.visibleQuestionsRequired' ||
      errorKey === 'operatorTemplates.hiddenQuestionAnswerNotAllowed'
    );
  }

  private isTemplateAvailabilitySubmitError(errorKey: string): boolean {
    return (
      errorKey === 'operatorTemplates.templateInactive' ||
      errorKey === 'operatorTemplates.templateNotStartedYet' ||
      errorKey === 'operatorTemplates.templateExpired'
    );
  }

  private createInitialAnswerDrafts(
    template: OperatorTemplateView,
  ): Record<string, OperatorAnswerDraft> {
    return template.questions.reduce<Record<string, OperatorAnswerDraft>>((drafts, question) => {
      drafts[question.id] = this.createEmptyDraft(question);
      return drafts;
    }, {});
  }

  private hydrateLatestAnswerDrafts(
    latestResponse: OperatorLatestTemplateResponse | null,
    questions: readonly OperatorQuestionView[],
  ): Record<string, OperatorAnswerDraft> {
    if (!latestResponse) {
      return {};
    }

    const questionsByTemplateQuestionId = new Map(
      questions.map((question) => [question.id, question]),
    );

    return latestResponse.answers.reduce<Record<string, OperatorAnswerDraft>>((drafts, answer) => {
      const question = questionsByTemplateQuestionId.get(answer.templateQuestionId);
      if (!question) {
        return drafts;
      }

      drafts[answer.templateQuestionId] = {
        ...this.createEmptyDraft(question),
        questionId: answer.questionId || question.questionId,
        questionType: answer.questionType || question.type,
        selectedQuestionOptionId: answer.selectedQuestionOptionId ?? '',
        starRatingValue: answer.starRatingValue,
        rating1To10Value: answer.rating1To10Value,
        smileValue: answer.smileValue,
        textAnswer: answer.textAnswer ?? '',
        voiceFile: null,
        imageFile: null,
      };

      return drafts;
    }, {});
  }

  private createEmptyDraft(question: OperatorQuestionView): OperatorAnswerDraft {
    return {
      templateQuestionId: question.id,
      questionId: question.questionId,
      questionType: question.type,
      selectedQuestionOptionId: '',
      starRatingValue: null,
      rating1To10Value: null,
      smileValue: null,
      textAnswer: '',
      voiceFile: null,
      imageFile: null,
    };
  }

  private updateAnswer(question: OperatorQuestionView, patch: Partial<OperatorAnswerDraft>): void {
    const template = this.activeTemplate();
    this.answers.update((answers) => {
      const nextAnswers = {
        ...answers,
        [question.id]: {
          ...(answers[question.id] ?? this.createEmptyDraft(question)),
          ...patch,
        },
      };

      return template ? this.onlyVisibleAnswers(template, nextAnswers) : nextAnswers;
    });
    if (template) {
      this.clearHiddenQuestionSideEffects(template);
    }
    this.clampCurrentQuestionIndex();
  }

  private setVoiceFile(question: OperatorQuestionView, voiceFile: File | null): void {
    this.revokeVoicePreview(question.id);
    this.updateAnswer(question, { voiceFile });
    this.recordingError.set('');

    if (!voiceFile) {
      return;
    }

    const previewUrl = URL.createObjectURL(voiceFile);
    this.voicePreviewUrls.update((urls) => ({
      ...urls,
      [question.id]: previewUrl,
    }));
  }

  private setImageFile(question: OperatorQuestionView, imageFile: File | null): void {
    this.revokeImagePreview(question.id);
    this.updateAnswer(question, { imageFile });

    if (!imageFile) {
      return;
    }

    const previewUrl = URL.createObjectURL(imageFile);
    this.imagePreviewUrls.update((urls) => ({
      ...urls,
      [question.id]: previewUrl,
    }));
  }

  private answerDraft(question: OperatorQuestionView): OperatorAnswerDraft {
    return this.answers()[question.id] ?? this.createEmptyDraft(question);
  }

  private markQuestionTouched(questionId: string): void {
    this.touchedQuestionIds.update((questionIds) => new Set([...questionIds, questionId]));
  }

  private markCustomInputTouched(customInputId: string): void {
    this.touchedCustomInputIds.update(
      (customInputIds) => new Set([...customInputIds, customInputId]),
    );
  }

  private markAllCustomInputsTouched(): void {
    const template = this.activeTemplate();
    this.touchedCustomInputIds.set(
      new Set(template?.customInputs.map((customInput) => customInput.customInputId) ?? []),
    );
  }

  private markAllQuestionsTouched(): void {
    this.touchedQuestionIds.set(new Set(this.visibleQuestions().map((question) => question.id)));
  }

  private clearHiddenQuestionState(template: OperatorTemplateView): void {
    this.answers.update((answers) => this.onlyVisibleAnswers(template, answers));
    this.clearHiddenQuestionSideEffects(template);
    this.clampCurrentQuestionIndex();
  }

  private onlyVisibleAnswers(
    template: OperatorTemplateView,
    answers: Record<string, OperatorAnswerDraft>,
  ): Record<string, OperatorAnswerDraft> {
    const visibleIds = this.visibleTemplateQuestionIds(template, answers);
    return Object.fromEntries(
      Object.entries(answers).filter(([templateQuestionId]) => visibleIds.has(templateQuestionId)),
    );
  }

  private clearHiddenQuestionSideEffects(template: OperatorTemplateView): void {
    const visibleIds = this.visibleTemplateQuestionIds(template, this.answers());

    Object.keys(this.voicePreviewUrls())
      .filter((templateQuestionId) => !visibleIds.has(templateQuestionId))
      .forEach((templateQuestionId) => this.revokeVoicePreview(templateQuestionId));

    Object.keys(this.imagePreviewUrls())
      .filter((templateQuestionId) => !visibleIds.has(templateQuestionId))
      .forEach((templateQuestionId) => this.revokeImagePreview(templateQuestionId));

    const recordingQuestionId = this.recordingQuestionId();
    if (recordingQuestionId && !visibleIds.has(recordingQuestionId)) {
      this.stopRecordingResources();
    }

    this.touchedQuestionIds.update(
      (questionIds) => new Set([...questionIds].filter((questionId) => visibleIds.has(questionId))),
    );
  }

  private visibleTemplateQuestionIds(
    template: OperatorTemplateView,
    answers: Readonly<Record<string, OperatorAnswerDraft>>,
  ): ReadonlySet<string> {
    return buildVisibleQuestionIds(
      template.questions.map((question) => ({
        templateQuestionId: question.id,
        order: question.order,
      })),
      template.questionConditions,
      answers,
    );
  }

  private clampCurrentQuestionIndex(): void {
    const lastIndex = Math.max(this.visibleQuestions().length - 1, 0);
    if (this.currentQuestionIndex() > lastIndex) {
      this.currentQuestionIndex.set(lastIndex);
    }
  }

  isQuestionValid(question: OperatorQuestionView): boolean {
    return this.questionError(question).length === 0;
  }

  private customInputError(customInput: OperatorCustomInputView): string {
    const value = this.customInputValue(customInput).trim();

    if (customInput.isRequired && value.length === 0) {
      return 'operatorTemplates.customInputRequired';
    }

    if (!customInput.isRequired && value.length === 0) {
      return '';
    }

    if (customInput.type === 3) return isValidDateOnly(value) ? '' : 'customInputs.invalidDate';

    if (customInput.type === 1) {
      if (customInput.minLength !== null && value.length < customInput.minLength) {
        return 'operatorTemplates.customInputMinLength';
      }

      if (customInput.maxLength !== null && value.length > customInput.maxLength) {
        return 'operatorTemplates.customInputMaxLength';
      }

      if (customInput.startWith && !value.startsWith(customInput.startWith)) {
        return `${this.i18n.translate('operatorTemplates.customInputStartWithHint')} ${customInput.startWith}`;
      }

      return '';
    }

    if (!/^-?\d+$/.test(value)) {
      return 'operatorTemplates.customInputInteger';
    }

    const numericValue = Number(value);
    if (customInput.minValue !== null && numericValue < customInput.minValue) {
      return 'operatorTemplates.customInputMinValue';
    }

    if (customInput.maxValue !== null && numericValue > customInput.maxValue) {
      return 'operatorTemplates.customInputMaxValue';
    }

    return '';
  }

  private hasQuestionAnswer(question: OperatorQuestionView): boolean {
    const draft = this.answerDraft(question);
    if (this.isSingleChoice(question) || this.isDropdown(question)) return draft.selectedQuestionOptionId.length > 0;
    if (this.isVoice(question)) return draft.voiceFile !== null;
    if (this.isImage(question)) return draft.imageFile !== null;
    if (this.isStarRating(question)) return draft.starRatingValue !== null;
    if (this.isRating1To10(question)) return draft.rating1To10Value !== null;
    if (this.isSmiles(question)) return draft.smileValue !== null;
    return draft.textAnswer.trim().length > 0;
  }

  private questionError(question: OperatorQuestionView): string {
    if (!question.isRequired && !this.hasQuestionAnswer(question)) return '';
    const draft = this.answerDraft(question);

    if (this.isSingleChoice(question) || this.isDropdown(question)) {
      if (!draft.selectedQuestionOptionId) {
        return 'operatorTemplates.selectedOptionRequired';
      }

      return question.options.some((option) => option.optionId === draft.selectedQuestionOptionId)
        ? ''
        : 'operatorTemplates.selectedOptionInvalid';
    }

    if (this.isVoice(question)) {
      if (!draft.voiceFile) {
        return 'operatorTemplates.voiceFileRequired';
      }

      const extension = this.fileExtension(draft.voiceFile.name);
      if (!VOICE_EXTENSIONS.has(extension)) {
        return 'operatorTemplates.voiceExtensionInvalid';
      }

      return draft.voiceFile.size <= MAX_VOICE_FILE_BYTES
        ? ''
        : 'operatorTemplates.voiceFileTooLarge';
    }

    if (this.isImage(question)) {
      if (!draft.imageFile) {
        return 'operatorTemplates.imageFileRequired';
      }

      const extension = this.fileExtension(draft.imageFile.name);
      const mimeType = draft.imageFile.type.toLowerCase();
      if (!IMAGE_EXTENSIONS.has(extension) || !IMAGE_MIME_TYPES.has(mimeType)) {
        return 'operatorTemplates.imageExtensionInvalid';
      }

      return draft.imageFile.size <= MAX_IMAGE_FILE_BYTES
        ? ''
        : 'operatorTemplates.imageFileTooLarge';
    }

    if (this.isStarRating(question)) {
      return this.isScaleValue(draft.starRatingValue) ? '' : 'operatorTemplates.starRatingRequired';
    }

    if (this.isRating1To10(question)) {
      return this.isRating1To10Value(draft.rating1To10Value)
        ? ''
        : 'operatorTemplates.rating1To10Required';
    }

    if (this.isTextAnswer(question)) {
      const text = draft.textAnswer.trim();
      if (text.length === 0) {
        return 'operatorTemplates.complainTextRequired';
      }

      return text.length <= 4000 ? '' : 'operatorTemplates.complainTextMaxLength';
    }

    if (this.isSmiles(question)) {
      return this.isScaleValue(draft.smileValue) ? '' : 'operatorTemplates.smileValueRequired';
    }

    return 'operatorTemplates.unsupportedQuestionType';
  }

  private toSubmissions(
    template: OperatorTemplateView,
  ): readonly OperatorTemplateAnswerSubmission[] {
    this.clearHiddenQuestionState(template);
    const submittedQuestionIds = new Set<string>();
    const submissions: OperatorTemplateAnswerSubmission[] = [];

    for (const question of this.visibleQuestions()) {
      if (!this.hasQuestionAnswer(question) || submittedQuestionIds.has(question.questionId)) {
        continue;
      }
      submittedQuestionIds.add(question.questionId);
      const draft = this.answerDraft(question);

      if (this.isSingleChoice(question) || this.isDropdown(question)) {
        submissions.push({
          questionId: question.questionId,
          selectedQuestionOptionId: draft.selectedQuestionOptionId,
        });
        continue;
      }

      if (this.isVoice(question)) {
        submissions.push({
          questionId: question.questionId,
          voiceFile: draft.voiceFile ?? undefined,
        });
        continue;
      }

      if (this.isImage(question)) {
        submissions.push({
          questionId: question.questionId,
          imageFile: draft.imageFile ?? undefined,
        });
        continue;
      }

      if (this.isStarRating(question)) {
        submissions.push({
          questionId: question.questionId,
          starRatingValue: draft.starRatingValue ?? undefined,
        });
        continue;
      }

      if (this.isRating1To10(question)) {
        submissions.push({
          questionId: question.questionId,
          rating1To10Value: draft.rating1To10Value ?? undefined,
        });
        continue;
      }

      if (this.isTextAnswer(question)) {
        submissions.push({
          questionId: question.questionId,
          textAnswer: draft.textAnswer.trim(),
        });
        continue;
      }

      submissions.push({
        questionId: question.questionId,
        smileValue: draft.smileValue ?? undefined,
      });
    }

    return submissions;
  }

  private toCustomInputSubmissions(
    template: OperatorTemplateView,
  ): readonly OperatorTemplateCustomInputSubmission[] {
    const submittedCustomInputIds = new Set<string>();
    const submissions: OperatorTemplateCustomInputSubmission[] = [];

    for (const customInput of template.customInputs) {
      if (submittedCustomInputIds.has(customInput.customInputId)) {
        continue;
      }

      const value = this.customInputValue(customInput).trim();
      if (!customInput.isRequired && value.length === 0) {
        continue;
      }

      submittedCustomInputIds.add(customInput.customInputId);
      submissions.push({
        customInputId: customInput.customInputId,
        value,
      });
    }

    return submissions;
  }

  private answerSummary(question: OperatorQuestionView): string {
    const draft = this.answerDraft(question);

    if (this.isSingleChoice(question) || this.isDropdown(question)) {
      const option = question.options.find(
        (currentOption) => currentOption.optionId === draft.selectedQuestionOptionId,
      );
      return option ? this.optionLabel(option) : '';
    }

    if (this.isVoice(question)) {
      return draft.voiceFile?.name ?? '';
    }

    if (this.isImage(question)) {
      return draft.imageFile?.name ?? '';
    }

    if (this.isStarRating(question)) {
      return draft.starRatingValue ? `${draft.starRatingValue} / 5` : '';
    }

    if (this.isRating1To10(question)) {
      return draft.rating1To10Value !== null ? `${draft.rating1To10Value} / 10` : '';
    }

    if (this.isTextAnswer(question)) {
      return draft.textAnswer.trim();
    }

    if (this.isSmiles(question)) {
      return draft.smileValue ? `${this.smileEmoji(draft.smileValue)} ${draft.smileValue} / 5` : '';
    }

    return '';
  }

  private isScaleValue(value: number | null): boolean {
    return value !== null && value >= 1 && value <= 5;
  }

  private isRating1To10Value(value: number | null): boolean {
    return value !== null && Number.isInteger(value) && value >= 1 && value <= 10;
  }

  private fileExtension(fileName: string): string {
    const extension = fileName.split('.').pop();
    return extension ? extension.toLowerCase() : '';
  }

  private smileEmoji(value: number): string {
    return this.smileLevels.find((smileLevel) => smileLevel.value === value)?.emoji ?? '';
  }

  private playScaleSelectionAnimation(
    questionId: string,
    value: number,
    kind: ScaleSelectionKind,
  ): void {
    this.clearScaleSelectionAnimation();
    this.animatedScaleSelection.set({ questionId, value, kind });
    this.scaleSelectionAnimationTimer = setTimeout(() => {
      this.animatedScaleSelection.set(null);
      this.scaleSelectionAnimationTimer = null;
    }, 520);
  }

  private clearScaleSelectionAnimation(): void {
    if (this.scaleSelectionAnimationTimer) {
      clearTimeout(this.scaleSelectionAnimationTimer);
      this.scaleSelectionAnimationTimer = null;
    }

    this.animatedScaleSelection.set(null);
  }

  private stopRecordingResources(): void {
    if (this.recordingTimerId) {
      clearInterval(this.recordingTimerId);
      this.recordingTimerId = null;
    }

    if (this.audioProcessor) {
      this.audioProcessor.onaudioprocess = null;
      this.audioProcessor.disconnect();
    }
    this.audioSource?.disconnect();
    this.silentGain?.disconnect();
    this.recordingStream?.getTracks().forEach((track) => track.stop());
    void this.audioContext?.close();
    this.audioProcessor = null;
    this.audioSource = null;
    this.silentGain = null;
    this.recordingStream = null;
    this.audioContext = null;
    this.recordedBuffers = [];
    this.recordingQuestionId.set(null);
    this.recordingElapsedSeconds.set(0);
  }

  private preventNavigationWhileRecording(): boolean {
    if (!this.recordingQuestionId()) {
      return false;
    }

    this.recordingError.set('operatorTemplates.stopRecordingBeforeContinue');
    return true;
  }

  private toWavFile(
    buffers: readonly Float32Array[],
    sampleRate: number,
    questionId: string,
  ): File {
    const samples = this.mergeAudioBuffers(buffers);
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);

    this.writeAsciiString(view, 0, 'RIFF');
    view.setUint32(4, 36 + samples.length * 2, true);
    this.writeAsciiString(view, 8, 'WAVE');
    this.writeAsciiString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    this.writeAsciiString(view, 36, 'data');
    view.setUint32(40, samples.length * 2, true);
    this.writePcm16(view, 44, samples);

    const safeQuestionId = questionId.replace(/[^a-zA-Z0-9-]/g, '');
    return new File([buffer], `voice-${safeQuestionId}-${Date.now()}.wav`, { type: 'audio/wav' });
  }

  private mergeAudioBuffers(buffers: readonly Float32Array[]): Float32Array {
    const totalLength = buffers.reduce((length, buffer) => length + buffer.length, 0);
    const samples = new Float32Array(totalLength);
    let offset = 0;

    for (const buffer of buffers) {
      samples.set(buffer, offset);
      offset += buffer.length;
    }

    return samples;
  }

  private writeAsciiString(view: DataView, offset: number, value: string): void {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(offset + index, value.charCodeAt(index));
    }
  }

  private writePcm16(view: DataView, offset: number, samples: Float32Array): void {
    for (let index = 0; index < samples.length; index += 1) {
      const sample = Math.max(-1, Math.min(1, samples[index]));
      view.setInt16(offset + index * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    }
  }

  private revokeVoicePreview(questionId: string): void {
    const previewUrl = this.voicePreviewUrls()[questionId];
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    this.voicePreviewUrls.update((urls) => {
      const { [questionId]: removedUrl, ...remainingUrls } = urls;
      return remainingUrls;
    });
  }

  private revokeAllVoicePreviews(): void {
    Object.values(this.voicePreviewUrls()).forEach((previewUrl) => URL.revokeObjectURL(previewUrl));
    this.voicePreviewUrls.set({});
  }

  private revokeImagePreview(questionId: string): void {
    const previewUrl = this.imagePreviewUrls()[questionId];
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    this.imagePreviewUrls.update((urls) => {
      const { [questionId]: removedUrl, ...remainingUrls } = urls;
      return remainingUrls;
    });
  }

  private revokeAllImagePreviews(): void {
    Object.values(this.imagePreviewUrls()).forEach((previewUrl) => URL.revokeObjectURL(previewUrl));
    this.imagePreviewUrls.set({});
  }

  private localizedText(englishText: string, arabicText: string, isArabic: boolean): string {
    if (isArabic && arabicText.length > 0) {
      return arabicText;
    }
    return englishText || arabicText;
  }

  private localizedOptionalText(
    englishText: string,
    arabicText: string,
    isArabic: boolean,
  ): string {
    return this.localizedText(englishText.trim(), arabicText.trim(), isArabic);
  }

  private alternateLocalizedText(
    englishText: string,
    arabicText: string,
    isArabic: boolean,
    primaryText: string,
  ): string {
    const alternateText = (isArabic ? englishText : arabicText).trim();
    return alternateText && alternateText !== primaryText ? alternateText : '';
  }
}
