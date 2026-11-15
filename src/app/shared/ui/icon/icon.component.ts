import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ExternalLink,
  Forward,
  LogIn,
  LogOut,
  LucideIconData,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Redo,
  Reply,
  RotateCcw,
  RotateCw,
  Send,
  Undo,
} from 'lucide-angular';
import { I18nService } from '../../../core/services/i18n.service';

const DIRECTIONAL_RTL_ICONS = new Set<LucideIconData>([
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  RotateCcw,
  RotateCw,
  LogOut,
  LogIn,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  ExternalLink,
  Send,
  Reply,
  Forward,
  Undo,
  Redo,
]);

interface IconNodeViewModel {
  readonly id: number;
  readonly tag: string;
  readonly attrs: Record<string, string | number>;
}

@Component({
  selector: 'app-icon',
  standalone: true,
  templateUrl: './icon.component.html',
  styleUrl: './icon.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class IconComponent {
  private readonly i18n = inject(I18nService);

  readonly icon = input.required<LucideIconData>();
  readonly size = input(18);
  readonly strokeWidth = input(2);
  readonly decorative = input(true);
  readonly flipRtl = input<boolean | undefined>(undefined);

  readonly shouldFlip = computed(() => {
    if (!this.i18n.isRtl()) {
      return false;
    }
    const explicit = this.flipRtl();
    if (explicit !== undefined) {
      return explicit;
    }
    return DIRECTIONAL_RTL_ICONS.has(this.icon());
  });

  readonly nodes = computed<readonly IconNodeViewModel[]>(() =>
    this.icon().map(([tag, attrs], index) => ({
      id: index,
      tag,
      attrs: attrs as Record<string, string | number>
    }))
  );
}
