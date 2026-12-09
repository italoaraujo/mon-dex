import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { AuthenticatedUserDto } from '@mon-dex/shared';
import { enDictionary } from '../../../i18n/dictionaries/en';
import { ptBrDictionary } from '../../../i18n/dictionaries/pt-BR';
import { AuthClientError, type AuthClientPort } from '../../../lib/api/auth-client';
import { DEFAULT_TEAM_CONTEXT, TeamContext } from '../../team/team-context';
import { SignInForm, SignUpForm } from './auth-form';

const mockPush = jest.fn();
const mockRefresh = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}));

describe('AuthForm (Sign-In & Sign-Up)', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockRefresh.mockReset();
  });

  it('validates email, minimum 8-char password, and name client-side without calling server', async () => {
    const authApi: AuthClientPort = {
      signInWithEmail: jest.fn(),
      signUpWithEmail: jest.fn(),
    };

    render(<SignUpForm dictionary={ptBrDictionary} authApi={authApi} />);

    fireEvent.change(screen.getByLabelText('Nome do treinador'), {
      target: { value: 'A' },
    });
    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'invalid-email' },
    });
    fireEvent.change(screen.getByLabelText('Senha'), {
      target: { value: 'short' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Cadastrar' }));
    });

    const alerts = screen.getAllByRole('alert');
    expect(alerts).toHaveLength(3);
    expect(
      screen.getByText('Informe o nome do treinador (mínimo de 2 caracteres).'),
    ).toBeTruthy();
    expect(
      screen.getByText('Informe um endereço de e-mail válido.'),
    ).toBeTruthy();
    expect(
      screen.getByText('A senha deve ter pelo menos 8 caracteres.'),
    ).toBeTruthy();
    expect(authApi.signUpWithEmail).not.toHaveBeenCalled();
  });

  it('displays sanitized server auth error without exposing internal exception details', async () => {
    const authApi: AuthClientPort = {
      signInWithEmail: jest
        .fn()
        .mockRejectedValueOnce(new AuthClientError('AUTH_INVALID_CREDENTIALS'))
        .mockRejectedValueOnce(new Error('PostgreSQL TCP stack details leak')),
      signUpWithEmail: jest.fn(),
    };

    render(<SignInForm dictionary={enDictionary} authApi={authApi} />);

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'ash@pallet.town' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'PikachuPassword123!' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    });
    expect(screen.getByRole('alert').textContent).toBe(
      'Invalid email or password.',
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    });
    expect(screen.getByRole('alert').textContent).toBe(
      'Unable to complete authentication right now. Please try again.',
    );
    expect(screen.getByRole('alert').textContent).not.toContain('PostgreSQL');
  });

  it('triggers guest team merge via notifyAuthenticated and redirects to /team on valid sign-up and sign-in', async () => {
    const authenticatedUser: AuthenticatedUserDto = {
      id: 'user-1',
      email: 'ash@pallet.town',
      name: 'Ash Ketchum',
    };
    const notifyAuthenticated = jest.fn().mockResolvedValue({
      mergedCount: 2,
      skippedDuplicateCount: 0,
      skippedOverflowCount: 0,
    });
    const authApi: AuthClientPort = {
      signInWithEmail: jest.fn().mockResolvedValue(authenticatedUser),
      signUpWithEmail: jest.fn().mockResolvedValue(authenticatedUser),
    };

    render(
      <TeamContext.Provider
        value={{
          ...DEFAULT_TEAM_CONTEXT,
          slotCount: 2,
          notifyAuthenticated,
        }}
      >
        <SignUpForm dictionary={ptBrDictionary} authApi={authApi} />
      </TeamContext.Provider>,
    );

    expect(
      screen.getByText(
        'Seu time local salvo no navegador será mesclado automaticamente após entrar.',
      ),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Nome do treinador'), {
      target: { value: 'Ash Ketchum' },
    });
    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'Ash@Pallet.Town' },
    });
    fireEvent.change(screen.getByLabelText('Senha'), {
      target: { value: 'PikachuPassword123!' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Cadastrar' }));
    });

    await waitFor(() => {
      expect(authApi.signUpWithEmail).toHaveBeenCalledWith({
        name: 'Ash Ketchum',
        email: 'ash@pallet.town',
        password: 'PikachuPassword123!',
      });
      expect(notifyAuthenticated).toHaveBeenCalledWith(authenticatedUser);
      expect(mockPush).toHaveBeenCalledWith('/team');
      expect(mockRefresh).toHaveBeenCalledTimes(1);
    });
  });

  it('renders cybernetic login UI with eye toggle and coming soon modal for social/reset controls', async () => {
    let resolvePending!: (user: AuthenticatedUserDto) => void;
    const pendingAuthApi: AuthClientPort = {
      signInWithEmail: jest.fn(
        () =>
          new Promise<AuthenticatedUserDto>((resolve) => {
            resolvePending = resolve;
          }),
      ),
      signUpWithEmail: jest.fn(),
    };

    const { unmount } = render(
      <SignInForm dictionary={ptBrDictionary} authApi={pendingAuthApi} />,
    );

    expect(
      screen.getByRole('link', { name: 'Voltar para a Pokédex' }).getAttribute('href'),
    ).toBe('/');
    expect(
      screen.getByRole('link', { name: 'MONDEX' }).getAttribute('href'),
    ).toBe('/');
    expect(screen.getByText('BEM-VINDO, TREINADOR')).toBeTruthy();
    expect(
      screen.getByText(
        'Entre com sua conta para sincronizar seus dados entre dispositivos',
      ),
    ).toBeTruthy();
    expect(screen.getByText('Entrar na sua Conta')).toBeTruthy();
    expect(screen.getByLabelText('Lembrar de mim')).toBeTruthy();
    expect(
      screen.getByText(
        'Pokémon e marcas relacionadas são propriedade da Nintendo / The Pokémon Company.',
      ),
    ).toBeTruthy();

    const passwordInput = screen.getByLabelText('Senha') as HTMLInputElement;
    expect(passwordInput.type).toBe('password');
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(passwordInput.type).toBe('text');
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar senha' }));
    expect(passwordInput.type).toBe('password');

    for (const label of [
      'Trainer Club',
      'Google',
      'Apple',
      'Esqueceu a senha?',
    ]) {
      fireEvent.click(screen.getByRole('button', { name: label }));
      expect(screen.getByRole('dialog')).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
      expect(screen.queryByRole('dialog')).toBeNull();
    }

    expect(
      screen.getByRole('link', { name: 'Cadastre-se' }).getAttribute('href'),
    ).toBe('/auth/sign-up');

    fireEvent.change(screen.getByLabelText('E-mail'), {
      target: { value: 'ash@pallet.town' },
    });
    fireEvent.change(passwordInput, {
      target: { value: 'PikachuPassword123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      const submittingBtn = screen.getByRole('button', {
        name: 'Autenticando...',
      });
      expect(submittingBtn.hasAttribute('disabled')).toBe(true);
    });

    await act(async () => {
      resolvePending({ id: 'u1', email: 'ash@pallet.town', name: 'Ash' });
    });

    unmount();

    render(<SignUpForm dictionary={ptBrDictionary} />);
    expect(
      screen.getByRole('link', { name: 'Voltar para a Pokédex' }).getAttribute('href'),
    ).toBe('/');
    expect(
      screen.getByRole('link', { name: 'Entrar' }).getAttribute('href'),
    ).toBe('/auth/sign-in');
  });
});
