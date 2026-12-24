"use client";

import React, { useMemo } from "react";
import katex from "katex";

interface MathLatexProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export function MathLatex({ latex, displayMode = false, className = "" }: MathLatexProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: "ignore",
      });
    } catch {
      return latex;
    }
  }, [latex, displayMode]);

  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
