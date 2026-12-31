import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { DemoBannerComponent } from './demo-banner.component';
import { DemoStateService } from '../../services/demo-state.service';

describe('DemoBannerComponent', () => {
    function render(isUnavailable: boolean): HTMLElement {
        const demoStateSpy = jasmine.createSpyObj('DemoStateService', ['reset'], { isUnavailable });

        TestBed.configureTestingModule({
            imports: [DemoBannerComponent],
            providers: [
                provideNoopAnimations(),
                { provide: DemoStateService, useValue: demoStateSpy }
            ]
        });

        const fixture = TestBed.createComponent(DemoBannerComponent);
        fixture.detectChanges();
        return fixture.nativeElement as HTMLElement;
    }

    it('should tell visitors when demo data could not be loaded', () => {
        const el = render(true);

        expect(el.querySelector('.demo-unavailable')?.textContent)
            .toContain('Demo data is temporarily unavailable');
    });

    it('should not show the unavailable notice when demo data loaded', () => {
        const el = render(false);

        expect(el.querySelector('.demo-unavailable')).toBeNull();
    });
});
