import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { OperatorsService } from './operators.service';

describe('OperatorsService', () => {
  let service: OperatorsService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), OperatorsService],
    });

    service = TestBed.inject(OperatorsService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  it('uses the requested inactive state when deactivate returns no body', () => {
    let result: { operatorId: string; isActive: boolean } | undefined;

    service.deactivate('operator-1').subscribe((stateChange) => {
      result = stateChange;
    });

    const request = httpTesting.expectOne((candidate) =>
      candidate.url.endsWith('/api/operators/operator-1/deactivate'),
    );
    expect(request.request.method).toBe('PUT');
    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(result).toMatchObject({ operatorId: 'operator-1', isActive: false });
  });

  it('uses the requested active state when restore returns no body', () => {
    let result: { operatorId: string; isActive: boolean } | undefined;

    service.restore('operator-1').subscribe((stateChange) => {
      result = stateChange;
    });

    const request = httpTesting.expectOne((candidate) =>
      candidate.url.endsWith('/api/operators/operator-1/restore'),
    );
    expect(request.request.method).toBe('PUT');
    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(result).toMatchObject({ operatorId: 'operator-1', isActive: true });
  });

  it('handles email: null in list and update responses', () => {
    let listEmail: string | null | undefined;
    service
      .list({ pageNumber: 1, pageSize: 10, searchText: '', departmentId: '' })
      .subscribe((page) => {
        listEmail = page.data[0]?.email;
      });

    httpTesting
      .expectOne((candidate) => candidate.url.endsWith('/api/operators'))
      .flush({
        currentPage: 1,
        pageSize: 10,
        totalItems: 1,
        data: [
          {
            operatorId: 'op-1',
            applicationUserId: 'app-1',
            departmentId: 'dept-1',
            nameEn: 'Operator One',
            userName: 'op1',
            email: null,
          },
        ],
      });

    expect(listEmail).toBeNull();

    let updatedEmail: string | null | undefined;
    service
      .update('op-1', {
        nameEn: 'Operator One',
        nameAr: '',
        email: null,
        phoneNumber: '',
      })
      .subscribe((updated) => {
        updatedEmail = updated.email;
      });

    const updateRequest = httpTesting.expectOne((candidate) =>
      candidate.url.endsWith('/api/operators/op-1'),
    );
    expect(updateRequest.request.body).toMatchObject({ email: null });
    updateRequest.flush({
      operatorId: 'op-1',
      applicationUserId: 'app-1',
      departmentId: 'dept-1',
      nameEn: 'Operator One',
      email: null,
    });

    expect(updatedEmail).toBeNull();
  });
});
