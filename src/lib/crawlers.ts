// 只匹配 robots.txt 中禁止的抓取工具，保留搜索和用户主动访问。
const BLOCKED_CRAWLER =
  /(?:^|[\s(;])(?:GPTBot|ClaudeBot|meta-externalagent)(?=$|[\s/;)])/iu

export function blockCrawler(request: Request) {
  if (
    BLOCKED_CRAWLER.test(request.headers.get('user-agent') ?? '') &&
    new URL(request.url).pathname !== '/robots.txt'
  ) {
    return new Response(null, {
      status: 403,
      headers: { 'Cache-Control': 'no-store' },
    })
  }
}
