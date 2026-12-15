import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import { useCurrentUser } from '../hooks/useAuth';

type DemoModel = 'mistral' | 'gemini' | 'openai' | 'anthropic';
type ModelCategory = 'Tous' | 'Rapide' | 'Avancé';

const demoModels: Record<DemoModel, { label: string; provider: string; question: string; answer: string; usage: string }> = {
  mistral: {
    label: 'Mistral',
    provider: 'Mistral AI',
    question: 'Propose un slogan pour une boutique à Cotonou.',
    answer: 'Cotonou, votre style au quotidien. Découvrez une sélection qui vous ressemble, avec un service simple et rapide.',
    usage: 'Démonstration illustrative',
  },
  gemini: {
    label: 'Gemini',
    provider: 'Google',
    question: 'Donne-moi trois idées de contenu pour une petite entreprise.',
    answer: '1. Présenter un produit phare. 2. Partager un conseil utile à vos clients. 3. Montrer les coulisses de votre activité.',
    usage: 'Démonstration illustrative',
  },
  openai: {
    label: 'OpenAI',
    provider: 'OpenAI',
    question: 'Explique simplement ce qu’est une API.',
    answer: 'Une API est un intermédiaire qui permet à deux logiciels de communiquer et d’échanger des informations selon des règles définies.',
    usage: 'Démonstration illustrative',
  },
  anthropic: {
    label: 'Claude',
    provider: 'Anthropic',
    question: 'Aide-moi à organiser un projet en trois étapes.',
    answer: '1. Définir le résultat attendu. 2. Planifier les tâches, les responsables et les délais. 3. Suivre les résultats et ajuster le plan.',
    usage: 'Démonstration illustrative',
  },
};

const providers = [
  { name: 'OpenAI', description: 'Modèles de génération, de raisonnement et de traitement multimodal.' },
  { name: 'Google Gemini', description: 'Modèles polyvalents pour le texte et les usages multimodaux.' },
  { name: 'Anthropic', description: 'Modèles Claude pour l’analyse, la rédaction et le développement.' },
  { name: 'Mistral AI', description: 'Modèles performants pour différents besoins et budgets.' },
];

const modelCards = [
  { name: 'Modèles rapides', category: 'Rapide' as const, description: 'Pour les échanges courants, les assistants et les tâches à fort volume.', tag: 'Réactivité' },
  { name: 'Modèles polyvalents', category: 'Avancé' as const, description: 'Pour la rédaction, l’analyse, la synthèse et les tâches professionnelles.', tag: 'Polyvalence' },
  { name: 'Modèles avancés', category: 'Avancé' as const, description: 'Pour les demandes complexes, le raisonnement et le développement.', tag: 'Performance' },
];

const faqs = [
  {
    question: 'Qu’est-ce que Lifero AI ?',
    answer: 'Lifero AI est une plateforme qui centralise l’accès à plusieurs fournisseurs d’intelligence artificielle depuis une interface unique et une API unifiée.',
  },
  {
    question: 'Dois-je créer un compte chez chaque fournisseur ?',
    answer: 'L’objectif de Lifero AI est de vous permettre d’utiliser les modèles disponibles depuis votre espace Lifero AI, avec une gestion centralisée de l’accès et de la consommation.',
  },
  {
    question: 'Puis-je payer en francs CFA ?',
    answer: 'Oui. La devise de référence de la plateforme est le franc CFA BCEAO (XOF). Les moyens de paiement proposés dépendront du pays et des opérateurs activés.',
  },
  {
    question: 'Lifero AI propose-t-il une API pour les développeurs ?',
    answer: 'Oui. L’espace développeur donnera accès à des clés API, à la documentation, aux limites d’utilisation et au suivi de consommation.',
  },
  {
    question: 'Mes données sont-elles protégées ?',
    answer: 'La plateforme est conçue avec des contrôles d’accès, une séparation des espaces personnels et des organisations, ainsi qu’une gestion sécurisée des identifiants fournisseurs. Les conditions précises de traitement des données seront publiées dans la politique de confidentialité.',
  },
];

/** Calculée une fois au chargement du module : un rendu doit rester pur. */
const currentYear = new Date().getFullYear();

