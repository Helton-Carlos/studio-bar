import { audioHandlers } from './audioHandlers';
import { authHandlers } from './authHandlers';
import { projectHandlers } from './projectHandlers';
import { trackHandlers } from './trackHandlers';

export const handlers = [
  ...authHandlers,
  ...projectHandlers,
  ...trackHandlers,
  ...audioHandlers,
];
