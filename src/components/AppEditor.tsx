"use client";
import { forwardRef } from "react";
import Editor from "./Editor";

const AppEditor = forwardRef<
  {
    getEditorContent: () => string;
    exportToMarkdown: (blocks?: any[]) => Promise<string>;
    exportToHTML: (blocks?: any[]) => Promise<string>;
  },
  {
    initialContent?: string;
    onContentChange?: () => void;
    enableAI?: boolean;
  }
>((props, ref) => {
  return (
      <Editor {...props} ref={ref} />
  );
});

AppEditor.displayName = "AppEditor";

export default AppEditor;
