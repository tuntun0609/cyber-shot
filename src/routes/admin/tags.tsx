import { createFileRoute } from '@tanstack/react-router'
import type { ChangeEvent } from 'react'
import { useCallback, useState } from 'react'
import { TranslationFields } from '@/components/admin/translation-fields'
import { loadTags } from '@/lib/admin/translations.functions'

export const Route = createFileRoute('/admin/tags')({
  loader: () => loadTags(),
  component: TagManager,
})
function TagManager() {
  const tags = Route.useLoaderData()
  const [missing, setMissing] = useState('')
  const filter = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => setMissing(event.target.value),
    []
  )
  return (
    <div className='grid gap-4'>
      <h1 className='text-2xl font-semibold'>标签管理</h1>
      <p>在素材编辑页添加中文标签。在此补充共享译名，留空时回退中文。</p>
      <label>
        筛选{' '}
        <select onChange={filter} value={missing}>
          <option value=''>全部标签</option>
          <option value='ja'>缺日文</option>
          <option value='en'>缺英文</option>
        </select>
      </label>
      {tags
        .filter(
          (tag) =>
            !((missing === 'en' && tag.en) || (missing === 'ja' && tag.ja))
        )
        .map((tag) => (
          <TranslationFields key={tag.id} kind='tag' {...tag} />
        ))}
    </div>
  )
}
