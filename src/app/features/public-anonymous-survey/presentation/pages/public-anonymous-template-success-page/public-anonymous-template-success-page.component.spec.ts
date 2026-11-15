import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { Location } from '@angular/common';
import { I18nService } from '../../../../../core/services/i18n.service';
import { PublicAnonymousTemplateSuccessPageComponent } from './public-anonymous-template-success-page.component';

describe('PublicAnonymousTemplateSuccessPageComponent', () => {
  let fixture: ComponentFixture<PublicAnonymousTemplateSuccessPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PublicAnonymousTemplateSuccessPageComponent],
      providers: [provideHttpClient(), provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(PublicAnonymousTemplateSuccessPageComponent);
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
    expect(fixture.componentInstance.submission).toBeNull();
  });

  it('displays an unscored submission without a zero percentage', () => {
    vi.spyOn(TestBed.inject(Location), 'getState').mockReturnValue({
      submission: { isScored: false, maxScore: 0, scorePercentage: 0 },
    });
    fixture = TestBed.createComponent(PublicAnonymousTemplateSuccessPageComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      TestBed.inject(I18nService).translate('surveyQuestions.notScored'),
    );
    expect(fixture.nativeElement.textContent).not.toContain('0%');
  });
});
