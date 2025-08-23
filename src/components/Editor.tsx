"use client";
import "@blocknote/core/fonts/inter.css";
import {
  DefaultReactSuggestionItem,
  getDefaultReactSlashMenuItems,
  SuggestionMenuController,
  useCreateBlockNote,
  FormattingToolbar,
  FormattingToolbarController,
  getFormattingToolbarItems,
} from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import "@blocknote/mantine/style.css";
import { en } from "@blocknote/core/locales";
import {
  locales as multiColumnLocales,
  multiColumnDropCursor,
  withMultiColumn,
  getMultiColumnSlashMenuItems,
} from "@blocknote/xl-multi-column";
import {
  BlockNoteSchema,
  combineByGroup,
  defaultBlockSpecs,
  defaultInlineContentSpecs,
  filterSuggestionItems,
  insertOrUpdateBlock,
  BlockNoteEditor,
} from "@blocknote/core";
import {
  useMemo,
  forwardRef,
  useImperativeHandle,
  useState,
  useEffect,
} from "react";
import { Alert } from "./editor/Alert";
import { Blockquote } from "./editor/Blockquote";
import { MathExpression } from "./editor/Math";
import { HorizontalRule } from "./editor/Hr";
import { IframeBlock } from "./editor/Iframe";
import { Mention } from "./editor/Mention";
import {
  RiAlertFill,
  RiComputerLine,
  RiDoubleQuotesL,
  RiFunctionLine,
  RiSeparator,
} from "react-icons/ri";
import { useTheme } from "next-themes";
import {
  AIMenuController,
  AIToolbarButton,
  createAIExtension,
  getAISlashMenuItems,
} from "@blocknote/xl-ai";
import { en as aiEn } from "@blocknote/xl-ai/locales";
import "@blocknote/xl-ai/style.css";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { getGeminiAPIKey } from "./AIKeyDialog";


const baseSchema = BlockNoteSchema.create({
  blockSpecs: {
    ...defaultBlockSpecs,
    alert: Alert,
    blockquote: Blockquote,
    mathExpression: MathExpression,
    hr: HorizontalRule,
    iframe: IframeBlock,
  },
  inlineContentSpecs: {
    ...defaultInlineContentSpecs,
    mention: Mention,
  },
});


export const schema = baseSchema;
export const extendedSchema = withMultiColumn(baseSchema);


export async function blocksToHTML(blocks: any[]): Promise<string> {
  
  const tempEditor = BlockNoteEditor.create({
    schema: extendedSchema,
    initialContent: blocks,
    
  });

  try {
    
    const filteredBlocks = blocks.filter(
      (item: any) =>
        item.type !== "alert" &&
        item.type !== "mention" &&
        item.type !== "procode" &&
        item.type !== "mermaid" &&
        item.type !== "hr" &&
        item.type !== "mathExpression" &&
        item.type !== "blockquote" &&
        item.type !== "iframe"
    );

    
    const htmlContent = await tempEditor.blocksToHTMLLossy(filteredBlocks);

    
    if (typeof window !== "undefined" && (window as any).DOMPurify) {
      return (window as any).DOMPurify.sanitize(htmlContent);
    }

    return htmlContent;
  } catch (error) {
    console.error("Error converting blocks to HTML:", error);
    throw error;
  }
}

export async function blocksToMarkdown(blocks: any[]): Promise<string> {
  
  const tempEditor = BlockNoteEditor.create({
    schema: extendedSchema,
    initialContent: blocks,
  });

  try {
    
    const filteredBlocks = blocks.filter(
      (item: any) =>
        item.type !== "alert" &&
        item.type !== "mention" &&
        item.type !== "procode" &&
        item.type !== "mermaid" &&
        item.type !== "hr" &&
        item.type !== "mathExpression" &&
        item.type !== "blockquote" &&
        item.type !== "iframe"
    );

    return await tempEditor.blocksToMarkdownLossy(filteredBlocks);
  } catch (error) {
    console.error("Error converting blocks to Markdown:", error);
    throw error;
  }
}

