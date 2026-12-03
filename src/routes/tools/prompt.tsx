import { createFileRoute } from '@tanstack/react-router'
import { PromptTool } from '@/components/prompt/prompt-tool'
import { canonicalLink } from '@/lib/canonical'
import { loadCatalog } from '@/lib/catalog/catalog.functions'

export const Route = createFileRoute('/tools/prompt')({
  component: PromptPage,
  head: () => ({
    links: [canonicalLink('tools', 'prompt')],
    meta: [
      { title: '提示词构建 · cyber-shot' },
      {
        content:
          '按主体、取景、姿势、发型、光线、镜头等构成逐块填写，实时拼出中英文人物生图提示词，支持文本与 JSON。',
        name: 'description',
      },
    ],
  }),
  loader: () => loadCatalog(),
  staleTime: Number.POSITIVE_INFINITY,
})

function PromptPage() {
  return <PromptTool items={Route.useLoaderData()} />
}
