export type IconProps = {
  name: string
  className?: string
  [key: string]: any
}

export function Icon({ name, className = 'w-5 h-5', ...props }: IconProps) {
  return <iconify-icon icon={name} class={className} {...props} />
}
