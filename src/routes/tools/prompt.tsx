import { createFileRoute } from '@tanstack/react-router'
import { PromptTool } from '@/components/prompt/prompt-tool'
import { canonicalLinks } from '@/lib/canonical'
import { loadCatalog } from '@/lib/catalog/catalog.functions'
import { pageMeta } from '@/lib/site'
import * as m from '@/paraglide/messages'

export const Route = createFileRoute('/tools/prompt')({
  component: PromptPage,
  head: () => ({
    links: canonicalLinks('tools', 'prompt'),
    meta: pageMeta(
      m.prompt_tool_prompt_builder(),
      m.prompt_build_portrait_prompts_from_subjects_frami()
    ),
  }),
  loader: () => loadCatalog(),
  staleTime: Number.POSITIVE_INFINITY,
})

function PromptPage() {
  return <PromptTool items={Route.useLoaderData()} />
}
