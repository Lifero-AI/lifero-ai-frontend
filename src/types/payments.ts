export type PaymentMethod = {
  id: string;
  operator_code: string;
  operator_name: string;
  min_amount: number;
  max_amount: number;
};

export type PaymentCountry = {
  country_code: string;
  country_name: string;
  currency: string;
  methods: PaymentMethod[];
};

export type PaymentMethodsResult = {
  countries: PaymentCountry[];
  /** Valeur d'un crédit en millionièmes de FCFA (1 000 000 = 1 crédit pour 1 FCFA). */
  creditValueMicroXof: number;
};

export type PaymentStatus = 'pending' | 'succeeded' | 'failed' | 'canceled' | 'expired';

export type Payment = {
  id: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
  credits: number;
  method: { country_code: string; operator_code: string; operator_name: string };
  created_at: string;
  /** Uniquement à la création : lien de paiement chez le prestataire. */
  checkout_url?: string;
  expires_at?: string;
  /** Uniquement à la lecture du statut. */
  settled_at?: string | null;
  failure_code?: string | null;
};

export type SimulatedOutcome = 'approved' | 'declined' | 'canceled';
