'use client';

import React, { useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import mermaid from 'mermaid';

mermaid.initialize({
  startOnLoad: false,
  theme: 'dark',
  securityLevel: 'loose',
});

import { Components } from 'react-markdown';

const MermaidBlock = ({ chart }: { chart: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;

  useEffect(() => {
    if (ref.current && chart) {
        try {
            mermaid.render(id, chart).then(({ svg }) => {
                if(ref.current) ref.current.innerHTML = svg;
            });
        } catch (error) {
            console.error('Mermaid render error:', error);
        }
    }
  }, [chart, id]);

  return <div ref={ref} className="mermaid" />;
};

export function MarkdownMessage({ content }: { content: string }) {
  const components: Components = {
    code({ node, inline, className, children, ...props }: any) {
      const match = /language-(\w+)/.exec(className || '');
      if (match && match[1] === 'mermaid') {
        return <MermaidBlock chart={String(children).replace(/\n$/, '')} />;
      }
      return (
        <code className={className} {...props}>
          {children}
        </code>
      );
    },
  };

  return (
    <ReactMarkdown
      components={components}
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeRaw]}
    >
      {content}
    </ReactMarkdown>
  );
}

export default MarkdownMessage;
