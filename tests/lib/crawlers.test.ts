import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { blockCrawler } from '@/lib/crawlers'

function visit(userAgent: string, path = '/zh/hair') {
  return blockCrawler(
    new Request(new URL(path, 'https://portraitbase.cc'), {
      headers: { 'User-Agent': userAgent },
    })
  )
}

test('拒绝自动抓取，并允许爬虫获取 robots.txt', () => {
  for (const agent of [
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.4; +https://openai.com/gptbot)',
    'Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)',
    'Mozilla/5.0 Safari/537.36 (compatible; meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler))',
    'gptbot',
    'CLAUDEBOT',
    'Meta-ExternalAgent',
  ]) {
    expect(visit(agent, '/robots.txt')).toBeUndefined()
    for (const path of ['/', '/ja/hair?t=id:1', '/en/pose/2', '/sitemap.xml']) {
      const response = visit(agent, path)
      expect(response?.status).toBe(403)
      expect(response?.headers.get('Cache-Control')).toBe('no-store')
    }
  }
})

test('放行普通用户、搜索引擎及用户主动触发的 AI 请求', () => {
  for (const agent of [
    '',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/537.36',
    'Googlebot/2.1',
    'bingbot/2.0',
    'OAI-SearchBot/1.0',
    'ChatGPT-User/1.0',
    'Claude-SearchBot/1.0',
    'Claude-User/1.0',
    'meta-externalfetcher/1.1',
    'NotGPTBot/1.0',
    'ClaudeBot-User/1.0',
  ]) {
    expect(visit(agent)).toBeUndefined()
  }
})

test('robots.txt 只禁止指定的三个自动爬虫', () => {
  const robots = readFileSync(
    new URL('../../public/robots.txt', import.meta.url),
    'utf8'
  )
  expect(robots.match(/^(?:User-agent|Disallow|Allow):.*$/gimu)).toEqual([
    'User-agent: GPTBot',
    'User-agent: ClaudeBot',
    'User-agent: meta-externalagent',
    'Disallow: /',
    'User-agent: *',
    'Allow: /',
  ])
})
