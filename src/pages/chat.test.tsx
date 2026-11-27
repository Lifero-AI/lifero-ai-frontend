import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { formatCredits } from '../lib/format';
import { ApiError } from '../services/apiError';
import * as auth from '../services/auth';
import * as catalog from '../services/catalog';
import * as conversations from '../services/conversations';
import * as walletService from '../services/wallet';
import { useChatStore } from '../stores/chatStore';
import { useContextStore } from '../stores/contextStore';
import { aiModel } from '../test/catalogFixtures';
import { chatMessage, conversation, sendResult } from '../test/chatFixtures';
import { acmeContext, personalContext, personalWallet, romain } from '../test/fixtures';
import { renderApp } from '../test/render';

vi.mock('../services/auth');
vi.mock('../services/wallet');
vi.mock('../services/catalog');
vi.mock('../services/conversations');

const sonnet = aiModel({ id: 'anthropic/claude-sonnet-5-5', display_name: 'Claude Sonnet 5.5' });
const haiku = aiModel({ id: 'anthropic/claude-haiku-5-5', display_name: 'Claude Haiku 5.5' });

const api = (code: string, status: number, message = 'Erreur', details: Record<string, string[]> = {}) =>
  new ApiError({ message, code, status, details });

beforeEach(() => {
  useContextStore.setState({ activeContext: null });
  useChatStore.setState({ selectedModel: null });
  vi.mocked(auth.fetchMe).mockResolvedValue(romain);
  vi.mocked(auth.fetchContexts).mockResolvedValue([personalContext, acmeContext]);
  vi.mocked(walletService.fetchWallet).mockResolvedValue(personalWallet);
  vi.mocked(walletService.fetchTransactions).mockResolvedValue({ transactions: [], nextCursor: null });
  vi.mocked(catalog.fetchModels).mockResolvedValue({ models: [sonnet, haiku], pricingUpdatedAt: '2026-11-23T08:00:00Z' });
  vi.mocked(conversations.listConversations).mockResolvedValue({ conversations: [], nextCursor: null });
  vi.mocked(conversations.getConversation).mockRejectedValue(api('not_found', 404, 'Ressource introuvable.'));
});

async function typeMessage(text: string) {
  const user = userEvent.setup();
  const box = await screen.findByLabelText('Votre message');
  // La saisie est désactivée tant que le catalogue des modèles n'est pas chargé : on attend qu'elle soit active.
  await waitFor(() => expect(box).toBeEnabled());
  await user.type(box, text);
  return user;
}

