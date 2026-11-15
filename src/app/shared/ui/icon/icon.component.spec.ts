import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ArrowLeft, Plus, RotateCcw } from 'lucide-angular';
import { I18nService } from '../../../core/services/i18n.service';
import { IconComponent } from './icon.component';

describe('IconComponent', () => {
  let fixture: ComponentFixture<IconComponent>;
  let i18n: I18nService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [IconComponent]
    }).compileComponents();

    i18n = TestBed.inject(I18nService);
    fixture = TestBed.createComponent(IconComponent);
    fixture.componentRef.setInput('icon', Plus);
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should automatically flip directional icons in RTL and keep them unflipped in LTR', () => {
    fixture.componentRef.setInput('icon', ArrowLeft);
    expect(i18n.language()).toBe('en');
    expect(fixture.componentInstance.shouldFlip()).toBe(false);

    i18n.toggleLanguage();
    expect(i18n.language()).toBe('ar');
    expect(fixture.componentInstance.shouldFlip()).toBe(true);
  });

  it('should respect explicit flipRtl override', () => {
    fixture.componentRef.setInput('icon', RotateCcw);
    fixture.componentRef.setInput('flipRtl', false);
    i18n.toggleLanguage();
    expect(i18n.language()).toBe('ar');
    expect(fixture.componentInstance.shouldFlip()).toBe(false);
  });
});
