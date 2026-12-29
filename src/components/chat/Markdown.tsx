import type { ReactNode } from 'react';

function safeHref(href: string): string | undefined {
  const trimmed = href.trim();
  if (/^(https?:\/\/|mailto:)/i.test(trimmed)) return trimmed;
  if (/^\//.test(trimmed) && !/^\/\//.test(trimmed)) return trimmed;
  return undefined;
}

function inlineMarkdown(text: string, keyPrefix = 'inline'): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));

    if (match[2] && match[3]) {
      const href = safeHref(match[3]);
      nodes.push(href
        ? <a key={`${keyPrefix}-${index}`} href={href} target="_blank" rel="noopener noreferrer nofollow" className="text-amber-300 underline underline-offset-2">{match[2]}</a>
        : <span key={`${keyPrefix}-${index}`}>{match[2]}</span>);
    } else if (match[4]) {
      nodes.push(<code key={`${keyPrefix}-${index}`} className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[0.85em]">{match[4]}</code>);
    } else if (match[5]) {
      nodes.push(<strong key={`${keyPrefix}-${index}`}>{match[5]}</strong>);
    } else if (match[6]) {
      nodes.push(<em key={`${keyPrefix}-${index}`}>{match[6]}</em>);
    }

    lastIndex = pattern.lastIndex;
    index += 1;
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

function splitTableRow(line: string): string[] {
  return line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
}

/**
 * Rendu sécurisé des réponses de l'IA sans dépendance externe.
 * Le HTML brut est rendu comme du texte et les liens dangereux sont neutralisés.
 */
export default function Markdown({ children }: { children: string }) {
  const lines = children.replace(/\r\n?/g, '\n').split('\n');
  const content: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (line.startsWith('```')) {
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index].startsWith('```')) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      content.push(
        <pre key={`code-${index}`} className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-4 text-xs leading-relaxed [&>code]:bg-transparent [&>code]:p-0">
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    if (/^\|.*\|.*$/.test(line.trim()) && index + 1 < lines.length && /^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?$/.test(lines[index + 1].trim())) {
      const headers = splitTableRow(line);
      index += 2;
      const rows: string[][] = [];
      while (index < lines.length && /^\|.*\|.*$/.test(lines[index].trim())) {
        rows.push(splitTableRow(lines[index]));
        index += 1;
      }
      content.push(
        <div key={`table-${index}`} className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead><tr>{headers.map((header, cellIndex) => <th key={cellIndex} className="border border-slate-700 bg-slate-800/60 px-3 py-2 font-medium">{inlineMarkdown(header, `th-${index}-${cellIndex}`)}</th>)}</tr></thead>
            <tbody>{rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex} className="border border-slate-700 px-3 py-2">{inlineMarkdown(cell, `td-${index}-${rowIndex}-${cellIndex}`)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (/^#{1,3}\s/.test(line)) {
      const level = line.match(/^#+/)?.[0].length ?? 1;
      const text = line.replace(/^#{1,3}\s*/, '');
      if (level === 1) content.push(<h3 key={`h-${index}`} className="text-lg font-semibold text-white">{inlineMarkdown(text, `h-${index}`)}</h3>);
      else if (level === 2) content.push(<h3 key={`h-${index}`} className="text-base font-semibold text-white">{inlineMarkdown(text, `h-${index}`)}</h3>);
      else content.push(<h4 key={`h-${index}`} className="font-semibold text-white">{inlineMarkdown(text, `h-${index}`)}</h4>);
      index += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index])) {
        quote.push(lines[index].replace(/^>\s?/, ''));
        index += 1;
      }
      content.push(<blockquote key={`quote-${index}`} className="border-l-2 border-slate-600 pl-4 text-slate-300">{quote.map((text, quoteIndex) => <p key={quoteIndex} className="whitespace-pre-wrap">{inlineMarkdown(text, `quote-${index}-${quoteIndex}`)}</p>)}</blockquote>);
      continue;
    }

    if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      content.push(<hr key={`hr-${index}`} className="border-slate-700" />);
      index += 1;
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^\s*[-*+]\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*[-*+]\s+/, ''));
        index += 1;
      }
      content.push(<ul key={`ul-${index}`} className="list-disc space-y-1 pl-6">{items.map((item, itemIndex) => <li key={itemIndex}>{inlineMarkdown(item, `ul-${index}-${itemIndex}`)}</li>)}</ul>);
      continue;
    }

    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^\s*\d+[.)]\s+/.test(lines[index])) {
        items.push(lines[index].replace(/^\s*\d+[.)]\s+/, ''));
        index += 1;
      }
      content.push(<ol key={`ol-${index}`} className="list-decimal space-y-1 pl-6">{items.map((item, itemIndex) => <li key={itemIndex}>{inlineMarkdown(item, `ol-${index}-${itemIndex}`)}</li>)}</ol>);
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length && lines[index].trim() && !/^#{1,3}\s/.test(lines[index]) && !/^```/.test(lines[index]) && !/^>\s?/.test(lines[index]) && !/^\s*[-*+]\s+/.test(lines[index]) && !/^\s*\d+[.)]\s+/.test(lines[index])) {
      paragraph.push(lines[index]);
      index += 1;
    }
    content.push(<p key={`p-${index}`} className="whitespace-pre-wrap">{paragraph.map((text, paragraphIndex) => <span key={paragraphIndex}>{inlineMarkdown(text, `p-${index}-${paragraphIndex}`)}{paragraphIndex < paragraph.length - 1 ? '\n' : null}</span>)}</p>);
  }

  return (
    <div className="space-y-3 break-words text-sm leading-relaxed text-slate-100">
      {content}
    </div>
  );
}
