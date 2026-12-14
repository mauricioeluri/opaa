/**
 * Gestures shared by the route modals of a list (animals, shop): swipe to the
 * previous or next item, a slide-in from the swipe side, and a cue that there
 * is more to scroll on phones. The modal marks its links with
 * data-modal-navigation="previous|next".
 */

const SWIPE_DISTANCE = 60
const SWIPE_TIME = 700

/**
 * Opening the previous or next item: plays its slide-in from that side and
 * keeps the focus on the same link in it ("Próximo" stays on "Próximo"), or on
 * the other one at the end of the list, so the keyboard can keep going.
 */
export function enterFrom(target: HTMLElement | null, direction: string) {
  if (!target) return
  const link =
    target.querySelector<HTMLElement>(`[data-modal-navigation="${direction}"]`) ??
    target.querySelector<HTMLElement>('[data-modal-navigation]')
  link?.focus({ preventScroll: true })
  target.dataset.enter = direction
  target.addEventListener(
    'animationend',
    () => delete target.dataset.enter,
    { once: true }
  )
}

/**
 * On phones only the content scrolls, between the close button and the
 * navigation bar. While there is more below, a fade and a "Ver mais" button
 * say so; they leave once the end is reached. The button scrolls down.
 */
export function attachScrollCue(dialog: HTMLDialogElement, signal: AbortSignal) {
  const content = dialog.querySelector<HTMLElement>('.modal-content')
  const cue = dialog.querySelector<HTMLButtonElement>('.scroll-cue')
  if (!content || !cue) return
  const update = () => {
    const more =
      content.scrollHeight - content.clientHeight - content.scrollTop > 24
    cue.hidden = !more
  }
  content.addEventListener('scroll', update, { passive: true, signal })
  window.addEventListener('resize', update, { signal })
  const observer = new MutationObserver(update)
  observer.observe(dialog, { attributes: true, attributeFilter: ['open'] })
  signal.addEventListener('abort', () => observer.disconnect())
  cue.addEventListener(
    'click',
    () =>
      content.scrollBy({ top: content.clientHeight * 0.7, behavior: 'smooth' }),
    { signal }
  )
  // Photos load after the dialog opens and change the height.
  dialog
    .querySelectorAll('img')
    .forEach((img) => img.addEventListener('load', update, { signal }))
  update()
}

/**
 * Swipe sideways on an open modal to go to the previous or next item, as
 * the links at the bottom do. A swipe that starts on the photos moves the
 * photos first, and only changes the item past the first or last photo.
 */
export function attachSwipe(dialog: HTMLDialogElement, signal: AbortSignal) {
  let start: { x: number; y: number; t: number; edge: string } | null = null

  dialog.addEventListener(
    'touchstart',
    (event) => {
      if (event.touches.length !== 1) return (start = null)
      const touch = event.touches[0]!
      const photos = (event.target as Element).closest<HTMLElement>(
        '.photos'
      )
      let edge = 'both'
      if (photos && photos.scrollWidth > photos.clientWidth + 1) {
        const atStart = photos.scrollLeft <= 1
        const atEnd =
          photos.scrollLeft + photos.clientWidth >= photos.scrollWidth - 1
        edge = atStart && atEnd ? 'both' : atStart ? 'start' : atEnd ? 'end' : 'none'
      }
      start = { x: touch.clientX, y: touch.clientY, t: Date.now(), edge }
    },
    { passive: true, signal }
  )

  dialog.addEventListener(
    'touchend',
    (event) => {
      if (!start) return
      const touch = event.changedTouches[0]!
      const dx = touch.clientX - start.x
      const dy = touch.clientY - start.y
      const { edge, t } = start
      start = null
      if (
        Date.now() - t > SWIPE_TIME ||
        Math.abs(dx) < SWIPE_DISTANCE ||
        Math.abs(dx) < Math.abs(dy) * 1.5
      )
        return
      // Finger to the left = next item; to the right = previous.
      const direction = dx < 0 ? 'next' : 'previous'
      if (edge === 'none') return
      if (edge === 'start' && direction === 'next') return
      if (edge === 'end' && direction === 'previous') return
      dialog
        .querySelector<HTMLAnchorElement>(
          `[data-modal-navigation="${direction}"]`
        )
        ?.click()
    },
    { passive: true, signal }
  )
}
