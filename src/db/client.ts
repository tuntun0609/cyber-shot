import type { PlatformProxy } from 'wrangler'
import type { Db } from './index'
import { createDb } from './index'

type Wrangler = typeof import('wrangler')
type Bindings = Pick<Cloudflare.Env, 'AI' | 'BUCKET' | 'DB'>
type BindingMode = 'storage' | 'ai'
const devProxies: Partial<
  Record<BindingMode, Promise<PlatformProxy<Bindings>>>
> = {}

// 绑定只能在请求时读取，不能在模块加载阶段解析。
// dev 分支必须内联在条件里：生产构建会把 NODE_ENV 替换成常量并裁掉整段，wrangler 不会被打进 Worker。
async function getBindings(mode: BindingMode = 'storage'): Promise<Bindings> {
  if (process.env.NODE_ENV === 'development') {
    // rsbuild dev 跑在 Node 里，没有 Worker 绑定：通过 Wrangler 的平台代理连本地 D1 和本地模拟的 R2。
    // dev 的 SSR 代码跑在 vm 里，动态 import() 会报 ERR_VM_DYNAMIC_IMPORT_CALLBACK_MISSING_FLAG，
    // 所以改用 createRequire 同步加载，打包器也不会去解析 wrangler。
    const { createRequire } = process.getBuiltinModule('node:module')
    const wrangler = createRequire(`${process.cwd()}/`)('wrangler') as Wrangler
    // AI 不能本地模拟；只有翻译请求才启动远程代理，普通 D1/R2 请求保持离线。
    devProxies[mode] ??= wrangler
      .getPlatformProxy<Bindings>({
        persist: mode === 'storage',
        remoteBindings: mode === 'ai',
      })
      .catch((error: unknown) => {
        delete devProxies[mode]
        throw error
      })
    return (await devProxies[mode]).env
  }
  const { env } = await import('cloudflare:workers')
  return env
}

export async function getDb(): Promise<Db> {
  return createDb((await getBindings()).DB)
}

// 素材图片所在的 R2 bucket，仅后台上传和替换图片时使用
export async function getBucket(): Promise<R2Bucket> {
  return (await getBindings()).BUCKET
}

export async function getAi(): Promise<Ai> {
  return (await getBindings('ai')).AI
}