const insertAlert = (editor: typeof extendedSchema.BlockNoteEditor) => ({
  title: "Alert",
  onItemClick: () => {
    insertOrUpdateBlock(editor, {
      type: "alert",
    });
  },
  aliases: [
    "alert",
    "notification",
    "emphasize",
    "warning",
    "error",
    "info",
    "success",
  ],
  group: "Modules",
  icon: <RiAlertFill />,
  subtext: "Highlight important info.",
});

const insertBlockquote = (editor: typeof extendedSchema.BlockNoteEditor) => ({
  title: "Blockquote",
  onItemClick: () => {
    insertOrUpdateBlock(editor, {
      type: "blockquote",
    });
  },
  aliases: ["blockquote", "quote", "citation", "reference", "quotation"],
  group: "Modules",
  icon: <RiDoubleQuotesL />,
  subtext: "Emphasize quotes or references.",
});

const insertMathExpression = (
  editor: typeof extendedSchema.BlockNoteEditor
) => ({
  title: "Math Expression",
  onItemClick: () => {
    insertOrUpdateBlock(editor, {
      type: "mathExpression",
    });
  },
  aliases: ["math", "equation", "formula", "calculation", "expression"],
  group: "Modules",
  icon: <RiFunctionLine />,
  subtext: "Display math or science equations.",
});

const insertHR = (editor: typeof extendedSchema.BlockNoteEditor) => ({
  title: "Horizontal Rule",
  onItemClick: () => {
    insertOrUpdateBlock(editor, {
      type: "hr", 
    });
  },
  aliases: ["hr", "divider", "line"],
  group: "Modules",
  icon: <RiSeparator />, 
  subtext: "Insert a horizontal line to separate content.",
});

const insertIframe = (editor: typeof extendedSchema.BlockNoteEditor) => ({
  title: "I-Frame",
  onItemClick: () => {
    insertOrUpdateBlock(editor, {
      type: "iframe", 
    });
  },
  aliases: ["iframe", "embed", "video", "external"],
  group: "Modules",
  icon: <RiComputerLine />, 
  subtext: "Embed external content via iframe.",
});

const getMentionMenuItems = (
  editor: typeof extendedSchema.BlockNoteEditor
): DefaultReactSuggestionItem[] => {
  const users = ["people", "everyone", "someone", "noone", "admin", "author"];

  return users.map((user) => ({
    title: user,
    onItemClick: () => {
      editor.insertInlineContent([
        {
          type: "mention",
          props: {
            user,
          },
        },
        " ",
      ]);
    },
  }));
};

