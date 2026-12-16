import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../services/apiError';
import * as auth from '../services/auth';
import * as payments from '../services/payments';
import * as walletService from '../services/wallet';
import { useContextStore } from '../stores/contextStore';
import { acmeContext, personalContext, personalWallet, romain, strongPassword, unverifiedRomain } from '../test/fixtures';
import { paymentCountry } from '../test/paymentFixtures';
import { renderApp } from '../test/render';

vi.mock('../services/auth');
vi.mock('../services/wallet');
vi.mock('../services/payments');

const api = (code: string, status: number, message = 'Erreur') => new ApiError({ code, status, message, details: {} });

beforeEach(() => {
  vi.resetAllMocks();
  useContextStore.setState({ activeContext: null });
  vi.mocked(auth.fetchMe).mockResolvedValue(null);
  vi.mocked(auth.fetchContexts).mockResolvedValue([personalContext, acmeContext]);
  vi.mocked(walletService.fetchWallet).mockResolvedValue(personalWallet);
  vi.mocked(walletService.fetchTransactions).mockResolvedValue({ transactions: [], nextCursor: null });
  vi.mocked(payments.fetchPaymentMethods).mockResolvedValue({ countries: [paymentCountry()], creditValueMicroXof: 1_000_000 });
});

const LINK = '?id=01a1f35f-c80a-7e04-9313-e25516297516&expires=1797450000&signature=' + 'a'.repeat(64);

describe('login page', () => {
  it('links to the forgotten password page', async () => {
    renderApp('/login');

    expect(await screen.findByRole('link', { name: 'Mot de passe oublié ?' })).toHaveAttribute('href', '/forgot-password');
  });
});

