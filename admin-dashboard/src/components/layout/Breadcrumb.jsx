import { Fragment } from 'react'
import { Link } from 'react-router'
import { ChevronRight, Home } from 'lucide-react'

// The breadcrumb under the page title. Earlier steps are links; the page you are on is plain text.
export default function Breadcrumb({ trail }) {
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-slate-400">
        {trail.map((step, i) => {
          const last = i === trail.length - 1
          return (
            <Fragment key={`${i}-${step.to}`}>
              {i > 0 && <li aria-hidden="true"><ChevronRight size={12} className="text-slate-300 dark:text-night-empty" /></li>}
              <li className="min-w-0 max-w-[12rem] sm:max-w-none">
                {last ? (
                  <span aria-current="page" className="block truncate font-medium text-slate-500">{step.label}</span>
                ) : (
                  <Link to={step.to} className="flex items-center gap-1 hover:text-brand-purple-strong">
                    {step.home && <Home size={12} className="shrink-0" />}
                    <span className="truncate">{step.label}</span>
                  </Link>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
