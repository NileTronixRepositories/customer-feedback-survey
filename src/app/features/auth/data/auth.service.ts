import { HttpClient, HttpContext, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, switchMap, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SKIP_AUTH } from '../../../core/interceptors/auth.interceptor';
import {
  AuthSession,
  User,
  UserType,
  USER_TYPE_ROLES,
  isUserType,
} from '../../../shared/models/role.model';
import {
  AuthLoginResult,
  BranchUserMyRolesResponse,
  BranchSelectionLoginResult,
  ChangePasswordRequest,
  ChangePasswordResponse,
  LoginBranchSelection,
  LoginBranchSelectionApiResponse,
  LoginCredentials,
  LoginResponse,
} from '../domain/auth.model';

const AUTH_ERROR_KEYS: Record<string, string> = {
  'Auth.Login.InvalidCredentials': 'auth.invalidCredentials',
  'Auth.Login.UserHasNoRoles': 'auth.userHasNoRoles',
  'Auth.Login.BranchAreaProfileNotFound': 'auth.branchAreaProfileNotFound',
  'Auth.Login.BranchAreaNoBranchesAssigned': 'auth.branchAreaNoBranchesAssigned',
  'Validation.SelectBranch_BranchId_Required': 'auth.selectBranchBranchIdRequired',
  'Auth.SelectBranch.Unauthenticated': 'auth.selectBranchTokenMissing',
  'Auth.SelectBranch.CurrentUserNotBranchArea': 'auth.selectBranchCurrentUserNotBranchArea',
  'Auth.SelectBranch.BranchAreaProfileNotFound': 'auth.branchAreaProfileNotFound',
  'Auth.SelectBranch.BranchAreaNoBranchesAssigned': 'auth.branchAreaNoBranchesAssigned',
  'Auth.SelectBranch.BranchNotFound': 'auth.selectBranchNotFound',
  'Auth.SelectBranch.SelectedBranchNotAllowed': 'auth.selectBranchNotAllowed',
  'Auth.TokenMissing': 'auth.tokenMissing',
  'ChangePassword.UserIdMismatch': 'auth.changePasswordUserIdMismatch',
  'ChangePassword.UserNotFound': 'auth.changePasswordUserNotFound',
  'ChangePassword.UserInactive': 'auth.changePasswordUserInactive',
  ChangePassword_NewPassword_Required: 'auth.changePasswordNewPasswordRequired',
  ChangePassword_ConfirmNewPassword_Required: 'auth.changePasswordConfirmPasswordRequired',
  ChangePassword_ConfirmNewPassword_NotMatched: 'auth.changePasswordConfirmPasswordNotMatched',
  ChangePassword_NewPassword_MinLength: 'auth.changePasswordNewPasswordMinLength',
  ChangePassword_NewPassword_MaxLength: 'auth.changePasswordNewPasswordMaxLength',
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly loginUrl = `${environment.apiBaseUrl}/api/auth/login`;
  private readonly selectBranchUrl = `${environment.apiBaseUrl}/api/auth/select-branch`;
  private readonly branchUserMyRolesUrl = `${environment.apiBaseUrl}/api/branch-users/my-roles`;
  private readonly usersUrl = `${environment.apiBaseUrl}/api/auth/users`;

  login(credentials: LoginCredentials): Observable<AuthLoginResult> {
    const userName = credentials.userName.trim();
    return this.http
      .post<LoginResponse>(
        this.loginUrl,
        {
          userName,
          password: credentials.password,
        },
        {
          context: new HttpContext().set(SKIP_AUTH, true),
        },
      )
      .pipe(
        switchMap((response) => {
          const branchSelection =
            response.requiresBranchSelection === true
              ? this.toBranchSelectionResult(response, userName)
              : null;

          if (this.requiresPasswordChange(response)) {
            return of({
              kind: 'password-change-required' as const,
              session: this.toSession(response, userName, null),
              branchSelection,
            });
          }

          if (branchSelection) {
            return of(branchSelection);
          }

          return this.resolveBranchUserRoles(response).pipe(
            map(({ response: loginResponse, branchUserRoles }) => ({
              kind: 'authenticated' as const,
              session: this.toSession(loginResponse, userName, branchUserRoles),
            })),
          );
        }),
        catchError((error: unknown) =>
          throwError(() => new Error(this.resolveAuthErrorKey(error, 'auth.invalidCredentials'))),
        ),
      );
  }

  changePassword(
    applicationUserId: string,
    token: string,
    request: ChangePasswordRequest,
  ): Observable<ChangePasswordResponse> {
    return this.http
      .put<ChangePasswordResponse>(
        `${this.usersUrl}/${encodeURIComponent(applicationUserId)}/change-password`,
        request,
        { headers: new HttpHeaders({ Authorization: `Bearer ${token}` }) },
      )
      .pipe(
        catchError((error: unknown) =>
          throwError(() => new Error(this.resolveAuthErrorKey(error, 'auth.changePasswordError'))),
        ),
      );
  }

  selectBranch(
    token: string,
    branch: LoginBranchSelection,
    userName: string,
  ): Observable<AuthSession> {
    return this.http
      .post<LoginResponse>(
        this.selectBranchUrl,
        { branchId: branch.id },
        { headers: new HttpHeaders({ Authorization: `Bearer ${token}` }) },
      )
      .pipe(
        map((response) =>
          this.toSession(
            response,
            userName,
            null,
            this.resolveSelectedBranch(response, branch),
          ),
        ),
        catchError((error: unknown) =>
          throwError(() => new Error(this.resolveAuthErrorKey(error, 'auth.selectBranchError'))),
        ),
      );
  }

  private resolveBranchUserRoles(
    response: LoginResponse,
  ): Observable<{ response: LoginResponse; branchUserRoles: BranchUserMyRolesResponse | null }> {
    const userType = this.resolveUserType(response);
    if (userType !== 'BranchUser') {
      return of({ response, branchUserRoles: null });
    }

    return this.http
      .get<BranchUserMyRolesResponse>(this.branchUserMyRolesUrl, {
        headers: new HttpHeaders({ Authorization: `Bearer ${response.token}` }),
      })
      .pipe(map((branchUserRoles) => ({ response, branchUserRoles })));
  }

  private toSession(
    response: LoginResponse,
    userName: string,
    branchUserRoles: BranchUserMyRolesResponse | null,
    selectedBranch: LoginBranchSelection | null = null,
  ): AuthSession {
    const userType = this.resolveUserType(response);
    const role = USER_TYPE_ROLES[userType];
    const tokenPayload = this.decodeJwtPayload(response.token);
    const user: User = {
      id: this.resolveApplicationUserId(response, tokenPayload, branchUserRoles, userName),
      name: this.readString(tokenPayload, 'name') ?? this.displayName(userName),
      email:
        response.email !== undefined
          ? response.email
          : (this.readString(tokenPayload, 'email') ??
            this.readString(
              tokenPayload,
              'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
            )),
      role,
      branchId:
        branchUserRoles?.branchId ??
        this.toNonEmptyString(response.activeBranchId) ??
        this.toNonEmptyString(response.branchId) ??
        this.readString(tokenPayload, 'branchId') ??
        this.readString(tokenPayload, 'BranchId') ??
        this.readString(tokenPayload, 'activeBranchId') ??
        this.readString(tokenPayload, 'ActiveBranchId') ??
        this.readString(tokenPayload, 'branch_id') ??
        this.toNonEmptyString(selectedBranch?.id) ??
        undefined,
      branchNameEn: this.resolveBranchNameEn(
        response,
        tokenPayload,
        branchUserRoles,
        selectedBranch,
      ),
      branchNameAr: this.resolveBranchNameAr(
        response,
        tokenPayload,
        branchUserRoles,
        selectedBranch,
      ),
      departmentId:
        this.readString(tokenPayload, 'departmentId') ??
        this.readString(tokenPayload, 'DepartmentId') ??
        this.readString(tokenPayload, 'department_id') ??
        undefined,
    };

    return {
      token: response.token,
      userType,
      roles: this.resolveApiRoles(response, branchUserRoles),
      permissions: this.resolvePermissions(response, tokenPayload),
      user,
      firstLoginFlag: this.resolveBoolean(
        response.firstLoginFlag,
        tokenPayload,
        'firstLoginFlag',
        'FirstLoginFlag',
      ),
      passwordExpiredFlag: this.resolveBoolean(
        response.passwordExpiredFlag,
        tokenPayload,
        'passwordExpiredFlag',
        'PasswordExpiredFlag',
      ),
      passwordChangedOnUtc: this.resolveOptionalString(
        response.passwordChangedOnUtc,
        tokenPayload,
        'passwordChangedOnUtc',
        'PasswordChangedOnUtc',
      ),
      passwordExpiresOnUtc: this.resolveOptionalString(
        response.passwordExpiresOnUtc,
        tokenPayload,
        'passwordExpiresOnUtc',
        'PasswordExpiresOnUtc',
      ),
    };
  }

  private resolveApplicationUserId(
    response: LoginResponse,
    tokenPayload: Record<string, unknown> | null,
    branchUserRoles: BranchUserMyRolesResponse | null,
    fallbackUserName: string,
  ): string {
    return (
      this.toNonEmptyString(response.applicationUserId) ??
      this.toNonEmptyString(branchUserRoles?.applicationUserId) ??
      this.readString(tokenPayload, 'applicationUserId') ??
      this.readString(tokenPayload, 'ApplicationUserId') ??
      this.readString(tokenPayload, 'application_user_id') ??
      this.readString(tokenPayload, 'userId') ??
      this.readString(tokenPayload, 'UserId') ??
      this.readString(tokenPayload, 'sub') ??
      fallbackUserName
    );
  }

  private requiresPasswordChange(response: LoginResponse): boolean {
    const tokenPayload = this.decodeJwtPayload(response.token);
    return (
      this.resolveBoolean(
        response.firstLoginFlag,
        tokenPayload,
        'firstLoginFlag',
        'FirstLoginFlag',
      ) ||
      this.resolveBoolean(
        response.passwordExpiredFlag,
        tokenPayload,
        'passwordExpiredFlag',
        'PasswordExpiredFlag',
      )
    );
  }

  private resolveBoolean(
    responseValue: unknown,
    tokenPayload: Record<string, unknown> | null,
    ...claimKeys: readonly string[]
  ): boolean {
    return this.toBoolean(responseValue) ?? this.readBoolean(tokenPayload, ...claimKeys) ?? false;
  }

  private resolveOptionalString(
    responseValue: string | null | undefined,
    tokenPayload: Record<string, unknown> | null,
    ...claimKeys: readonly string[]
  ): string | undefined {
    return (
      this.toNonEmptyString(responseValue) ??
      claimKeys
        .map((key) => this.readString(tokenPayload, key))
        .find((value): value is string => value !== null) ??
      undefined
    );
  }

  private resolveUserType(response: LoginResponse): UserType {
    if (response.userType === 7 || response.userType === '7') return 'FlagOfficer';
    if (isUserType(response.userType)) return response.userType;
    const payload = this.decodeJwtPayload(response.token);
    const tokenType = payload?.['userType'] ?? payload?.['UserType'];
    if (isUserType(tokenType)) return tokenType;
    if (
      String(tokenType) === '7' ||
      response.roles?.some((role) => this.normalizeRole(role) === 'flagofficer')
    )
      return 'FlagOfficer';

    if (response.requiresBranchSelection === true) {
      return 'BranchArea';
    }

    const roles = response.roles ?? [];
    const tokenPayload = this.decodeJwtPayload(response.token);
    const permissions = this.resolvePermissions(response, tokenPayload);

    if (roles.some((role) => this.normalizeRole(role) === 'systemadministrator')) {
      return 'SuperAdmin';
    }

    if (roles.some((role) => this.normalizeRole(role) === 'brancharea')) {
      return 'BranchArea';
    }

    if (permissions.some((permission) => permission.startsWith('BranchAdmins.'))) {
      return 'BranchAdmin';
    }

    if (roles.some((role) => this.normalizeRole(role).includes('operator'))) {
      return 'Operator';
    }

    return 'DepartmentAdmin';
  }

  private resolveApiRoles(
    response: LoginResponse,
    branchUserRoles: BranchUserMyRolesResponse | null,
  ): readonly string[] {
    const responseRoles = response.roles ?? [];
    const assignedRoles =
      branchUserRoles?.roles?.map((role) => role.name ?? '').filter((role) => role.length > 0) ??
      [];
    return [...new Set([...responseRoles, ...assignedRoles])];
  }

  private resolvePermissions(
    response: LoginResponse,
    tokenPayload: Record<string, unknown> | null,
  ): readonly string[] {
    const responsePermissions = response.permissions ?? [];
    const tokenPermissions = this.readStringArray(
      tokenPayload,
      'permissions',
      'permission',
      'Permissions',
      'Permission',
      'permissions[]',
      'http://schemas.microsoft.com/ws/2008/06/identity/claims/permission',
    );

    return [...new Set([...responsePermissions, ...tokenPermissions])];
  }

  private displayName(userName: string): string {
    return userName.trim() || userName;
  }

  private normalizeRole(role: string): string {
    return role.replace(/[\s_-]/g, '').toLowerCase();
  }

  private decodeJwtPayload(token: string): Record<string, unknown> | null {
    const payload = token.split('.')[1];
    if (!payload) {
      return null;
    }

    try {
      const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
      const decoded = globalThis.atob(padded);
      const parsed = JSON.parse(decoded) as unknown;
      return typeof parsed === 'object' && parsed !== null
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }

  private readString(payload: Record<string, unknown> | null, key: string): string | null {
    const value = payload?.[key];
    return typeof value === 'string' && value.length > 0 ? value : null;
  }

  private readBoolean(
    payload: Record<string, unknown> | null,
    ...keys: readonly string[]
  ): boolean | null {
    if (!payload) {
      return null;
    }

    for (const key of keys) {
      const value = this.toBoolean(payload[key]);
      if (value !== null) {
        return value;
      }
    }

    return null;
  }

  private toBoolean(value: unknown): boolean | null {
    if (typeof value === 'boolean') {
      return value;
    }

    if (typeof value !== 'string') {
      return null;
    }

    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') {
      return true;
    }
    if (normalized === 'false') {
      return false;
    }

    return null;
  }

  private readStringArray(
    payload: Record<string, unknown> | null,
    ...keys: readonly string[]
  ): readonly string[] {
    if (!payload) {
      return [];
    }

    const values = keys.flatMap((key) => {
      const value = payload[key];
      if (typeof value === 'string') {
        return [value];
      }
      if (Array.isArray(value)) {
        return value.filter((item): item is string => typeof item === 'string');
      }
      return [];
    });

    return [...new Set(values)];
  }

  private resolveBranchNameEn(
    response: LoginResponse,
    tokenPayload: Record<string, unknown> | null,
    branchUserRoles: BranchUserMyRolesResponse | null,
    selectedBranch: LoginBranchSelection | null,
  ): string | undefined {
    return (
      this.toNonEmptyString(branchUserRoles?.branchNameEn) ??
      this.toNonEmptyString(response.branchNameEn) ??
      this.toNonEmptyString(response.branchName) ??
      this.toNonEmptyString(selectedBranch?.nameEn) ??
      this.readString(tokenPayload, 'branchNameEn') ??
      this.readString(tokenPayload, 'BranchNameEn') ??
      this.readString(tokenPayload, 'branch_name_en') ??
      this.readString(tokenPayload, 'branchName') ??
      this.readString(tokenPayload, 'BranchName') ??
      this.readString(tokenPayload, 'branch_name') ??
      undefined
    );
  }

  private resolveBranchNameAr(
    response: LoginResponse,
    tokenPayload: Record<string, unknown> | null,
    branchUserRoles: BranchUserMyRolesResponse | null,
    selectedBranch: LoginBranchSelection | null,
  ): string | undefined {
    return (
      this.toNonEmptyString(branchUserRoles?.branchNameAr) ??
      this.toNonEmptyString(response.branchNameAr) ??
      this.toNonEmptyString(selectedBranch?.nameAr) ??
      this.readString(tokenPayload, 'branchNameAr') ??
      this.readString(tokenPayload, 'BranchNameAr') ??
      this.readString(tokenPayload, 'branch_name_ar') ??
      undefined
    );
  }

  private toNonEmptyString(value: unknown): string | null {
    return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
  }

  private toBranchSelectionResult(
    response: LoginResponse,
    userName: string,
  ): BranchSelectionLoginResult {
    return {
      kind: 'branch-selection-required',
      token: response.token,
      userType: 'BranchArea',
      userName,
      branches: (response.branches ?? [])
        .map((branch) => this.toLoginBranchSelection(branch))
        .filter((branch) => branch.id.length > 0),
    };
  }

  private toLoginBranchSelection(response: LoginBranchSelectionApiResponse): LoginBranchSelection {
    return {
      id: this.readRecordId(response.id ?? response.branchId),
      nameEn:
        this.toNonEmptyString(response.nameEn) ??
        this.toNonEmptyString(response.branchNameEn) ??
        '',
      nameAr:
        this.toNonEmptyString(response.nameAr) ?? this.toNonEmptyString(response.branchNameAr),
      code:
        this.toNonEmptyString(response.code) ?? this.toNonEmptyString(response.branchCode) ?? '',
    };
  }

  private resolveSelectedBranch(
    response: LoginResponse,
    fallbackBranch: LoginBranchSelection,
  ): LoginBranchSelection {
    if (!response.selectedBranch) {
      return fallbackBranch;
    }

    const selectedBranch = this.toLoginBranchSelection(response.selectedBranch);
    return selectedBranch.id.length > 0 ? selectedBranch : fallbackBranch;
  }

  private readRecordId(value: string | number | null | undefined): string {
    return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
  }

  private resolveAuthErrorKey(error: unknown, fallbackKey: string): string {
    if (!(error instanceof HttpErrorResponse)) {
      return fallbackKey;
    }

    if (error.status === 0) {
      return 'toast.networkErrorDescription';
    }

    if (error.status >= 500) {
      return 'toast.requestFailedDescription';
    }

    const code = this.firstApiErrorCode(error.error);
    if (code && AUTH_ERROR_KEYS[code]) {
      return AUTH_ERROR_KEYS[code];
    }

    const apiMessage = this.extractApiMessage(error.error);
    if (apiMessage) {
      return apiMessage;
    }

    if (error.status === 403) {
      return 'toast.forbiddenDescription';
    }

    if (error.status === 404) {
      return 'toast.notFoundDescription';
    }

    if (error.status === 400 || error.status === 422) {
      return fallbackKey === 'auth.invalidCredentials'
        ? 'toast.validationErrorDescription'
        : fallbackKey;
    }

    return fallbackKey;
  }

  private extractApiMessage(errorBody: unknown): string | null {
    if (typeof errorBody === 'string') {
      const trimmed = errorBody.trim();
      return trimmed.length > 0 && !this.isHtmlOrJson(trimmed) ? trimmed : null;
    }

    if (!this.isRecord(errorBody)) {
      return null;
    }

    const message = this.toNonEmptyString(errorBody['message']);
    if (message && !this.isGenericStatusText(message)) {
      return message;
    }

    const detail = this.toNonEmptyString(errorBody['detail']);
    if (detail && !this.isGenericStatusText(detail)) {
      return detail;
    }

    const errors = errorBody['errors'];
    if (Array.isArray(errors)) {
      const firstString = errors.find(
        (e): e is string => typeof e === 'string' && e.trim().length > 0 && !AUTH_ERROR_KEYS[e],
      );
      if (firstString) {
        return firstString.trim();
      }

      const firstObj = errors.find(
        (e): e is Record<string, unknown> =>
          this.isRecord(e) && typeof e['message'] === 'string' && e['message'].trim().length > 0,
      );
      if (firstObj && typeof firstObj['message'] === 'string') {
        return firstObj['message'].trim();
      }
    }

    if (this.isRecord(errors)) {
      const firstVal = Object.values(errors)
        .flatMap((v) => (Array.isArray(v) ? v : [v]))
        .find(
          (v): v is string => typeof v === 'string' && v.trim().length > 0 && !AUTH_ERROR_KEYS[v],
        );
      if (firstVal) {
        return firstVal.trim();
      }
    }

    return null;
  }

  private isGenericStatusText(text: string): boolean {
    const lower = text.trim().toLowerCase();
    return (
      lower === 'bad request' ||
      lower === 'unauthorized' ||
      lower === 'forbidden' ||
      lower === 'internal server error'
    );
  }

  private isHtmlOrJson(text: string): boolean {
    return text.startsWith('<') || text.startsWith('{') || text.startsWith('[');
  }

  private firstApiErrorCode(errorBody: unknown): string | null {
    if (!this.isRecord(errorBody)) {
      return null;
    }

    const directCode = errorBody['code'];
    if (typeof directCode === 'string') {
      return directCode;
    }

    const errors = errorBody['errors'];
    if (Array.isArray(errors)) {
      const firstError = errors.find(
        (error): error is Record<string, unknown> =>
          this.isRecord(error) && typeof error['code'] === 'string',
      );

      if (typeof firstError?.['code'] === 'string') {
        return firstError['code'];
      }

      const firstStringError = errors.find((error): error is string => typeof error === 'string');
      return firstStringError ?? null;
    }

    if (this.isRecord(errors)) {
      const firstNestedError = Object.values(errors)
        .flatMap((value) => (Array.isArray(value) ? value : [value]))
        .find((value): value is string => typeof value === 'string');

      return firstNestedError ?? null;
    }

    return null;
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }
}
