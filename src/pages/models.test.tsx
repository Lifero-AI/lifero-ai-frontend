import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { formatNumber, formatTokens } from '../lib/format';
import { ApiError } from '../services/apiError';
import * as auth from '../services/auth';
import * as catalog from '../services/catalog';
import * as walletService from '../services/wallet';
import { useContextStore } from '../stores/contextStore';
import { aiModel } from '../test/catalogFixtures';
import { personalContext, personalWallet, romain } from '../test/fixtures';
import { renderApp } from '../test/render';

vi.mock('../services/auth');
vi.mock('../services/wallet');
vi.mock('../services/catalog');

beforeEach(() => {
  useContextStore.setState({ activeContext: null });
  vi.mocked(auth.fetchMe).mockResolvedValue(romain);
  vi.mocked(auth.fetchContexts).mockResolvedValue([personalContext]);
  vi.mocked(walletService.fetchWallet).mockResolvedValue(personalWallet);
  vi.mocked(walletService.fetchTransactions).mockResolvedValue({ transactions: [], nextCursor: null });
  vi.mocked(catalog.fetchModels).mockResolvedValue({
    models: [
      aiModel({ id: 'anthropic/claude-haiku-5-5', display_name: 'Claude Haiku 5.5', description: 'Rapide et économique.', context_window: 100_000, pricing: { unit: 'credit', per_tokens: 1_000_000, input: 80, output: 399, minimum_per_request: 1 } }),
      aiModel(),
      aiModel({ id: 'anthropic/claude-opus-5-5', display_name: 'Claude Opus 5.5', category: 'reasoning', pricing: { unit: 'credit', per_tokens: 1_000_000, input: 3185, output: 15924, minimum_per_request: 1 } }),
    ],
    pricingUpdatedAt: '2026-11-20T12:56:46Z',
  });
});

describe('models page', () => {
  it('is reachable from the navigation', async () => {
    renderApp('/app');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('link', { name: 'Modèles' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Modèles' })).toBeInTheDocument();
  });

  it('lists every model with its prices, context and category, in the order given by the API', async () => {
    renderApp('/app/models');

    const items = await screen.findAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items.map((item) => within(item).getByRole('heading', { level: 2 }).textContent)).toEqual([
      'Claude Haiku 5.5',
      'Claude Sonnet 5.5',
      'Claude Opus 5.5',
    ]);

    const haiku = items[0];
    expect(haiku.textContent).toContain('Rapide et économique.');
    expect(haiku.textContent).toContain('Conversation');
    expect(haiku.textContent).toContain(`${formatNumber(80)} crédits / M`);
    expect(haiku.textContent).toContain(`${formatNumber(399)} crédits / M`);
    expect(haiku.textContent).toContain(formatTokens(100_000));
    expect(items[2].textContent).toContain('Raisonnement');
  });

  it('states the pricing unit and the per-request minimum', async () => {
    renderApp('/app/models');

    expect(await screen.findByText(/pour un million de jetons/)).toBeInTheDocument();
    expect(screen.getByText(/au minimum 1 crédit/)).toBeInTheDocument();
  });

  it('shows an empty state when no model is available', async () => {
    vi.mocked(catalog.fetchModels).mockResolvedValue({ models: [], pricingUpdatedAt: null });
    renderApp('/app/models');

    expect(await screen.findByText(/Aucun modèle n'est disponible/)).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('lets the user retry after an error', async () => {
    vi.mocked(catalog.fetchModels)
      .mockRejectedValueOnce(new ApiError({ message: 'Impossible de joindre le serveur.', code: 'network_error', status: null }))
      .mockResolvedValue({ models: [aiModel()], pricingUpdatedAt: null });
    renderApp('/app/models');
    const user = userEvent.setup();

    expect(await screen.findByText('Impossible de joindre le serveur.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(await screen.findByRole('heading', { level: 2, name: 'Claude Sonnet 5.5' })).toBeInTheDocument();
  });

  it('never shows costs or margins, only customer prices', async () => {
    renderApp('/app/models');
    await screen.findAllByRole('listitem');

    expect(document.body.textContent).not.toMatch(/marge|margin|USD|\$/i);
  });
});
