import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { HistoricalAvailability } from '../../models/historical-survey.model';

@Component({
  selector: 'app-historical-availability-card',
  standalone: true,
  imports: [DatePipe, TranslatePipe],
  templateUrl: './historical-availability-card.component.html',
  styleUrl: './historical-availability-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoricalAvailabilityCardComponent {
  readonly availability = input<HistoricalAvailability | null | undefined>(null);
  readonly embedded = input(false);
}
