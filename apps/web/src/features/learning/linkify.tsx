import { URL_PATTERN } from '@edtech/shared';
import { type ReactNode } from 'react';

/** True when the whole text is a single link (surrounding whitespace is ignored). */
export function isUrl(text: string): boolean {
  const value = text.trim();
  return URL_PATTERN.test(value) && !/\s/.test(value);
}

/** Splits the text into words and whitespace and renders every URL as an external link. */
export function linkify(text: string): ReactNode[] {
  return text.split(/(\s+)/).map((part, index) =>
    index % 2 === 0 && URL_PATTERN.test(part) ? (
      <a
        key={index}
        href={part}
        target="_blank"
        rel="noreferrer"
        className="text-primary underline-offset-4 hover:underline"
      >
        {part}
      </a>
    ) : (
      part
    ),
  );
}
