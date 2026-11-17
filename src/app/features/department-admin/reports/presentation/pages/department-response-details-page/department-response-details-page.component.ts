import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertTriangle, ArrowLeft, FileText, History, Image as ImageIcon, Mic } from 'lucide-angular';
import { environment } from '../../../../../../../environments/environment';
import { I18nService } from '../../../../../../core/services/i18n.service';
import { TranslatePipe } from '../../../../../../shared/pipes/translate.pipe';
import { IconComponent } from '../../../../../../shared/ui/icon/icon.component';
import {
  DepartmentResponseAnswer,
  DepartmentResponseCustomInput,
  DepartmentResponseDetails,
} from '../../../domain/department-reports.model';
import { DepartmentResponseDetailsStore } from '../../state/department-response-details.store';

interface ScaleSlot {
  readonly index: number;
}

interface DepartmentAnswerTreeNode {
  readonly answer: DepartmentResponseAnswer;
  readonly children: readonly DepartmentAnswerTreeNode[];
}

@Component({
  selector: 'app-department-response-details-page',
  standalone: true,
  imports: [DatePipe, DecimalPipe, IconComponent, NgTemplateOutlet, TranslatePipe],
  templateUrl: './department-response-details-page.component.html',
  styleUrl: './department-response-details-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartmentResponseDetailsPageComponent implements OnInit {
  readonly store = inject(DepartmentResponseDetailsStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);

  readonly alertIcon = AlertTriangle;
  readonly backIcon = ArrowLeft;
  readonly fileIcon = FileText;
  readonly historyIcon = History;
  readonly imageIcon = ImageIcon;
  readonly micIcon = Mic;
  readonly scaleSlots: readonly ScaleSlot[] = [
    { index: 1 },
    { index: 2 },
    { index: 3 },
    { index: 4 },
    { index: 5 },
  ];
  readonly answerTree = computed<readonly DepartmentAnswerTreeNode[]>(() =>
    this.toAnswerTree(this.store.details()?.answers ?? []),
  );

  ngOnInit(): void {
    const operatorId = this.route.snapshot.paramMap.get('operatorId') ?? '';
    const surveyResponseId = this.route.snapshot.paramMap.get('surveyResponseId') ?? '';
    this.store.load(operatorId, surveyResponseId);
  }

  backToResponses(): void {
    const operatorId = this.route.snapshot.paramMap.get('operatorId') ?? '';
    void this.router.navigate(['/reports/department/operators', operatorId, 'responses']);
  }

  branchName(details: DepartmentResponseDetails): string {
    const name = this.localized(details.branch.nameEn, details.branch.nameAr);
    return details.branch.code ? `${name} (${details.branch.code})` : name;
  }

  templateName(details: DepartmentResponseDetails): string {
    return this.localized(details.template.nameEn, details.template.nameAr);
  }

  operatorName(details: DepartmentResponseDetails): string {
    return this.localized(details.operator.nameEn, details.operator.nameAr);
  }

  scoreDerivation(details: DepartmentResponseDetails | null | undefined): string | null | undefined {
    return details?.scoreDerivation;
  }

  derivationLabel(derivation: string | undefined): string {
    if (derivation === 'SubmissionSnapshot') {
      return this.i18n.language() === 'ar' ? 'لقطة الإرسال' : 'Snapshot';
    }
    if (derivation === 'StoredRootBaseline') {
      return this.i18n.language() === 'ar' ? 'الأساس المخزن' : 'Baseline';
    }
    return derivation || '';
  }

  questionText(answer: DepartmentResponseAnswer): string {
    return this.localized(answer.questionTextEn, answer.questionTextAr);
  }

  selectedOptionText(answer: DepartmentResponseAnswer): string {
    return this.localized(answer.selectedOptionTextEn ?? '', answer.selectedOptionTextAr);
  }

  customInputLabel(input: DepartmentResponseCustomInput): string {
    return this.localized(input.labelEnSnapshot ?? '', input.labelArSnapshot);
  }

  displayAnswer(answer: DepartmentResponseAnswer): string {
    if (answer.questionType === 'SingleChoice' || answer.questionType === 'Dropdown') {
      return this.selectedOptionText(answer) || answer.displayValue || '-';
    }
    if (answer.questionType === 'StarRating') {
      return `${answer.starRatingValue ?? '-'} / 5`;
    }
    if (answer.questionType === 'Rating1To10') {
      return `${answer.rating1To10Value ?? '-'} / 10`;
    }
    if (answer.questionType === 'Smiles') {
      return `${answer.smileValue ?? '-'} / 5`;
    }
    if (answer.questionType === 'Complain' || answer.questionType === 'FreeText') {
      return answer.textAnswer || answer.displayValue || '-';
    }

    if (answer.questionType === 'Image') {
      return answer.imageFileName || answer.displayValue || this.i18n.translate('operatorTemplates.imageFileAnswer');
    }

    return (
      answer.voiceFileName ||
      answer.displayValue ||
      this.i18n.translate('departmentResponseDetails.voiceAnswer')
    );
  }

  questionTypeLabel(answer: DepartmentResponseAnswer): string {
    if (answer.questionType === 'Dropdown') return this.i18n.translate('questions.typeDropdown');
    if (answer.questionType === 'SingleChoice') return this.i18n.translate('questions.typeSingleChoice');
    if (answer.questionType === 'StarRating') return this.i18n.translate('questions.typeStarRating');
    if (answer.questionType === 'Rating1To10') return this.i18n.translate('questions.typeRating1To10');
    if (answer.questionType === 'Smiles') return this.i18n.translate('questions.typeSmiles');
    if (answer.questionType === 'Complain') return this.i18n.translate('questions.typeComplain');
    if (answer.questionType === 'FreeText') return this.i18n.translate('questions.typeFreeText');
    if (answer.questionType === 'Voice') return this.i18n.translate('questions.typeVoice');
    if (answer.questionType === 'Image') return this.i18n.translate('questions.typeImage');

    return answer.questionTypeName || answer.questionType;
  }

  isActiveScaleSlot(slot: ScaleSlot, value: number | null): boolean {
    return slot.index <= (value ?? 0);
  }

  voiceUrl(answer: DepartmentResponseAnswer): string {
    return this.toMediaUrl(answer.voiceFileUrl);
  }

  imageUrl(answer: DepartmentResponseAnswer): string {
    return this.toMediaUrl(answer.imageFileUrl);
  }

  private localized(englishText: string, arabicText: string | null | undefined): string {
    if (this.i18n.language() === 'ar') return arabicText || englishText || '-';
    return englishText || arabicText || '-';
  }

  private toMediaUrl(url: string | null): string {
    if (!url) return '';
    if (/^https?:\/\//i.test(url)) return url;

    const baseUrl = environment.apiBaseUrl.replace(/\/$/, '');
    const path = url.startsWith('/') ? url : `/${url}`;
    return `${baseUrl}${path}`;
  }

  private toAnswerTree(
    answers: readonly DepartmentResponseAnswer[],
  ): readonly DepartmentAnswerTreeNode[] {
    return answers.map((answer) => ({
      answer,
      children: this.toAnswerTree(answer.children),
    }));
  }
}
