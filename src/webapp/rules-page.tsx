import { rules } from 'virtual:game-data';

export function RulesPage() {
  return (
    <article
      className="prose max-w-none prose-headings:font-serif prose-headings:font-medium prose-h1:text-3xl prose-h2:text-xl prose-table:text-sm"
      dangerouslySetInnerHTML={{ __html: rules }}
    />
  );
}
