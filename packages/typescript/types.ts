// ============================================================
// RAT FRAMEWORK - Core Types
// ============================================================

export interface IconsConfig {
  offline?: boolean
  collections?: string[]
  fallback?: boolean
}

export interface RatConfig {
  port?: number;
  host?: string;
  pagesDir?: string;
  publicDir?: string;
  apiDir?: string;
  buildDir?: string;
  dev?: boolean;
  hmrPort?: number;
  transformCSS?: (css: string, filePath: string) => string | Promise<string>;
  icons?: IconsConfig;
}

export interface RatRequest {
  raw: Request;
  url: URL;
  params: Record<string, string>;
  query: Record<string, string>;
  headers: Headers;
  method: string;
  body(): Promise<any>;
  json<T = any>(): Promise<T>;
  text(): Promise<string>;
}

export interface RatResponse {
  status: number;
  headers: Record<string, string>;
  body: string | Uint8Array | null;
}

// Convenience response builder for API handlers.
// Usage:
//   export async function GET({ res }: RatApi) {
//     return res(200).json({ ok: true })
//   }
export interface RatApi extends RatRequest {
  req: RatApi
  res(status: number): {
    json: (data: any) => Response
    text: (data: string) => Response
  }
}

export type RatHandler = (req: RatRequest) => Promise<Response> | Response;

export interface RatRoute {
  pattern: URLPattern;
  handler: RatHandler;
  method: string;
}

// ============================================================
// Component System Types
// ============================================================

export type Props = Record<string, any>;
export type Children = VNode | VNode[] | string | number | null | undefined | boolean;

export interface VNode {
  type: string | ComponentFn | null;
  props: Props & { children?: Children };
  key?: string | number | null;
}

export type ComponentFn = (props: Props) => VNode | null;

// ============================================================
// SSR Types
// ============================================================

export interface SSRContext {
  url: string;
  params: Record<string, string>;
  query: Record<string, string>;
  headers: Record<string, string>;
}

export interface PageModule {
  default: ComponentFn;
  getServerProps?: (ctx: SSRContext) => Promise<Props> | Props;
  metadata?: PageMetadata;
  csr?: boolean;
}

export interface PageMetadata {
  title?: string;
  description?: string;
  charset?: string;
  viewport?: string;
  [key: string]: string | undefined;
}

export interface LayoutProps {
  children: any
  metadata?: PageMetadata
  params?: Record<string, string>
  path?: string
}

// ============================================================
// Reactivity Types
// ============================================================

export type Setter<T> = (value: T | ((prev: T) => T)) => void;
export type StateHook = <T>(initial: T) => [() => T, Setter<T>];
export type EffectHook = (fn: () => void | (() => void), deps?: any[]) => void;

export interface ComponentContext {
  states: any[];
  effects: EffectEntry[];
  stateIndex: number;
  effectIndex: number;
  element: HTMLElement | null;
  dirty: boolean;
}

export interface EffectEntry {
  fn: () => void | (() => void);
  deps: any[] | undefined;
  cleanup: (() => void) | null;
  prevDeps: any[] | null;
}