const Editor = forwardRef(function Editor(
  props: {
    initialContent?: string;
    onContentChange?: () => void;
    enableAI?: boolean;
  },
  ref
) {
  const { resolvedTheme: theme } = useTheme();

  
  const initialBlocks = useMemo(() => {
    if (props.initialContent) {
      try {
        const parsed = JSON.parse(props.initialContent);
        return Array.isArray(parsed) && parsed.length > 0
          ? parsed
          : [{ type: "paragraph", content: [{ type: "text", text: "" }] }];
      } catch {
        return [{ type: "paragraph", content: [{ type: "text", text: "" }] }];
      }
    }
    return [{ type: "paragraph", content: [{ type: "text", text: "" }] }];
  }, [props.initialContent]);

  
  const createAIExtensionIfAvailable = () => {
    if (!props.enableAI) return null;

    const apiKey = getGeminiAPIKey();
    if (!apiKey) {
      console.log("No Gemini API key found - AI features disabled");
      return null;
    }

    try {
      console.log("Creating AI extension with API key...");

      
      const provider = createGoogleGenerativeAI({
        apiKey,
      });

      
      const model = provider("models/gemini-2.0-flash-exp");

      const extension = createAIExtension({
        model,
      });

      console.log("AI extension created successfully");
      return extension;
    } catch (error) {
      console.error("Error creating AI extension:", error);
      return null;
    }
  };

  const aiExtension = createAIExtensionIfAvailable();
  const hasAI = !!aiExtension;

  console.log("Creating editor with AI extension:", hasAI);

  const editor = useCreateBlockNote({
    schema: extendedSchema,
    initialContent: initialBlocks,
    dropCursor: multiColumnDropCursor,
    dictionary: {
      ...en,
      multi_column: multiColumnLocales.en,
      ai: aiEn, 
    },
    placeholders: {
      ...en.placeholders,
      emptyDocument: "Silver Notes ... Click and start typing.",
    },
    tables: {
      cellBackgroundColor: true,
      cellTextColor: true,
      headers: true,
      splitCells: true,
    },
    extensions: aiExtension ? [aiExtension] : [],
  });

  useImperativeHandle(ref, () => ({
    getEditorContent: () => {
      return JSON.stringify(editor.document);
    },
    exportToMarkdown: async (blocks?: any[]) => {
      const blocksToExport = blocks || editor.document;
      
      const filteredBlocks = blocksToExport.filter(
        (item: any) =>
          item.type !== "alert" &&
          item.type !== "mention" &&
          item.type !== "procode" &&
          item.type !== "mermaid" &&
          item.type !== "hr" &&
          item.type !== "mathExpression" &&
          item.type !== "blockquote" &&
          item.type !== "iframe"
      );
      return await editor.blocksToMarkdownLossy(filteredBlocks);
    },
    exportToHTML: async (blocks?: any[]) => {
      const blocksToExport = blocks || editor.document;
      
      const filteredBlocks = blocksToExport.filter(
        (item: any) =>
          item.type !== "alert" &&
          item.type !== "mention" &&
          item.type !== "procode" &&
          item.type !== "mermaid" &&
          item.type !== "hr" &&
          item.type !== "mathExpression" &&
          item.type !== "blockquote" &&
          item.type !== "iframe"
      );
      
      const htmlContent = await editor.blocksToHTMLLossy(filteredBlocks);

      
      if (typeof window !== "undefined" && (window as any).DOMPurify) {
        return (window as any).DOMPurify.sanitize(htmlContent);
      }

      return htmlContent;
    },
  }));

  const getSlashMenuItems = useMemo(() => {
    return async (query: string) => {
      const defaultItems = getDefaultReactSlashMenuItems(editor);
      const multiColumnItems = getMultiColumnSlashMenuItems(editor);
      const customItems = [
        insertAlert(editor),
        insertBlockquote(editor),
        insertMathExpression(editor),
        insertHR(editor),
        insertIframe(editor),
      ];

      
      const aiItems = hasAI ? getAISlashMenuItems(editor) : [];

      return filterSuggestionItems(
        combineByGroup(defaultItems, multiColumnItems, customItems, aiItems),
        query
      );
    };
  }, [editor, hasAI]);

  return (
    <>
      <BlockNoteView
        editor={editor}
        onChange={props.onContentChange}
        slashMenu={false}
        formattingToolbar={false}
        className="h-screen w-full"
        theme={theme === "dark" ? "dark" : "light"}
      >
        {}
        {hasAI && <AIMenuController />}

        {}
        <FormattingToolbarController
          formattingToolbar={() => (
            <FormattingToolbar>
              {getFormattingToolbarItems()}
              {hasAI && <AIToolbarButton />}
            </FormattingToolbar>
          )}
        />

        {}
        <SuggestionMenuController
          triggerCharacter={"/"}
          getItems={getSlashMenuItems}
        />

        {}
        <SuggestionMenuController
          triggerCharacter={"@"}
          getItems={async (query) =>
            filterSuggestionItems(getMentionMenuItems(editor), query)
          }
        />
      </BlockNoteView>
    </>
  );
});

export default Editor;