describe('conversation list', () => {
  it('is reachable from the navigation and shows an empty state', async () => {
    renderApp('/app');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('link', { name: 'Chat' }));

    expect(await screen.findByText('Comment puis-je vous aider ?')).toBeInTheDocument();
    expect(await screen.findByText('Aucune conversation pour le moment.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nouvelle conversation' })).toHaveAttribute('href', '/app/chat');
  });

  it('lists conversations, falling back to a default title, and opens one with its messages', async () => {
    vi.mocked(conversations.listConversations).mockResolvedValue({
      conversations: [conversation({ id: 'c-1', title: 'Idées de nom' }), conversation({ id: 'c-2', title: null })],
      nextCursor: null,
    });
    vi.mocked(conversations.getConversation).mockResolvedValue(
      conversation({
        id: 'c-1',
        title: 'Idées de nom',
        messages: [
          chatMessage({ id: 'm1', role: 'user', content: 'Propose un nom' }),
          chatMessage({ id: 'm2', role: 'assistant', content: 'Voici **trois** idées.', model: sonnet.id, credits_charged: 9, finish_reason: 'stop' }),
        ],
      }),
    );
    renderApp('/app/chat');
    const user = userEvent.setup();

    expect(await screen.findByRole('link', { name: /Idées de nom/ })).toHaveAttribute('href', '/app/chat/c-1');
    expect(screen.getAllByRole('link', { name: /Nouvelle conversation/ }).length).toBeGreaterThanOrEqual(2);

    await user.click(screen.getByRole('link', { name: /Idées de nom/ }));

    const log = await screen.findByRole('log', { name: 'Conversation' });
    expect(await within(log).findByText('Propose un nom')).toBeInTheDocument();
    expect(within(log).getByText('trois').tagName).toBe('STRONG');
    expect(within(log).getByText('Claude Sonnet 5.5')).toBeInTheDocument();
    expect(within(log).getByText(formatCredits(9))).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Idées de nom' })).toBeInTheDocument();
  });

  it('loads the next page of conversations with the cursor', async () => {
    vi.mocked(conversations.listConversations)
      .mockResolvedValueOnce({ conversations: [conversation({ id: 'c-2', title: 'Récente' })], nextCursor: 'CUR-1' })
      .mockResolvedValueOnce({ conversations: [conversation({ id: 'c-1', title: 'Ancienne' })], nextCursor: null });
    renderApp('/app/chat');
    const user = userEvent.setup();

    await screen.findByText('Récente');
    await user.click(screen.getByRole('button', { name: 'Charger plus' }));

    expect(await screen.findByText('Ancienne')).toBeInTheDocument();
    expect(conversations.listConversations).toHaveBeenLastCalledWith('CUR-1');
  });

  it('reports a conversation that does not exist in this space', async () => {
    renderApp('/app/chat/inconnue');

    expect(await screen.findByText(/n'existe pas ou n'est pas disponible dans cet espace/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Démarrer une nouvelle conversation' })).toHaveAttribute('href', '/app/chat');
  });

  it('deletes a conversation only after an explicit confirmation', async () => {
    vi.mocked(conversations.listConversations).mockResolvedValue({ conversations: [conversation({ id: 'c-1', title: 'À effacer' })], nextCursor: null });
    vi.mocked(conversations.deleteConversation).mockResolvedValue();
    renderApp('/app/chat');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: /Supprimer la conversation « À effacer »/ }));
    expect(screen.getByText(/Supprimer définitivement « À effacer »/)).toBeInTheDocument();
    expect(conversations.deleteConversation).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByText(/Supprimer définitivement/)).not.toBeInTheDocument();
    expect(conversations.deleteConversation).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /Supprimer la conversation/ }));
    await user.click(screen.getByRole('button', { name: 'Supprimer' }));

    await waitFor(() => expect(conversations.deleteConversation).toHaveBeenCalledWith('c-1'));
  });

  it('leaves the conversation page when the open conversation is deleted', async () => {
    vi.mocked(conversations.listConversations).mockResolvedValue({ conversations: [conversation({ id: 'c-1', title: 'Ouverte' })], nextCursor: null });
    vi.mocked(conversations.getConversation).mockResolvedValue(conversation({ id: 'c-1', title: 'Ouverte', messages: [] }));
    vi.mocked(conversations.deleteConversation).mockResolvedValue();
    const { router } = renderApp('/app/chat/c-1');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: /Supprimer la conversation « Ouverte »/ }));
    await user.click(screen.getByRole('button', { name: 'Supprimer' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/app/chat'));
  });

  it('keeps the confirmation open and explains a failed deletion', async () => {
    vi.mocked(conversations.listConversations).mockResolvedValue({ conversations: [conversation({ id: 'c-1', title: 'Rebelle' })], nextCursor: null });
    vi.mocked(conversations.deleteConversation).mockRejectedValue(api('internal_error', 500, 'Une erreur interne est survenue.'));
    renderApp('/app/chat');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: /Supprimer la conversation/ }));
    await user.click(screen.getByRole('button', { name: 'Supprimer' }));

    expect(await screen.findByText(/Une erreur interne est survenue/)).toBeInTheDocument();
    expect(screen.getByText(/Supprimer définitivement « Rebelle »/)).toBeInTheDocument();
  });
});

