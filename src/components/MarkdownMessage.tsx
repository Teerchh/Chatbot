import { memo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";

const components: Components = {
    p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
    strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
    em: ({ children }) => <em>{children}</em>,
    ul: ({ children }) => <ul className="list-disc pl-5 mb-2 space-y-1 last:mb-0">{children}</ul>,
    ol: ({ children }) => (
        <ol className="list-decimal pl-5 mb-2 space-y-1 last:mb-0">{children}</ol>
    ),
    li: ({ children }) => <li>{children}</li>,
    h1: ({ children }) => <h1 className="text-lg font-bold mb-2 last:mb-0">{children}</h1>,
    h2: ({ children }) => <h2 className="text-base font-bold mb-2 last:mb-0">{children}</h2>,
    h3: ({ children }) => <h3 className="text-sm font-semibold mb-1.5 last:mb-0">{children}</h3>,
    a: ({ href, children }) => (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:opacity-80"
        >
            {children}
        </a>
    ),
    blockquote: ({ children }) => (
        <blockquote className="border-l-4 border-gray-300 dark:border-gray-600 pl-3 my-2 italic opacity-90">
            {children}
        </blockquote>
    ),
    hr: () => <hr className="my-3 border-gray-300 dark:border-gray-600" />,
    code: ({ className, children }) => {
        const isBlock = /language-/.test(className ?? "");
        if (isBlock) {
            return <code className="block text-sm leading-relaxed">{children}</code>;
        }
        return (
            <code className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 text-[0.9em] font-mono">
                {children}
            </code>
        );
    },
    pre: ({ children }) => (
        <pre className="mb-2 overflow-x-auto rounded-lg bg-gray-900 text-gray-100 p-3 text-sm leading-relaxed last:mb-0">
            {children}
        </pre>
    ),
    table: ({ children }) => (
        <div className="mb-2 overflow-x-auto last:mb-0">
            <table className="w-full text-sm border-collapse">{children}</table>
        </div>
    ),
    th: ({ children }) => (
        <th className="border border-gray-300 dark:border-gray-600 px-2 py-1 text-left bg-black/5 dark:bg-white/5 font-semibold">
            {children}
        </th>
    ),
    td: ({ children }) => (
        <td className="border border-gray-300 dark:border-gray-600 px-2 py-1">{children}</td>
    ),
};

function MarkdownMessage({ text }: { text: string }) {
    return <ReactMarkdown components={components}>{text}</ReactMarkdown>;
}

export default memo(MarkdownMessage);
