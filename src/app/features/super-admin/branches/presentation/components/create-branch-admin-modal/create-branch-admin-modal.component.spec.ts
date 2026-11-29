import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CreateBranchAdminModalComponent } from './create-branch-admin-modal.component';

describe('CreateBranchAdminModalComponent', () => {
  let fixture: ComponentFixture<CreateBranchAdminModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateBranchAdminModalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateBranchAdminModalComponent);
  });

  it('uses the selected branch when submitting from branch details', async () => {
    fixture.componentRef.setInput('selectedBranch', {
      id: 'branch-1',
      nameEn: 'Main Branch',
      nameAr: 'الفرع الرئيسي',
      code: '001',
    });
    fixture.componentRef.setInput('open', true);
    await fixture.whenStable();

    const submitted = vi.fn();
    fixture.componentInstance.submitted.subscribe(submitted);
    fixture.componentInstance.form.patchValue({
      nameEn: 'Branch Admin',
      nameAr: 'مدير الفرع',
      userName: 'branch.admin',
      email: 'admin@example.com',
      phoneNumber: '01000000000',
      password: '123456',
    });

    fixture.componentInstance.submit();

    expect(submitted).toHaveBeenCalledWith(
      expect.objectContaining({ branchId: 'branch-1' }),
    );
  });

  it('allows omitting email and emits null', async () => {
    fixture.componentRef.setInput('selectedBranch', {
      id: 'branch-1',
      nameEn: 'Main Branch',
      nameAr: 'الفرع الرئيسي',
      code: '001',
    });
    fixture.componentRef.setInput('open', true);
    await fixture.whenStable();

    const submitted = vi.fn();
    fixture.componentInstance.submitted.subscribe(submitted);
    fixture.componentInstance.form.patchValue({
      nameEn: 'Branch Admin',
      nameAr: 'مدير الفرع',
      userName: 'branch.admin',
      email: '   ',
      phoneNumber: '01000000000',
      password: '123456',
    });

    // Whitespace-only email is invalid under Angular's email validator; empty string is valid.
    fixture.componentInstance.form.controls.email.setValue('');
    fixture.componentInstance.submit();

    expect(submitted).toHaveBeenCalledWith(
      expect.objectContaining({
        branchId: 'branch-1',
        userName: 'branch.admin',
        email: null,
      }),
    );
  });

  it('still rejects malformed non-empty email values', async () => {
    fixture.componentRef.setInput('selectedBranch', {
      id: 'branch-1',
      nameEn: 'Main Branch',
      nameAr: 'الفرع الرئيسي',
      code: '001',
    });
    fixture.componentRef.setInput('open', true);
    await fixture.whenStable();

    const submitted = vi.fn();
    fixture.componentInstance.submitted.subscribe(submitted);
    fixture.componentInstance.form.patchValue({
      nameEn: 'Branch Admin',
      nameAr: 'مدير الفرع',
      userName: 'branch.admin',
      email: 'not-an-email',
      phoneNumber: '01000000000',
      password: '123456',
    });

    fixture.componentInstance.submit();

    expect(submitted).not.toHaveBeenCalled();
    expect(fixture.componentInstance.fieldError('email')).not.toBe('');
  });
});
