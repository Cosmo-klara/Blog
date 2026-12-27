export function setupSpotlights(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-spotlight]:not([data-spotlight-ready])').forEach((card) => {
    card.dataset.spotlightReady = 'true'
    card.addEventListener('pointermove', (event) => {
      const bounds = card.getBoundingClientRect()
      const x = ((event.clientX - bounds.left) / bounds.width) * 100
      const y = ((event.clientY - bounds.top) / bounds.height) * 100
      card.style.setProperty('--spotlight-x', `${x}%`)
      card.style.setProperty('--spotlight-y', `${y}%`)
    })
  })
}

export function setupPointerStar() {
  const star = document.getElementById('pointer-star')
  const light = document.getElementById('night-cursor-light')
  if (!star || !light) return

  const finePointer = window.matchMedia('(any-hover: hover) and (any-pointer: fine) and (forced-colors: none)')
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)')
  let night = false
  let visible = false
  let moved = false
  let burstTimer = 0
  let frame = 0
  let pointerX = 0
  let pointerY = 0
  let lightX = 0
  let lightY = 0
  let lastFrameTime = 0

  const hide = () => {
    cancelAnimationFrame(frame)
    frame = 0
    visible = false
    lastFrameTime = 0
    star.removeAttribute('data-visible')
    light.removeAttribute('data-visible')
    document.documentElement.classList.remove('has-pointer-star')
  }

  const draw = (now: number) => {
    frame = 0
    if (moved) {
      star.style.translate = `${pointerX}px ${pointerY}px`
      moved = false
    }
    if (!night || !motion.matches) return

    if (!light.hasAttribute('data-visible')) {
      lightX = pointerX
      lightY = pointerY
      light.setAttribute('data-visible', '')
    } else {
      const elapsed = lastFrameTime ? now - lastFrameTime : 1000 / 60
      const follow = 1 - Math.exp(-elapsed / 80)
      lightX += (pointerX - lightX) * follow
      lightY += (pointerY - lightY) * follow
      if (Math.hypot(pointerX - lightX, pointerY - lightY) >= 0.35) {
        lastFrameTime = now
        frame = requestAnimationFrame(draw)
      } else {
        lightX = pointerX
        lightY = pointerY
        lastFrameTime = 0
      }
    }
    light.style.translate = `${lightX}px ${lightY}px`
  }

  const move = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || !finePointer.matches) {
      if (visible) hide()
      return
    }
    pointerX = event.clientX
    pointerY = event.clientY
    moved = true
    if (!visible) {
      visible = true
      star.setAttribute('data-visible', '')
      document.documentElement.classList.add('has-pointer-star')
    }
    if (!frame) frame = requestAnimationFrame(draw)
  }

  const burst = (event: PointerEvent) => {
    move(event)
    if (!visible) return
    star.removeAttribute('data-burst')
    requestAnimationFrame(() => star.setAttribute('data-burst', ''))
    window.clearTimeout(burstTimer)
    burstTimer = window.setTimeout(() => star.removeAttribute('data-burst'), 540)
  }

  const syncLight = () => {
    if (night && motion.matches && visible) {
      if (!frame) frame = requestAnimationFrame(draw)
    } else {
      light.removeAttribute('data-visible')
      lastFrameTime = 0
    }
  }

  finePointer.addEventListener('change', hide)
  motion.addEventListener('change', syncLight)
  document.addEventListener('pointermove', move, { passive: true })
  document.addEventListener('pointerdown', burst, { passive: true })
  document.documentElement.addEventListener('pointerleave', hide)
  window.addEventListener('blur', hide)
  window.addEventListener('pagehide', hide)
  return (active: boolean) => {
    night = active
    syncLight()
  }
}
