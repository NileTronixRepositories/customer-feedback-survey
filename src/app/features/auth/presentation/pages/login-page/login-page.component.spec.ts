import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TokenStorageService } from '../../../../../core/services/token-storage.service';
import { AuthStore } from '../../state/auth.store';
import { LoginPageComponent } from './login-page.component';

describe('LoginPageComponent', () => {
  let fixture: ComponentFixture<LoginPageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginPageComponent);
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('submits trimmed userName and password to AuthStore.login', () => {
    const authStore = TestBed.inject(AuthStore);
    const loginSpy = vi.spyOn(authStore, 'login').mockImplementation(() => {});

    fixture.componentInstance.form.setValue({
      userName: '  branch.admin  ',
      password: 'Password123!',
    });

    fixture.componentInstance.submit();

    expect(loginSpy).toHaveBeenCalledWith({
      userName: 'branch.admin',
      password: 'Password123!',
    });
  });

  it('rejects blank or whitespace-only userName', () => {
    const authStore = TestBed.inject(AuthStore);
    const loginSpy = vi.spyOn(authStore, 'login').mockImplementation(() => {});

    fixture.componentInstance.form.setValue({
      userName: '   ',
      password: 'Password123!',
    });

    fixture.componentInstance.submit();

    expect(loginSpy).not.toHaveBeenCalled();
    expect(fixture.componentInstance.userNameError().length).toBeGreaterThan(0);
  });

  it('persists and restores sessions whose user email is null', () => {
    const storage = TestBed.inject(TokenStorageService);
    storage.clear();

    storage.setSession({
      token: 'header.' + btoa(JSON.stringify({ userType: 'SuperAdmin', name: 'Admin' })) + '.sig',
      userType: 'SuperAdmin',
      roles: ['System Administrator'],
      permissions: [],
      user: {
        id: 'user-1',
        name: 'Admin',
        email: null,
        role: 'SUPER_ADMIN',
      },
    });

    const restored = storage.getSession();
    expect(restored?.user.email).toBeNull();
    storage.clear();
  });
});
