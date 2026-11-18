import hljs from 'highlight.js';
import MarkdownIt from 'markdown-it';

const markdown = new MarkdownIt({
  linkify: true,
  highlight: (code, language) =>
    language && hljs.getLanguage(language)
      ? hljs.highlight(code, { language, ignoreIllegals: true }).value
      : '',
});

export interface RenderedLesson {
  /** HTML of the first paragraph. */
  excerpt: string;
  /** HTML of the whole lesson. */
  body: string;
}

/** Lesson Markdown as HTML. Raw HTML in the source is escaped (`html: false`). */
export function renderLesson(content: string): RenderedLesson {
  const tokens = markdown.parse(content, {});
  const start = tokens.findIndex((token) => token.type === 'paragraph_open');
  const end = tokens.findIndex((token, i) => i > start && token.type === 'paragraph_close');
  return {
    excerpt:
      start === -1
        ? ''
        : markdown.renderer.render(tokens.slice(start, end + 1), markdown.options, {}),
    body: markdown.renderer.render(tokens, markdown.options, {}),
  };
}