describe('forgot password', () => {
  it('shows a neutral confirmation that does not say whether the account exists', async () => {
    vi.mocked(auth.forgotPassword).mockResolvedValue(undefined);
    renderApp('/forgot-password');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Adresse e-mail'), '  inconnu@example.com ');
    await user.click(screen.getByRole('button', { name: 'Envoyer le lien' }));

    expect(await screen.findByRole('heading', { name: 'Consultez votre boîte mail' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Si un compte existe pour inconnu@example.com');
    expect(screen.getByRole('status')).toHaveTextContent('60 minutes');
    expect(auth.forgotPassword).toHaveBeenCalledWith('inconnu@example.com');
  });

  it('refuses an invalid address before calling the API', async () => {
    renderApp('/forgot-password');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Adresse e-mail'), 'pas-un-email');
    await user.click(screen.getByRole('button', { name: 'Envoyer le lien' }));

    expect(await screen.findByText('Saisissez une adresse e-mail valide.')).toBeInTheDocument();
    expect(auth.forgotPassword).not.toHaveBeenCalled();
  });

  it('explains rate limiting', async () => {
    vi.mocked(auth.forgotPassword).mockRejectedValue(api('too_many_requests', 429));
    renderApp('/forgot-password');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Adresse e-mail'), 'romain@example.com');
    await user.click(screen.getByRole('button', { name: 'Envoyer le lien' }));

    expect(await screen.findByText('Trop de tentatives. Réessayez dans quelques instants.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Consultez votre boîte mail' })).not.toBeInTheDocument();
  });

  it('is reachable by a signed-in user too', async () => {
    vi.mocked(auth.fetchMe).mockResolvedValue(romain);
    const { router } = renderApp('/forgot-password');

    expect(await screen.findByRole('button', { name: 'Envoyer le lien' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/forgot-password');
  });
});

describe('reset password', () => {
  const url = '/reset-password?token=tok123&email=romain%40example.com';

  async function fill(password = strongPassword, confirm = strongPassword) {
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Nouveau mot de passe'), password);
    await user.type(screen.getByLabelText('Confirmer le mot de passe'), confirm);
    await user.click(screen.getByRole('button', { name: 'Changer mon mot de passe' }));
  }

  it('sends the token and email from the link with the new password, then asks to sign in', async () => {
    vi.mocked(auth.resetPassword).mockResolvedValue(undefined);
    renderApp(url);

    await fill();

    expect(await screen.findByRole('heading', { name: 'Mot de passe modifié' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('toutes vos sessions ouvertes ont été fermées');
    expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute('href', '/login');
    expect(auth.resetPassword).toHaveBeenCalledWith({
      token: 'tok123',
      email: 'romain@example.com',
      password: strongPassword,
      password_confirmation: strongPassword,
    });
  });

  it('shows the account concerned and never lets it be edited', async () => {
    renderApp(url);

    expect(await screen.findByText(/pour romain@example.com/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Adresse e-mail')).not.toBeInTheDocument();
  });

  it('refuses a weak password or a mismatch before calling the API', async () => {
    renderApp(url);

    await fill('short', 'different');

    expect(await screen.findByText('Au moins 12 caractères.')).toBeInTheDocument();
    expect(screen.getByText('Les mots de passe ne correspondent pas.')).toBeInTheDocument();
    expect(auth.resetPassword).not.toHaveBeenCalled();
  });

  it('puts a server password error on the field and keeps the form usable', async () => {
    vi.mocked(auth.resetPassword).mockRejectedValue(
      new ApiError({ message: 'Invalide.', code: 'validation_error', status: 422, details: { password: ['Ce mot de passe est trop courant.'] } }),
    );
    renderApp(url);

    await fill();

    expect(await screen.findByText('Ce mot de passe est trop courant.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Changer mon mot de passe' })).toBeEnabled();
  });

  it('says the link is invalid or expired and offers a new one', async () => {
    vi.mocked(auth.resetPassword).mockRejectedValue(api('invalid_reset_token', 422, 'Ce lien est invalide.'));
    renderApp(url);

    await fill();

    expect(await screen.findByRole('heading', { name: 'Lien invalide ou expiré' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Demander un nouveau lien' })).toHaveAttribute('href', '/forgot-password');
  });

  it.each(['/reset-password', '/reset-password?token=abc', '/reset-password?email=a%40b.co'])('treats an incomplete link (%s) as invalid without calling the API', async (path) => {
    renderApp(path);

    expect(await screen.findByRole('heading', { name: 'Lien invalide ou expiré' })).toBeInTheDocument();
    expect(auth.resetPassword).not.toHaveBeenCalled();
  });
});

describe('verify email', () => {
  it('confirms the address from the link, once, and offers to sign in', async () => {
    vi.mocked(auth.verifyEmail).mockResolvedValue(undefined);
    renderApp(`/verify-email${LINK}`);

    expect(await screen.findByRole('heading', { name: 'Adresse confirmée' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute('href', '/login');
    expect(auth.verifyEmail).toHaveBeenCalledTimes(1);
    expect(auth.verifyEmail).toHaveBeenCalledWith({
      id: '01a1f35f-c80a-7e04-9313-e25516297516',
      expires: '1797450000',
      signature: 'a'.repeat(64),
    });
  });

  it('sends a signed-in user back to the application and refreshes the profile', async () => {
    vi.mocked(auth.fetchMe).mockResolvedValue(unverifiedRomain);
    vi.mocked(auth.verifyEmail).mockResolvedValue(undefined);
    renderApp(`/verify-email${LINK}`);

    expect(await screen.findByRole('link', { name: 'Continuer' })).toHaveAttribute('href', '/app');
    await waitFor(() => expect(vi.mocked(auth.fetchMe).mock.calls.length).toBeGreaterThanOrEqual(2));
  });

  it('says the link is invalid or expired, and asks a signed-out visitor to sign in for a new one', async () => {
    vi.mocked(auth.verifyEmail).mockRejectedValue(api('invalid_verification_link', 422));
    renderApp(`/verify-email${LINK}`);

    expect(await screen.findByRole('heading', { name: 'Lien invalide ou expiré' })).toBeInTheDocument();
    expect(screen.getByText(/invalide ou a expiré \(24 heures\)/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute('href', '/login');
    expect(screen.queryByRole('button', { name: /Renvoyer/ })).not.toBeInTheDocument();
  });

  it('lets a signed-in user ask for a new email from the invalid link page', async () => {
    vi.mocked(auth.fetchMe).mockResolvedValue(unverifiedRomain);
    vi.mocked(auth.verifyEmail).mockRejectedValue(api('invalid_verification_link', 422));
    vi.mocked(auth.resendVerification).mockResolvedValue('verification_sent');
    renderApp(`/verify-email${LINK}`);
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: "Renvoyer l'e-mail de vérification" }));

    expect(await screen.findByText('Un nouvel e-mail a été envoyé.')).toBeInTheDocument();
  });

  it('does not call the API for an incomplete link', async () => {
    renderApp('/verify-email?id=abc');

    expect(await screen.findByRole('heading', { name: 'Lien invalide ou expiré' })).toBeInTheDocument();
    expect(auth.verifyEmail).not.toHaveBeenCalled();
  });

  it('reports a network failure differently from an invalid link', async () => {
    vi.mocked(auth.verifyEmail).mockRejectedValue(api('network_error', 0, 'Impossible de joindre le serveur.'));
    renderApp(`/verify-email${LINK}`);

    expect(await screen.findByRole('heading', { name: 'Vérification impossible' })).toBeInTheDocument();
  });
});

describe('verification banner', () => {
  beforeEach(() => {
    vi.mocked(auth.fetchMe).mockResolvedValue(unverifiedRomain);
  });

  it('asks an unverified user to confirm the address on every page of the application', async () => {
    renderApp('/app');

    const banner = await screen.findByRole('region', { name: 'Adresse e-mail à confirmer' });
    expect(banner).toHaveTextContent('romain@example.com');
    expect(banner).toHaveTextContent('recharger votre portefeuille');
  });

  it('is absent for a verified user', async () => {
    vi.mocked(auth.fetchMe).mockResolvedValue(romain);
    renderApp('/app');

    await screen.findByRole('heading', { name: 'Bonjour, Romain Akpo' });
    expect(screen.queryByRole('region', { name: 'Adresse e-mail à confirmer' })).not.toBeInTheDocument();
  });

  it('resends the email and confirms it', async () => {
    vi.mocked(auth.resendVerification).mockResolvedValue('verification_sent');
    renderApp('/app');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: "Renvoyer l'e-mail" }));

    expect(await screen.findByRole('status')).toHaveTextContent('E-mail envoyé à romain@example.com');
  });

  it('explains rate limiting of the resend', async () => {
    vi.mocked(auth.resendVerification).mockRejectedValue(api('too_many_requests', 429));
    renderApp('/app');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: "Renvoyer l'e-mail" }));

    expect(await screen.findByRole('alert')).toHaveTextContent('patientez quelques minutes');
  });

  it('disappears when the server says the address is already verified', async () => {
    vi.mocked(auth.resendVerification).mockResolvedValue('already_verified');
    renderApp('/app');
    const user = userEvent.setup();
    const resend = await screen.findByRole('button', { name: "Renvoyer l'e-mail" });
    // Entre-temps, l'adresse a été confirmée (autre onglet) : la relecture du profil la donne vérifiée.
    vi.mocked(auth.fetchMe).mockResolvedValue(romain);

    await user.click(resend);

    await waitFor(() => expect(screen.queryByRole('region', { name: 'Adresse e-mail à confirmer' })).not.toBeInTheDocument());
  });
});

describe('top-up with an unverified address', () => {
  it('explains why and keeps the payment disabled', async () => {
    vi.mocked(auth.fetchMe).mockResolvedValue(unverifiedRomain);
    renderApp('/app/wallet/recharge');
    const user = userEvent.setup();

    expect(await screen.findByText(/confirmez d'abord votre adresse e-mail/)).toBeInTheDocument();
    await user.type(await screen.findByLabelText('Ou un autre montant (FCFA)'), '5000');

    expect(screen.getByRole('button', { name: /Payer/ })).toBeDisabled();
    expect(payments.createPayment).not.toHaveBeenCalled();
  });

  it('does not show the notice to a verified user', async () => {
    vi.mocked(auth.fetchMe).mockResolvedValue(romain);
    renderApp('/app/wallet/recharge');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Ou un autre montant (FCFA)'), '5000');

    expect(screen.queryByText(/confirmez d'abord votre adresse e-mail/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Payer/ })).toBeEnabled();
  });

  it('maps the server refusal to a clear message', async () => {
    vi.mocked(auth.fetchMe).mockResolvedValue(romain);   // le serveur fait foi : la page croyait l'adresse vérifiée
    vi.mocked(payments.createPayment).mockRejectedValue(api('email_not_verified', 403));
    renderApp('/app/wallet/recharge');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Ou un autre montant (FCFA)'), '5000');
    await user.click(screen.getByRole('button', { name: /Payer/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent("Confirmez d'abord votre adresse e-mail");
  });
});
