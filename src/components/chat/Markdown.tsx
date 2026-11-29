import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

/**
 * Rendu des réponses de l'IA. Le HTML brut est ignoré (`skipHtml`) et les adresses dangereuses
 * (`javascript:`...) sont neutralisées par react-markdown : une réponse ne peut pas injecter de code.
 * Les liens s'ouvrent dans un nouvel onglet, sans transmettre la page d'origine.
 */
const components: Components = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="text-amber-300 underline underline-offset-2">
      {children}
    </a>
  ),
  p: ({ children }) => <p className="whitespace-pre-wrap">{children}</p>,
  ul: ({ children }) => <ul className="list-disc space-y-1 pl-6">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal space-y-1 pl-6">{children}</ol>,
  h1: ({ children }) => <h3 className="text-lg font-semibold text-white">{children}</h3>,
  h2: ({ children }) => <h3 className="text-base font-semibold text-white">{children}</h3>,
  h3: ({ children }) => <h4 className="font-semibold text-white">{children}</h4>,
  blockquote: ({ children }) => <blockquote className="border-l-2 border-slate-600 pl-4 text-slate-300">{children}</blockquote>,
  hr: () => <hr className="border-slate-700" />,
  pre: ({ children }) => (
    <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-4 text-xs leading-relaxed [&>code]:bg-transparent [&>code]:p-0">
      {children}
    </pre>
  ),
  code: ({ children }) => <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[0.85em]">{children}</code>,
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border border-slate-700 bg-slate-800/60 px-3 py-2 font-medium">{children}</th>,
  td: ({ children }) => <td className="border border-slate-700 px-3 py-2">{children}</td>,
};

export default function Markdown({ children }: { children: string }) {
  return (
    <div className="space-y-3 break-words text-sm leading-relaxed text-slate-100">
      <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
