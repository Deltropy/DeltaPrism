export function SiteLogo({ id }: { id: string }) {
  switch (id) {
    case 'github':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
          <path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.75.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.49 1 .11-.78.42-1.3.76-1.6-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.17 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.02 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.25 2.87.12 3.17.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.49 5.92.43.37.82 1.1.82 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .5Z" />
        </svg>
      )
    case 'arxiv':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 4.5 19 19.5" />
          <path d="M19 4.5 5 19.5" />
          <path d="M9.5 4.5 19 14" opacity="0.45" />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'scholar':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
          <path d="M12 3 1.5 9.2 12 15.4l8.6-5.1v6.2h1.9V9.2L12 3Zm-6.4 9.9v4.2c0 2 3 3.7 6.4 3.7s6.4-1.7 6.4-3.7v-4.2L12 16.8l-6.4-3.9Z" />
        </svg>
      )
    case 'x':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
        </svg>
      )
    case 'hn':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
          <rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8 7.5 12 13l4-5.5M12 13v4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'reddit':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="14" r="6.2" />
          <path d="M12 7.8 13.5 4l3.5.8" />
          <circle cx="18.3" cy="5.1" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="9.6" cy="13.5" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="14.4" cy="13.5" r="1.1" fill="currentColor" stroke="none" />
          <path d="M9.4 16.5c1.5 1.1 3.7 1.1 5.2 0" />
        </svg>
      )
    case 'wiki':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3.5 6.5 7.4 18l3.6-9 3.6 9 3.9-11.5" />
          <path d="M2.5 6.5h3M18.5 6.5h3" opacity="0.6" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10h18M5 10V7.5L12 4l7 3.5V10M6 10v8M10 10v8M14 10v8M18 10v8M3 18h18" />
        </svg>
      )
  }
}

