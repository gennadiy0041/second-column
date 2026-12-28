// Everything the page needs. There is no DOM code in src/core.
export { openDesk, docOf, TOOLS } from './agent.js';
export { createMemory } from './memory.js';
export { setEncoder, getEncoder, hasEncoder, NOT_LOADED } from './meaning.js';
export { GOALS, readGoal, goalLimits } from './plan.js';
export { STATUS, titleOf } from './checks.js';
export { TYPES } from './doctype.js';
export { readFile } from './read.js';
export { LIMITS } from './zip.js';
export { letterText } from './sheet.js';
