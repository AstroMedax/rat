// ============================================================
// RAT FRAMEWORK - Main Entry
// ============================================================

// Core
export { h, renderToString, mount, createDOM } from "../../client/vdom";
export { useState, useEffect, renderComponent, ComponentInstance } from "../../client/reactivity";
export { useForm } from "../../client/form";
export { sanitize, sanitizeHtml, sanitizeUrl, stripHtml } from "../../client/sanitize";
export type {
  VNode, ComponentFn, Props, Children,
  RatConfig, RatRequest, RatResponse, RatHandler, RatApi,
  SSRContext, PageModule, PageMetadata, LayoutProps,
  StateHook, EffectHook, Setter,
} from "../../typescript/types";

// Client
export { router, Link, mountApp } from "../../client/index";

// JSX Runtime (for tsconfig jsxImportSource)
export { h as jsx, h as jsxs, Fragment } from "../../client/vdom";
