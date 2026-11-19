export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-amber-400">Lifero AI</p>
        <h1 className="mt-4 text-4xl font-semibold">Votre espace d'intelligence artificielle.</h1>
        <p className="mt-4 max-w-2xl text-slate-300">
          Socle frontend initial — l'authentification et les espaces seront connectés à l'API Laravel.
        </p>
      </div>
    </main>
  );
}
