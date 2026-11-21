import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as auth from '../services/auth';
import * as wallet from '../services/wallet';
import { renderApp } from '../test/render';

vi.mock('../services/auth');
vi.mock('../services/wallet');

describe('routes', () => {
  beforeEach(() => {
    vi.mocked(auth.fetchMe).mockResolvedValue(null);
  });

  it('renders the landing page with sign-in and sign-up links for a visitor', async () => {
    renderApp('/');

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('intelligence artificielle');

    const signUp = await screen.findAllByRole('link', { name: /Créer mon compte/ });
    expect(signUp.length).toBeGreaterThan(0);
    signUp.forEach((link) => expect(link).toHaveAttribute('href', '/register'));
    expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute('href', '/login');
  });

  it('sends a signed-in user from the landing page to the application', async () => {
    const { romain } = await import('../test/fixtures');
    vi.mocked(auth.fetchMe).mockResolvedValue(romain);
    renderApp('/');

    const open = await screen.findAllByRole('link', { name: /Ouvrir mon espace/ });
    open.forEach((link) => expect(link).toHaveAttribute('href', '/app'));
    expect(screen.getByRole('link', { name: 'Mon espace' })).toHaveAttribute('href', '/app');
  });

  it('renders a 404 page for unknown paths with a way back home', async () => {
    renderApp('/does-not-exist');

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('introuvable');
    expect(screen.getByRole('link', { name: /retour/i })).toHaveAttribute('href', '/');
  });

  it('keeps visitors out of the protected area and sends them to the login page', async () => {
    const { router } = renderApp('/app');

    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(router.state.location.state).toEqual({ from: '/app' });
  });

  it('redirects a signed-in user away from the login page', async () => {
    const { romain } = await import('../test/fixtures');
    vi.mocked(auth.fetchMe).mockResolvedValue(romain);
    vi.mocked(auth.fetchContexts).mockResolvedValue([]);
    vi.mocked(wallet.fetchWallet).mockResolvedValue((await import('../test/fixtures')).personalWallet);

    const { router } = renderApp('/login');

    await waitFor(() => expect(router.state.location.pathname).toBe('/app'));
  });
});
