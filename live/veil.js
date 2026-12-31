// Whoever comes after the painting has opened fades in: the picture as it was a moment ago, without them, lies over the living one and disappears.
export function veil(canvas) {
  const over = Object.assign(document.createElement('canvas'), { id: 'veil', width: canvas.width, height: canvas.height }), keys = ['pointerdown', 'wheel', 'keydown'], off = () => { over.remove(); for (const k of keys) removeEventListener(k, off, true) }
  over.setAttribute('aria-hidden', true); over.getContext('2d').drawImage(canvas, 0, 0); canvas.after(over); over.onanimationend = off; setTimeout(off, 3000)
  for (const k of keys) addEventListener(k, off, { capture: true, passive: true }) // the view is about to move: a picture that stands still would show twice
}
