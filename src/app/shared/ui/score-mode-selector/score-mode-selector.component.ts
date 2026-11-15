import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { I18nService } from '../../../core/services/i18n.service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import {
  SCORE_CALCULATION_MODES,
  ScoreCalculationMode,
} from '../../models/score-calculation-mode.model';

@Component({
  selector: 'app-score-mode-selector',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './score-mode-selector.component.html',
  styleUrl: './score-mode-selector.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScoreModeSelectorComponent {
  readonly i18n = inject(I18nService);

  readonly selectedMode = input<ScoreCalculationMode>('RootQuestions');
  readonly size = input<'sm' | 'md'>('sm');
  readonly disabled = input(false);
  readonly showIcon = input(true);

  readonly modeChange = output<ScoreCalculationMode>();

  readonly modes = SCORE_CALCULATION_MODES;

  readonly isRtl = computed(() => this.i18n.isRtl());

  getModeIcon(mode: ScoreCalculationMode): string {
    switch (mode) {
      case 'RootQuestions':
        return 'fa-solid fa-list-check';
      case 'LowestConditionLevel':
        return 'fa-solid fa-diagram-project';
      case 'AllAnsweredQuestions':
        return 'fa-solid fa-layer-group';
      default:
        return 'fa-solid fa-calculator';
    }
  }

  selectMode(mode: ScoreCalculationMode): void {
    if (this.disabled() || this.selectedMode() === mode) {
      return;
    }
    this.modeChange.emit(mode);
  }

  getLabel(mode: (typeof SCORE_CALCULATION_MODES)[number]): string {
    return this.isRtl() ? mode.labelAr : mode.labelEn;
  }
}
