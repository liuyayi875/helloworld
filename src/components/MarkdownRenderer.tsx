import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * 只允许相对路径、锚点和 http(s)/mailto 链接，避免 javascript: 等危险协议。
 */
function safeUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const href = value.trim();
  if (href.startsWith("/") || href.startsWith("#")) return href;
  if (/^(https?:|mailto:)/i.test(href)) return href;
  return undefined;
}

const components: Components = {
  img: (props) => {
    const { src, alt, title } = props;
    const safeSrc = safeUrl(src);
    if (!safeSrc) return null;
    // 私有图片通过 /api/images 代理，使用原生 img 即可
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={safeSrc} alt={alt ?? ""} title={title} loading="lazy" />;
  },
  a: (props) => {
    const { href, children, title } = props;
    const safeHref = safeUrl(href);
    if (!safeHref) return <span title={title}>{children}</span>;
    return (
      <a href={safeHref} title={title} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  },
};

/** 将 Markdown 渲染为适合中文阅读的排版。图片通过 /api/images 私有代理加载。 */
export default function MarkdownRenderer({ content }: { content: string }) {
  return (
    <article className="prose prose-stone max-w-none prose-headings:font-semibold prose-p:leading-8 prose-img:rounded-xl prose-img:shadow-sm prose-a:text-rose-600 [word-break:break-word]">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </article>
  );
}
