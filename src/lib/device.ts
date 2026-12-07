import { CONFIG } from './config';

/** Phones are unsupported. A screen is big enough when its short side reaches the tablet minimum. */
export const isSupportedViewport = (width: number, height: number): boolean =>
  Math.min(width, height) >= CONFIG.minShortSide;
