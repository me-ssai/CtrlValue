import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { DemoStateService, DemoBootstrapDto, DEMO_BOOTSTRAP_TIMEOUT_MS } from './demo-state.service';
import { environment } from '../../environments/environment';

describe('DemoStateService.loadBaseline', () => {
    let service: DemoStateService;
    let httpMock: HttpTestingController;
    const url = `${environment.apiUrl}/demo/bootstrap`;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting(), DemoStateService]
        });
        service  = TestBed.inject(DemoStateService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => httpMock.verify());

    it('should store the baseline when the API responds', () => {
        const data = { accounts: [{ id: 'a1' }] } as unknown as DemoBootstrapDto;
        let result: DemoBootstrapDto | null | undefined;

        service.loadBaseline().subscribe(r => result = r);
        httpMock.expectOne(url).flush(data);

        expect(result).toEqual(data);
        expect(service.getMergedAccounts().length).toBe(1);
        expect(service.isUnavailable).toBeFalse();
    });

    it('should give up after the timeout so the app can render when the API hangs', fakeAsync(() => {
        let result: DemoBootstrapDto | null | undefined;
        let completed = false;

        service.loadBaseline().subscribe({ next: r => result = r, complete: () => completed = true });
        const req = httpMock.expectOne(url);

        tick(DEMO_BOOTSTRAP_TIMEOUT_MS);

        expect(completed).toBeTrue();
        expect(result).toBeNull();
        expect(req.cancelled).toBeTrue();
        expect(service.isUnavailable).toBeTrue();
    }));

    it('should mark demo data unavailable when the API returns an error', () => {
        let result: DemoBootstrapDto | null | undefined;

        service.loadBaseline().subscribe(r => result = r);
        httpMock.expectOne(url).flush('boom', { status: 500, statusText: 'Server Error' });

        expect(result).toBeNull();
        expect(service.isUnavailable).toBeTrue();
    });
});
