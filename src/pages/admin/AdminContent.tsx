import { EmptyState, PageHeader, Panel } from '@/components/ui/primitives'
import { Async } from '@/components/app/kit'
import type { AdminArticle } from '@/lib/api'
import { useApi } from '@/lib/useApi'

/** Learning content (library articles), read-only. */
export default function AdminContent() {
  const { data, loading, error, reload } = useApi<{ articles: AdminArticle[] }>('/admin/content')
  const articles = data?.articles ?? []
  return (
    <div>
      <PageHeader title="Learning content" description="Library articles, read-only. Each shows who reviewed it and when." />
      <Async loading={loading} error={error} onRetry={reload}>
        {articles.length === 0 ? <EmptyState title="No library articles yet" body="Articles appear here once the library is seeded." /> : (
          <Panel className="overflow-x-auto">
            <table className="w-full text-[13.5px]">
              <thead className="text-left text-[12px] text-ink-3">
                <tr className="border-b border-line">{['Title', 'Subject', 'Length', 'Reviewed', 'Reviewer'].map(h => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {articles.map(a => (
                  <tr key={a.id} className="border-b border-line last:border-0 align-top">
                    <td className="px-4 py-2.5"><div>{a.title}</div><div className="text-[12px] text-ink-3 mt-0.5 line-clamp-2">{a.summary}</div></td>
                    <td className="px-4 py-2.5 text-ink-2">{a.subject}</td>
                    <td className="px-4 py-2.5 font-mono tabular">{a.minutes} min</td>
                    <td className="px-4 py-2.5 text-ink-2">{a.reviewedOn}</td>
                    <td className="px-4 py-2.5 text-ink-2">{a.reviewer}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        )}
      </Async>
    </div>
  )
}
