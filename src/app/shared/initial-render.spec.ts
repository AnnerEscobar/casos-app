import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterOutlet } from '@angular/router';
import { BreakpointObserver } from '@angular/cdk/layout';
import { of } from 'rxjs';
import { appConfig } from '../app.config';
import { AuthService } from '../auth/auth-service/auth.service';
import { CaratulaService } from '../caratulas/caratula.service';
import { SharedService } from './shared.service';

@Component({ selector: 'app-initial-render-test', imports: [RouterOutlet], template: '<router-outlet />' })
class InitialRenderHost {}

describe('Primera carga de Alba-Keneth y sidenav', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InitialRenderHost],
      providers: [
        ...appConfig.providers,
        { provide: AuthService, useValue: { checkSession: () => of({}), logout: () => {} } },
        { provide: CaratulaService, useValue: { pendientesCount$: of(0), refreshPendientesCount: () => {} } },
        { provide: SharedService, useValue: { getUserData: () => of({ email: 'prueba', role: 'investigador' }) } },
        { provide: BreakpointObserver, useValue: { observe: () => of({ matches: false }) } }
      ]
    }).compileComponents();
  });

  for (const dark of [false, true]) {
    it(`renderiza campos y menú antes de cualquier clic en modo ${dark ? 'oscuro' : 'claro'}`, async () => {
      document.documentElement.classList.toggle('dark-theme', dark);
      const fixture = TestBed.createComponent(InitialRenderHost);
      try {
        fixture.autoDetectChanges();
        await TestBed.inject(Router).navigateByUrl('/casos/add-case-alerta');
        await fixture.whenStable();
        const host: HTMLElement = fixture.nativeElement;
        const field = host.querySelector<HTMLElement>('.mat-mdc-form-field');
        const wrapper = host.querySelector<HTMLElement>('.mat-mdc-text-field-wrapper');
        const input = host.querySelector<HTMLInputElement>('input[formControlName="numeroDeic"]');
        expect(field).not.toBeNull();
        expect(['flex', 'inline-flex']).toContain(getComputedStyle(field!).display);
        expect(['flex', 'inline-flex']).toContain(getComputedStyle(wrapper!).display);
        expect(getComputedStyle(input!).backgroundColor).toBe('rgba(0, 0, 0, 0)');
        expect(host.querySelector('mat-label')?.textContent).toContain('Número de caso');
        expect(host.querySelector('.submenu-link mat-icon')).toBeNull();
        const titles = host.querySelectorAll<HTMLElement>('.mat-expansion-panel-header-title > span, .nav-link > span, .submenu-text');
        expect(titles.length).toBeGreaterThan(6);
        for (const title of Array.from(titles)) {
          const style = getComputedStyle(title);
          expect(style.fontSize).withContext(title.textContent || '').toBe('14px');
          expect(style.fontWeight).withContext(title.textContent || '').toBe('500');
        }
      } finally {
        fixture.destroy();
        document.documentElement.classList.remove('dark-theme');
      }
    });
  }
});
