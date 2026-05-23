// ============================================================
// RAT FRAMEWORK - JSX Runtime (jsx/jsxs)
// Auto-imported by TypeScript when jsxImportSource = "rat"
// ============================================================

// Global JSX namespace — TypeScript pake ini buat type-check JSX
// otomatis di-load pas jsxImportSource = "rat"
declare global {
  namespace JSX {
    interface IntrinsicAttributes {
      key?: string | number
    }
    interface IntrinsicElements {
      [elem: string]: {
        // ── Style & identification ──
        style?: import('csstype').Properties<string & {}>
        className?: string
        class?: string
        id?: string
        key?: string | number
        children?: any

        // ── Global HTML attributes ──
        accessKey?: string
        contentEditable?: boolean | "inherit"
        dir?: "ltr" | "rtl" | "auto"
        draggable?: boolean | "auto"
        enterKeyHint?: "enter" | "done" | "go" | "next" | "previous" | "search" | "send"
        hidden?: boolean
        inputMode?: "none" | "text" | "decimal" | "numeric" | "tel" | "search" | "email" | "url"
        lang?: string
        spellCheck?: boolean | "true" | "false"
        tabIndex?: number
        title?: string
        translate?: "yes" | "no"

        // ── Form attributes ──
        accept?: string
        action?: string
        autoCapitalize?: string
        autoComplete?: string
        autoFocus?: boolean
        checked?: boolean
        disabled?: boolean
        form?: string
        formAction?: string
        formEncType?: string
        formMethod?: string
        formNoValidate?: boolean
        formTarget?: string
        list?: string
        max?: number | string
        maxLength?: number
        min?: number | string
        minLength?: number
        multiple?: boolean
        name?: string
        pattern?: string
        placeholder?: string
        readOnly?: boolean
        required?: boolean
        selected?: boolean
        size?: number
        step?: number | string
        type?: string
        value?: string | ReadonlyArray<string> | number

        // ── Anchor / link ──
        href?: string
        hrefLang?: string
        media?: string
        ping?: string
        rel?: string
        target?: string
        referrerPolicy?: string
        download?: any

        // ── Media ──
        alt?: string
        crossOrigin?: "anonymous" | "use-credentials"
        height?: number | string
        sizes?: string
        src?: string
        srcSet?: string
        width?: number | string
        poster?: string
        preload?: string
        autoPlay?: boolean
        controls?: boolean
        loop?: boolean
        muted?: boolean
        playsInline?: boolean

        // ── Meta / special ──
        charSet?: string
        content?: string
        httpEquiv?: string
        method?: string

        // ── Events ──
        onAbort?: (e: any) => void
        onAnimationEnd?: (e: any) => void
        onAnimationIteration?: (e: any) => void
        onAnimationStart?: (e: any) => void
        onBlur?: (e: any) => void
        onCanPlay?: (e: any) => void
        onCanPlayThrough?: (e: any) => void
        onChange?: (e: any) => void
        onClick?: (e: any) => void
        onCompositionEnd?: (e: any) => void
        onCompositionStart?: (e: any) => void
        onCompositionUpdate?: (e: any) => void
        onContextMenu?: (e: any) => void
        onCopy?: (e: any) => void
        onCut?: (e: any) => void
        onDblClick?: (e: any) => void
        onDrag?: (e: any) => void
        onDragEnd?: (e: any) => void
        onDragEnter?: (e: any) => void
        onDragExit?: (e: any) => void
        onDragLeave?: (e: any) => void
        onDragOver?: (e: any) => void
        onDragStart?: (e: any) => void
        onDrop?: (e: any) => void
        onDurationChange?: (e: any) => void
        onEmptied?: (e: any) => void
        onEncrypted?: (e: any) => void
        onEnded?: (e: any) => void
        onError?: (e: any) => void
        onFocus?: (e: any) => void
        onInput?: (e: any) => void
        onInvalid?: (e: any) => void
        onKeyDown?: (e: any) => void
        onKeyPress?: (e: any) => void
        onKeyUp?: (e: any) => void
        onLoad?: (e: any) => void
        onLoadedData?: (e: any) => void
        onLoadedMetadata?: (e: any) => void
        onLoadStart?: (e: any) => void
        onMouseDown?: (e: any) => void
        onMouseEnter?: (e: any) => void
        onMouseLeave?: (e: any) => void
        onMouseMove?: (e: any) => void
        onMouseOut?: (e: any) => void
        onMouseOver?: (e: any) => void
        onMouseUp?: (e: any) => void
        onPaste?: (e: any) => void
        onPause?: (e: any) => void
        onPlay?: (e: any) => void
        onPlaying?: (e: any) => void
        onProgress?: (e: any) => void
        onRateChange?: (e: any) => void
        onReset?: (e: any) => void
        onScroll?: (e: any) => void
        onSeeked?: (e: any) => void
        onSeeking?: (e: any) => void
        onSelect?: (e: any) => void
        onStalled?: (e: any) => void
        onSubmit?: (e: any) => void
        onSuspend?: (e: any) => void
        onTimeUpdate?: (e: any) => void
        onTouchCancel?: (e: any) => void
        onTouchEnd?: (e: any) => void
        onTouchMove?: (e: any) => void
        onTouchStart?: (e: any) => void
        onTransitionEnd?: (e: any) => void
        onVolumeChange?: (e: any) => void
        onWaiting?: (e: any) => void
        onWheel?: (e: any) => void

        // ── Data & ARIA attributes ──
        [dataAttr: `data-${string}`]: string | undefined
        [ariaAttr: `aria-${string}`]: string | boolean | undefined

        // ── Catch-all for custom / unlisted attributes ──
        // (60+ common HTML attributes typed above; any keeps compatibility)
        [key: string]: any
      }
    }
  }
}

import { h, Fragment } from "./vdom"
import type { VNode } from "../typescript/types"

// JSX automatic runtime (react-jsx) calls:
//   jsxDEV(type, props, key, isStaticChildren, source, self)  — dev mode
//   jsx(type, props, key)                                      — prod single child
//   jsxs(type, props, key)                                     — prod multiple children
//
// Rat's h(type, props, ...children) would misinterpret the extra args
// as children via rest params. These wrappers drop everything after props.

function jsx(type: any, props: any, key?: any) {
  return h(type, { ...props, key })
}

function jsxs(type: any, props: any, key?: any) {
  return h(type, { ...props, key })
}

function jsxDEV(type: any, props: any, key?: any, _isStaticChildren?: any, _source?: any, _self?: any) {
  return h(type, { ...props, key })
}

export { jsx, jsxs, jsxDEV, Fragment }
export type { VNode }
