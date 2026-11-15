import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { I18nService } from '../../../core/services/i18n.service';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import {
  DashboardDetailsNavigation,
  DashboardSummaryActions,
} from '../../reports/dashboard-drill-down/domain/dashboard-drill-down.model';
import { DashboardDrillDownService } from '../../reports/dashboard-drill-down/data/dashboard-drill-down.service';

@Component({
  selector: 'app-dashboard-feedback-counts',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <dl class="flex flex-wrap items-center gap-1.5" [attr.dir]="i18n.direction()">
      @for (metric of metrics; track metric) {
        <div
          class="inline-flex items-center gap-2 rounded-lg bg-slate-100/90 px-2.5 py-1 text-xs transition hover:bg-slate-200/70 select-none cursor-pointer"
          (click)="actions()?.[metric] ? open(metric, actions()![metric]!) : null"
          [title]="actions()?.[metric] ? ('flags.' + metric | t) : ''"
        >
          <dt class="flex items-center gap-1.5 font-bold text-slate-600">
            <i [class]="getIcon(metric)"></i>
            <span>{{ 'flags.' + metric | t }}</span>
          </dt>
          <dd>
            <span
              class="inline-flex min-w-5 h-5 px-1.5 items-center justify-center rounded-md bg-white text-slate-800 text-[11px] font-black shadow-2xs"
            >
              {{
                (metric === 'suggestions' ? counts().suggestionsCount : counts().commentsCount) ?? 0
              }}
            </span>
          </dd>
        </div>
      }
    </dl>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardFeedbackCountsComponent {
  readonly counts = input.required<{ suggestionsCount?: number; commentsCount?: number }>();
  readonly actions = input<Pick<DashboardSummaryActions, 'suggestions' | 'comments'> | null>(null);
  readonly compact = input(false);
  readonly metrics = ['suggestions', 'comments'] as const;
  private readonly drillDown = inject(DashboardDrillDownService);
  readonly i18n = inject(I18nService);

  getIcon(metric: string): string {
    if (metric === 'suggestions') return 'fa-solid fa-lightbulb text-amber-500 text-xs';
    if (metric === 'comments') return 'fa-solid fa-comment-dots text-sky-500 text-xs';
    return 'fa-solid fa-tag text-teal-600 text-xs';
  }

  open(metric: string, navigation: DashboardDetailsNavigation): void {
    this.drillDown.open({ title: this.i18n.translate(`flags.${metric}`), navigation });
  }
}
