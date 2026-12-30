import { t } from './i18n';
import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import 'katex/dist/katex.min.css';

function getPlainText(node) {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(getPlainText).join('');
  }
  if (React.isValidElement(node)) {
    return getPlainText(node.props.children);
  }
  return '';
}

function CodeBlock({ children }) {
  const [copied, setCopied] = useState(false);

  const codeElement = React.Children.toArray(children)
    .find((child) => React.isValidElement(child) && child.type === 'code');

  if (!codeElement) return <pre>{children}</pre>;

  const codeChildren = codeElement.props.children;
  const code = getPlainText(codeChildren);
  const className = codeElement.props.className || '';
  const language = className.match(/language-([\w-]+)/)?.[1] || 'code';

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const field = document.createElement('textarea');
      field.value = code;
      document.body.appendChild(field);
      field.select();
      const success = document.execCommand('copy');
      field.remove();
      if (success) {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    }
  };

  return (
    <div className="ai-code-block">
      <div className="ai-code-header">
        <span>{language}</span>
        <button type="button" onClick={copyCode}>
          {copied ? t('copied') : t('copy')}
        </button>
      </div>
      <pre>
        <code className={className}>{codeChildren}</code>
      </pre>
    </div>
  );
}


function normalizeMathDelimiters(content) {
  return String(content)
    .split(/(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`)/g)
    .map((part, index) => {
      if (index % 2 === 1) return part;
      return part.replace(/\$\$([^\n]+?)\$\$/g, (_, formula) => `$${formula}$`);
    })
    .join('');
}

export default function PalMarkdown({ content = '' }) {
  const markdown = normalizeMathDelimiters(content);
  return (
    <div className="pal-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, rehypeHighlight]}
        components={{
          pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
          code: ({ className, children, ...props }) => (
            <code className={className} {...props}>{children}</code>
          )
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
