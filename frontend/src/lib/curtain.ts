let drawn = false;

/**
 * Draws a pair of stage curtains, runs `change` once they meet, then opens them again.
 * Presses while the curtains are moving are ignored. People who prefer less motion
 * get the change straight away.
 */
export async function behindCurtain(change: () => void): Promise<void> {
  if (drawn) return;
  if (!document.body.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    change();
    return;
  }

  drawn = true;
  const stage = document.createElement('div');
  stage.className = 'curtain';
  stage.setAttribute('aria-hidden', 'true');
  const panels = [document.createElement('div'), document.createElement('div')];
  stage.append(...panels);
  document.body.append(stage);

  // Squeezing a panel towards its own side bunches the folds up like gathered cloth.
  const open = { transform: 'scaleX(0)' };
  const closed = { transform: 'scaleX(1)' };
  const draw = (from: Keyframe, to: Keyframe, duration: number, easing: string) =>
    Promise.all(panels.map((p) => p.animate([from, to], { duration, easing, fill: 'forwards' }).finished));

  let changed = false;
  try {
    await draw(open, closed, 480, 'cubic-bezier(0.5, 0, 0.2, 1)');
    change();
    changed = true;
    // Let the page repaint in its new colours before it is seen.
    await new Promise((resolve) => setTimeout(resolve, 90));
    await draw(closed, open, 620, 'cubic-bezier(0.6, 0, 0.2, 1)');
  } catch {
    if (!changed) change();
  } finally {
    stage.remove();
    drawn = false;
  }
}
