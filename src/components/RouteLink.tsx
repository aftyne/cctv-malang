import type { AnchorHTMLAttributes } from 'react'
import { isPlainClick, navigate, ROUTE_PATHS, type Route } from '../lib/router.ts'

interface Props extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: Route
}

// A real link (works without JS, opens in a new tab with Ctrl/Cmd), switched in place on a plain click.
export default function RouteLink({ to, onClick, ...rest }: Props) {
  return (
    <a
      {...rest}
      href={ROUTE_PATHS[to]}
      onClick={(e) => {
        onClick?.(e)
        if (!isPlainClick(e)) return
        e.preventDefault()
        navigate(to)
      }}
    />
  )
}