export default function HomePage() {
  const { data: user } = useCurrentUser();
  const [selectedModel, setSelectedModel] = useState<DemoModel>('mistral');
  const [category, setCategory] = useState<ModelCategory>('Tous');
  const [messageCount, setMessageCount] = useState(1000);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentDemo = demoModels[selectedModel];
  const visibleModels = useMemo(
    () => modelCards.filter((model) => category === 'Tous' || model.category === category),
    [category],
  );
  const estimatedTokens = messageCount * 500;

  const startLink = user ? '/app' : '/register';
  const startLabel = user ? 'Ouvrir mon espace' : 'Créer mon compte';

  return (
    <main className="min-h-screen overflow-hidden bg-[#0B0F0C] text-white antialiased">
      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0B0F0C]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link to="/" aria-label="Lifero AI - Accueil" className="flex items-center gap-3">
            <Logo size={48} />
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-white/65 lg:flex" aria-label="Navigation principale">
            <a className="transition hover:text-[#D6B56D]" href="#modeles">Modèles</a>
            <a className="transition hover:text-[#D6B56D]" href="#demonstration">Démonstration</a>
            <a className="transition hover:text-[#D6B56D]" href="#tarification">Tarification</a>
            <a className="transition hover:text-[#D6B56D]" href="#fonctionnement">Comment ça marche</a>
          </nav>

          <div className="hidden items-center gap-3 sm:flex">
            <Link to={user ? '/app' : '/login'} className="rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold text-white/80 transition hover:border-[#D6B56D]/60 hover:text-white">
              {user ? 'Mon espace' : 'Se connecter'}
            </Link>
            <Link to={startLink} className="rounded-full bg-[#D6B56D] px-5 py-2.5 text-sm font-bold text-[#17140D] transition hover:bg-[#E5C982]">
              {startLabel} <span aria-hidden="true">→</span>
            </Link>
          </div>

          <button type="button" onClick={() => setMobileMenuOpen((value) => !value)} className="rounded-lg border border-white/15 px-3 py-2 text-sm text-white sm:hidden" aria-expanded={mobileMenuOpen} aria-label="Ouvrir le menu">
            {mobileMenuOpen ? 'Fermer' : 'Menu'}
          </button>
        </div>
        {mobileMenuOpen && (
          <div className="border-t border-white/10 px-5 py-4 sm:hidden">
            <nav className="flex flex-col gap-4 text-sm text-white/75">
              <a href="#modeles" onClick={() => setMobileMenuOpen(false)}>Modèles</a>
              <a href="#demonstration" onClick={() => setMobileMenuOpen(false)}>Démonstration</a>
              <a href="#tarification" onClick={() => setMobileMenuOpen(false)}>Tarification</a>
              <a href="#fonctionnement" onClick={() => setMobileMenuOpen(false)}>Comment ça marche</a>
              <Link to={user ? '/app' : '/login'}>{user ? 'Mon espace' : 'Se connecter'}</Link>
              <Link to={startLink} className="font-semibold text-[#D6B56D]">{startLabel} →</Link>
            </nav>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative isolate border-b border-white/[0.06] bg-[radial-gradient(ellipse_at_top_right,_rgba(214,181,109,0.13),_transparent_45%),linear-gradient(180deg,#111711_0%,#0B0F0C_100%)]">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-28">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D6B56D]/25 bg-[#D6B56D]/[0.08] px-4 py-2 text-xs font-semibold text-[#E5CD96] sm:text-sm">
              <span className="h-2 w-2 rounded-full bg-[#D6B56D] shadow-[0_0_0_4px_rgba(214,181,109,0.12)]" />
              Plusieurs intelligences artificielles. Un seul espace.
            </div>
            <h1 className="mt-7 max-w-3xl text-4xl font-extrabold leading-[1.04] tracking-[-0.045em] sm:text-5xl lg:text-6xl xl:text-7xl">
              L’intelligence artificielle, <span className="text-[#D6B56D]">réunie en un seul endroit.</span>
            </h1>
            <p className="mt-7 max-w-2xl text-base leading-8 text-white/60 sm:text-lg">
              Accédez à OpenAI, Google Gemini, Anthropic et Mistral depuis une interface unique. Gérez vos conversations, vos crédits et vos intégrations API avec une facturation en francs CFA.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to={startLink} className="rounded-full bg-[#D6B56D] px-7 py-3.5 text-sm font-bold text-[#17140D] shadow-lg shadow-[#D6B56D]/10 transition hover:-translate-y-0.5 hover:bg-[#E5C982]">
                {startLabel} <span aria-hidden="true">→</span>
              </Link>
              <a href="#demonstration" className="rounded-full border border-white/15 px-7 py-3.5 text-sm font-semibold text-white/85 transition hover:border-[#D6B56D]/50 hover:bg-white/[0.04]">
                Voir la démonstration <span aria-hidden="true">↗</span>
              </a>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-white/45 sm:text-sm">
              <span><b className="text-[#D6B56D]">01</b> · Une interface unifiée</span>
              <span><b className="text-[#D6B56D]">02</b> · Crédits en XOF</span>
              <span><b className="text-[#D6B56D]">03</b> · API développeur</span>
            </div>
          </div>

          {/* Playground de démonstration : réponses locales, pas un appel IA réel */}
          <div id="demonstration" className="rounded-[28px] border border-white/10 bg-[#111713] p-4 shadow-2xl shadow-black/40 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D6B56D]/25 bg-[#D6B56D]/10 text-[#D6B56D]">✳</div>
                <div>
                  <p className="text-sm font-semibold">Lifero Playground</p>
                  <p className="text-xs text-white/40">Aperçu de l’expérience</p>
                </div>
              </div>
              <span className="rounded-full border border-[#D6B56D]/20 bg-[#D6B56D]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#D6B56D]">Démo illustrative</span>
            </div>
            <p className="mb-3 mt-5 text-xs font-medium text-white/45">Choisissez un fournisseur</p>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(demoModels) as DemoModel[]).map((key) => (
                <button key={key} type="button" onClick={() => setSelectedModel(key)} className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition ${selectedModel === key ? 'border-[#D6B56D] bg-[#D6B56D] text-[#17140D]' : 'border-white/10 bg-white/[0.03] text-white/60 hover:border-white/25 hover:text-white'}`}>
                  {demoModels[key].label}
                </button>
              ))}
            </div>
            <div className="mt-4 min-h-[220px] rounded-2xl border border-white/[0.06] bg-[#0B100C] p-4 sm:p-5">
              <div className="text-xs font-medium text-white/35">Vous</div>
              <p className="mt-2 text-sm leading-6 text-white/75">{currentDemo.question}</p>
              <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-[#D6B56D]">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#D6B56D]/10">✳</span>
                Lifero AI · {currentDemo.provider}
              </div>
              <p className="mt-2 text-sm leading-7 text-white/85">{currentDemo.answer}</p>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-white/35">
              <span>{currentDemo.usage}</span>
              <span>Les réponses réelles seront générées par l’API Lifero AI.</span>
            </div>
            <Link to={startLink} className="mt-5 flex w-full items-center justify-center rounded-xl bg-[#D6B56D] px-5 py-3.5 text-sm font-bold text-[#17140D] transition hover:bg-[#E5C982]">
              Essayer Lifero AI <span className="ml-2">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Fournisseurs */}
      <section className="border-b border-white/[0.06] bg-[#0D120E]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-12 gap-y-5 px-5 py-8 sm:px-8 lg:justify-between">
          <span className="w-full text-center text-[10px] font-bold uppercase tracking-[0.22em] text-white/30 lg:w-auto lg:text-left">Un accès centralisé à</span>
          {providers.map((provider) => <span key={provider.name} title={provider.description} className="text-sm font-bold tracking-tight text-white/50 transition hover:text-[#D6B56D]">{provider.name}</span>)}
        </div>
      </section>

      {/* Vidéos */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#D6B56D]">Découvrir Lifero AI</p>
          <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Une expérience pensée pour aller à l’essentiel.</h2>
          <p className="mt-4 text-base leading-7 text-white/50">Découvrez bientôt les démonstrations de l’interface, des paiements et de l’intégration API.</p>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            ['01', 'Explorer les modèles', 'Comparer les capacités et choisir le modèle adapté à votre tâche.'],
            ['02', 'Gérer ses crédits', 'Suivre les dépenses et recharger son portefeuille en XOF.'],
            ['03', 'Intégrer l’API', 'Connecter vos applications à une interface API unifiée.'],
          ].map(([number, title, description]) => (
            <div key={number} className="group rounded-2xl border border-white/10 bg-[#111713] p-6 transition hover:-translate-y-1 hover:border-[#D6B56D]/40">
              <span className="text-sm font-bold text-[#D6B56D]">{number}</span>
              <h3 className="mt-8 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-white/45">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Modèles */}
      <section id="modeles" className="border-y border-white/[0.06] bg-[#101610]">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#D6B56D]">Catalogue IA</p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Le bon modèle pour chaque besoin.</h2>
            <p className="mt-4 text-base leading-7 text-white/50">Explorez les modèles proposés par nos fournisseurs partenaires. Les disponibilités et tarifs seront affichés depuis le catalogue actualisé.</p>
          </div>
          <div className="mt-9 flex flex-wrap justify-center gap-2">
            {(['Tous', 'Rapide', 'Avancé'] as ModelCategory[]).map((item) => (
              <button key={item} type="button" onClick={() => setCategory(item)} className={`rounded-full border px-5 py-2.5 text-xs font-semibold transition ${category === item ? 'border-[#D6B56D] bg-[#D6B56D] text-[#17140D]' : 'border-white/10 bg-transparent text-white/55 hover:border-white/25 hover:text-white'}`}>
                {item}
              </button>
            ))}
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleModels.map((model) => (
              <article key={model.name} className="rounded-2xl border border-white/10 bg-[#0B0F0C] p-6 transition hover:-translate-y-1 hover:border-[#D6B56D]/40">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold">{model.name}</h3>
                    <p className="mt-1 text-xs text-white/40">Catalogue multi-fournisseurs</p>
                  </div>
                  <span className="rounded-full bg-[#D6B56D]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#D6B56D]">{model.tag}</span>
                </div>
                <p className="mt-6 min-h-[52px] text-sm leading-6 text-white/50">{model.description}</p>
                <div className="mt-6 flex items-center justify-between border-t border-white/[0.08] pt-4">
                  <span className="text-xs text-white/35">Tarif selon le modèle</span>
                  <Link to={startLink} className="text-sm font-semibold text-[#D6B56D] hover:text-[#E5C982]">Explorer <span aria-hidden="true">→</span></Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Calculateur */}
      <section id="tarification" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="grid gap-10 rounded-[28px] border border-[#D6B56D]/20 bg-[radial-gradient(ellipse_at_top_right,_rgba(214,181,109,0.12),_transparent_45%),#111713] p-6 sm:p-10 lg:grid-cols-2 lg:items-center lg:p-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#D6B56D]">Maîtrisez votre consommation</p>
            <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">Anticipez votre volume d’utilisation.</h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-white/50 sm:text-base">Estimez le volume de traitement de votre application. Le coût exact sera calculé à partir du modèle sélectionné, des tokens consommés et des tarifs en vigueur.</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0B0F0C]/80 p-5 sm:p-7">
            <label htmlFor="message-count" className="text-sm font-medium text-white/75">Nombre de messages estimés par mois</label>
            <input id="message-count" type="number" min="0" step="100" value={messageCount} onChange={(event) => setMessageCount(Math.max(0, Number(event.target.value) || 0))} className="mt-3 w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-lg font-semibold text-white outline-none transition focus:border-[#D6B56D]/60" />
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-5">
              <div>
                <p className="text-xs text-white/40">Volume indicatif</p>
                <p className="mt-1 text-2xl font-bold text-[#D6B56D]">{estimatedTokens.toLocaleString('fr-FR')} <span className="text-sm font-medium text-white/50">tokens*</span></p>
              </div>
              <Link to={startLink} className="rounded-full bg-[#D6B56D] px-5 py-3 text-xs font-bold text-[#17140D] transition hover:bg-[#E5C982]">Voir les tarifs →</Link>
            </div>
            <p className="mt-4 text-[11px] leading-5 text-white/35">* Hypothèse indicative de 500 tokens par message. Ce volume n’est pas un devis. Les tarifs seront fournis par le catalogue Lifero AI.</p>
          </div>
        </div>
      </section>

      {/* Fonctionnement */}
      <section id="fonctionnement" className="border-y border-white/[0.06] bg-[#101610]">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#D6B56D]">Démarrage simple</p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">De votre compte à votre première requête.</h2>
            <p className="mt-4 text-base leading-7 text-white/50">Un parcours clair, que vous soyez particulier, organisation ou développeur.</p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['01', 'Créez votre espace', 'Inscrivez-vous et choisissez votre espace personnel ou organisationnel.'],
              ['02', 'Choisissez un modèle', 'Explorez les modèles IA disponibles selon votre besoin.'],
              ['03', 'Alimentez votre solde', 'Rechargez vos crédits avec les moyens de paiement disponibles dans votre pays.'],
              ['04', 'Utilisez ou intégrez', 'Discutez depuis l’interface ou connectez vos applications avec l’API.'],
            ].map(([number, title, description]) => (
              <article key={number} className="rounded-2xl border border-white/10 bg-[#0B0F0C] p-6">
                <span className="text-3xl font-extrabold tracking-tight text-[#D6B56D]">{number}</span>
                <h3 className="mt-6 text-base font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-white/45">{description}</p>
              </article>
            ))}
          </div>
          <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#090D0A] p-5 sm:p-7">
            <div className="mb-4 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-white/45">EXEMPLE D’INTÉGRATION API</span>
              <span className="rounded-full border border-[#D6B56D]/20 px-3 py-1 text-[10px] font-bold text-[#D6B56D]">OpenAI-compatible</span>
            </div>
            <pre className="overflow-x-auto text-xs leading-7 text-white/75 sm:text-sm"><code><span className="text-[#D6B56D]">from</span> openai <span className="text-[#D6B56D]">import</span> OpenAI{'\n'}{'\n'}client = OpenAI({'\n'}    api_key=<span className="text-[#D6B56D]">"lf_sk_votre_cle"</span>,{'\n'}    base_url=<span className="text-[#D6B56D]">"https://api.lifero.ai/v1"</span>{'\n'}){'\n'}{'\n'}response = client.chat.completions.create({'\n'}    model=<span className="text-[#D6B56D]">"modele-disponible"</span>,{'\n'}    messages=[{'{'}<span className="text-[#D6B56D]">"role"</span>: <span className="text-[#D6B56D]">"user"</span>, <span className="text-[#D6B56D]">"content"</span>: <span className="text-[#D6B56D]">"Bonjour"</span>{'}'}]{'\n'})</code></pre>
            <p className="mt-4 text-[11px] text-white/35">Exemple de contrat cible. L’endpoint et le format seront activés après validation de l’API développeur.</p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#D6B56D]">FAQ</p>
          <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Vos questions, nos réponses.</h2>
          <p className="mt-4 text-base text-white/50">Les informations essentielles pour commencer avec Lifero AI.</p>
        </div>
        <div className="mx-auto mt-10 max-w-3xl divide-y divide-white/10">
          {faqs.map((faq, index) => (
            <div key={faq.question} className="py-5">
              <button type="button" onClick={() => setOpenFaq(openFaq === index ? null : index)} className="flex w-full items-center justify-between gap-5 text-left text-sm font-semibold text-white/85 transition hover:text-[#D6B56D]" aria-expanded={openFaq === index}>
                {faq.question}<span className="text-xl font-normal text-[#D6B56D]">{openFaq === index ? '−' : '+'}</span>
              </button>
              {openFaq === index && <p className="max-w-2xl pt-3 text-sm leading-7 text-white/50">{faq.answer}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 lg:pb-24">
        <div className="relative overflow-hidden rounded-[28px] border border-[#D6B56D]/25 bg-[radial-gradient(ellipse_at_top,_rgba(214,181,109,0.18),_transparent_60%),#171A13] px-6 py-14 text-center sm:px-12 sm:py-16">
          <div className="relative mx-auto max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#D6B56D]">Lifero AI</p>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">Prêt à réunir vos intelligences artificielles ?</h2>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-white/55 sm:text-base">Un espace unique pour explorer les modèles, maîtriser vos coûts et construire avec l’intelligence artificielle.</p>
            <Link to={startLink} className="mt-8 inline-flex items-center rounded-full bg-[#D6B56D] px-8 py-4 text-sm font-bold text-[#17140D] transition hover:-translate-y-0.5 hover:bg-[#E5C982]">
              {user ? 'Accéder à mon espace' : 'Créer mon compte'} <span className="ml-2">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#080B09]">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-9 text-xs text-white/40 sm:px-8 md:flex-row md:items-center md:justify-between">
          <Link to="/" className="flex items-center gap-3 text-white/75">
            <Logo size={30} />
            <span className="text-white/30">L’intelligence, réunie.</span>
          </Link>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Link to="/legal/terms" className="transition hover:text-[#D6B56D]">Conditions d’utilisation</Link>
            <Link to="/legal/privacy" className="transition hover:text-[#D6B56D]">Confidentialité</Link>
            <a href="mailto:hello@lifero.ai" className="transition hover:text-[#D6B56D]">Contact</a>
          </div>
          <p>© {currentYear} Lifero AI. Tous droits réservés.</p>
        </div>
      </footer>
    </main>
  );
}
