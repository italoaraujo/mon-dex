import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MONDEX_LOCALE_COOKIE } from '@mon-dex/shared';
import { ptBrDictionary } from '../../i18n/dictionaries/pt-BR';
import { BottomNav } from './bottom-nav';
import { Navbar } from './navbar';

const mockRefresh = jest.fn();
const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    refresh: mockRefresh,
    push: mockPush,
  }),
  usePathname: () => '/',
}));

describe('Navbar & LanguageSwitcher', () => {
  beforeEach(() => {
    mockRefresh.mockReset();
    mockPush.mockReset();
    document.cookie = `${MONDEX_LOCALE_COOKIE}=pt-BR; Path=/`;
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    document.documentElement.style.colorScheme = '';
  });

  it('renders accessible navigation, guest links, and team slot badge count', () => {
    render(
      <Navbar locale="pt-BR" dictionary={ptBrDictionary} slotCount={4} />,
    );

    const nav = screen.getByRole('navigation', {
      name: 'Navegação principal',
    });
    expect(nav).toBeTruthy();
    expect(screen.getByTestId('team-slot-badge').textContent).toBe('4/6');
    expect(
      screen.getByRole('link', { name: 'Entrar' }).getAttribute('href'),
    ).toBe('/auth/sign-in');
    expect(
      screen.getByRole('link', { name: 'Criar conta' }).getAttribute('href'),
    ).toBe('/auth/sign-up');
  });

  it('switches language via MONDEX_LOCALE cookie and router.refresh without changing URL prefix', () => {
    render(<Navbar locale="pt-BR" dictionary={ptBrDictionary} />);

    const ptBtn = screen.getByRole('button', { name: 'PT-BR' });
    const enBtn = screen.getByRole('button', { name: 'EN' });
    expect(ptBtn.getAttribute('aria-pressed')).toBe('true');
    expect(enBtn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(enBtn);

    expect(document.cookie).toContain(`${MONDEX_LOCALE_COOKIE}=en`);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();
    expect(enBtn.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('My Team')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeTruthy();
  });

  it('displays authenticated trainer identity and triggers sign-out callback', async () => {
    const onSignOut = jest.fn().mockResolvedValue(undefined);
    render(
      <Navbar
        locale="pt-BR"
        dictionary={ptBrDictionary}
        user={{ id: 'u1', email: 'ash@pallet.town', name: 'Ash Ketchum' }}
        onSignOut={onSignOut}
      />,
    );

    expect(screen.getByText('Ash Ketchum')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Entrar' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
    await waitFor(() => {
      expect(onSignOut).toHaveBeenCalledTimes(1);
    });
  });

  it('toggles between light and dark themes and persists preference in localStorage', () => {
    render(<Navbar locale="pt-BR" dictionary={ptBrDictionary} />);

    const themeBtn = screen.getByTestId('theme-toggle');
    expect(themeBtn.getAttribute('aria-pressed')).toBe('true');
    expect(themeBtn.getAttribute('aria-label')).toBe('Ativar tema claro');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    fireEvent.click(themeBtn);

    expect(themeBtn.getAttribute('aria-pressed')).toBe('false');
    expect(themeBtn.getAttribute('aria-label')).toBe('Ativar tema escuro');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(window.localStorage.getItem('mondex.theme.v1')).toBe('light');

    fireEvent.click(themeBtn);

    expect(themeBtn.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('mondex.theme.v1')).toBe('dark');
  });

  it('renders BottomNav with 5 items and opens ComingSoonModal when Scanner is clicked', () => {
    render(<BottomNav dictionary={ptBrDictionary} />);

    expect(screen.getByRole('link', { name: 'Início' }).getAttribute('href')).toBe('/');
    expect(screen.getByRole('link', { name: 'MonDex' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Times' }).getAttribute('href')).toBe('/team');
    expect(screen.getByRole('link', { name: 'Perfil' }).getAttribute('href')).toBe('/auth/sign-in');

    fireEvent.click(screen.getByRole('button', { name: 'Scanner' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText(/Em breve/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
