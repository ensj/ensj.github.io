import type { ComponentProps } from 'preact'

export function Button(props: ComponentProps<'button'>) {
  return <button type="button" {...props} class={`g-btn ${props.class ?? ''}`} />
}
