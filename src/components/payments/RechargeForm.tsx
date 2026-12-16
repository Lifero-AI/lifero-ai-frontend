import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { redirectExternal, resolveCheckoutTarget } from '../../lib/checkout';
import { creditsForAmount } from '../../lib/credits';
import { formatAmount, formatNumber } from '../../lib/format';
import { describePaymentError } from '../../lib/paymentErrors';
import { useCurrentUser } from '../../hooks/useAuth';
import { useCreatePayment, usePaymentMethods } from '../../hooks/usePayments';
import { describeError } from '../../lib/formErrors';
import { toApiError } from '../../services/apiError';
import { useContextStore } from '../../stores/contextStore';
import Alert from '../ui/Alert';
import Button from '../ui/Button';

const PRESETS = [1000, 2000, 5000, 10000];

/** Chiffres uniquement : « 5 000 » et « 5000 » donnent 5000 ; tout le reste est rejeté. */
function parseAmount(text: string): number | null {
  const digits = text.replace(/[\s\u00a0\u202f]/g, '');

  return /^\d{1,9}$/.test(digits) ? Number(digits) : null;
}

export default function RechargeForm() {
  const navigate = useNavigate();
  const context = useContextStore((state) => state.activeContext);
  const methods = usePaymentMethods();
  const create = useCreatePayment();
  const { data: me } = useCurrentUser();
  // Recharger exige une adresse vérifiée (ADR-0013) : on le dit avant que l'utilisateur ne remplisse tout le formulaire.
  const unverified = me?.email_verified === false;

  const [countryCode, setCountryCode] = useState<string | null>(null);
  const [methodId, setMethodId] = useState<string | null>(null);
  const [amountText, setAmountText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const intent = useRef<{ signature: string; key: string } | null>(null);

  if (methods.error) {
    return (
      <div className="space-y-3">
        <Alert>{describeError(toApiError(methods.error))}</Alert>
        <Button variant="ghost" onClick={() => void methods.refetch()}>
          Réessayer
        </Button>
      </div>
    );
  }

  if (methods.isPending) {
    return <p className="text-slate-400">Chargement des moyens de paiement…</p>;
  }

  const { countries, creditValueMicroXof } = methods.data;

  if (countries.length === 0) {
    return (
      <Alert>
        Aucun moyen de paiement n&apos;est disponible pour le moment. La recharge sera proposée dès qu&apos;un opérateur sera activé : réessayez plus tard.
      </Alert>
    );
  }

  // Un seul pays, ou un seul opérateur : inutile de demander de choisir.
  const country = countries.find((item) => item.country_code === countryCode) ?? (countries.length === 1 ? countries[0] : null);
  const method = country?.methods.find((item) => item.id === methodId) ?? (country?.methods.length === 1 ? country.methods[0] : null);

  const amount = parseAmount(amountText);
  const outOfRange = method !== null && amount !== null && (amount < method.min_amount || amount > method.max_amount);
  const credits = amount !== null && method !== null && !outOfRange ? creditsForAmount(amount, creditValueMicroXof) : null;
  const canPay = !unverified && method !== null && amount !== null && !outOfRange && credits !== null && credits > 0 && !create.isPending && !redirecting;

  const amountProblem =
    amountText.trim() === ''
      ? null
      : amount === null
        ? 'Saisissez un montant en chiffres, sans décimales.'
        : outOfRange && method
          ? `Le montant doit être compris entre ${formatNumber(method.min_amount)} et ${formatNumber(method.max_amount)} FCFA.`
          : null;

  /** Une clé par intention (moyen + montant) : réessayer après une coupure ne crée jamais un second paiement. */
  const keyFor = (signature: string): string => {
    if (intent.current?.signature !== signature) {
      intent.current = { signature, key: crypto.randomUUID() };
    }

    return intent.current.key;
  };

  const pay = async () => {
    if (!method || amount === null || !canPay) return;

    setError(null);

    try {
      const payment = await create.mutateAsync({ methodId: method.id, amount, key: keyFor(`${method.id}:${amount}`) });
      const target = payment.checkout_url ? resolveCheckoutTarget(payment.checkout_url, window.location.origin) : null;

      if (target === null) {
        setError("Le lien de paiement reçu n'est pas sûr : le paiement n'a pas été ouvert. Réessayez ou contactez le support.");
        return;
      }

      setRedirecting(true);
      if (target.kind === 'internal') {
        navigate(target.to);
      } else {
        redirectExternal(target.url);
      }
    } catch (failure) {
      setError(describePaymentError(failure));
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void pay();
      }}
      className="space-y-8"
    >
      {context ? (
        <p className="text-sm text-slate-400">
          Recharge du portefeuille : <span className="font-medium text-slate-200">{context.label}</span>
        </p>
      ) : null}

      {unverified ? (
        <p role="status" className="rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          Pour recharger, confirmez d&apos;abord votre adresse e-mail : un lien vous a été envoyé à l&apos;inscription. Le bandeau en haut de la page permet d&apos;en redemander un.
        </p>
      ) : null}

      {countries.length > 1 ? (
        <fieldset>
          <legend className="text-sm font-semibold text-white">1. Votre pays</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {countries.map((item) => (
              <label
                key={item.country_code}
                className={`cursor-pointer rounded-lg border px-4 py-2.5 text-sm ${country?.country_code === item.country_code ? 'border-amber-400 bg-amber-400/10 text-white' : 'border-slate-700 text-slate-300 hover:bg-slate-800'}`}
              >
                <input
                  type="radio"
                  name="country"
                  className="sr-only"
                  checked={country?.country_code === item.country_code}
                  onChange={() => {
                    setCountryCode(item.country_code);
                    setMethodId(null);
                  }}
                />
                {item.country_name}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      {country && country.methods.length > 1 ? (
        <fieldset>
          <legend className="text-sm font-semibold text-white">{countries.length > 1 ? '2. ' : '1. '}Votre opérateur Mobile Money</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {country.methods.map((item) => (
              <label
                key={item.id}
                className={`cursor-pointer rounded-lg border px-4 py-2.5 text-sm ${method?.id === item.id ? 'border-amber-400 bg-amber-400/10 text-white' : 'border-slate-700 text-slate-300 hover:bg-slate-800'}`}
              >
                <input type="radio" name="operator" className="sr-only" checked={method?.id === item.id} onChange={() => setMethodId(item.id)} />
                {item.operator_name}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      {method ? (
        <fieldset>
          <legend className="text-sm font-semibold text-white">Montant à recharger</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {PRESETS.filter((value) => value >= method.min_amount && value <= method.max_amount).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setAmountText(String(value))}
                aria-pressed={amount === value}
                className={`rounded-lg border px-4 py-2.5 text-sm ${amount === value ? 'border-amber-400 bg-amber-400/10 text-white' : 'border-slate-700 text-slate-300 hover:bg-slate-800'}`}
              >
                {formatAmount(value, country?.currency ?? 'XOF')}
              </button>
            ))}
          </div>
          <div className="mt-4 max-w-xs">
            <label htmlFor="recharge-amount" className="text-sm text-slate-300">
              Ou un autre montant (FCFA)
            </label>
            <input
              id="recharge-amount"
              inputMode="numeric"
              autoComplete="off"
              value={amountText}
              onChange={(event) => setAmountText(event.target.value)}
              aria-invalid={amountProblem !== null}
              aria-describedby="recharge-hint"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-white focus:outline-2 focus:outline-amber-400"
            />
            <p id="recharge-hint" className={`mt-1 text-xs ${amountProblem ? 'text-red-300' : 'text-slate-500'}`}>
              {amountProblem ?? `Entre ${formatNumber(method.min_amount)} et ${formatNumber(method.max_amount)} FCFA.`}
            </p>
          </div>
        </fieldset>
      ) : null}

      {credits !== null && amount !== null && method ? (
        <p role="status" className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm text-slate-200">
          Vous payez <strong>{formatAmount(amount, country?.currency ?? 'XOF')}</strong> et recevez <strong>{formatNumber(credits)} crédits</strong>. Aucun frais supplémentaire.
        </p>
      ) : null}

      {error ? <Alert>{error}</Alert> : null}

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" loading={create.isPending || redirecting} disabled={!canPay}>
          {redirecting ? 'Redirection…' : create.isPending ? 'Création du paiement…' : amount !== null && !outOfRange ? `Payer ${formatNumber(amount)} FCFA` : 'Payer'}
        </Button>
        <Link to="/app/wallet" className="text-sm text-slate-400 underline underline-offset-4 hover:text-white">
          Annuler
        </Link>
      </div>
      <p className="text-xs text-slate-500">
        Vous serez redirigé vers la page sécurisée de l&apos;opérateur pour valider le paiement. Lifero AI ne voit ni ne conserve votre numéro de téléphone ni votre code secret.
      </p>
    </form>
  );
}