describe('sending messages', () => {
  it('starts a conversation with the first message, then opens it with both messages', async () => {
    vi.mocked(conversations.createConversation).mockResolvedValue(conversation({ id: 'c-new', title: null }));
    vi.mocked(conversations.sendMessage).mockResolvedValue(sendResult('  Écris un poème  ', 'Voici un poème.', { conversation: conversation({ id: 'c-new', title: 'Écris un poème' }) }));
    // Le serveur renvoie la conversation enregistrée si la page la redemande.
    vi.mocked(conversations.getConversation).mockResolvedValue(
      conversation({
        id: 'c-new',
        title: 'Écris un poème',
        messages: [
          chatMessage({ id: 'u1', role: 'user', content: 'Écris un poème' }),
          chatMessage({ id: 'a1', role: 'assistant', content: 'Voici un poème.', model: sonnet.id, credits_charged: 9, finish_reason: 'stop' }),
        ],
      }),
    );
    const { router } = renderApp('/app/chat');
    const user = await typeMessage('  Écris un poème  ');
    const walletCalls = vi.mocked(walletService.fetchWallet).mock.calls.length;

    await user.click(screen.getByRole('button', { name: 'Envoyer' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/app/chat/c-new'));
    expect(conversations.createConversation).toHaveBeenCalledWith({ model: sonnet.id });
    expect(conversations.sendMessage).toHaveBeenCalledWith('c-new', { content: 'Écris un poème', model: sonnet.id }, expect.stringMatching(/^[0-9a-f-]{36}$/));

    // On attend le texte lui-même : la page est remontée pendant la navigation, un journal capturé avant serait périmé.
    expect(await screen.findByText('Voici un poème.')).toBeInTheDocument();
    const log = screen.getByRole('log', { name: 'Conversation' });
    expect(within(log).getByText('Écris un poème')).toBeInTheDocument();
    expect(screen.getByLabelText('Votre message')).toHaveValue('');
    await waitFor(() => expect(vi.mocked(walletService.fetchWallet).mock.calls.length).toBeGreaterThan(walletCalls));
  });

  it('shows the message at once and a waiting indicator while the model answers', async () => {
    vi.mocked(conversations.getConversation).mockResolvedValue(conversation({ id: 'c-1', messages: [] }));
    let answer!: (value: ReturnType<typeof sendResult>) => void;
    vi.mocked(conversations.sendMessage).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    renderApp('/app/chat/c-1');
    const user = await typeMessage('Question lente');

    await user.click(screen.getByRole('button', { name: 'Envoyer' }));

    expect(await screen.findByText('Le modèle réfléchit…')).toBeInTheDocument();
    expect(screen.getByText('Question lente')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Envoi…' })).toBeDisabled();
    expect(screen.getByLabelText('Votre message')).toHaveValue('');

    answer(sendResult('Question lente', 'Réponse enfin.', { conversation: conversation({ id: 'c-1' }) }));

    expect(await screen.findByText('Réponse enfin.')).toBeInTheDocument();
    expect(screen.queryByText('Le modèle réfléchit…')).not.toBeInTheDocument();
  });

  it('uses a new idempotency key for every send', async () => {
    vi.mocked(conversations.getConversation).mockResolvedValue(conversation({ id: 'c-1', messages: [] }));
    vi.mocked(conversations.sendMessage).mockImplementation(async (_id, payload) => sendResult(payload.content, 'ok', { conversation: conversation({ id: 'c-1' }) }));
    renderApp('/app/chat/c-1');
    const user = await typeMessage('Un');
    await user.click(screen.getByRole('button', { name: 'Envoyer' }));
    await screen.findAllByText('ok');
    await user.type(screen.getByLabelText('Votre message'), 'Deux');
    await user.click(screen.getByRole('button', { name: 'Envoyer' }));

    await waitFor(() => expect(conversations.sendMessage).toHaveBeenCalledTimes(2));
    const keys = vi.mocked(conversations.sendMessage).mock.calls.map((call) => call[2]);
    expect(new Set(keys).size).toBe(2);
  });

  it('sends with Enter, adds a line with Shift+Enter and refuses empty messages', async () => {
    vi.mocked(conversations.getConversation).mockResolvedValue(conversation({ id: 'c-1', messages: [] }));
    vi.mocked(conversations.sendMessage).mockResolvedValue(sendResult('ligne 1\nligne 2', 'reçu', { conversation: conversation({ id: 'c-1' }) }));
    renderApp('/app/chat/c-1');
    const user = userEvent.setup();
    const box = await screen.findByLabelText('Votre message');

    expect(screen.getByRole('button', { name: 'Envoyer' })).toBeDisabled();
    await user.type(box, '   ');
    expect(screen.getByRole('button', { name: 'Envoyer' })).toBeDisabled();
    await user.keyboard('{Enter}');
    expect(conversations.sendMessage).not.toHaveBeenCalled();

    await user.clear(box);
    await user.type(box, 'ligne 1');
    await user.keyboard('{Shift>}{Enter}{/Shift}');
    await user.type(box, 'ligne 2');
    expect(box).toHaveValue('ligne 1\nligne 2');
    expect(conversations.sendMessage).not.toHaveBeenCalled();

    await user.keyboard('{Enter}');
    await waitFor(() => expect(conversations.sendMessage).toHaveBeenCalledOnce());
    expect(vi.mocked(conversations.sendMessage).mock.calls[0][1].content).toBe('ligne 1\nligne 2');
  });

  it('defaults to the first catalogue model, honours the choice, and shows the price', async () => {
    vi.mocked(conversations.getConversation).mockResolvedValue(conversation({ id: 'c-1', model: null, messages: [] }));
    vi.mocked(conversations.sendMessage).mockResolvedValue(sendResult('Salut', 'ok', { conversation: conversation({ id: 'c-1' }) }));
    renderApp('/app/chat/c-1');
    const user = userEvent.setup();

    const select = await screen.findByLabelText('Modèle');
    await waitFor(() => expect(select).toHaveValue(sonnet.id));
    expect(screen.getByText(/crédits \/ M jetons · 1 crédit minimum/)).toBeInTheDocument();

    await user.selectOptions(select, haiku.id);
    await user.type(screen.getByLabelText('Votre message'), 'Salut');
    await user.click(screen.getByRole('button', { name: 'Envoyer' }));

    await waitFor(() => expect(conversations.sendMessage).toHaveBeenCalled());
    expect(vi.mocked(conversations.sendMessage).mock.calls[0][1].model).toBe(haiku.id);
  });

  it('continues a conversation with the model it last used', async () => {
    vi.mocked(conversations.getConversation).mockResolvedValue(
      conversation({ id: 'c-1', model: { id: haiku.id, display_name: 'Claude Haiku 5.5' }, messages: [] }),
    );
    renderApp('/app/chat/c-1');

    await waitFor(() => expect(screen.getByLabelText('Modèle')).toHaveValue(haiku.id));
  });

  it('tells the user when the history sent to the model was shortened or could not be stored', async () => {
    vi.mocked(conversations.getConversation).mockResolvedValue(conversation({ id: 'c-1', messages: [] }));
    vi.mocked(conversations.sendMessage).mockResolvedValue(
      sendResult('Q', 'R', { conversation: conversation({ id: 'c-1' }), historyTruncated: true, persisted: false }),
    );
    renderApp('/app/chat/c-1');
    const user = await typeMessage('Q');

    await user.click(screen.getByRole('button', { name: 'Envoyer' }));

    expect(await screen.findByText(/seuls les échanges les plus récents sont transmis/)).toBeInTheDocument();
    expect(screen.getByText(/n'a pas pu être enregistrée dans l'historique/)).toBeInTheDocument();
  });

  it('copies an answer to the clipboard', async () => {
    vi.mocked(conversations.getConversation).mockResolvedValue(
      conversation({ id: 'c-1', messages: [chatMessage({ id: 'a', role: 'assistant', content: 'À copier', model: sonnet.id, credits_charged: 3 })] }),
    );
    renderApp('/app/chat/c-1');
    // userEvent installe son propre presse-papiers : on l'espionne après son initialisation.
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');

    await user.click(await screen.findByRole('button', { name: 'Copier la réponse' }));

    expect(writeText).toHaveBeenCalledWith('À copier');
    expect(await screen.findByText('Copié')).toBeInTheDocument();
  });
});

describe('when sending fails', () => {
  async function failWith(error: ApiError, content = 'Ma question') {
    vi.mocked(conversations.getConversation).mockResolvedValue(conversation({ id: 'c-1', messages: [] }));
    vi.mocked(conversations.sendMessage).mockRejectedValue(error);
    renderApp('/app/chat/c-1');
    const user = await typeMessage(content);
    await user.click(screen.getByRole('button', { name: 'Envoyer' }));
    return user;
  }

  it('explains insufficient credits with the figures, offers the wallet and keeps the draft', async () => {
    await failWith(api('insufficient_credits', 402, 'Crédits insuffisants', { required: 12 as never, available: 3 as never }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('crédits sont insuffisants');
    expect(alert.textContent).toContain("Vous n'avez pas été facturé");
    expect(screen.getByRole('link', { name: 'Voir mon portefeuille' })).toHaveAttribute('href', '/app/wallet');
    expect(screen.getByLabelText('Votre message')).toHaveValue('Ma question');
    expect(screen.queryByText('Le modèle réfléchit…')).not.toBeInTheDocument();
  });

  it('shows the server message for a provider failure (never billed) and keeps the draft', async () => {
    await failWith(api('provider_unavailable', 502, "Le fournisseur d'IA est momentanément indisponible. Vous n'avez pas été facturé."));

    expect(await screen.findByText(/momentanément indisponible\. Vous n'avez pas été facturé/)).toBeInTheDocument();
    expect(screen.getByLabelText('Votre message')).toHaveValue('Ma question');
    expect(screen.getByRole('button', { name: 'Envoyer' })).toBeEnabled();
  });

  it.each([
    ['model_unavailable', 404, /modèle n'est pas disponible/],
    ['forbidden', 403, /pas la permission d'utiliser l'IA/],
    ['context_window_exceeded', 422, /trop longue pour ce modèle/],
  ])('maps %s to a clear message', async (code, status, expected) => {
    await failWith(api(code, status));

    expect(await screen.findByRole('alert')).toHaveTextContent(expected);
    expect(screen.getByLabelText('Votre message')).toHaveValue('Ma question');
  });

  it('asks the user to wait when rate limited', async () => {
    await failWith(api('too_many_requests', 429, 'Trop de requêtes.'));

    expect(await screen.findByText(/Trop de tentatives|Trop de requêtes/)).toBeInTheDocument();
  });

  it('on a lost connection, reloads the conversation to see whether the message was processed', async () => {
    await failWith(api('network_error', 0 as never, 'Impossible de joindre le serveur.'));

    expect(await screen.findByText(/connexion a été interrompue/)).toBeInTheDocument();
    await waitFor(() => expect(vi.mocked(conversations.getConversation).mock.calls.length).toBeGreaterThanOrEqual(2));
    expect(screen.getByLabelText('Votre message')).toHaveValue('Ma question');
  });

  it('lets the user retry after a failure and shows the message only once', async () => {
    vi.mocked(conversations.getConversation).mockResolvedValue(conversation({ id: 'c-1', messages: [] }));
    vi.mocked(conversations.sendMessage)
      .mockRejectedValueOnce(api('provider_unavailable', 502, "Indisponible. Vous n'avez pas été facturé."))
      .mockResolvedValueOnce(sendResult('Ma question', 'Enfin !', { conversation: conversation({ id: 'c-1' }) }));
    renderApp('/app/chat/c-1');
    const user = await typeMessage('Ma question');

    await user.click(screen.getByRole('button', { name: 'Envoyer' }));
    await screen.findByText(/Indisponible/);
    await user.click(screen.getByRole('button', { name: 'Envoyer' }));

    expect(await screen.findByText('Enfin !')).toBeInTheDocument();
    expect(screen.queryByText(/Indisponible/)).not.toBeInTheDocument();
    expect(screen.getAllByText('Ma question')).toHaveLength(1);
  });

  it('reuses the conversation created by a failed first attempt instead of creating another', async () => {
    vi.mocked(conversations.createConversation).mockResolvedValue(conversation({ id: 'c-new', title: null }));
    vi.mocked(conversations.sendMessage)
      .mockRejectedValueOnce(api('insufficient_credits', 402, 'Crédits insuffisants'))
      .mockResolvedValueOnce(sendResult('Ma question', 'Réponse.', { conversation: conversation({ id: 'c-new' }) }));
    renderApp('/app/chat');
    const user = await typeMessage('Ma question');

    await user.click(screen.getByRole('button', { name: 'Envoyer' }));
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Envoyer' }));

    await waitFor(() => expect(conversations.sendMessage).toHaveBeenCalledTimes(2));
    expect(conversations.createConversation).toHaveBeenCalledOnce();
    expect(vi.mocked(conversations.sendMessage).mock.calls.map((call) => call[0])).toEqual(['c-new', 'c-new']);
  });
});

describe('spaces and availability', () => {
  it('goes back to a fresh chat and reloads the list when the space changes', async () => {
    vi.mocked(conversations.getConversation).mockResolvedValue(conversation({ id: 'c-1', messages: [] }));
    const { router } = renderApp('/app/chat/c-1');
    const user = userEvent.setup();
    await screen.findByLabelText('Votre message');
    await screen.findByRole('option', { name: 'Acme SARL' });
    const listCalls = vi.mocked(conversations.listConversations).mock.calls.length;

    await user.selectOptions(screen.getByLabelText('Espace'), acmeContext.id);

    await waitFor(() => expect(router.state.location.pathname).toBe('/app/chat'));
    await waitFor(() => expect(vi.mocked(conversations.listConversations).mock.calls.length).toBeGreaterThan(listCalls));
  });

  it('disables the composer and says so when no model is available', async () => {
    vi.mocked(catalog.fetchModels).mockResolvedValue({ models: [], pricingUpdatedAt: null });
    renderApp('/app/chat');

    expect(await screen.findByText(/Aucun modèle n'est disponible pour le moment : le chat est temporairement indisponible/)).toBeInTheDocument();
    expect(screen.getByLabelText('Votre message')).toBeDisabled();
  });

  it('shows the available credits', async () => {
    renderApp('/app/chat');

    expect(await screen.findByText(/Crédits disponibles/)).toBeInTheDocument();
  });
});
