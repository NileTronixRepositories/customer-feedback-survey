import { ResponseFlagCardComponent } from '../../../../../response-flags/presentation/response-flag-card.component';
import { ResponseFlagDetails } from '../../../../../../shared/models/response-flag.model';
import { ModalComponent } from '../../../../../../shared/ui/modal/modal.component';
import { DatePipe } from '@angular/common';
import {
  customInputHtmlType,
  isValidDateOnly,
} from '../../../../../../shared/models/custom-input.model';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Hash,
  History,
  MessageSquareText,
  MessageSquareWarning,
  Mic,
  Search,
  SlidersHorizontal,
  Smile,
  Star,
  User,
  UsersRound,
  X,
} from 'lucide-angular';
import { I18nService } from '../../../../../../core/services/i18n.service';
import { TranslatePipe } from '../../../../../../shared/pipes/translate.pipe';
import { ButtonComponent } from '../../../../../../shared/ui/button/button.component';
import { IconComponent } from '../../../../../../shared/ui/icon/icon.component';
import { PageHeaderComponent } from '../../../../../../shared/ui/page-header/page-header.component';
import { DashboardDrillDownService } from '../../../data/dashboard-drill-down.service';
import { DashboardResponseDetailsModalComponent } from '../../components/dashboard-response-details-modal/dashboard-response-details-modal.component';
import {
  DashboardDetailsNavigation,
  DashboardResponseDetailItem,
  DashboardResponseDetails,
  DashboardResponseListItem,
  DashboardResponsesPage,
} from '../../../domain/dashboard-drill-down.model';

