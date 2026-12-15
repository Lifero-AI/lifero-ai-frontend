import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pollConfig } from '../hooks/usePayments';
import { redirectExternal } from '../lib/checkout';
import { ApiError } from '../services/apiError';
import * as auth from '../services/auth';
import * as payments from '../services/payments';
import * as walletService from '../services/wallet';
import { useContextStore } from '../stores/contextStore';
import { acmeContext, personalContext, personalWallet, romain } from '../test/fixtures';
import { PAYMENT_ID, payment, paymentCountry, paymentMethod } from '../test/paymentFixtures';
import { renderApp } from '../test/render';

vi.mock('../services/auth');
vi.mock('../services/wallet');
vi.mock('../services/payments');
vi.mock('../lib/checkout', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/checkout')>()),
  redirectExternal: vi.fn(),
}));

const api = (code: string, status: number | null, message = 'Erreur', details: Record<string, unknown> = {}) =>
  new ApiError({ code, status, message, details: details as Record<string, string[]> });

beforeEach(() => {
  // Les réponses « une seule fois » non consommées par un test ne doivent jamais fuiter vers le suivant.
  vi.resetAllMocks();
  useContextStore.setState({ activeContext: null });
  pollConfig.intervalMs = 20;
  pollConfig.windowMs = 60_000;
  vi.mocked(auth.fetchMe).mockResolvedValue(romain);
  vi.mocked(auth.fetchContexts).mockResolvedValue([personalContext, acmeContext]);
  vi.mocked(walletService.fetchWallet).mockResolvedValue(personalWallet);
  vi.mocked(walletService.fetchTransactions).mockResolvedValue({ transactions: [], nextCursor: null });
  vi.mocked(payments.fetchPaymentMethods).mockResolvedValue({ countries: [paymentCountry()], creditValueMicroXof: 1_000_000 });
});

afterEach(() => vi.unstubAllEnvs());

async function amountField() {
  return screen.findByLabelText('Ou un autre montant (FCFA)');
}

describe('access from the wallet', () => {
  it('offers to top up from the wallet and opens the form', async () => {
    renderApp('/app/wallet');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('link', { name: 'Recharger mon portefeuille' }));

    expect(await screen.findByRole('heading', { name: 'Recharger mon portefeuille' })).toBeInTheDocument();
    expect(await amountField()).toBeInTheDocument();
  });

  it('does not offer a top-up for a frozen wallet', async () => {
    vi.mocked(walletService.fetchWallet).mockResolvedValue({ ...personalWallet, status: 'frozen' });
    renderApp('/app/wallet');

    await screen.findByText(/est gelé/);
    expect(screen.queryByRole('link', { name: 'Recharger mon portefeuille' })).not.toBeInTheDocument();
  });
});

