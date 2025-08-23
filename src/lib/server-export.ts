import {
  blocksToHTML as clientBlocksToHTML,
  blocksToMarkdown as clientBlocksToMarkdown,
} from "@/components/Editor";

export const notesToHTML = async (
  notes: Array<{ title: string; blocks: any[] }>
): Promise<string> => {
  try {
    const results = [];

    for (const note of notes) {
      try {
        const content = await clientBlocksToHTML(note.blocks);
        results.push({
          title: note.title,
          content,
          success: true,
        });
      } catch (error) {
        console.error(`Error processing note "${note.title}":`, error);
        results.push({
          title: note.title,
          content: `<p><em>Error: Failed to export this note</em></p>`,
          success: false,
        });
      }
    }

    let combinedContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Notes Export</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; max-width: 800px; margin: 0 auto; padding: 20px; }
        .note { margin-bottom: 40px; }
        .note-separator { border-top: 1px solid #ddd; margin: 30px 0; }
        h1, h2, h3, h4, h5, h6 { color: #333; margin-top: 1.5em; margin-bottom: 0.5em; }
        table { border-collapse: collapse; width: 100%; margin: 1em 0; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; font-weight: bold; }
        code { background-color: #f4f4f4; padding: 2px 4px; border-radius: 3px; font-family: monospace; }
        pre { background-color: #f4f4f4; padding: 1em; border-radius: 5px; overflow-x: auto; }
        blockquote { border-left: 4px solid #ddd; margin: 1em 0; padding-left: 1em; color: #666; }
        ul, ol { margin: 1em 0; padding-left: 2em; }
        .error { color: #d32f2f; font-style: italic; }
    </style>
</head>
<body>
`;

    results.forEach((result, index) => {
      combinedContent += `    <div class="note">\n`;
      combinedContent += `        <h1>${result.title}</h1>\n`;
      combinedContent += result.content;
      combinedContent += `    </div>\n`;

      if (index < results.length - 1) {
        combinedContent += '    <div class="note-separator"></div>\n';
      }
    });

    combinedContent += `</body>\n</html>`;
    return combinedContent;
  } catch (error) {
    console.error("Error converting notes to HTML:", error);
    throw new Error(
      `Failed to convert notes to HTML: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
};

export const notesToMarkdown = async (
  notes: Array<{ title: string; blocks: any[] }>
): Promise<string> => {
  try {
    const results = [];

    for (const note of notes) {
      try {
        const content = await clientBlocksToMarkdown(note.blocks);
        results.push({
          title: note.title,
          content,
          success: true,
        });
      } catch (error) {
        console.error(`Error processing note "${note.title}":`, error);
        results.push({
          title: note.title,
          content: `*Error: Failed to export this note*\n\n`,
          success: false,
        });
      }
    }

    let combinedContent = "";
    results.forEach((result, index) => {
      combinedContent += `# ${result.title}\n\n`;
      combinedContent += result.content;

      if (index < results.length - 1) {
        combinedContent += "\n\n---\n\n";
      }
    });

    return combinedContent;
  } catch (error) {
    console.error("Error converting notes to Markdown:", error);
    throw new Error(
      `Failed to convert notes to Markdown: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
};
