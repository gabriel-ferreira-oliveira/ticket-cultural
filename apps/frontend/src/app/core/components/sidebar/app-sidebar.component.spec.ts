import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect, beforeEach } from 'vitest';
import { AuthService } from '../../auth/auth.service';
import { AppSidebarComponent } from './app-sidebar.component';
import {
  SIDEBAR_MENU_ITEMS,
  SidebarMenuItem,
} from './sidebar-menu.config';

@Component({ standalone: true, template: '<p>Dummy</p>' })
class DummyRouteComponent {}

describe('AppSidebarComponent', () => {
  let fixture: ComponentFixture<AppSidebarComponent>;
  let grantedRoles: Set<string>;

  const mockAuthService = {
    isAuth: signal(true),
    currentUser: signal({ id: 'u-1', nome: 'Tester', email: 't@ueg.br' }),
    hasRole: (role: string) => grantedRoles.has(role),
  };

  const sampleMenu: SidebarMenuItem[] = [
    {
      id: 'dashboard',
      label: 'Início',
      icon: 'home',
      route: '/dashboard',
      exact: true,
    },
    {
      id: 'catalogo',
      label: 'Relatórios',
      icon: 'layers',
      children: [
        {
          id: 'relatorios',
          label: 'Relatórios',
          icon: 'folder',
          route: '/reports',
          roles: ['reports:read'],
        },
      ],
    },
    {
      id: 'admin-group',
      label: 'Administração',
      icon: 'settings',
      children: [
        {
          id: 'users',
          label: 'Usuários',
          icon: 'users',
          route: '/admin',
          roles: ['users:read'],
        },
      ],
    },
  ];

  beforeEach(async () => {
    grantedRoles = new Set(['reports:read']);

    await TestBed.configureTestingModule({
      imports: [AppSidebarComponent],
      providers: [
        provideRouter([
          { path: 'dashboard', component: DummyRouteComponent },
          { path: 'reports', component: DummyRouteComponent },
          { path: 'admin', component: DummyRouteComponent },
        ]),
        { provide: AuthService, useValue: mockAuthService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AppSidebarComponent);
  });

  it('should filter menu items by roles and hide parent groups with no permitted children', () => {
    fixture.componentRef.setInput('menuItems', sampleMenu);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Início');
    expect(host.textContent).toContain('Relatórios');
    // Administração has only 'users:read' which is NOT in grantedRoles
    expect(host.textContent).not.toContain('Administração');
  });

  it('should expose only the event-day entry to a user with the operational role', () => {
    grantedRoles = new Set(['eventos:ver-ativo']);
    fixture.componentRef.setInput('menuItems', SIDEBAR_MENU_ITEMS);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Operação');
    expect(host.textContent).toContain('Evento do Dia');
    expect(host.textContent).not.toContain('Eventos');
    expect(host.textContent).not.toContain('Estrutura do Teatro');
  });

  it('should expose Operação before Análise and Conta e acesso and hide duplicate Evento do Dia for emitters', () => {
    grantedRoles = new Set([
      'ingressos:emitir',
      'eventos:ver-ativo',
      'eventos:read',
      'ingressos:read',
      'assentos:create',
      'dashboard:read',
      'users:read',
    ]);
    fixture.componentRef.setInput('menuItems', SIDEBAR_MENU_ITEMS);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const text = host.textContent ?? '';
    expect(text).toContain('Bilheteria');
    expect(text).not.toContain('Evento do Dia');
    expect(text).toContain('Eventos');
    expect(text).toContain('Ingressos');
    expect(text).toContain('Estrutura do Teatro');

    const opIdx = text.indexOf('Operação');
    const teatroIdx = text.indexOf('Teatro');
    const analiseIdx = text.indexOf('Análise');
    const contaIdx = text.indexOf('Conta e acesso');
    expect(opIdx).toBeGreaterThanOrEqual(0);
    expect(opIdx).toBeLessThan(teatroIdx);
    expect(teatroIdx).toBeLessThan(analiseIdx);
    expect(analiseIdx).toBeLessThan(contaIdx);

    const sections = Array.from(host.querySelectorAll('.sidebar-section')).map(
      (el) => el.textContent?.trim(),
    );
    expect(sections).toEqual(['Operação', 'Teatro', 'Análise', 'Conta e acesso']);
  });

  it('should expose dashboard sub-routes inside the unified sidebar menu', () => {
    grantedRoles = new Set(['dashboard:read']);
    fixture.componentRef.setInput('menuItems', SIDEBAR_MENU_ITEMS);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    host
      .querySelector<HTMLButtonElement>('[data-testid="sidebar-group-dashboard"]')
      ?.click();
    fixture.detectChanges();
    expect(host.textContent).toContain('Visão geral');
    expect(host.textContent).toContain('Filtrar e comparar');
    expect(host.textContent).toContain('Gerar relatório');
  });

  it('should expand and collapse nested parent group when clicked in expanded mode', () => {
    fixture.componentRef.setInput('menuItems', sampleMenu);
    fixture.componentRef.setInput('collapsed', false);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const catBtn = host.querySelector(
      '[data-testid="sidebar-group-catalogo"]',
    ) as HTMLButtonElement;
    expect(catBtn).toBeTruthy();

    // Expand group
    catBtn.click();
    fixture.detectChanges();
    expect(host.textContent).toContain('Relatórios');

    // Collapse group
    catBtn.click();
    fixture.detectChanges();
    expect(host.textContent).not.toContain('Filmes');
  });

  it('should show only icons when collapsed and display tooltip/flyout on hover', () => {
    fixture.componentRef.setInput('menuItems', sampleMenu);
    fixture.componentRef.setInput('collapsed', true);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const aside = host.querySelector('aside');
    expect(aside?.className).toContain('md:w-16');

    // Inline labels are hidden when collapsed
    expect(
      host.querySelector('[data-testid="sidebar-label-dashboard"]'),
    ).toBeNull();

    // Hovering a leaf item shows tooltip with its label
    const dashContainer = host.querySelector(
      '[data-testid="sidebar-item-dashboard"]',
    ) as HTMLElement;
    dashContainer.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();

    const tooltip = host.querySelector(
      '[data-testid="sidebar-tooltip-dashboard"]',
    );
    expect(tooltip?.textContent).toContain('Início');

    // Hovering a parent item shows floating flyout with parent label and child links
    const catContainer = host.querySelector(
      '[data-testid="sidebar-item-catalogo"]',
    ) as HTMLElement;
    catContainer.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();

    const flyout = host.querySelector('[data-testid="sidebar-flyout-catalogo"]');
    expect(flyout?.textContent).toContain('Relatórios');
    expect(flyout?.className).toContain('pl-2');
    expect(flyout?.className).not.toContain('ml-2');
  });

  it('should keep collapsed flyout open briefly during diagonal mouse movement and cancel close when entering flyout', async () => {
    fixture.componentRef.setInput('menuItems', sampleMenu);
    fixture.componentRef.setInput('collapsed', true);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const catContainer = host.querySelector(
      '[data-testid="sidebar-item-catalogo"]',
    ) as HTMLElement;

    catContainer.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(host.querySelector('[data-testid="sidebar-flyout-catalogo"]')).not.toBeNull();

    // Mouse leaves briefly (e.g. diagonal move) then enters flyout before 150ms
    catContainer.dispatchEvent(new MouseEvent('mouseleave'));
    const flyout = host.querySelector(
      '[data-testid="sidebar-flyout-catalogo"]',
    ) as HTMLElement;
    expect(flyout).not.toBeNull();

    flyout.dispatchEvent(new MouseEvent('mouseenter'));
    await new Promise((resolve) => setTimeout(resolve, 180));
    fixture.detectChanges();

    // Still open because mouse entered flyout
    expect(host.querySelector('[data-testid="sidebar-flyout-catalogo"]')).not.toBeNull();

    // Leaving flyout closes after delay
    flyout.dispatchEvent(new MouseEvent('mouseleave'));
    await new Promise((resolve) => setTimeout(resolve, 180));
    fixture.detectChanges();
    expect(host.querySelector('[data-testid="sidebar-flyout-catalogo"]')).toBeNull();
  });

  it('should emit itemSelected and closeMobile when a leaf menu link is clicked', () => {
    fixture.componentRef.setInput('menuItems', sampleMenu);
    fixture.componentRef.setInput('collapsed', false);
    fixture.detectChanges();

    let selectedCount = 0;
    let closeMobileCount = 0;
    fixture.componentInstance.itemSelected.subscribe(() => {
      selectedCount += 1;
    });
    fixture.componentInstance.closeMobile.subscribe(() => {
      closeMobileCount += 1;
    });

    const host = fixture.nativeElement as HTMLElement;
    const leafLink = host.querySelector('a') as HTMLAnchorElement;
    leafLink.click();

    expect(selectedCount).toBe(1);
    expect(closeMobileCount).toBe(1);
  });
});