describe('top-up form', () => {
  it('says so when no payment method is available', async () => {
    vi.mocked(payments.fetchPaymentMethods).mockResolvedValue({ countries: [], creditValueMicroXof: 1_000_000 });
    renderApp('/app/wallet/recharge');

    expect(await screen.findByText(/Aucun moyen de paiement n'est disponible/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Payer/ })).not.toBeInTheDocument();
  });

  it('reports a failure to load the methods and lets the user retry', async () => {
    vi.mocked(payments.fetchPaymentMethods).mockRejectedValueOnce(api('internal_error', 500, 'Une erreur interne est survenue.'));
    renderApp('/app/wallet/recharge');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Réessayer' }));

    expect(await amountField()).toBeInTheDocument();
  });

  it('preselects the only country and operator and shows which wallet is credited', async () => {
    renderApp('/app/wallet/recharge');

    await amountField();
    expect(screen.queryByRole('group', { name: /Votre pays/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: /opérateur/ })).not.toBeInTheDocument();
    expect(await screen.findByText(/Recharge du portefeuille/)).toHaveTextContent('Espace personnel');
    expect(screen.getByText(/Entre 500 et 500.000 FCFA|Entre 500 et 500\s000 FCFA/)).toBeInTheDocument();
  });

  it('asks for the country, then the operator, and resets the operator when the country changes', async () => {
    vi.mocked(payments.fetchPaymentMethods).mockResolvedValue({
      countries: [
        paymentCountry(),
        paymentCountry({
          country_code: 'CI',
          country_name: "Côte d'Ivoire",
          methods: [paymentMethod({ id: 'm-wave', operator_code: 'wave', operator_name: 'Wave' }), paymentMethod({ id: 'm-om', operator_code: 'orange_money', operator_name: 'Orange Money' })],
        }),
      ],
      creditValueMicroXof: 1_000_000,
    });
    renderApp('/app/wallet/recharge');
    const user = userEvent.setup();

    expect(await screen.findByRole('radio', { name: 'Bénin' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Ou un autre montant (FCFA)')).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: "Côte d'Ivoire" }));
    await user.click(screen.getByRole('radio', { name: 'Wave' }));
    expect(await amountField()).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Bénin' }));
    expect(await amountField()).toBeInTheDocument();   // le Bénin n'a qu'un opérateur : présélectionné
    await user.click(screen.getByRole('radio', { name: "Côte d'Ivoire" }));
    expect(screen.queryByLabelText('Ou un autre montant (FCFA)')).not.toBeInTheDocument();   // opérateur à rechoisir
  });

  it('previews the credits for the amount and follows the value of a credit', async () => {
    vi.mocked(payments.fetchPaymentMethods).mockResolvedValue({ countries: [paymentCountry()], creditValueMicroXof: 2_000_000 });
    renderApp('/app/wallet/recharge');
    const user = userEvent.setup();

    await user.type(await amountField(), '5001');

    expect(screen.getByRole('status').textContent?.replace(/\s/g, ' ')).toContain('recevez 2 500 crédits');
    expect(screen.getByRole('status')).toHaveTextContent('Aucun frais supplémentaire');
  });

  it('accepts a spaced number, fills the amount from a preset and only offers presets within the limits', async () => {
    vi.mocked(payments.fetchPaymentMethods).mockResolvedValue({
      countries: [paymentCountry({ methods: [paymentMethod({ min_amount: 2000, max_amount: 6000 })] })],
      creditValueMicroXof: 1_000_000,
    });
    renderApp('/app/wallet/recharge');
    const user = userEvent.setup();

    await amountField();
    expect(screen.queryByRole('button', { name: /^1\s?000 FCFA$/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^10\s?000 FCFA$/ })).not.toBeInTheDocument();

    const preset = screen.getByRole('button', { name: /^5\s?000 FCFA$/ });
    await user.click(preset);
    expect(preset).toHaveAttribute('aria-pressed', 'true');
    expect(await amountField()).toHaveValue('5000');

    await user.clear(await amountField());
    await user.type(await amountField(), '3 500');
    expect(screen.getByRole('button', { name: /Payer 3\s?500 FCFA/ })).toBeEnabled();
  });

  it.each([
    ['100', /doit être compris entre 500 et/],
    ['999999999', /doit être compris entre/],
    ['12,5', /en chiffres, sans décimales/],
    ['abc', /en chiffres, sans décimales/],
    ['-50', /en chiffres, sans décimales/],
  ])('refuses the amount "%s" and disables the payment', async (value, expected) => {
    renderApp('/app/wallet/recharge');
    const user = userEvent.setup();

    await user.type(await amountField(), value);

    expect(screen.getByText(expected)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Payer/ })).toBeDisabled();
    expect(payments.createPayment).not.toHaveBeenCalled();
  });
});

describe('paying', () => {
  it('creates the payment then sends the user to the provider page', async () => {
    vi.mocked(payments.createPayment).mockResolvedValue(payment({ checkout_url: 'https://sandbox-process.fedapay.com/tok_1' }));
    renderApp('/app/wallet/recharge');
    const user = userEvent.setup();

    await user.type(await amountField(), '5000');
    await user.click(screen.getByRole('button', { name: /Payer 5\s?000 FCFA/ }));

    await waitFor(() => expect(redirectExternal).toHaveBeenCalledWith('https://sandbox-process.fedapay.com/tok_1'));
    expect(payments.createPayment).toHaveBeenCalledWith('m-mtn', 5000, expect.stringMatching(/^[0-9a-f-]{36}$/));
    expect(screen.getByRole('button', { name: 'Redirection…' })).toBeDisabled();
  });

  it('stays inside the application for a payment page of its own (simulator)', async () => {
    vi.mocked(payments.createPayment).mockResolvedValue(payment({ checkout_url: `${window.location.origin}/app/wallet/recharge/simulator?payment=${PAYMENT_ID}` }));
    const { router } = renderApp('/app/wallet/recharge');
    const user = userEvent.setup();

    await user.type(await amountField(), '1000');
    await user.click(screen.getByRole('button', { name: /Payer/ }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/app/wallet/recharge/simulator'));
    expect(router.state.location.search).toBe(`?payment=${PAYMENT_ID}`);
    expect(redirectExternal).not.toHaveBeenCalled();
  });

  it('never follows an unsafe payment link', async () => {
    for (const url of ['javascript:alert(1)', 'http://evil.example/pay', 'data:text/html,x']) {
      vi.mocked(payments.createPayment).mockResolvedValueOnce(payment({ checkout_url: url }));
    }
    renderApp('/app/wallet/recharge');
    const user = userEvent.setup();
    await user.type(await amountField(), '2000');

    await user.click(screen.getByRole('button', { name: /Payer/ }));
    expect(await screen.findByText(/lien de paiement reçu n'est pas sûr/)).toBeInTheDocument();

    expect(redirectExternal).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Payer/ })).toBeEnabled();
  });

  it.each([
    [api('amount_out_of_range', 422, 'x', { min_amount: 500, max_amount: 500000 }), /doit être compris entre 500 et 500/],
    [api('payment_method_unavailable', 404), /plus disponible/],
    [api('forbidden', 403), /réservée au propriétaire et au responsable de la facturation/],
    [api('payment_provider_unavailable', 502, "Le prestataire n'a pas pu créer le paiement. Aucun montant n'a été débité."), /Aucun montant n'a été débité/],
  ])('explains a refusal and lets the user try again', async (failure, expected) => {
    vi.mocked(payments.createPayment).mockRejectedValue(failure);
    renderApp('/app/wallet/recharge');
    const user = userEvent.setup();
    await user.type(await amountField(), '5000');

    await user.click(screen.getByRole('button', { name: /Payer/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent(expected);
    expect(screen.getByRole('button', { name: /Payer 5\s?000 FCFA/ })).toBeEnabled();
    expect(redirectExternal).not.toHaveBeenCalled();
  });

  it('reuses the same idempotency key when retrying the same top-up, and a new one for another amount', async () => {
    vi.mocked(payments.createPayment).mockRejectedValue(api('network_error', null, 'Impossible de joindre le serveur.'));
    renderApp('/app/wallet/recharge');
    const user = userEvent.setup();
    const field = await amountField();
    await user.type(field, '5000');

    await user.click(screen.getByRole('button', { name: /Payer/ }));
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: /Payer/ }));
    await waitFor(() => expect(payments.createPayment).toHaveBeenCalledTimes(2));

    await user.clear(field);
    await user.type(field, '6000');
    await user.click(screen.getByRole('button', { name: /Payer/ }));
    await waitFor(() => expect(payments.createPayment).toHaveBeenCalledTimes(3));

    const keys = vi.mocked(payments.createPayment).mock.calls.map((call) => call[2]);
    expect(keys[0]).toBe(keys[1]);
    expect(keys[2]).not.toBe(keys[0]);
    expect(await screen.findByRole('alert')).toHaveTextContent('ne sera pas dupliquée');
  });
});

describe('result page', () => {
  it('rejects a missing or malformed reference', async () => {
    renderApp('/app/wallet/recharge/result?payment=pas-un-uuid');

    expect(await screen.findByText('Cette adresse ne désigne aucun paiement.')).toBeInTheDocument();
    expect(payments.fetchPayment).not.toHaveBeenCalled();
  });

  it('reports a payment that does not exist in this space', async () => {
    vi.mocked(payments.fetchPayment).mockRejectedValue(api('not_found', 404, 'Ressource introuvable.'));
    renderApp(`/app/wallet/recharge/result?payment=${PAYMENT_ID}`);

    expect(await screen.findByText(/n'existe pas ou n'est pas disponible dans cet espace/)).toBeInTheDocument();
  });

  it('follows a pending payment until it is confirmed, then refreshes the wallet', async () => {
    vi.mocked(payments.fetchPayment)
      .mockResolvedValueOnce(payment({ status: 'pending' }))
      .mockResolvedValue(payment({ status: 'succeeded', settled_at: '2026-12-07T09:01:00Z' }));
    renderApp(`/app/wallet/recharge/result?payment=${PAYMENT_ID}`);
    const walletCalls = () => vi.mocked(walletService.fetchWallet).mock.calls.length;

    expect(await screen.findByText('Confirmation en cours…')).toBeInTheDocument();
    const before = walletCalls();

    expect(await screen.findByText('Paiement confirmé')).toBeInTheDocument();
    expect(screen.getByText(/crédits ont été ajoutés à votre portefeuille/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: "Discuter avec l'IA" })).toHaveAttribute('href', '/app/chat');
    expect(screen.getByText(PAYMENT_ID)).toBeInTheDocument();
    await waitFor(() => expect(walletCalls()).toBeGreaterThan(before));
  });

  it('never believes the address: a "status=approved" parameter does not make a pending payment succeed', async () => {
    vi.mocked(payments.fetchPayment).mockResolvedValue(payment({ status: 'pending' }));
    renderApp(`/app/wallet/recharge/result?payment=${PAYMENT_ID}&status=approved&id=123`);

    expect(await screen.findByText('Confirmation en cours…')).toBeInTheDocument();
    expect(screen.queryByText('Paiement confirmé')).not.toBeInTheDocument();
    expect(screen.queryByText(/crédits ont été ajoutés/)).not.toBeInTheDocument();
  });

  it('stops polling after the window and offers a manual refresh', async () => {
    pollConfig.windowMs = 80;
    vi.mocked(payments.fetchPayment).mockResolvedValue(payment({ status: 'pending' }));
    renderApp(`/app/wallet/recharge/result?payment=${PAYMENT_ID}`);
    const user = userEvent.setup();

    expect(await screen.findByText('Confirmation en attente')).toBeInTheDocument();
    expect(screen.getByText(/Vous pouvez fermer cette page/)).toBeInTheDocument();

    const calls = vi.mocked(payments.fetchPayment).mock.calls.length;
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(vi.mocked(payments.fetchPayment).mock.calls.length).toBe(calls);

    vi.mocked(payments.fetchPayment).mockResolvedValue(payment({ status: 'succeeded' }));
    await user.click(screen.getByRole('button', { name: 'Actualiser' }));
    expect(await screen.findByText('Paiement confirmé')).toBeInTheDocument();
  });

  it.each([
    ['failed', 'declined', /refusé par l'opérateur/],
    ['failed', 'amount_mismatch', /ne correspond pas à celui demandé/],
    ['canceled', null, /Vous avez annulé le paiement/],
    ['expired', null, /contactez le support/],
  ] as const)('explains a %s payment (%s), says nothing was credited, and offers to try again', async (status, failureCode, expected) => {
    vi.mocked(payments.fetchPayment).mockResolvedValue(payment({ status, failure_code: failureCode }));
    renderApp(`/app/wallet/recharge/result?payment=${PAYMENT_ID}`);

    expect(await screen.findByRole('alert')).toHaveTextContent(expected);
    expect(screen.getByRole('link', { name: 'Réessayer' })).toHaveAttribute('href', '/app/wallet/recharge');
    expect(screen.getByText(PAYMENT_ID)).toBeInTheDocument();
    expect(screen.queryByText(/crédits ont été ajoutés/)).not.toBeInTheDocument();
  });
});

describe('payment simulator page', () => {
  it('lets a developer choose the provider decision and continues to the result', async () => {
    vi.mocked(payments.simulatePayment).mockResolvedValue(payment({ status: 'succeeded' }));
    const { router } = renderApp(`/app/wallet/recharge/simulator?payment=${PAYMENT_ID}`);
    const user = userEvent.setup();

    expect(await screen.findByText(/Simulateur de paiement : test uniquement/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Simuler un paiement réussi' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/app/wallet/recharge/result'));
    expect(payments.simulatePayment).toHaveBeenCalledWith(PAYMENT_ID, 'approved');
  });

  it.each([
    ['Simuler un refus', 'declined'],
    ['Simuler une annulation', 'canceled'],
  ] as const)('sends the "%s" decision', async (label, outcome) => {
    vi.mocked(payments.simulatePayment).mockResolvedValue(payment({ status: 'failed' }));
    renderApp(`/app/wallet/recharge/simulator?payment=${PAYMENT_ID}`);
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: label }));

    await waitFor(() => expect(payments.simulatePayment).toHaveBeenCalledWith(PAYMENT_ID, outcome));
  });

  it('shows the server refusal and stays on the page', async () => {
    vi.mocked(payments.simulatePayment).mockRejectedValue(api('payment_method_unavailable', 404, "Ce moyen de paiement n'est pas disponible pour le moment."));
    const { router } = renderApp(`/app/wallet/recharge/simulator?payment=${PAYMENT_ID}`);
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Simuler un paiement réussi' }));

    expect(await screen.findByText(/n'est pas disponible pour le moment/)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/app/wallet/recharge/simulator');
  });

  it('is unavailable outside development and never calls the server', async () => {
    vi.stubEnv('DEV', false);
    vi.stubEnv('VITE_ENABLE_PAYMENT_SIMULATOR', '');
    renderApp(`/app/wallet/recharge/simulator?payment=${PAYMENT_ID}`);

    expect(await screen.findByText(/simulateur de paiement n'est pas disponible/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Simuler/ })).not.toBeInTheDocument();
    expect(payments.simulatePayment).not.toHaveBeenCalled();
  });

  it('needs a payment to simulate', async () => {
    renderApp('/app/wallet/recharge/simulator');

    expect(await screen.findByText('Aucun paiement à simuler.')).toBeInTheDocument();
  });
});
