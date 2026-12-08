import type { ReactNode } from 'react'

/** Plain reading layout for the terms and privacy pages. */
export function LegalPage({ title, updated, intro, children }: { title: string; updated: string; intro: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[720px] px-5 md:px-8 py-12 md:py-16">
      <h1 className="text-[36px] sm:text-[44px] font-bold leading-[1.05]">{title}</h1>
      <p className="mt-2 text-[13px] text-ink-3">Last updated {updated}</p>
      <p className="mt-6 text-[16px] leading-relaxed text-ink-2">{intro}</p>
      <div className="mt-10 space-y-10 text-[15px] leading-relaxed text-ink-2 [&_h2]:text-[18px] [&_h2]:font-bold [&_h2]:text-ink [&_h2]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_p+p]:mt-3 [&_section]:scroll-mt-24 [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-2">
        {children}
      </div>
    </div>
  )
}
