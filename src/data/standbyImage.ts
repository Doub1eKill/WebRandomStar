/// <reference types="vite/client" />
/**
 * The event's key visual for the standby screen, read from the `MainBlackground/` folder at the
 * project root when the app is built (the folder name is spelled as it is on the show machine).
 *
 * The folder is NOT in Git. Without it the standby screen shows the event title over the
 * animated stage background instead. A file named `MainBlackground.*` (or `MainBackground.*`) is
 * used when there is one; otherwise the first image by file name.
 */

const PREFERRED = /^main\s*b(?:l)?ackground$/i;

/** The preferred image (see above), else the first by file name, or undefined when there is none. */
export function pickStandbyImage(files: Record<string, string>): string | undefined {
  const paths = Object.keys(files).sort((a, b) => a.localeCompare(b));
  const stem = (path: string) => path.replace(/^.*[\\/]/, '').replace(/\.[^.]+$/, '');
  const chosen = paths.find(p => PREFERRED.test(stem(p))) ?? paths[0];
  return chosen ? files[chosen] : undefined;
}

// Tests never read the real folder, so they behave the same with or without the image.
const STANDBY_FILES: Record<string, string> = import.meta.env.MODE === 'test'
  ? {}
  : import.meta.glob<string>('/MainBlackground/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true, query: '?url', import: 'default' });

/** URL of the standby image (undefined in a build without `MainBlackground/`). */
export const STANDBY_IMAGE_URL: string | undefined = pickStandbyImage(STANDBY_FILES);
