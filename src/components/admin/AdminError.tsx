import { useQueryClient } from '@tanstack/react-query';
import { describeAdminError } from '../../lib/adminErrors';
import { toApiError } from '../../services/apiError';
import Alert from '../ui/Alert';
import Button from '../ui/Button';

/** Erreur d'une page de la console. Si la vérification de la double authentification a expiré, on propose de la refaire. */
export default function AdminError({ error }: { error: unknown }) {
  const queryClient = useQueryClient();
  const apiError = toApiError(error);

  if (apiError.code === 'mfa_required') {
    return (
      <div className="space-y-3">
        <Alert>Votre vérification de double authentification a expiré.</Alert>
        <Button variant="ghost" onClick={() => void queryClient.invalidateQueries({ queryKey: ['admin', 'mfa'] })}>
          Vérifier à nouveau
        </Button>
      </div>
    );
  }

  return <Alert>{describeAdminError(apiError)}</Alert>;
}
