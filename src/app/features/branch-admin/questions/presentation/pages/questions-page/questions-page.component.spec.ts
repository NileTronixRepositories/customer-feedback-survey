import { QuestionsStore } from '../../state/questions.store';
import { QuestionsService } from '../../../data/questions.service';
import { QuestionGroupsService } from '../../../../question-groups/data/question-groups.service';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { QuestionsPageComponent } from './questions-page.component';

describe('QuestionsPageComponent', () => {
  let fixture: ComponentFixture<QuestionsPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QuestionsPageComponent],
      providers: [provideHttpClient(), provideRouter([]), QuestionsStore, QuestionsService, QuestionGroupsService]
    }).compileComponents();

    fixture = TestBed.createComponent(QuestionsPageComponent);
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('preserves Dropdown option IDs and emits consecutive orders and zero values', () => {
    const component = fixture.componentInstance;
    const options = ['first', 'second'].map((id, index) => ({ optionId: id, questionId: 'question', textEn: id, textAr: null, order: index + 1, value: 0 as const, isActive: true }));
    component['setQuestionOptions'](component.editOptions, options);
    component.editAnswerType.set(9);
    component['syncOptionsState'](component.editOptions, 9);
    component.editQuestionForm.patchValue({ groupId: 'group', textEn: 'Question', type: '9' });
    component.moveOption(true, 0, 1);
    const payload = component['toUpdatePayload'](component.editQuestionForm.getRawValue());
    expect(payload.type).toBe(9);
    expect(payload.options.map(o => [o.optionId, o.order, o.value])).toEqual([['second', 1, 0], ['first', 2, 0]]);
    expect(component.editOptions.at(0).controls.value.disabled).toBe(true);
    component.editOptions.at(0).controls.textEn.setValue(' same ');
    component.editOptions.at(1).controls.textEn.setValue('SAME');
    expect(component['validateOptions'](9, component.editOptions)).toBe('questions.dropdownLabelsInvalid');
  });

});
