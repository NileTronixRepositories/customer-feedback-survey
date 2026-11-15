import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Location } from '@angular/common';
import { CheckCircle2 } from 'lucide-angular';
import { TranslatePipe } from '../../../../../shared/pipes/translate.pipe';
import { IconComponent } from '../../../../../shared/ui/icon/icon.component';
import { PublicSurveyFooterComponent } from '../../components/public-survey-footer/public-survey-footer.component';
import { PublicSurveyBrandingService } from '../../services/public-survey-branding.service';
import { PublicAnonymousSubmissionResult } from '../../../domain/public-anonymous-template.model';

@Component({
  selector: 'app-public-anonymous-template-success-page',
  standalone: true,
  imports: [IconComponent, TranslatePipe, PublicSurveyFooterComponent],
  templateUrl: './public-anonymous-template-success-page.component.html',
  styleUrl: './public-anonymous-template-success-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicAnonymousTemplateSuccessPageComponent implements OnInit, OnDestroy {
  private readonly publicSurveyBranding = inject(PublicSurveyBrandingService);

  readonly checkIcon = CheckCircle2;
  readonly submission = (
    inject(Location).getState() as { submission?: PublicAnonymousSubmissionResult } | null
  )?.submission ?? null;

  ngOnInit(): void {
    this.publicSurveyBranding.applyPublicSurveyBranding();
  }

  ngOnDestroy(): void {
    this.publicSurveyBranding.restoreAppBranding();
  }
}
