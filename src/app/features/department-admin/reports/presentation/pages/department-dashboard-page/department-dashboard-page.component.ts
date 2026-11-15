import { DashboardFeedbackCountsComponent } from '../../../../../response-flags/presentation/dashboard-feedback-counts.component';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DatePipe, DecimalPipe, LowerCasePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Chart, registerables } from 'chart.js';
import {
  Search,
  SlidersHorizontal,
  Users,
  FileText,
  BarChart3,
  AlertTriangle,
  Smile,
  Meh,
  Frown,
  TrendingUp,
  Mic,
} from 'lucide-angular';
import { I18nService } from '../../../../../../core/services/i18n.service';
import { ThemeColorService } from '../../../../../../core/theme/theme-color.service';
import { TranslatePipe } from '../../../../../../shared/pipes/translate.pipe';
import { ButtonComponent } from '../../../../../../shared/ui/button/button.component';
import { IconComponent } from '../../../../../../shared/ui/icon/icon.component';
import { BestRatedQuestionsComponent } from '../../../../../../shared/ui/best-rated-questions/best-rated-questions.component';
import { HistoricalAvailabilityCardComponent } from '../../../../../../shared/ui/historical-availability-card/historical-availability-card.component';
import { HistoricalWarningBannerComponent } from '../../../../../../shared/ui/historical-warning-banner/historical-warning-banner.component';
import { ScoreModeSelectorComponent } from '../../../../../../shared/ui/score-mode-selector/score-mode-selector.component';
import { ScoreCalculationMode } from '../../../../../../shared/models/score-calculation-mode.model';
import {
  DepartmentCriticalResponse,
  DepartmentCustomInputSegment,
  DepartmentDashboardResponse,
  DepartmentDashboardTrendPoint,
  DepartmentOperatorPerformance,
  DepartmentQuestionInsight,
  DepartmentReportTemplateOption,
  DepartmentReportsGroupBy,
  DepartmentReportsRiskLevel,
  DepartmentTemplatePerformance,
} from '../../../domain/department-reports.model';
import { DepartmentDashboardStore } from '../../state/department-dashboard.store';
import { DashboardDrillDownService } from '../../../../../reports/dashboard-drill-down/data/dashboard-drill-down.service';
import { DashboardDetailsNavigation } from '../../../../../reports/dashboard-drill-down/domain/dashboard-drill-down.model';
import { SatisfactionDistributionComponent } from '../../../../../reports/dashboard-drill-down/presentation/components/satisfaction-distribution/satisfaction-distribution.component';
import { DashboardSummaryActionsComponent } from '../../../../../reports/dashboard-drill-down/presentation/components/dashboard-summary-actions/dashboard-summary-actions.component';

Chart.register(...registerables);

