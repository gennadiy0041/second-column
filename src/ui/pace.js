// How long a step stays on the screen before the next one, in milliseconds.
// Steps that agree pass quickly, and the list on the right keeps them. A step that finds something, and the step of the language
// model, stay long enough to look at both passages. After the first open point the rest is quicker, because a question waits.

export const SPEED = { normal: 1, fast: 0.25, none: 0 };
const share = (whole, n, least, most) => Math.max(least, Math.min(most, whole / Math.max(1, n)));

// tone: how the step ended, see toneOf in log.js
export function pace(event, state, tone, speed = 'normal') {
  const k = SPEED[speed];
  const tasks = state.plan.filter((t) => t.state !== 'dropped').length;
  const open = state.findings.some((f) => f.open && !f.gone);
  const model = state.plan.find((t) => t.id === event.task)?.tool === 'meaning';
  const again = event.type === 'check';
  const ms = (() => {
    switch (event.type) {
      case 'goal': return 350;
      case 'look': return share(1900, state.files.length * 3, 50, 220);
      case 'plan': return 900;
      case 'replan': return 650;
      case 'fix': return 800;
      case 'remember': return 700;
      case 'ask': case 'stop': return 0;
      default: break;
    }
    if (tone === 'conflict' || tone === 'doubt') return again ? 700 : 1050;
    if (model && !again) return 1000;
    if (tone === 'note') return 700;
    return again ? share(2800, tasks, 60, 180) : open ? share(1900, tasks, 40, 110) : share(9500, tasks, 60, 400);
  })();
  return Math.round(ms * k);
}
