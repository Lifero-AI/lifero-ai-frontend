import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../services/apiError';
import * as auth from '../services/auth';
import * as wallet from '../services/wallet';
import { useContextStore } from '../stores/contextStore';
import { acmeContext, personalContext, personalWallet, romain, strongPassword } from '../test/fixtures';
import { renderApp } from '../test/render';

vi.mock('../services/auth');
vi.mock('../services/wallet');

beforeEach(() => {
  useContextStore.setState({ activeContext: null });
  vi.mocked(auth.fetchMe).mockResolvedValue(null);
  vi.mocked(auth.fetchContexts).mockResolvedValue([personalContext]);
  vi.mocked(wallet.fetchWallet).mockResolvedValue(personalWallet);
  vi.mocked(wallet.fetchTransactions).mockResolvedValue({ transactions: [], nextCursor: null });
});

async function fillLogin(email = 'romain@example.com', password = 'whatever') {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Adresse e-mail'), email);
  await user.type(screen.getByLabelText('Mot de passe'), password);
  await user.click(screen.getByRole('button', { name: 'Se connecter' }));
}

describe('login', () => {
  it('shows validation messages without calling the API', async () => {
    renderApp('/login');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Se connecter' }));

    expect(await screen.findByText("L'adresse e-mail est obligatoire.")).toBeInTheDocument();
    expect(screen.getByText('Le mot de passe est obligatoire.')).toBeInTheDocument();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('signs in and lands on the dashboard', async () => {
    vi.mocked(auth.login).mockResolvedValue(romain);
    renderApp('/login');

    await fillLogin();

    expect(await screen.findByRole('heading', { name: 'Bonjour, Romain Akpo' })).toBeInTheDocument();
    expect(auth.login).toHaveBeenCalledWith({ email: 'romain@example.com', password: 'whatever' });
  });

  it('shows the server message under the field when credentials are refused', async () => {
    vi.mocked(auth.login).mockRejectedValue(
      new ApiError({
        message: 'Les données fournies sont invalides.',
        code: 'validation_error',
        status: 422,
        details: { email: ['Ces identifiants ne correspondent à aucun compte actif.'] },
      }),
    );
    renderApp('/login');

    await fillLogin();

    expect(await screen.findByText('Ces identifiants ne correspondent à aucun compte actif.')).toBeInTheDocument();
    expect(screen.getByLabelText('Adresse e-mail')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
  });

  it('explains rate limiting', async () => {
    vi.mocked(auth.login).mockRejectedValue(
      new ApiError({ message: 'Trop de requêtes.', code: 'too_many_requests', status: 429 }),
    );
    renderApp('/login');

    await fillLogin();

    expect(await screen.findByText(/Trop de tentatives/)).toBeInTheDocument();
  });

  it('reports a network failure with a request reference when available', async () => {
    vi.mocked(auth.login).mockRejectedValue(
      new ApiError({ message: 'Une erreur interne est survenue.', code: 'internal_error', status: 500, requestId: 'req-12345678' }),
    );
    renderApp('/login');

    await fillLogin();

    expect(await screen.findByText(/Une erreur interne est survenue\. \(référence : req-12345678\)/)).toBeInTheDocument();
  });

  it('returns to the page the visitor came from after signing in', async () => {
    vi.mocked(auth.login).mockResolvedValue(romain);
    const { router } = renderApp({ pathname: '/login', search: '', hash: '', state: { from: '/app' }, key: 'k' });

    await fillLogin();

    await waitFor(() => expect(router.state.location.pathname).toBe('/app'));
  });

  it('ignores an external redirect target', async () => {
    vi.mocked(auth.login).mockResolvedValue(romain);
    const { router } = renderApp({ pathname: '/login', search: '', hash: '', state: { from: '//evil.example.com' }, key: 'k' });

    await fillLogin();

    await waitFor(() => expect(router.state.location.pathname).toBe('/app'));
  });
});

describe('registration', () => {
  async function fillRegister(overrides: Partial<Record<'name' | 'email' | 'password' | 'confirm', string>> = {}) {
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Nom complet'), overrides.name ?? 'Romain Akpo');
    await user.type(screen.getByLabelText('Adresse e-mail'), overrides.email ?? 'romain@example.com');
    await user.type(screen.getByLabelText('Mot de passe'), overrides.password ?? strongPassword);
    await user.type(screen.getByLabelText('Confirmer le mot de passe'), overrides.confirm ?? strongPassword);
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));
  }

  it('asks the user to check the mailbox, without signing in or revealing anything about the address', async () => {
    vi.mocked(auth.register).mockResolvedValue(undefined);
    const { router } = renderApp('/register');

    await fillRegister();

    expect(await screen.findByRole('heading', { name: 'Vérifiez votre boîte mail' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Si cette adresse peut être utilisée');
    expect(screen.getByRole('status')).toHaveTextContent('romain@example.com');
    expect(screen.getByRole('link', { name: 'Aller à la connexion' })).toHaveAttribute('href', '/login');
    expect(router.state.location.pathname).toBe('/register');
    expect(auth.register).toHaveBeenCalledWith({
      name: 'Romain Akpo',
      email: 'romain@example.com',
      password: strongPassword,
      password_confirmation: strongPassword,
    });
    expect(screen.queryByText(/existe déjà|déjà utilisée|déjà inscrit/i)).not.toBeInTheDocument();
  });

  it('refuses a weak password or a mismatch before calling the API', async () => {
    renderApp('/register');

    await fillRegister({ password: 'short', confirm: 'different' });

    expect(await screen.findByText('Au moins 12 caractères.')).toBeInTheDocument();
    expect(screen.getByText('Les mots de passe ne correspondent pas.')).toBeInTheDocument();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('places a server validation error on its field', async () => {
    vi.mocked(auth.register).mockRejectedValue(
      new ApiError({
        message: 'Les données fournies sont invalides.',
        code: 'validation_error',
        status: 422,
        details: { password: ['Le mot de passe est trop courant.'] },
      }),
    );
    renderApp('/register');

    await fillRegister();

    expect(await screen.findByText('Le mot de passe est trop courant.')).toBeInTheDocument();
    expect(screen.getByLabelText('Mot de passe')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByRole('heading', { name: 'Vérifiez votre boîte mail' })).not.toBeInTheDocument();
  });

  it('explains rate limiting without claiming anything about the account', async () => {
    vi.mocked(auth.register).mockRejectedValue(new ApiError({ message: 'Trop de requêtes.', code: 'too_many_requests', status: 429, details: {} }));
    renderApp('/register');

    await fillRegister();

    expect(await screen.findByText('Trop de tentatives. Réessayez dans quelques instants.')).toBeInTheDocument();
  });
});

describe('dashboard', () => {
  beforeEach(() => {
    vi.mocked(auth.fetchMe).mockResolvedValue(romain);
    vi.mocked(auth.fetchContexts).mockResolvedValue([personalContext, acmeContext]);
  });

  it('shows the user and selects the personal context by default', async () => {
    renderApp('/app');

    expect(await screen.findByRole('heading', { name: 'Bonjour, Romain Akpo' })).toBeInTheDocument();
    const select = await screen.findByLabelText('Espace');
    await waitFor(() => expect(select).toHaveValue(personalContext.id));
    expect(useContextStore.getState().activeContext?.type).toBe('personal');
  });

  it('switches to an organization context and shows the role', async () => {
    renderApp('/app');
    const user = userEvent.setup();

    await screen.findByRole('option', { name: 'Acme SARL' });
    await user.selectOptions(screen.getByLabelText('Espace'), acmeContext.id);

    const panel = screen.getByRole('region', { name: 'Espace actif' });
    expect(within(panel).getByText('Acme SARL')).toBeInTheDocument();
    expect(within(panel).getByText('Administrateur')).toBeInTheDocument();
    expect(useContextStore.getState().activeContext).toMatchObject({ id: 'org-acme' });
  });

  it('drops a stored context that the server no longer allows', async () => {
    useContextStore.setState({ activeContext: { type: 'organization', id: 'org-gone', label: 'Ancienne', role: 'owner' } });
    renderApp('/app');

    await waitFor(() => expect(useContextStore.getState().activeContext?.id).toBe(personalContext.id));
  });

  it('signs out, clears the active context and returns to the login page', async () => {
    vi.mocked(auth.logout).mockResolvedValue();
    const { router } = renderApp('/app');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Se déconnecter' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(auth.logout).toHaveBeenCalledOnce();
    expect(useContextStore.getState().activeContext).toBeNull();
    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
  });
});
