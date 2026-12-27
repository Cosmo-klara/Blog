export type ThemePreference = 'dark' | 'light'

export function getTheme(): ThemePreference | null {
  try {
    const theme = localStorage.getItem('theme')
    return theme === 'dark' || theme === 'light' ? theme : null
  } catch {
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  }
}

export function getSystemTheme(): ThemePreference {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> }
}

export function setTheme(
  theme?: ThemePreference,
  save = false,
  transitionOrigin?: HTMLElement
): ThemePreference {
  const current = getTheme() ?? getSystemTheme()
  const targetTheme = theme ?? (save ? (current === 'dark' ? 'light' : 'dark') : current)
  if (save) {
    try {
      localStorage.setItem('theme', targetTheme)
    } catch {
      // The theme can still be switched for the current page.
    }
  }

  const applyTheme = () => {
    document.documentElement.classList.toggle('dark', targetTheme === 'dark')
  }

  const transitionDocument = document as ViewTransitionDocument
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (transitionOrigin && transitionDocument.startViewTransition && !reduceMotion) {
    const bounds = transitionOrigin.getBoundingClientRect()
    const root = document.documentElement
    root.style.setProperty('--theme-transition-x', `${bounds.left + bounds.width / 2}px`)
    root.classList.add('theme-transitioning')
    transitionOrigin.dataset.themeMotion = targetTheme

    const cleanupTransition = () => {
      root.classList.remove('theme-transitioning')
      transitionOrigin.removeAttribute('data-theme-motion')
    }

    try {
      const transition = transitionDocument.startViewTransition(applyTheme)
      void transition.finished.then(
        cleanupTransition,
        cleanupTransition
      )
    } catch {
      cleanupTransition()
      applyTheme()
    }
  } else {
    applyTheme()
  }

  return targetTheme
}
