import Link from 'next/link'
import type { ReactNode } from 'react'
import type { ContentBlock } from '@/libs/blogs/mongo'
import TyrePriceCalculator from '@/components/blogpage/TyrePriceCalculator'
import TyrePressureColdCalculator from '@/components/blogpage/TyrePressureColdCalculator'
import BrakingDistanceCalculator from '@/components/blogpage/BrakingDistanceCalculator'
import WheelFitmentCalculator from '@/components/seo/WheelFitmentCalculator'
import { headingId, normalizeBlockHeadings } from '@/libs/blogs/format'

/**
 * Inline links in blog text: "[205/55 R16 Reifen](/reifen/205-55-r16)".
 * Only internal paths ("/…") become links — no HTML is ever injected, so
 * blog text stays XSS-safe while articles can link to landing pages.
 */
function RichText({ text, known }: { text?: string; known?: Set<string> }) {
  const value = text || ''
  const parts: ReactNode[] = []
  const rx = /\[([^\]]+)\]\((\/[^)\s]*)\)/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = rx.exec(value))) {
    if (m.index > last) parts.push(value.slice(last, m.index))
    const art = /^\/artikel\/([^/?#]+)/.exec(m[2])
    if (art && known && known.size > 0 && !known.has(art[1])) {
      // linked article not published (yet): plain text instead of a 404 link
      parts.push(m[1])
      last = m.index + m[0].length
      continue
    }
    parts.push(
      <Link key={m.index} href={m[2]} className="text-primary-100 underline underline-offset-2">
        {m[1]}
      </Link>
    )
    last = m.index + m[0].length
  }
  if (last < value.length) parts.push(value.slice(last))
  return <>{parts}</>
}

function Heading({
  level,
  text,
}: {
  level?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
  text?: string
}) {
  const value = text || ''
  const className = 'text-[#16171A] font-semibold leading-[1.3] scroll-mt-28'
  switch (level) {
    case 'h2':
      return <h2 id={headingId(value)} className={`${className} text-[22px] md:text-[26px] mt-10 mb-3`}>{value}</h2>
    case 'h3':
      return <h3 id={headingId(value)} className={`${className} text-[19px] md:text-[21px] mt-8 mb-2`}>{value}</h3>
    case 'h4':
      return <h4 className={`${className} text-[18px] mt-6 mb-2`}>{value}</h4>
    case 'h5':
      return <h5 className={`${className} text-[17px] mt-6 mb-2`}>{value}</h5>
    case 'h6':
      return <h6 className={`${className} text-[16px] mt-6 mb-2`}>{value}</h6>
    default:
      return <h3 className={`${className} text-[19px] md:text-[21px] mt-8 mb-2`}>{value}</h3>
  }
}

function Block({ block, known }: { block: ContentBlock; known?: Set<string> }) {
  if (block.type === 'heading') {
    return <Heading level={block.level} text={block.text} />
  }

  if (block.type === 'widget') {
    if (block.widget === 'reifen-preisrechner') return <TyrePriceCalculator />
    if (block.widget === 'reifendruck-rechner') return <TyrePressureColdCalculator />
    if (block.widget === 'bremsweg-rechner') return <BrakingDistanceCalculator />
    if (block.widget === 'felgen-rechner') return <div className="my-6"><WheelFitmentCalculator compact /></div>
    return null
  }

  if (block.type === 'list') {
    const items = block.items || []
    const ListTag = block.style === 'ol' ? 'ol' : 'ul'
    const listClass =
      block.style === 'ol'
        ? 'article-list list-decimal pl-6 space-y-2 my-5 text-[#2B2D33] marker:text-primary-100 marker:font-semibold'
        : 'article-list list-disc pl-6 space-y-2 my-5 text-[#2B2D33] marker:text-primary-100'
    return (
      <ListTag className={listClass}>
        {items.map((item, i) => (
          <li key={i}>
            <RichText text={item} known={known} />
          </li>
        ))}
      </ListTag>
    )
  }

  return (
    <p className="article-p">
      <RichText text={block.text} known={known} />
    </p>
  )
}

export default function ContentBlocks({
  groups,
  knownArticleSlugs,
}: {
  groups?: ContentBlock[][]
  /** Published article slugs — /artikel links to anything else render as text. */
  knownArticleSlugs?: string[]
}) {
  const known = knownArticleSlugs ? new Set(knownArticleSlugs) : undefined
  if (!Array.isArray(groups) || groups.length === 0) return null

  return (
    <div className="blog-details-content-block">
      {normalizeBlockHeadings(groups).map((group, gi) => (
        <div key={gi} className="mb-2">
          {(group || []).map((block, bi) => (
            <Block key={bi} block={block} known={known} />
          ))}
        </div>
      ))}
    </div>
  )
}
