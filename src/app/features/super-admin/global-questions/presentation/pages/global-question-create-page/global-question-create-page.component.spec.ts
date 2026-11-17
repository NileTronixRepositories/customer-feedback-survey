import { GlobalQuestionsStore } from '../../state/global-questions.store';
import { GlobalQuestionsService } from '../../../data/global-questions.service';
import { GlobalQuestionGroupsService } from '../../../../global-question-groups/data/global-question-groups.service';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { GlobalQuestionCreatePageComponent } from './global-question-create-page.component';

describe('GlobalQuestionCreatePageComponent', () => {
  let fixture: ComponentFixture<GlobalQuestionCreatePageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GlobalQuestionCreatePageComponent],
      providers: [provideHttpClient(), provideRouter([]), GlobalQuestionsStore, GlobalQuestionsService, GlobalQuestionGroupsService]
    }).compileComponents();

    fixture = TestBed.createComponent(GlobalQuestionCreatePageComponent);
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('preserves Dropdown option IDs and emits consecutive orders and zero values', () => {
    const component = fixture.componentInstance;
    const options = ['first', 'second'].map((id, index) => ({ optionId: id, questionId: 'question', textEn: id, textAr: null, order: index + 1, value: 0 as const, isActive: true }));
    component['setQuestionOptions'](options);
    component.answerType.set(9);
    component['syncOptionsState'](9);
    component.questionForm.patchValue({ groupId: 'group', textEn: 'Question', type: '9' });
    component.moveOption(0, 1);
    const payload = component['toUpdatePayload'](component.questionForm.getRawValue());
    expect(payload.type).toBe(9);
    expect(payload.options.map(o => [o.optionId, o.order, o.value])).toEqual([['second', 1, 0], ['first', 2, 0]]);
    expect(component.options.at(0).controls.value.disabled).toBe(true);
    component.options.at(0).controls.textEn.setValue(' same ');
    component.options.at(1).controls.textEn.setValue('SAME');
    expect(component['validateOptions'](9, component.options)).toBe('questions.dropdownLabelsInvalid');
  });

});
