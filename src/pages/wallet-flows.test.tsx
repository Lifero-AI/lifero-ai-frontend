import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { formatCredits, formatNumber } from '../lib/format';
import { ApiError } from '../services/apiError';
import * as auth from '../services/auth';
import * as walletService from '../services/wallet';
import { useContextStore } from '../stores/contextStore';
import {
  acmeContext,
  organizationWallet,
  personalContext,
  personalWallet,
  romain,
  transaction,
} from '../test/fixtures';
import { renderApp } from '../test/render';

vi.mock('../services/auth');
vi.mock('../services/wallet');

beforeEach(() => {
  useContextStore.setState({ activeContext: null });
  vi.mocked(auth.fetchMe).mockResolvedValue(romain);
  vi.mocked(auth.fetchContexts).mockResolvedValue([personalContext, acmeContext]);
  vi.mocked(walletService.fetchWallet).mockResolvedValue(personalWallet);
  vi.mocked(walletService.fetchTransactions).mockResolvedValue({ transactions: [], nextCursor: null });
});

describe('dashboard wallet card', () => {
  it('shows the balance, available and reserved credits', async () => {
    renderApp('/app');

    const balance = await screen.findByTestId('wallet-balance');
    expect(balance.textContent).toBe(formatCredits(5000));
    // Le séparateur de milliers est une espace insécable : comparaison exacte du contenu.
    const definition = (value: number) => (_: string, element: Element | null) =>
      element?.tagName === 'DD' && element.textContent === formatNumber(value);
    expect(screen.getByText(definition(4700))).toBeInTheDocument();
    expect(screen.getByText(definition(300))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: "Voir l'historique" })).toHaveAttribute('href', '/app/wallet');
  });

  it('does not query the wallet before a context has been validated by the server', async () => {
    vi.mocked(auth.fetchContexts).mockReturnValue(new Promise(() => {}));
    renderApp('/app');

    expect(await screen.findByText('Chargement du solde…')).toBeInTheDocument();
    expect(walletService.fetchWallet).not.toHaveBeenCalled();
  });

  it('reloads the wallet of the organization when the context changes', async () => {
    vi.mocked(walletService.fetchWallet).mockImplementation(async () =>
      useContextStore.getState().activeContext?.type === 'organization' ? organizationWallet : personalWallet,
    );
    renderApp('/app');
    const user = userEvent.setup();

    expect((await screen.findByTestId('wallet-balance')).textContent).toBe(formatCredits(5000));

    await screen.findByRole('option', { name: 'Acme SARL' });
    await user.selectOptions(screen.getByLabelText('Espace'), acmeContext.id);

    await waitFor(() => expect(screen.getByTestId('wallet-balance').textContent).toBe(formatCredits(120000)));
  });

  it('explains when the role has no access to the wallet, without a retry button', async () => {
    vi.mocked(walletService.fetchWallet).mockRejectedValue(
      new ApiError({ message: "Vous n'avez pas l'autorisation.", code: 'forbidden', status: 403 }),
    );
    renderApp('/app');

    expect(await screen.findByText("Vous n'avez pas accès au portefeuille de cet espace.")).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Réessayer' })).not.toBeInTheDocument();
  });

  it('lets the user retry after a server error', async () => {
    vi.mocked(walletService.fetchWallet)
      .mockRejectedValueOnce(new ApiError({ message: 'Une erreur interne est survenue.', code: 'internal_error', status: 500 }))
      .mockResolvedValue(personalWallet);
    renderApp('/app');
    const user = userEvent.setup();

    expect(await screen.findByText(/Une erreur interne est survenue/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect((await screen.findByTestId('wallet-balance')).textContent).toBe(formatCredits(5000));
  });

  it('warns when the wallet is frozen', async () => {
    vi.mocked(walletService.fetchWallet).mockResolvedValue({ ...personalWallet, status: 'frozen' });
    renderApp('/app');

    expect(await screen.findByText(/gelé/)).toBeInTheDocument();
  });
});

describe('wallet page', () => {
  it('is reachable from the navigation', async () => {
    renderApp('/app');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('link', { name: 'Portefeuille' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Portefeuille' })).toBeInTheDocument();
  });

  it('lists transactions with signed amounts and the balance after each one', async () => {
    vi.mocked(walletService.fetchTransactions).mockResolvedValue({
      transactions: [
        transaction({ id: 'tx-2', type: 'consumption', direction: 'debit', amount: 250, balance_after: 4750, description: null, reference: null }),
        transaction({ id: 'tx-1' }),
      ],
      nextCursor: null,
    });
    renderApp('/app/wallet');

    const table = await screen.findByRole('table', { name: 'Historique des transactions de crédits' });
    const rows = within(table).getAllByRole('row').slice(1);

    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain('Consommation');
    expect(rows[0].textContent).toContain(`−${formatNumber(250)}`);
    expect(rows[0].textContent).toContain(formatNumber(4750));
    expect(rows[1].textContent).toContain('Recharge');
    expect(rows[1].textContent).toContain(`+${formatNumber(5000)}`);
    expect(within(table).queryByRole('button', { name: 'Charger plus' })).not.toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    renderApp('/app/wallet');

    expect(await screen.findByText('Aucune transaction pour le moment.')).toBeInTheDocument();
  });

  it('loads the next page with the cursor and keeps the earlier rows', async () => {
    vi.mocked(walletService.fetchTransactions)
      .mockResolvedValueOnce({ transactions: [transaction({ id: 'tx-2', amount: 20, description: 'Deuxième' })], nextCursor: 'CURSOR-1' })
      .mockResolvedValueOnce({ transactions: [transaction({ id: 'tx-1', amount: 10, description: 'Première' })], nextCursor: null });
    renderApp('/app/wallet');
    const user = userEvent.setup();

    expect(await screen.findByText('Deuxième')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Charger plus' }));

    expect(await screen.findByText('Première')).toBeInTheDocument();
    expect(screen.getByText('Deuxième')).toBeInTheDocument();
    expect(walletService.fetchTransactions).toHaveBeenLastCalledWith('CURSOR-1');
    expect(screen.queryByRole('button', { name: 'Charger plus' })).not.toBeInTheDocument();
  });

  it('does not show the history of another context after switching', async () => {
    vi.mocked(walletService.fetchTransactions).mockImplementation(async () => ({
      transactions: [
        useContextStore.getState().activeContext?.type === 'organization'
          ? transaction({ id: 'org-1', description: 'Recharge Acme' })
          : transaction({ id: 'me-1', description: 'Recharge perso' }),
      ],
      nextCursor: null,
    }));
    renderApp('/app/wallet');
    const user = userEvent.setup();

    expect(await screen.findByText('Recharge perso')).toBeInTheDocument();
    await screen.findByRole('option', { name: 'Acme SARL' });
    await user.selectOptions(screen.getByLabelText('Espace'), acmeContext.id);

    expect(await screen.findByText('Recharge Acme')).toBeInTheDocument();
    expect(screen.queryByText('Recharge perso')).not.toBeInTheDocument();
  });

  it('explains a forbidden history without offering a retry', async () => {
    vi.mocked(walletService.fetchTransactions).mockRejectedValue(
      new ApiError({ message: 'Interdit.', code: 'forbidden', status: 403 }),
    );
    renderApp('/app/wallet');

    expect(await screen.findByText("Vous n'avez pas accès à l'historique de cet espace.")).toBeInTheDocument();
  });
});
