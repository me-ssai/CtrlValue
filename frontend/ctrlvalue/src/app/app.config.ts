import { APP_INITIALIZER, ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { of } from 'rxjs';
import { routes } from './app.routes';
import { Client, API_BASE_URL } from './services/api.generated';
import { environment } from '../environments/environment';
import { jwtInterceptor } from './interceptors/jwt.interceptor';
import { demoInterceptor } from './interceptors/demo.interceptor';
import { DemoStateService } from './services/demo-state.service';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { provideNativeDateAdapter } from '@angular/material/core';

export const appConfig: ApplicationConfig = {
    providers: [
        provideZoneChangeDetection({ eventCoalescing: true }),
        provideRouter(routes),
        provideHttpClient(withInterceptors([jwtInterceptor, demoInterceptor])),
        provideAnimationsAsync(),
        provideNativeDateAdapter(),
        provideCharts(withDefaultRegisterables()),
        Client,
        { provide: API_BASE_URL, useValue: environment.apiUrl.replace('/api', '') },
        // Load demo baseline data before first render (no-op in non-demo builds).
        // loadBaseline() times out, so a slow or crashed API can't leave the page blank.
        {
            provide: APP_INITIALIZER,
            useFactory: (demoState: DemoStateService) => () =>
                environment.demo ? demoState.loadBaseline() : of(null),
            deps: [DemoStateService],
            multi: true,
        },
    ]
};