@Component({
  selector: 'app-department-dashboard-page',
  standalone: true,
  imports: [
    DashboardFeedbackCountsComponent,
    ButtonComponent,
    DashboardSummaryActionsComponent,
    DatePipe,
    DecimalPipe,
    IconComponent,
    LowerCasePipe,
    ReactiveFormsModule,
    SatisfactionDistributionComponent,
    TranslatePipe,
    BestRatedQuestionsComponent,
    HistoricalAvailabilityCardComponent,
    HistoricalWarningBannerComponent,
    ScoreModeSelectorComponent,
  ],
  templateUrl: './department-dashboard-page.component.html',
  styleUrl: './department-dashboard-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartmentDashboardPageComponent implements OnInit, OnDestroy {
  readonly store = inject(DepartmentDashboardStore);
  private readonly formBuilder = inject(FormBuilder);
  private readonly i18n = inject(I18nService);
  private readonly themeColors = inject(ThemeColorService);
  private readonly drillDown = inject(DashboardDrillDownService);
  private readonly chartCanvas = viewChild<ElementRef<HTMLCanvasElement>>('trendCanvas');
  private trendChart: Chart<'line', number[], string> | null = null;

  readonly searchIcon = Search;
  readonly filtersIcon = SlidersHorizontal;
  readonly usersIcon = Users;
  readonly fileTextIcon = FileText;
  readonly barChartIcon = BarChart3;
  readonly alertTriangleIcon = AlertTriangle;
  readonly smileIcon = Smile;
  readonly mehIcon = Meh;
  readonly frownIcon = Frown;
  readonly trendingUpIcon = TrendingUp;
  readonly micIcon = Mic;
  readonly advancedFiltersOpen = signal(true);
  readonly selectedSegmentName = signal('');
  readonly selectedSegment = computed<DepartmentCustomInputSegment | null>(() => {
    const segments = this.store.dashboard()?.customInputSegments ?? [];
    const selected = this.selectedSegmentName();
    return segments.find((segment) => segment.customInputId === selected) ?? segments[0] ?? null;
  });

  readonly filtersForm = this.formBuilder.nonNullable.group({
    from: [''],
    to: [''],
    templateId: [''],
    groupBy: ['Day' as DepartmentReportsGroupBy],
    scoreCalculationMode: ['RootQuestions' as ScoreCalculationMode],
    topQuestionsCount: ['5'],
    criticalResponsesCount: ['10'],
    criticalScoreThreshold: ['40'],
  });

  readonly operatorMetrics = computed(() => {
    const summary = this.store.dashboard()?.summary;
    if (!summary) return null;
    return {
      total: summary.totalOperators,
      active: summary.activeOperators,
      activePercentage:
        summary.totalOperators > 0
          ? Math.round((summary.activeOperators / summary.totalOperators) * 100)
          : 0,
    };
  });

  readonly templateMetrics = computed(() => {
    const summary = this.store.dashboard()?.summary;
    if (!summary) return null;
    return {
      total: summary.totalAssignedTemplates,
      active: summary.activeAssignedTemplates,
      withResponses: summary.templatesWithResponsesCount,
    };
  });

  readonly responseMetrics = computed(() => {
    const summary = this.store.dashboard()?.summary;
    if (!summary) return null;
    return {
      total: summary.totalResponses,
      averageScore: summary.averageScorePercentage,
      hasScoreData: summary.hasScoreData ?? true,
      satisfactionPercentage: summary.satisfactionPercentage ?? null,
    };
  });

  readonly issueMetrics = computed(() => {
    const summary = this.store.dashboard()?.summary;
    if (!summary) return null;
    return {
      complaints: summary.complaintsCount,
      voice: summary.voiceAnswersCount,
    };
  });

  readonly satisfactionData = computed(() => {
    const dashboard = this.store.dashboard();
    if (!dashboard) return null;
    const summary = dashboard.summary;
    const total = summary.satisfiedResponses + summary.neutralResponses + summary.unhappyResponses;
    const percentage = (category: 'Satisfied' | 'Neutral' | 'Unhappy') =>
      dashboard.charts.satisfactionDistribution.find((item) => item.category === category)
        ?.percentage ?? 0;
    return {
      satisfied: summary.satisfiedResponses,
      neutral: summary.neutralResponses,
      unhappy: summary.unhappyResponses,
      scored: summary.scoredResponses,
      unscored: summary.unscoredResponses,
      total,
      satisfiedPercent: percentage('Satisfied'),
      neutralPercent: percentage('Neutral'),
      unhappyPercent: percentage('Unhappy'),
    };
  });

  constructor() {
    effect(() => {
      const canvas = this.chartCanvas();
      const dashboard = this.store.dashboard();
      const language = this.i18n.language();

      if (!canvas || !dashboard || dashboard.satisfactionTrend.length === 0) {
        this.trendChart?.destroy();
        this.trendChart = null;
        return;
      }

      this.renderTrendChart(canvas.nativeElement, dashboard, language);
    });

    effect(() => {
      const segments = this.store.dashboard()?.customInputSegments ?? [];
      const selectedName = this.selectedSegmentName();
      if (
        segments.length > 0 &&
        !segments.some((segment) => segment.customInputId === selectedName)
      ) {
        this.selectedSegmentName.set(segments[0].customInputId);
      }
    });
  }

  ngOnInit(): void {
    this.store.loadTemplates();
    this.store.load();
  }

  ngOnDestroy(): void {
    this.trendChart?.destroy();
  }

  onScoreModeChange(mode: ScoreCalculationMode): void {
    this.filtersForm.controls.scoreCalculationMode.setValue(mode);
    this.applyFilters();
  }

  applyFilters(): void {
    const value = this.filtersForm.getRawValue();
    this.store.load({
      from: value.from || undefined,
      to: value.to || undefined,
      templateId: value.templateId || undefined,
      groupBy: value.groupBy,
      scoreCalculationMode: value.scoreCalculationMode,
      topQuestionsCount: this.toOptionalPositiveInteger(value.topQuestionsCount),
      criticalResponsesCount: this.toOptionalPositiveInteger(value.criticalResponsesCount),
      criticalScoreThreshold: this.toOptionalPercentage(value.criticalScoreThreshold),
    });
  }

  clearFilters(): void {
    this.filtersForm.setValue({
      from: '',
      to: '',
      templateId: '',
      groupBy: 'Day',
      scoreCalculationMode: 'RootQuestions',
      topQuestionsCount: '5',
      criticalResponsesCount: '10',
      criticalScoreThreshold: '40',
    });
    this.store.load();
  }

  scoreLabel(value: number | null, hasScoreData: boolean = true): string {
    if (!hasScoreData || value === null) {
      return 'N/A';
    }
    return `${value.toFixed(1)}%`;
  }

  toggleAdvancedFilters(): void {
    this.advancedFiltersOpen.update((open) => !open);
  }

  openOperatorResponses(operator: DepartmentOperatorPerformance): void {
    this.openNavigation(operator.detailsNavigation, this.operatorName(operator));
  }

  openCriticalResponse(response: DepartmentCriticalResponse): void {
    this.openNavigation(
      response.detailsNavigation,
      this.i18n.translate('dashboardDrillDown.responseDetails'),
    );
  }

  openDrillDown(event: { title: string; navigation: DashboardDetailsNavigation }): void {
    this.drillDown.open(event);
  }

  openNavigation(navigation: DashboardDetailsNavigation | null, title: string): void {
    if (navigation) this.drillDown.open({ title, navigation });
  }

  optionName(template: DepartmentReportTemplateOption): string {
    const name = this.localized(template.nameEn, template.nameAr);
    return template.branchCode ? `${name} (${template.branchCode})` : name;
  }

  operatorName(operator: DepartmentOperatorPerformance | DepartmentCriticalResponse): string {
    return this.localized(operator.operatorNameEn, operator.operatorNameAr);
  }

  formatAnswerDuration(seconds: number | null | undefined): string {
    if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
      return '—';
    }

    const total = Math.round(seconds);
    if (total < 60) {
      return `${total}s`;
    }

    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const remainingSeconds = total % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }

    return `${minutes}m ${remainingSeconds}s`;
  }

  templateName(
    item: DepartmentTemplatePerformance | DepartmentQuestionInsight | DepartmentCriticalResponse,
  ): string {
    return this.localized(item.templateNameEn, item.templateNameAr);
  }

  branchName(item: DepartmentTemplatePerformance | DepartmentCriticalResponse): string {
    const name = this.localized(item.branchNameEn, item.branchNameAr);
    return item.branchCode ? `${name} (${item.branchCode})` : name;
  }

  questionText(item: DepartmentQuestionInsight): string {
    return this.localized(item.questionTextEn, item.questionTextAr);
  }

  questionTypeLabel(item: DepartmentQuestionInsight): string {
    return this.translateQuestionType(item.questionType, item.questionTypeName);
  }

  operatorStatusLabel(status: string): string {
    if (!status || status === '-') return '-';
    if (status === 'Active') return this.i18n.translate('common.active');
    if (status === 'Inactive') return this.i18n.translate('branches.inactive');
    if (status === 'Invited') return this.i18n.translate('common.invited');

    return status;
  }

  customInputTypeLabel(typeName: string): string {
    if (typeName?.toLowerCase() === 'date' || typeName === '3')
      return this.i18n.translate('branchTemplates.customInputTypeDate');
    if (typeName === 'String') return this.i18n.translate('branchTemplates.customInputTypeString');
    if (typeName === 'Integer')
      return this.i18n.translate('branchTemplates.customInputTypeInteger');

    return typeName || '-';
  }

  riskLabel(riskLevel: DepartmentReportsRiskLevel): string {
    if (riskLevel === 'HighRisk') return this.i18n.translate('departmentDashboard.highRisk');
    if (riskLevel === 'MediumRisk') return this.i18n.translate('departmentDashboard.mediumRisk');
    return this.i18n.translate('departmentDashboard.healthy');
  }

  barWidth(value: number): string {
    return `${Math.min(Math.max(value, 0), 100)}%`;
  }

  segmentResponsesTotal(segment: DepartmentCustomInputSegment): number {
    return segment.segments.reduce((total, item) => total + item.responsesCount, 0);
  }

  customInputSegmentLabel(segment: DepartmentCustomInputSegment): string {
    return this.localized(segment.labelEn ?? '', segment.labelAr);
  }

  criticalCustomInputLabel(input: DepartmentCriticalResponse['customInputs'][number]): string {
    return this.localized(input.labelEnSnapshot ?? '', input.labelArSnapshot);
  }

  private localized(englishText: string, arabicText: string | null | undefined): string {
    if (this.i18n.language() === 'ar') return arabicText || englishText || '-';
    return englishText || arabicText || '-';
  }

  private translateQuestionType(type: string, fallback: string): string {
    if (type === 'SingleChoice') return this.i18n.translate('questions.typeSingleChoice');
    if (type === 'StarRating') return this.i18n.translate('questions.typeStarRating');
    if (
      type === 'Rating1To10' ||
      type.replace(/[\s_\-\u2013\u2014]/g, '').toLowerCase() === 'rating1to10'
    ) {
      return this.i18n.translate('questions.typeRating1To10');
    }
    if (type === 'Smiles') return this.i18n.translate('questions.typeSmiles');
    if (type === 'Complain') return this.i18n.translate('questions.typeComplain');
    if (type === 'FreeText') return this.i18n.translate('questions.typeFreeText');
    if (type === 'Voice') return this.i18n.translate('questions.typeVoice');
    if (type === 'Image') return this.i18n.translate('questions.typeImage');

    return fallback || type || '-';
  }

  private toOptionalPositiveInteger(value: string): number | undefined {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      return undefined;
    }

    return parsed;
  }

  private toOptionalPercentage(value: string): number | undefined {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      return undefined;
    }

    return Math.min(Math.max(parsed, 0), 100);
  }

  private renderTrendChart(
    canvas: HTMLCanvasElement,
    dashboard: DepartmentDashboardResponse,
    language: string,
  ): void {
    const trend = dashboard.satisfactionTrend;
    this.trendChart?.destroy();
    this.trendChart = new Chart(canvas, {
      type: 'line',
      data: {
        labels: trend.map((point) => point.period),
        datasets: [
          {
            label: this.i18n.translate('departmentDashboard.averageScore'),
            data: trend.map((point) => point.averageScorePercentage),
            borderColor: this.themeColors.color('accent'),
            backgroundColor: this.themeColors.rgba('accent', 0.14),
            fill: true,
            tension: 0.35,
            pointRadius: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        locale: language,
        onClick: (_event, elements) => {
          const point: DepartmentDashboardTrendPoint | undefined = trend[elements[0]?.index ?? -1];
          if (point?.detailsNavigation) {
            this.openNavigation(point.detailsNavigation, point.period);
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              beforeTitle: () => this.i18n.translate('customInputs.visitTime'),
              afterLabel: (context) => {
                const point = trend[context.dataIndex];
                return `${this.i18n.translate('departmentDashboard.responses')}: ${
                  point?.responsesCount ?? 0
                }`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            suggestedMax: 100,
            grid: { color: this.themeColors.color('gridLine') },
          },
          x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true } },
        },
      },
    });
  }
}
