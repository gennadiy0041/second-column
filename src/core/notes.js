// What may stop the agent, and what is only a note.
//
// A question or an open point is for something that a careful signer must decide or correct: two passages that
// speak of the same fact and differ, a missing clause, an empty field, a broken limit.
// A doubt that no person has to settle before the signature is a note. The check itself marks it with "soft".
// A note stands on the sheet with its quotes. It does not stop the run and it does not change the verdict,
// and the verdict says how many notes there are.

import { STATUS } from './checks.js';

export function needsPerson(f) {
  if (f.kind === 'file' || f.status === STATUS.disagrees) return true;
  if (f.status === STATUS.missing) return !!f.needed;
  return f.status === STATUS.look && !f.soft;
}
