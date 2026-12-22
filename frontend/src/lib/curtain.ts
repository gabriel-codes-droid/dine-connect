let drawn = false;

export interface CurtainMessage {
  title: string;
  text: string;
}

const DOME =
  '<svg viewBox="0 0 160 110" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' +
  '<g class="curtain-dome"><circle cx="80" cy="18" r="6"/><path d="M22 86a58 58 0 0 1 116 0Z"/><path d="M40 72a42 42 0 0 1 24-28"/></g>' +
  '<path d="M10 94h140M34 103h92"/></svg>';

/** A serving dome that lifts off its plate as the greeting comes up. */
function greeting({ title, text }: CurtainMessage): HTMLElement {
  const box = document.createElement('section');
  box.innerHTML = DOME;
  const heading = document.createElement('p');
  heading.className = 'curtain-title';
  heading.textContent = title;
  const line = document.createElement('p');
  line.textContent = text;
  box.append(heading, line);
  return box;
}

/**
 * Draws a pair of stage curtains, runs `change` once they meet, then opens them again.
 * Presses while the curtains are moving are ignored. People who prefer less motion
 * get the change straight away. With a message, the curtains stay shut long enough to read it.
 */
export async function behindCurtain(change: () => void, message?: CurtainMessage): Promise<void> {
  if (drawn) {
    // A repeated theme press can be dropped, but finishing a sign-in cannot.
    if (message) change();
    return;
  }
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
    if (message) {
      const box = greeting(message);
      stage.append(box);
      const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
      await wait(1300);
      // Stay shut until the sign-in page is gone, but never longer than a few seconds.
      for (let i = 0; i < 40 && document.querySelector('.auth-rise'); i++) await wait(100);
      await box.animate({ opacity: [1, 0] }, { duration: 180, fill: 'forwards' }).finished;
    } else {
      // Let the page repaint in its new colours before it is seen.
      await new Promise((resolve) => setTimeout(resolve, 90));
    }
    await draw(closed, open, 620, 'cubic-bezier(0.6, 0, 0.2, 1)');
  } catch {
    if (!changed) change();
  } finally {
    stage.remove();
    drawn = false;
  }
}
