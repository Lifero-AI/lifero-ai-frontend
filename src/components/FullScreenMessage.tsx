export default function FullScreenMessage({ children }: { children: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300" role="status">
      {children}
    </main>
  );
}
