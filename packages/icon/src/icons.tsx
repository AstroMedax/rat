import { Icon } from './icon'

export { Icon }

type IconProps = {
  className?: string
}

export function Heart({ className }: IconProps) {
  return <Icon name="heroicons:heart" className={className} />
}

export function HeartFilled({ className }: IconProps) {
  return <Icon name="heroicons-solid:heart" className={className} />
}

export function Menu({ className }: IconProps) {
  return <Icon name="heroicons:bars-3" className={className} />
}

export function ArrowRight({ className }: IconProps) {
  return <Icon name="heroicons:arrow-right" className={className} />
}

export function ArrowLeft({ className }: IconProps) {
  return <Icon name="heroicons:arrow-left" className={className} />
}

export function ChevronRight({ className }: IconProps) {
  return <Icon name="heroicons:chevron-right" className={className} />
}

export function Star({ className }: IconProps) {
  return <Icon name="heroicons:star" className={className} />
}

export function Code({ className }: IconProps) {
  return <Icon name="heroicons:code-bracket" className={className} />
}

export function Bolt({ className }: IconProps) {
  return <Icon name="heroicons:bolt" className={className} />
}

export function Sparkles({ className }: IconProps) {
  return <Icon name="heroicons:sparkles" className={className} />
}

export function Globe({ className }: IconProps) {
  return <Icon name="heroicons:globe-alt" className={className} />
}

export function Home({ className }: IconProps) {
  return <Icon name="heroicons:home" className={className} />
}

export function Settings({ className }: IconProps) {
  return <Icon name="heroicons:cog-6-tooth" className={className} />
}

export function User({ className }: IconProps) {
  return <Icon name="heroicons:user" className={className} />
}

export function Search({ className }: IconProps) {
  return <Icon name="heroicons:magnifying-glass" className={className} />
}

export function Xmark({ className }: IconProps) {
  return <Icon name="heroicons:x-mark" className={className} />
}

export function Check({ className }: IconProps) {
  return <Icon name="heroicons:check" className={className} />
}

export function Plus({ className }: IconProps) {
  return <Icon name="heroicons:plus" className={className} />
}

export function Minus({ className }: IconProps) {
  return <Icon name="heroicons:minus" className={className} />
}

export function Trash({ className }: IconProps) {
  return <Icon name="heroicons:trash" className={className} />
}

export function Pencil({ className }: IconProps) {
  return <Icon name="heroicons:pencil" className={className} />
}

export function ExternalLink({ className }: IconProps) {
  return <Icon name="heroicons:arrow-top-right-on-square" className={className} />
}

export function Sun({ className }: IconProps) {
  return <Icon name="heroicons:sun" className={className} />
}

export function Moon({ className }: IconProps) {
  return <Icon name="heroicons:moon" className={className} />
}