@Component({
  selector: 'app-dashboard-responses-page',
  imports: [
    ResponseFlagCardComponent,
    ModalComponent,
    ButtonComponent,
    DashboardResponseDetailsModalComponent,
    DatePipe,
    IconComponent,
    PageHeaderComponent,
    ReactiveFormsModule,
    TranslatePipe,
  ],
  templateUrl: './dashboard-responses-page.component.html',
  styleUrl: './dashboard-responses-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardResponsesPageComponent {
  readonly selectedFlag = signal<ResponseFlagDetails | null>(null);

  readonly customInputHtmlType = customInputHtmlType;
  readonly customInputIdControl = new FormControl('', { nonNullable: true });
  readonly customInputTypeControl = new FormControl('1', { nonNullable: true });
  readonly customInputValueControl = new FormControl('', { nonNullable: true });
  readonly customInputErrorKey = signal('');
  readonly alertIcon = AlertTriangle;
  readonly branchIcon = Building2;
  readonly calendarIcon = Calendar;
  readonly chevronLeftIcon = ChevronLeft;
  readonly chevronRightIcon = ChevronRight;
  readonly closeIcon = X;
  readonly complaintIcon = MessageSquareWarning;
  readonly detailsIcon = Eye;
  readonly historyIcon = History;
  readonly micIcon = Mic;
  readonly responsesIcon = UsersRound;
  readonly searchIcon = Search;
  readonly slidersIcon = SlidersHorizontal;
  readonly templateIcon = FileText;
  readonly userIcon = User;
  readonly checkCircleIcon = CheckCircle2;
  readonly hashIcon = Hash;
  readonly messageIcon = MessageSquareText;
  readonly smileIcon = Smile;
  readonly starIcon = Star;
  readonly scaleSlots = [1, 2, 3, 4, 5];

  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly drillDown = inject(DashboardDrillDownService);
  private readonly i18n = inject(I18nService);

  readonly title = signal('');
  readonly originalPath = signal('');
  readonly currentPath = signal('');
  readonly routeType = signal('');
  readonly page = signal<DashboardResponsesPage | null>(null);
  readonly loading = signal(true);
  readonly errorKey = signal('');
  readonly selectedDetails = signal<DashboardResponseDetails | null>(null);
  readonly detailsLoading = signal(false);
  readonly detailsErrorKey = signal('');
  readonly directDetails = computed(() => this.routeType().toLowerCase().includes('details'));

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly sortControl = new FormControl<'Newest' | 'Oldest'>('Newest', { nonNullable: true });
  readonly pageSizeControl = new FormControl(10, { nonNullable: true });

  readonly resultSummary = computed(() => {
    const page = this.page();
    if (!page) return '';
    return this.i18n
      .translate('dashboardDrillDown.resultSummary')
      .replace('{count}', String(page.totalItems))
      .replace('{page}', String(page.currentPage))
      .replace('{pages}', String(Math.max(page.totalPages, 1)));
  });

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const path = params.get('path') ?? '';
      this.title.set(
        params.get('title') || this.i18n.translate('dashboardDrillDown.responsesTitle'),
      );
      this.routeType.set(params.get('routeType') ?? '');
      this.originalPath.set(path);
      this.currentPath.set(path);
      this.syncControls(path);
      if (this.directDetails()) {
        this.loading.set(false);
        this.loadDirectDetails(path);
      } else {
        this.load(path);
      }
    });
  }

  applySearch(): void {
    this.loadWithUpdates({ pageNumber: 1, searchText: this.searchControl.value.trim() });
  }

  changeCustomInputType(): void {
    this.customInputValueControl.setValue('');
    this.customInputErrorKey.set('');
  }

  applyCustomInputFilter(): void {
    const value = this.customInputValueControl.value.trim();
    if (value && this.customInputTypeControl.value === '3' && !isValidDateOnly(value)) {
      this.customInputErrorKey.set('customInputs.invalidDate');
      return;
    }
    this.customInputErrorKey.set('');
    this.loadWithUpdates({
      pageNumber: 1,
      customInputId: this.customInputIdControl.value.trim(),
      customInputType: value ? this.customInputTypeControl.value : '',
      customInputValue: value,
    });
  }

  changeSort(): void {
    this.loadWithUpdates({ pageNumber: 1, orderSort: this.sortControl.value });
  }

  changePageSize(): void {
    this.loadWithUpdates({ pageNumber: 1, pageSize: this.pageSizeControl.value });
  }

  previousPage(): void {
    const page = this.page();
    if (page?.hasPreviousPage) this.loadWithUpdates({ pageNumber: page.currentPage - 1 });
  }

  nextPage(): void {
    const page = this.page();
    if (page?.hasNextPage) this.loadWithUpdates({ pageNumber: page.currentPage + 1 });
  }

  retry(): void {
    this.load(this.currentPath());
  }

  openDetails(item: DashboardResponseListItem): void {
    const navigation = item.detailsNavigation ?? this.detailsNavigationFor(item);
    if (!navigation) return;

    this.selectedDetails.set(null);
    this.detailsErrorKey.set('');
    this.detailsLoading.set(true);
    this.drillDown
      .loadDetails(navigation)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.detailsLoading.set(false)),
      )
      .subscribe({
        next: (details) => {
          const merged: DashboardResponseDetails = {
            ...details,
            templateNameEn: details.templateNameEn || item.templateNameEn || '',
            templateNameAr: details.templateNameAr || item.templateNameAr || null,
            branchNameEn: details.branchNameEn || item.branchNameEn || '',
            branchNameAr: details.branchNameAr || item.branchNameAr || null,
            operatorNameEn: details.operatorNameEn || item.operatorNameEn || null,
            operatorNameAr: details.operatorNameAr || item.operatorNameAr || null,
          };
          this.selectedDetails.set(merged);
        },
        error: (error: { status?: number }) =>
          this.detailsErrorKey.set(
            error.status === 403
              ? 'dashboardDrillDown.detailsForbidden'
              : 'dashboardDrillDown.detailsLoadError',
          ),
      });
  }

  closeDetails(): void {
    if (this.directDetails()) {
      this.goBack();
      return;
    }
    this.selectedDetails.set(null);
    this.detailsErrorKey.set('');
  }

  localized(english: string | null | undefined, arabic: string | null | undefined): string {
    const en = english?.trim() ?? '';
    const ar = arabic?.trim() ?? '';
    return this.i18n.language() === 'ar' ? ar || en || '—' : en || ar || '—';
  }

  templateDisplayName(details: DashboardResponseDetails): string {
    const val = this.localized(details.templateNameEn, details.templateNameAr);
    if (val !== '—') return val;

    const matching = this.page()?.data.find((item) => item.responseId === details.responseId);
    if (matching) {
      const fromItem = this.localized(matching.templateNameEn, matching.templateNameAr);
      if (fromItem !== '—') return fromItem;
    }
    return '—';
  }

  branchDisplayName(details: DashboardResponseDetails): string {
    const val = this.localized(details.branchNameEn, details.branchNameAr);
    if (val !== '—') return val;

    const matching = this.page()?.data.find((item) => item.responseId === details.responseId);
    if (matching) {
      const fromItem = this.localized(matching.branchNameEn, matching.branchNameAr);
      if (fromItem !== '—') return fromItem;
    }
    return '—';
  }

  operatorDisplayName(details: DashboardResponseDetails): string {
    const val = this.localized(details.operatorNameEn, details.operatorNameAr);
    if (val !== '—') return val;

    const matching = this.page()?.data.find((item) => item.responseId === details.responseId);
    if (matching) {
      const fromItem = this.localized(matching.operatorNameEn, matching.operatorNameAr);
      if (fromItem !== '—') return fromItem;
      if (matching.source === 'Anonymous') {
        return this.i18n.language() === 'ar'
          ? 'استبيان عام (بدون مشغل)'
          : 'Public Survey (No Operator)';
      }
    }

    if (this.currentPath().includes('anonymous')) {
      return this.i18n.language() === 'ar'
        ? 'استبيان عام (بدون مشغل)'
        : 'Public Survey (No Operator)';
    }

    return '—';
  }

  score(item: DashboardResponseListItem): string {
    return item.isScored && item.scorePercentage !== null
      ? `${item.scorePercentage.toFixed(1)}%`
      : 'N/A';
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

  scoreClass(value: number | null): string {
    if (value === null) return 'score-badge score-badge--empty';
    if (value >= 80) return 'score-badge score-badge--positive';
    if (value >= 60) return 'score-badge score-badge--neutral';
    return 'score-badge score-badge--negative';
  }

  preview(item: DashboardResponseListItem): string {
    if (item.customInputsPreview.length === 0) return '—';
    return item.customInputsPreview
      .slice(0, 3)
      .map(
        (input) =>
          `${this.localized(input.labelEnSnapshot, input.labelArSnapshot)}: ${input.value || '—'}`,
      )
      .join(' · ');
  }

  detailValue(item: DashboardResponseDetailItem): string {
    if (item.selectedOptionTextEn || item.selectedOptionTextAr) {
      return this.localized(item.selectedOptionTextEn, item.selectedOptionTextAr);
    }

    if (item.imageUrl) {
      return this.i18n.translate('dashboardDrillDown.imageAnswer');
    }

    if (item.voiceUrl) {
      return this.i18n.translate('branchReports.voice');
    }

    return item.value || item.type || '—';
  }

  answerBadgeClass(value: string): string {
    const normalized = value.trim().toLowerCase();
    if (normalized.includes('صورة') || normalized.includes('image')) {
      return 'bg-cyan-50 text-cyan-800 border-cyan-200/70';
    }
    if (
      normalized.includes('excellent') ||
      normalized.includes('very good') ||
      normalized.includes('ممتاز') ||
      normalized.includes('جيد جدا') ||
      normalized.includes('راضي') ||
      normalized.includes('راض') ||
      normalized === 'yes' ||
      normalized === 'نعم'
    ) {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/70';
    }
    if (
      normalized.includes('good') ||
      normalized.includes('neutral') ||
      normalized.includes('جيد') ||
      normalized.includes('محايد') ||
      normalized.includes('مقبول')
    ) {
      return 'bg-amber-50 text-amber-700 border-amber-200/70';
    }
    if (
      normalized.includes('poor') ||
      normalized.includes('fair') ||
      normalized.includes('bad') ||
      normalized.includes('ضعيف') ||
      normalized.includes('غير راض') ||
      normalized.includes('غير راضي') ||
      normalized.includes('سيء') ||
      normalized.includes('سئ') ||
      normalized === 'no' ||
      normalized === 'لا'
    ) {
      return 'bg-rose-50 text-rose-700 border-rose-200/70';
    }
    return 'bg-slate-100 text-slate-800 border-slate-200/80';
  }

  isStarActive(slot: number, value: number | null | undefined): boolean {
    return slot <= (value ?? 0);
  }

  isComplaintOrFreeText(item: DashboardResponseDetailItem): boolean {
    const qType = (item.questionType || item.type || '').toLowerCase();
    return qType.includes('complain') || qType.includes('freetext') || qType.includes('text');
  }

  customInputTypeLabel(typeName: string | null | undefined): string {
    if (typeName?.toLowerCase() === 'date' || typeName === '3')
      return this.i18n.translate('branchTemplates.customInputTypeDate');
    if (!typeName) return '';
    const lower = typeName.toLowerCase();
    if (lower.includes('int') || lower.includes('num')) {
      return this.i18n.translate('surveyDashboard.typeInteger');
    }
    return this.i18n.translate('surveyDashboard.typeString');
  }

  questionTypeLabel(item: DashboardResponseDetailItem): string {
    const qType = item.questionType || item.type || '';
    switch (qType) {
      case 'Dropdown':
        return this.i18n.translate('questions.typeDropdown');
      case 'SingleChoice':
        return this.i18n.translate('questions.typeSingleChoice');
      case 'StarRating':
        return this.i18n.translate('questions.typeStarRating');
      case 'Rating1To10':
        return this.i18n.translate('questions.typeRating1To10');
      case 'Smiles':
        return this.i18n.translate('questions.typeSmiles');
      case 'Complain':
        return this.i18n.translate('questions.typeComplain');
      case 'Voice':
        return this.i18n.translate('questions.typeVoice');
      case 'Image':
        return this.i18n.translate('questions.typeImage');
      default:
        return item.type || qType;
    }
  }

  goBack(): void {
    window.history.back();
  }

  private loadWithUpdates(
    updates: Readonly<
      Partial<
        Record<
          | 'pageNumber'
          | 'pageSize'
          | 'searchText'
          | 'orderSort'
          | 'customInputId'
          | 'customInputType'
          | 'customInputValue',
          string | number
        >
      >
    >,
  ): void {
    const path = this.drillDown.updatePath(this.currentPath() || this.originalPath(), updates);
    this.currentPath.set(path);
    this.load(path);
  }

  private loadDirectDetails(path: string): void {
    const navigation: DashboardDetailsNavigation = {
      routeType: this.routeType(),
      method: 'GET',
      path,
    };
    if (!this.drillDown.isSupported(navigation)) {
      this.detailsErrorKey.set('dashboardDrillDown.invalidNavigation');
      return;
    }

    this.detailsLoading.set(true);
    this.drillDown
      .loadDetails(navigation)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.detailsLoading.set(false)),
      )
      .subscribe({
        next: (details) => {
          const params = this.route.snapshot.queryParamMap;
          const fallbackTemplateEn = params.get('fallbackTemplateEn');
          const fallbackTemplateAr = params.get('fallbackTemplateAr');
          const fallbackBranchEn = params.get('fallbackBranchEn');
          const fallbackBranchAr = params.get('fallbackBranchAr');
          const fallbackOperatorEn = params.get('fallbackOperatorEn');
          const fallbackOperatorAr = params.get('fallbackOperatorAr');

          const merged: DashboardResponseDetails = {
            ...details,
            templateNameEn: details.templateNameEn || fallbackTemplateEn || '',
            templateNameAr: details.templateNameAr || fallbackTemplateAr || null,
            branchNameEn: details.branchNameEn || fallbackBranchEn || '',
            branchNameAr: details.branchNameAr || fallbackBranchAr || null,
            operatorNameEn: details.operatorNameEn || fallbackOperatorEn || null,
            operatorNameAr: details.operatorNameAr || fallbackOperatorAr || null,
          };
          this.selectedDetails.set(merged);
        },
        error: (error: { status?: number }) =>
          this.detailsErrorKey.set(
            error.status === 403
              ? 'dashboardDrillDown.detailsForbidden'
              : 'dashboardDrillDown.detailsLoadError',
          ),
      });
  }

  private load(path: string): void {
    const navigation: DashboardDetailsNavigation = {
      routeType: this.routeType(),
      method: 'GET',
      path,
    };
    if (!this.drillDown.isSupported(navigation)) {
      this.loading.set(false);
      this.errorKey.set('dashboardDrillDown.invalidNavigation');
      return;
    }

    this.errorKey.set('');
    this.loading.set(true);
    this.drillDown
      .loadResponses(path)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (page) => this.page.set(page),
        error: (error: { status?: number }) => {
          this.page.set(null);
          this.errorKey.set(
            error.status === 403 ? 'dashboardDrillDown.forbidden' : 'dashboardDrillDown.loadError',
          );
        },
      });
  }

  private syncControls(path: string): void {
    try {
      const url = new URL(path, 'http://dashboard.local');
      this.customInputIdControl.setValue(url.searchParams.get('customInputId') ?? '');
      const type = url.searchParams.get('customInputType') ?? '1';
      this.customInputTypeControl.setValue(type === 'Date' ? '3' : type === 'Integer' ? '2' : type);
      this.customInputValueControl.setValue(url.searchParams.get('customInputValue') ?? '');
      this.searchControl.setValue(url.searchParams.get('searchText') ?? '', { emitEvent: false });
      this.sortControl.setValue(
        url.searchParams.get('orderSort') === 'Oldest' ? 'Oldest' : 'Newest',
        { emitEvent: false },
      );
      const pageSize = Number(url.searchParams.get('pageSize'));
      this.pageSizeControl.setValue([10, 25, 50, 100].includes(pageSize) ? pageSize : 10, {
        emitEvent: false,
      });
    } catch {
      // Invalid navigation is surfaced by load().
    }
  }

  private detailsNavigationFor(item: DashboardResponseListItem): DashboardDetailsNavigation | null {
    if (!item.responseId) return null;
    const path = this.currentPath();
    let detailsPath = '';

    if (path.startsWith('/api/reports/department-responses') && item.operatorId) {
      detailsPath = `/api/reports/department-operators/${encodeURIComponent(item.operatorId)}/responses/${encodeURIComponent(item.responseId)}`;
    } else if (path.startsWith('/api/reports/department-operators/')) {
      detailsPath = `${path.split('?')[0].replace(/\/$/, '')}/${encodeURIComponent(item.responseId)}`;
    } else if (path.startsWith('/api/reports/branch-responses')) {
      detailsPath = `/api/reports/branch-responses/${encodeURIComponent(item.responseId)}`;
    } else if (path.startsWith('/api/reports/system-responses')) {
      detailsPath = `/api/reports/system-responses/${encodeURIComponent(item.responseId)}`;
    } else if (item.templateId && path.includes('anonymous')) {
      detailsPath = `/api/anonymous-templates/${encodeURIComponent(item.templateId)}/responses/${encodeURIComponent(item.responseId)}`;
    }

    return detailsPath ? { routeType: 'ResponseDetails', method: 'GET', path: detailsPath } : null;
  }
}
