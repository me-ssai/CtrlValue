import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, tap, timeout } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import {
    AccountDto,
    TransactionDto,
    CategoryDto,
    BudgetDto,
    PositionDto,
    InstrumentDto,
    EntityDto
} from './api.generated';

/**
 * How long the demo waits for baseline data before rendering anyway.
 * Without a cap, a cold-starting or crashed API keeps APP_INITIALIZER pending
 * and visitors see a blank page.
 */
export const DEMO_BOOTSTRAP_TIMEOUT_MS = 8000;

export interface DemoBootstrapDto {
    entity: EntityDto;
    accounts: AccountDto[];
    recentTransactions: TransactionDto[];
    categories: CategoryDto[];
    budgets: BudgetDto[];
    positions: PositionDto[];
    instruments: InstrumentDto[];
}

@Injectable({ providedIn: 'root' })
export class DemoStateService {
    private http = inject(HttpClient);

    readonly isDemoMode = environment.demo;

    private _baseline: DemoBootstrapDto | null = null;
    private _baselineSubject = new BehaviorSubject<DemoBootstrapDto | null>(null);
    baseline$ = this._baselineSubject.asObservable();

    /** True when the demo API could not provide baseline data (down, erroring or too slow). */
    private _unavailable = false;
    get isUnavailable(): boolean { return this._unavailable; }

    // Session overlay maps — delta from seeded baseline
    private _accounts    = new Map<string, AccountDto>();
    private _transactions= new Map<string, TransactionDto>();
    private _categories  = new Map<string, CategoryDto>();
    private _budgets     = new Map<string, BudgetDto>();
    private _deletedIds  = new Set<string>();

    /**
     * Fetches the seeded demo baseline. Never errors: on failure or timeout it
     * emits null and flags the demo as unavailable so the UI can say so.
     */
    loadBaseline(timeoutMs = DEMO_BOOTSTRAP_TIMEOUT_MS): Observable<DemoBootstrapDto | null> {
        return this.http
            .get<DemoBootstrapDto>(`${environment.apiUrl}/demo/bootstrap`)
            .pipe(
                timeout(timeoutMs),
                tap(data => { this._unavailable = false; this.setBaseline(data); }),
                catchError(() => { this._unavailable = true; return of(null); })
            );
    }

    setBaseline(data: DemoBootstrapDto): void {
        this._baseline = data;
        this._baselineSubject.next(data);
    }

    // ── Merged read helpers ────────────────────────────────────────────────

    getMergedAccounts(): AccountDto[] {
        const base = this._baseline?.accounts ?? [];
        const merged = base
            .filter(a => !this._deletedIds.has(a.id!))
            .map(a => this._accounts.get(a.id!) ?? a);
        // Append session-created (new IDs not in baseline)
        this._accounts.forEach((a, id) => {
            if (!base.find(b => b.id === id)) merged.push(a);
        });
        return merged;
    }

    getMergedTransactions(): TransactionDto[] {
        const base = this._baseline?.recentTransactions ?? [];
        const merged = base
            .filter(t => !this._deletedIds.has(t.id!))
            .map(t => this._transactions.get(t.id!) ?? t);
        this._transactions.forEach((t, id) => {
            if (!base.find(b => b.id === id)) merged.push(t);
        });
        return merged.sort((a, b) =>
            new Date(b.txnTime!).getTime() - new Date(a.txnTime!).getTime());
    }

    getMergedCategories(): CategoryDto[] {
        const base = this._baseline?.categories ?? [];
        const merged = base
            .filter(c => !this._deletedIds.has(c.id!))
            .map(c => this._categories.get(c.id!) ?? c);
        this._categories.forEach((c, id) => {
            if (!base.find(b => b.id === id)) merged.push(c);
        });
        return merged;
    }

    getMergedBudgets(): BudgetDto[] {
        const base = this._baseline?.budgets ?? [];
        const merged = base
            .filter(b => !this._deletedIds.has(b.id!))
            .map(b => this._budgets.get(b.id!) ?? b);
        this._budgets.forEach((b, id) => {
            if (!base.find(bs => bs.id === id)) merged.push(b);
        });
        return merged;
    }

    getPositions(): PositionDto[] {
        return this._baseline?.positions ?? [];
    }

    getInstruments(): InstrumentDto[] {
        return this._baseline?.instruments ?? [];
    }

    // ── Write overlay handlers ─────────────────────────────────────────────

    handleFakeWrite(url: string, method: string, body: unknown): void {
        const b = body as Record<string, unknown> | null;
        if (!b) { return; }

        const id = (b['id'] as string) ?? '';
        method = method.toUpperCase();

        if (url.includes('/accounts')) {
            if (method === 'DELETE') { this._deletedIds.add(id); this._accounts.delete(id); }
            else this._accounts.set(id, b as unknown as AccountDto);
        } else if (url.includes('/transactions')) {
            if (method === 'DELETE') { this._deletedIds.add(id); this._transactions.delete(id); }
            else this._transactions.set(id, b as unknown as TransactionDto);
        } else if (url.includes('/categories')) {
            if (method === 'DELETE') { this._deletedIds.add(id); this._categories.delete(id); }
            else this._categories.set(id, b as unknown as CategoryDto);
        } else if (url.includes('/budgets')) {
            if (method === 'DELETE') { this._deletedIds.add(id); this._budgets.delete(id); }
            else this._budgets.set(id, b as unknown as BudgetDto);
        }
    }

    // ── Reset ─────────────────────────────────────────────────────────────

    reset(): Observable<DemoBootstrapDto | null> {
        this._accounts.clear();
        this._transactions.clear();
        this._categories.clear();
        this._budgets.clear();
        this._deletedIds.clear();

        return this.loadBaseline();
    }
}
