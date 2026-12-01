"use client";

import React, { useMemo } from "react";
import katex from "katex";

interface LatexRendererProps {
  content: string;
  className?: string;
}

export function LatexRenderer({ content, className = "" }: LatexRendererProps) {
  const renderedContent = useMemo(() => {
    if (!content) return [];

    // Split content by code blocks first
    const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    const parts: { type: "text" | "code"; lang?: string; text: string }[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push({
          type: "text",
          text: content.slice(lastIndex, match.index),
        });
      }
      parts.push({
        type: "code",
        lang: match[1] || "text",
        text: match[2],
      });
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < content.length) {
      parts.push({
        type: "text",
        text: content.slice(lastIndex),
      });
    }

    return parts;
  }, [content]);

  // Render a block of text containing inline and display math
  const renderMathText = (text: string) => {
    // Replace display math $$...$$ first, then inline math $...$
    // We can tokenize text by math delimiters
    const tokens: React.ReactNode[] = [];
    const mathRegex = /(\$\$[\s\S]*?\$\$|\$[^\$\n]+?\$)/g;
    let cursor = 0;
    let m: RegExpExecArray | null;
    let keyIdx = 0;

    while ((m = mathRegex.exec(text)) !== null) {
      if (m.index > cursor) {
        tokens.push(
          <span key={`txt-${keyIdx++}`}>
            {text.slice(cursor, m.index)}
          </span>
        );
      }

      const raw = m[0];
      const isDisplay = raw.startsWith("$$") && raw.endsWith("$$");
      const formula = isDisplay
        ? raw.slice(2, -2).trim()
        : raw.slice(1, -1).trim();

      try {
        const html = katex.renderToString(formula, {
          displayMode: isDisplay,
          throwOnError: false,
        });

        tokens.push(
          <span
            key={`math-${keyIdx++}`}
            dangerouslySetInnerHTML={{ __html: html }}
            className={isDisplay ? "block my-2 overflow-x-auto py-1" : "inline-block px-0.5"}
          />
        );
      } catch {
        tokens.push(<span key={`math-err-${keyIdx++}`}>{raw}</span>);
      }

      cursor = m.index + raw.length;
    }

    if (cursor < text.length) {
      tokens.push(<span key={`txt-end-${keyIdx++}`}>{text.slice(cursor)}</span>);
    }

    return tokens;
  };

  return (
    <div className={`prose-sm max-w-none text-slate-800 leading-relaxed ${className}`}>
      {renderedContent.map((part, index) => {
        if (part.type === "code") {
          return (
            <pre
              key={index}
              className="my-3 overflow-x-auto rounded-lg bg-slate-900 p-3.5 text-xs text-slate-100 font-mono shadow-sm"
            >
              <code>{part.text}</code>
            </pre>
          );
        }

        // Split text by lines while preserving paragraphs
        const paragraphs = part.text.split("\n\n");
        return (
          <React.Fragment key={index}>
            {paragraphs.map((para, pIdx) => (
              <p key={pIdx} className="mb-2.5 last:mb-0 whitespace-pre-line">
                {renderMathText(para)}
              </p>
            ))}
          </React.Fragment>
        );
      })}
    </div>
  );
}
