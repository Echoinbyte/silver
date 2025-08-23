import { openDB, IDBPDatabase } from "idb";
import { Note } from "@/types";
import { extendedSchema } from "@/components/Editor";
import { BlockNoteEditor } from "@blocknote/core";
import { stylings } from "@/constant";

const DB_NAME = "silver";
const DB_VERSION = 7;
const NOTES_STORE_NAME = "notes";
const LABELS_STORE = "labels";
const CONTENT_STORE = "note_content";

let db: IDBPDatabase<any>;

interface LabelData {
  id: string;
  name: string;
  color: string;
}

interface BlockData {
  id: string;
  noteId: string;
  blockId: string;
  type: string;
  props: Record<string, boolean | number | string>;
  content: any[] | any | undefined;
  children: any[];
  order: number;
}

const openDbConnection = async () => {
  if (db) return;

  try {
    db = await openDB(DB_NAME, DB_VERSION, {
      upgrade(upgradeDb, oldVersion, newVersion) {
        console.log(
          `Upgrading database from version ${oldVersion} to ${newVersion}`
        );

        if (!upgradeDb.objectStoreNames.contains(NOTES_STORE_NAME)) {
          console.log(`Creating ${NOTES_STORE_NAME} store`);
          const notesStore = upgradeDb.createObjectStore(NOTES_STORE_NAME, {
            keyPath: "id",
          });
          notesStore.createIndex("status", "status");
          notesStore.createIndex("priority", "priority");
          notesStore.createIndex("labels", "labels", { multiEntry: true });
          notesStore.createIndex("reviewDays", "reviewDays", {
            multiEntry: true,
          });
          notesStore.createIndex("createdAt", "createdAt");
          notesStore.createIndex("updatedAt", "updatedAt");
        }

        if (!upgradeDb.objectStoreNames.contains(LABELS_STORE)) {
          console.log(`Creating ${LABELS_STORE} store`);
          const labelsStore = upgradeDb.createObjectStore(LABELS_STORE, {
            keyPath: "id",
          });
          labelsStore.createIndex("name", "name", { unique: true });
        }

        if (!upgradeDb.objectStoreNames.contains(CONTENT_STORE)) {
          console.log(`Creating ${CONTENT_STORE} store`);
          const contentStore = upgradeDb.createObjectStore(CONTENT_STORE, {
            keyPath: "id",
          });
          contentStore.createIndex("noteId", "noteId");
          contentStore.createIndex("order", "order");
          contentStore.createIndex("noteId_order", ["noteId", "order"]);
        }

        console.log("Database upgrade completed");
      },
      blocked() {
        console.error("Database upgrade blocked");
      },
      blocking() {
        console.warn("Database blocking other connections");
      },
    });

    console.log(`Database opened successfully, version: ${db.version}`);
    console.log("Available stores:", Array.from(db.objectStoreNames));
  } catch (error) {
    console.error("Failed to open database:", error);
    throw error;
  }
};

export const resetDatabase = async () => {
  if (db) {
    db.close();
  }

  return new Promise<void>((resolve, reject) => {
    const deleteReq = indexedDB.deleteDatabase(DB_NAME);
    deleteReq.onsuccess = () => {
      db = undefined as any;
      console.log("Database reset successfully");
      resolve();
    };
    deleteReq.onerror = () => {
      console.error("Failed to reset database");
      reject(deleteReq.error);
    };
  });
};

export const checkDatabaseHealth = async () => {
  try {
    await openDbConnection();

    const requiredStores = [NOTES_STORE_NAME, LABELS_STORE, CONTENT_STORE];
    const missingStores = requiredStores.filter(
      (store) => !db.objectStoreNames.contains(store)
    );

    if (missingStores.length > 0) {
      console.warn("Missing database stores:", missingStores);
      console.log("Resetting database to fix schema issues...");
      await resetDatabase();
      await openDbConnection();
      return true;
    }

    return false;
  } catch (error) {
    console.error("Database health check failed:", error);
    await resetDatabase();
    await openDbConnection();
    return true;
  }
};

export const getNotes = async (): Promise<Omit<Note, "content">[]> => {
  await openDbConnection();

  try {
    if (!db.objectStoreNames.contains(NOTES_STORE_NAME)) {
      console.warn(
        `Store ${NOTES_STORE_NAME} not found. Available stores:`,
        Array.from(db.objectStoreNames)
      );

      await resetDatabase();
      await openDbConnection();
    }

    return await db.getAll(NOTES_STORE_NAME);
  } catch (error) {
    console.error("Error getting notes:", error);

    try {
      console.log("Attempting to reset database due to error...");
      await resetDatabase();
      await openDbConnection();
      return await db.getAll(NOTES_STORE_NAME);
    } catch (resetError) {
      console.error("Failed to reset database:", resetError);
      return [];
    }
  }
};

export const searchNotes = async (
  query: string,
  filters?: {
    status?: string[];
    priority?: string[];
    labels?: string[];
    timeFrame?: "today" | "upcoming";
  }
): Promise<Omit<Note, "content">[]> => {
  await openDbConnection();

  if (!query.trim() && !filters) {
    return await getNotes();
  }

  let results: Omit<Note, "content">[] = await db.getAll(NOTES_STORE_NAME);

  
  if (query.trim()) {
    const searchTerms = query
      .toLowerCase()
      .split(" ")
      .filter((term) => term.length > 0);

    const matchingNotes = [];

    for (const note of results) {
      const metadataText = [
        note.name || "",
        note.title || "",
        note.labels.join(" "),
      ]
        .join(" ")
        .toLowerCase();

      let contentText = "";
      try {
        const content = await getNoteContent(note.id);
        contentText = extractTextFromBlocks(content);
      } catch (e) {
        console.error("Error searching note content:", e);
      }

      const allText = `${metadataText} ${contentText}`;
      const matches = searchTerms.every((term) => allText.includes(term));
      if (matches) {
        matchingNotes.push(note);
      }
    }

    results = matchingNotes;
  }

  
  if (filters) {
    if (filters.status) {
      results = results.filter((note) => filters.status!.includes(note.status));
    }

    if (filters.priority) {
      results = results.filter((note) =>
        filters.priority!.includes(note.priority)
      );
    }

    if (filters.labels && filters.labels.length > 0) {
      results = results.filter((note) =>
        filters.labels!.some((label) => note.labels.includes(label))
      );
    }

    if (filters.timeFrame) {
      const today = new Date();
      const daysOfWeek = [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
      ];
      const todayString = daysOfWeek[today.getDay()];

      if (filters.timeFrame === "today") {
        results = results.filter(
          (note) =>
            note.status === "ACTIVE" && note.reviewDays.includes(todayString)
        );
      } else if (filters.timeFrame === "upcoming") {
        results = results.filter(
          (note) =>
            note.status === "ACTIVE" && !note.reviewDays.includes(todayString)
        );
      }
    }
  }

  return results;
};

const extractTextFromBlocks = (blocks: any[]): string => {
  return blocks
    .map((block) => {
      let text = "";

      
      if (block.content) {
        if (Array.isArray(block.content)) {
          
          text += block.content
            .map((item: any) => {
              if (typeof item === "string") return item;
              if (item.text) return item.text;
              if (item.type === "text" && item.text) return item.text;
              return "";
            })
            .join(" ");
        } else if (typeof block.content === "string") {
          
          text += block.content;
        } else if (block.content.text) {
          
          text += block.content.text;
        }
      }

      
      if (block.children && Array.isArray(block.children)) {
        text += " " + extractTextFromBlocks(block.children);
      }

      return text;
    })
    .join(" ")
    .trim();
};




export const insertBlocks = async (
  noteId: string,
  blocksToInsert: any[],
  referenceBlockId?: string,
  placement: "before" | "after" = "after"
): Promise<void> => {
  await openDbConnection();

  try {
    const tx = db.transaction(CONTENT_STORE, "readwrite");

    
    const existingBlocks = await tx.store.index("noteId").getAll(noteId);
    existingBlocks.sort((a, b) => a.order - b.order);

    let insertPosition = 0;

    if (referenceBlockId) {
      
      const refBlockIndex = existingBlocks.findIndex(
        (block) => block.blockId === referenceBlockId
      );

      if (refBlockIndex !== -1) {
        insertPosition =
          placement === "before" ? refBlockIndex : refBlockIndex + 1;
      } else {
        
        insertPosition = existingBlocks.length;
      }
    } else {
      
      insertPosition = existingBlocks.length;
    }

    
    for (let i = insertPosition; i < existingBlocks.length; i++) {
      const block = existingBlocks[i];
      block.order = i + blocksToInsert.length;
      await tx.store.put(block);
    }

    
    for (let i = 0; i < blocksToInsert.length; i++) {
      const block = blocksToInsert[i];
      const blockData: BlockData = {
        id: `${noteId}_${block.id || crypto.randomUUID()}_${Date.now()}_${i}`,
        noteId: noteId,
        blockId: block.id || crypto.randomUUID(),
        type: block.type || "paragraph",
        props: block.props || {},
        content: block.content,
        children: block.children || [],
        order: insertPosition + i,
      };

      await tx.store.put(blockData);
    }

    await tx.done;
  } catch (error) {
    console.error("Error inserting blocks:", error);
    throw error;
  }
};


export const updateBlock = async (
  noteId: string,
  blockId: string,
  update: Partial<{
    type: string;
    props: Record<string, boolean | number | string>;
    content: any;
    children: any[];
  }>
): Promise<void> => {
  await openDbConnection();

  try {
    const tx = db.transaction(CONTENT_STORE, "readwrite");

    
    const allBlocks = await tx.store.index("noteId").getAll(noteId);
    const blockToUpdate = allBlocks.find((block) => block.blockId === blockId);

    if (!blockToUpdate) {
      console.warn(`Block ${blockId} not found in note ${noteId}`);
      await tx.done;
      return;
    }

    
    if (update.type !== undefined) blockToUpdate.type = update.type;
    if (update.props !== undefined)
      blockToUpdate.props = { ...blockToUpdate.props, ...update.props };
    if (update.content !== undefined) blockToUpdate.content = update.content;
    if (update.children !== undefined) blockToUpdate.children = update.children;

    await tx.store.put(blockToUpdate);
    await tx.done;

    console.log(`Updated block ${blockId} in note ${noteId}`);
  } catch (error) {
    console.error("Error updating block:", error);
    throw error;
  }
};


export const removeBlocks = async (
  noteId: string,
  blockIds: string[]
): Promise<void> => {
  await openDbConnection();

  try {
    const tx = db.transaction(CONTENT_STORE, "readwrite");

    
    const allBlocks = await tx.store.index("noteId").getAll(noteId);

    
    for (const blockId of blockIds) {
      const blockToRemove = allBlocks.find(
        (block) => block.blockId === blockId
      );
      if (blockToRemove) {
        await tx.store.delete(blockToRemove.id);
      }
    }

    
    const remainingBlocks = allBlocks
      .filter((block) => !blockIds.includes(block.blockId))
      .sort((a, b) => a.order - b.order);

    for (let i = 0; i < remainingBlocks.length; i++) {
      remainingBlocks[i].order = i;
      await tx.store.put(remainingBlocks[i]);
    }

    await tx.done;
    console.log(`Removed ${blockIds.length} blocks from note ${noteId}`);
  } catch (error) {
    console.error("Error removing blocks:", error);
    throw error;
  }
};


export const replaceBlocks = async (
  noteId: string,
  blockIdsToRemove: string[],
  blocksToInsert: any[]
): Promise<void> => {
  await openDbConnection();

  try {
    const tx = db.transaction(CONTENT_STORE, "readwrite");

    
    const allBlocks = await tx.store.index("noteId").getAll(noteId);
    allBlocks.sort((a, b) => a.order - b.order);

    
    let insertPosition = 0;
    const blocksToRemove = [];

    for (const blockId of blockIdsToRemove) {
      const blockIndex = allBlocks.findIndex(
        (block) => block.blockId === blockId
      );
      if (blockIndex !== -1) {
        if (insertPosition === 0 || blockIndex < insertPosition) {
          insertPosition = blockIndex;
        }
        blocksToRemove.push(allBlocks[blockIndex]);
      }
    }

    
    for (const block of blocksToRemove) {
      await tx.store.delete(block.id);
    }

    
    const remainingBlocks = allBlocks.filter(
      (block) => !blockIdsToRemove.includes(block.blockId)
    );

    
    for (const block of remainingBlocks) {
      if (block.order >= insertPosition) {
        block.order =
          block.order - blockIdsToRemove.length + blocksToInsert.length;
        await tx.store.put(block);
      }
    }

    
    for (let i = 0; i < blocksToInsert.length; i++) {
      const block = blocksToInsert[i];
      const blockData: BlockData = {
        id: `${noteId}_${block.id || crypto.randomUUID()}_${Date.now()}_${i}`,
        noteId: noteId,
        blockId: block.id || crypto.randomUUID(),
        type: block.type || "paragraph",
        props: block.props || {},
        content: block.content,
        children: block.children || [],
        order: insertPosition + i,
      };

      await tx.store.put(blockData);
    }

    await tx.done;
    console.log(
      `Replaced ${blockIdsToRemove.length} blocks with ${blocksToInsert.length} new blocks`
    );
  } catch (error) {
    console.error("Error replacing blocks:", error);
    throw error;
  }
};


export const getBlock = async (
  noteId: string,
  blockId: string
): Promise<any | undefined> => {
  await openDbConnection();

  try {
    const tx = db.transaction(CONTENT_STORE, "readonly");
    const allBlocks = await tx.store.index("noteId").getAll(noteId);
    await tx.done;

    const block = allBlocks.find((b) => b.blockId === blockId);

    if (!block) return undefined;

    return {
      id: block.blockId,
      type: block.type,
      props: block.props || {},
      content: block.content,
      children: block.children || [],
    };
  } catch (error) {
    console.error("Error getting block:", error);
    return undefined;
  }
};


export const moveBlocks = async (
  noteId: string,
  blockIds: string[],
  direction: "up" | "down"
): Promise<void> => {
  await openDbConnection();

  try {
    const tx = db.transaction(CONTENT_STORE, "readwrite");
    const allBlocks = await tx.store.index("noteId").getAll(noteId);
    allBlocks.sort((a, b) => a.order - b.order);

    const blocksToMove = allBlocks.filter((block) =>
      blockIds.includes(block.blockId)
    );
    const otherBlocks = allBlocks.filter(
      (block) => !blockIds.includes(block.blockId)
    );

    if (blocksToMove.length === 0) {
      await tx.done;
      return;
    }

    const firstMovingBlockIndex = Math.min(
      ...blocksToMove.map((block) => block.order)
    );
    const lastMovingBlockIndex = Math.max(
      ...blocksToMove.map((block) => block.order)
    );

    let newPosition = firstMovingBlockIndex;

    if (direction === "up" && firstMovingBlockIndex > 0) {
      newPosition = firstMovingBlockIndex - 1;
    } else if (
      direction === "down" &&
      lastMovingBlockIndex < allBlocks.length - 1
    ) {
      newPosition = firstMovingBlockIndex + 1;
    } else {
      await tx.done;
      return; 
    }

    
    const reorderedBlocks = [...otherBlocks];

    
    for (let i = 0; i < blocksToMove.length; i++) {
      reorderedBlocks.splice(newPosition + i, 0, blocksToMove[i]);
    }

    
    for (let i = 0; i < reorderedBlocks.length; i++) {
      reorderedBlocks[i].order = i;
      await tx.store.put(reorderedBlocks[i]);
    }

    await tx.done;
    console.log(
      `Moved ${blockIds.length} blocks ${direction} in note ${noteId}`
    );
  } catch (error) {
    console.error("Error moving blocks:", error);
    throw error;
  }
};




export const getNoteContent = async (noteId: string): Promise<any[]> => {
  await openDbConnection();

  try {
    const tx = db.transaction(CONTENT_STORE, "readonly");
    const blocks = await tx.store.index("noteId").getAll(noteId);
    await tx.done;

    
    return blocks
      .sort((a, b) => a.order - b.order)
      .map((block) => ({
        id: block.blockId,
        type: block.type,
        props: block.props || {},
        content: block.content,
        children: block.children || [],
      }));
  } catch (error) {
    console.error("Error getting note content:", error);
    return [];
  }
};


export const saveNoteContent = async (
  noteId: string,
  blocks: any[]
): Promise<void> => {
  await openDbConnection();

  try {
    
    const tx = db.transaction(CONTENT_STORE, "readwrite");
    const existingBlocks = await tx.store.index("noteId").getAll(noteId);

    for (const block of existingBlocks) {
      await tx.store.delete(block.id);
    }
    await tx.done;

    
    if (blocks.length > 0) {
      await insertBlocks(noteId, blocks);
    }
  } catch (error) {
    console.error("Error saving note content:", error);
    throw error;
  }
};

export const addNote = async (note: Note) => {
  await openDbConnection();

  
  const now = new Date().toISOString();
  const noteWithTimestamps = {
    ...note,
    createdAt: now,
    updatedAt: now,
    status: note.status || "ACTIVE",
  };

  const { content, ...noteMetadata } = noteWithTimestamps;

  
  await db.put(NOTES_STORE_NAME, noteMetadata);

  
  if (content) {
    let blocks: any[] = [];

    
    if (typeof content === "string") {
      try {
        blocks = JSON.parse(content);
        console.log(
          `🔥 addNote parsed string content into ${blocks.length} blocks`
        );
      } catch (e) {
        
        blocks = [
          {
            id: crypto.randomUUID(),
            type: "paragraph",
            content: [{ type: "text", text: content }],
            props: {},
            children: [],
          },
        ];
        console.log(
          `🔥 addNote created single block from invalid JSON content`
        );
      }
    } else {
      
      blocks = content;
      console.log(
        `🔥 addNote using content as blocks directly: ${blocks.length} blocks`
      );
    }

    
    console.log(`🔥 addNote calling insertBlocks with ${blocks.length} blocks`);
    await insertBlocks(note.id, blocks);
  } else {
    console.log(`🔥 addNote no content provided`);
  }

  
  await updateLabels(note.labels);
};

export const updateNote = async (note: Note) => {
  await openDbConnection();

  const { content, ...noteMetadata } = note;
  noteMetadata.updatedAt = new Date().toISOString();

  await db.put(NOTES_STORE_NAME, noteMetadata);

  console.log(`🔥 updateNote called for noteId: ${note.id}`, { content });

  if (content !== undefined) {
    let blocks: any[] = [];

    
    if (typeof content === "string") {
      try {
        blocks = JSON.parse(content);
        console.log(`🔥 Parsed string content into ${blocks.length} blocks`);
      } catch (e) {
        
        blocks = [
          {
            id: crypto.randomUUID(),
            type: "paragraph",
            content: [{ type: "text", text: content }],
            props: {},
            children: [],
          },
        ];
        console.log(`🔥 Created single block from invalid JSON content`);
      }
    } else {
      
      blocks = content;
      console.log(
        `🔥 Using content as blocks directly: ${blocks.length} blocks`
      );
    }

    
    console.log(`🔥 Calling saveNoteContent with ${blocks.length} blocks`);
    await saveNoteContent(note.id, blocks);
  } else {
    console.log(`🔥 No content provided to updateNote`);
  }

  
  await updateLabels(note.labels);
};

export const debugDatabase = async () => {
  await openDbConnection();

  try {
    console.log("🔥 === DATABASE DEBUG ===");

    
    const notes = await db.getAll(NOTES_STORE_NAME);
    console.log(`🔥 Notes in ${NOTES_STORE_NAME}:`, notes.length);
    notes.forEach((note) =>
      console.log(`🔥   Note: ${note.id} - ${note.title}`)
    );

    
    const content = await db.getAll(CONTENT_STORE);
    console.log(`🔥 Content blocks in ${CONTENT_STORE}:`, content.length);
    content.forEach((block) =>
      console.log(
        `🔥   Block: ${block.id} - Note: ${block.noteId} - Type: ${block.type}`
      )
    );

    console.log("🔥 === END DEBUG ===");
  } catch (error) {
    console.error("🔥 Debug error:", error);
  }
};

export const deleteNote = async (note: Note) => {
  await openDbConnection();

  try {
    
    const tx = db.transaction(CONTENT_STORE, "readwrite");
    const contentBlocks = await tx.store.index("noteId").getAll(note.id);

    for (const block of contentBlocks) {
      await tx.store.delete(block.id);
    }

    await tx.done;

    
    await db.delete(NOTES_STORE_NAME, note.id);

    
    await updateLabels(note.labels, true);
  } catch (error) {
    console.error("Error deleting note:", error);
    throw error;
  }
};


const updateLabels = async (labels: string[], isDelete: boolean = false) => {
  await openDbConnection();

  try {
    if (isDelete) {
      
      
      return;
    }

    
    for (const labelName of labels) {
      const existingLabel = await db.get(LABELS_STORE, labelName);

      if (!existingLabel) {
        await db.put(LABELS_STORE, {
          id: labelName,
          name: labelName,
          color: generateLabelColor(),
        });
      }
    }
  } catch (error) {
    console.error("Error updating labels:", error);
    
  }
};

const generateLabelColor = (): string => {
  const colors = [
    "#ef4444",
    "#f97316",
    "#f59e0b",
    "#eab308",
    "#84cc16",
    "#22c55e",
    "#10b981",
    "#14b8a6",
    "#06b6d4",
    "#0ea5e9",
    "#3b82f6",
    "#6366f1",
    "#8b5cf6",
    "#a855f7",
    "#d946ef",
    "#ec4899",
    "#f43f5e",
  ];
  return colors[Math.floor(Math.random() * colors.length)];
};

export const getLabels = async (): Promise<LabelData[]> => {
  await openDbConnection();
  try {
    return await db.getAll(LABELS_STORE);
  } catch (error) {
    console.error("Error getting labels:", error);
    
    return [];
  }
};


export const importNotesStream = async (
  file: File,
  format: "json" | "markdown" | "html",
  onProgress?: (progress: number) => void
): Promise<void> => {
  await openDbConnection();

  try {
    const CHUNK_SIZE = 1024 * 1024; 
    const fileSize = file.size;
    let offset = 0;
    let buffer = "";

    
    if (fileSize < CHUNK_SIZE) {
      const text = await file.text();
      if (format === "json") {
        await processJsonChunk(text, true);
      } else if (format === "markdown") {
        await processMarkdownChunk(text, true, file.name);
      } else if (format === "html") {
        await processHtmlChunk(text, true, file.name);
      }

      if (onProgress) {
        onProgress(100);
      }
      return;
    }

    
    while (offset < fileSize) {
      const chunk = file.slice(offset, offset + CHUNK_SIZE);
      const text = await chunk.text();
      buffer += text;

      
      if (format === "json") {
        buffer = await processJsonChunk(buffer);
      } else if (format === "markdown") {
        buffer = await processMarkdownChunk(buffer, false, file.name);
      } else if (format === "html") {
        buffer = await processHtmlChunk(buffer, false, file.name);
      }

      offset += CHUNK_SIZE;

      if (onProgress) {
        onProgress((offset / fileSize) * 100);
      }
    }

    
    if (buffer.trim()) {
      if (format === "json") {
        await processJsonChunk(buffer, true);
      } else if (format === "markdown") {
        await processMarkdownChunk(buffer, true, file.name);
      } else if (format === "html") {
        await processHtmlChunk(buffer, true, file.name);
      }
    }
  } catch (error) {
    console.error(`Error importing ${format} file:`, error);
    throw new Error(
      `Failed to import ${format} file: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
};

const processJsonChunk = async (
  buffer: string,
  isLast: boolean = false
): Promise<string> => {
  try {
    const notes = JSON.parse(buffer);
    if (Array.isArray(notes)) {
      for (const note of notes) {
        if (note.id && note.name) {
          await addNote(note);
        }
      }
      return "";
    }
  } catch (e) {
    if (!isLast) {
      
      const lastBraceIndex = buffer.lastIndexOf("}");
      if (lastBraceIndex !== -1) {
        const completeJson = buffer.substring(0, lastBraceIndex + 1);
        const remaining = buffer.substring(lastBraceIndex + 1);

        try {
          const notes = JSON.parse(`[${completeJson}]`);
          for (const note of notes) {
            if (note.id && note.name) {
              await addNote(note);
            }
          }
        } catch (parseError) {
          console.error("Failed to parse JSON chunk:", parseError);
        }

        return remaining;
      }
    }
  }
  return isLast ? "" : buffer;
};

const processMarkdownChunk = async (
  buffer: string,
  isLast: boolean = false,
  fileName?: string
): Promise<string> => {
  try {
    
    const tempEditor = BlockNoteEditor.create({
      schema: extendedSchema,
      tables: {
        cellBackgroundColor: true,
        cellTextColor: true,
        headers: true,
        splitCells: true,
      },
    });

    
    const blocks = await tempEditor.tryParseMarkdownToBlocks(buffer);

    if (blocks && blocks.length > 0) {
      
      let title = "Imported Markdown Note";

      if (fileName) {
        
        title = fileName.replace(/\.[^/.]+$/, "");
      } else {
        
        for (const block of blocks) {
          if (block.content && Array.isArray(block.content)) {
            const textContent = block.content
              .filter((item: any) => item.type === "text" && item.text?.trim())
              .map((item: any) => item.text)
              .join("")
              .trim();

            if (textContent) {
              title =
                textContent.length > 50
                  ? textContent.substring(0, 50) + "..."
                  : textContent;
              break;
            }
          }
        }
      }

      
      const note: Note = {
        id: crypto.randomUUID(),
        name: title,
        title: title,
        priority: "medium",
        reviewDays: [],
        labels: [],
        status: "ACTIVE",
        content: JSON.stringify(blocks),
      };

      await addNote(note);
    }

    return "";
  } catch (error) {
    console.error("Error parsing Markdown with BlockNote:", error);

    
    const text = buffer.trim();
    if (text) {
      const fallbackTitle = fileName
        ? fileName.replace(/\.[^/.]+$/, "")
        : `Imported Markdown ${new Date().toLocaleString()}`;

      const note: Note = {
        id: crypto.randomUUID(),
        name: fallbackTitle,
        title: fallbackTitle,
        priority: "medium",
        reviewDays: [],
        labels: [],
        status: "ACTIVE",
        content: JSON.stringify([
          {
            id: crypto.randomUUID(),
            type: "paragraph",
            content: [{ type: "text", text }],
            props: {},
            children: [],
          },
        ]),
      };

      await addNote(note);
    }

    return "";
  }
};

const processHtmlChunk = async (
  buffer: string,
  isLast: boolean = false,
  fileName?: string
): Promise<string> => {
  try {
    
    const tempEditor = BlockNoteEditor.create({
      schema: extendedSchema,
      tables: {
        cellBackgroundColor: true,
        cellTextColor: true,
        headers: true,
        splitCells: true,
      },
    });

    
    const blocks = await tempEditor.tryParseHTMLToBlocks(buffer);

    if (blocks && blocks.length > 0) {
      
      let title = "Imported HTML Note";

      if (fileName) {
        
        title = fileName.replace(/\.[^/.]+$/, "");
      } else {
        
        for (const block of blocks) {
          if (block.content && Array.isArray(block.content)) {
            const textContent = block.content
              .filter((item: any) => item.type === "text" && item.text?.trim())
              .map((item: any) => item.text)
              .join("")
              .trim();

            if (textContent) {
              title =
                textContent.length > 50
                  ? textContent.substring(0, 50) + "..."
                  : textContent;
              break;
            }
          }
        }
      }

      
      const note: Note = {
        id: crypto.randomUUID(),
        name: title,
        title: title,
        priority: "medium",
        reviewDays: [],
        labels: [],
        status: "ACTIVE",
        content: JSON.stringify(blocks),
      };

      await addNote(note);
    }

    return "";
  } catch (error) {
    console.error("Error parsing HTML with BlockNote:", error);

    
    const parser = new DOMParser();
    const doc = parser.parseFromString(buffer, "text/html");
    const text = doc.body?.textContent?.trim() || "";

    if (text) {
      const fallbackTitle = fileName
        ? fileName.replace(/\.[^/.]+$/, "")
        : `Imported HTML ${new Date().toLocaleString()}`;

      const note: Note = {
        id: crypto.randomUUID(),
        name: fallbackTitle,
        title: fallbackTitle,
        priority: "medium",
        reviewDays: [],
        labels: [],
        status: "ACTIVE",
        content: JSON.stringify([
          {
            id: crypto.randomUUID(),
            type: "paragraph",
            content: [{ type: "text", text }],
            props: {},
            children: [],
          },
        ]),
      };

      await addNote(note);
    }

    return "";
  }
};

export const exportNotesStream = async (
  format: "json" | "markdown" | "html",
  noteId?: string,
  onProgress?: (progress: number) => void,
  editorExportFunctions?: {
    exportToMarkdown: (blocks: any[]) => Promise<string>;
    exportToHTML: (blocks: any[]) => Promise<string>;
  }
): Promise<void> => {
  await openDbConnection();

  let notes: Omit<Note, "content">[];

  if (noteId) {
    
    const note = await db.get(NOTES_STORE_NAME, noteId);
    if (!note) {
      throw new Error(`Note with ID ${noteId} not found`);
    }
    notes = [note];
  } else {
    
    notes = await db.getAll(NOTES_STORE_NAME);
  }

  const totalNotes = notes.length;
  let exportData = "";
  let processedCount = 0;

  if (format === "json") {
    exportData = "[\n";
    for (let i = 0; i < notes.length; i++) {
      const note = notes[i];
      const content = await getNoteContent(note.id);
      const fullNote = { ...note, content: JSON.stringify(content) };

      exportData += JSON.stringify(fullNote, null, 2);
      if (i < notes.length - 1) exportData += ",";
      exportData += "\n";

      processedCount++;
      if (onProgress) {
        onProgress((processedCount / totalNotes) * 100);
      }
    }
    exportData += "]";
  } else if (format === "markdown") {
    
    const notesWithContent = [];

    for (const note of notes) {
      const content = await getNoteContent(note.id);

      try {
        if (editorExportFunctions?.exportToMarkdown) {
          
          const markdownContent = await editorExportFunctions.exportToMarkdown(
            content
          );
          exportData += markdownContent;

          
          if (processedCount < notes.length - 1) {
            exportData += "\n\n---\n\n";
          }
        } else {
          
          
          notesWithContent.push({
            title: note.title || note.name,
            blocks: [
              {
                id: crypto.randomUUID(),
                type: "paragraph",
                props: {},
                content: [
                  {
                    type: "text",
                    text: "Content could not be processed without editor export functions",
                  },
                ],
                children: [],
              },
            ],
          });
        }
      } catch (e) {
        console.error(`Error processing note ${note.id}:`, e);
        
        notesWithContent.push({
          title: note.title || note.name,
          blocks: [
            {
              id: crypto.randomUUID(),
              type: "paragraph",
              props: {},
              content: [
                { type: "text", text: "Error processing note content" },
              ],
              children: [],
            },
          ],
        });
      }

      processedCount++;
      if (onProgress) {
        onProgress((processedCount / totalNotes) * 100);
      }
    }

    
    if (
      notesWithContent.length > 0 &&
      !editorExportFunctions?.exportToMarkdown
    ) {
      try {
        exportData = notesWithContent
          .map(
            (note) =>
              `# ${note.title}\n\n*Note content could not be exported - please use editor export functions*\n\n`
          )
          .join("---\n\n");
      } catch (error) {
        console.error("Markdown export fallback failed:", error);
        exportData = notesWithContent
          .map((note) => `# ${note.title}\n\nContent could not be exported\n\n`)
          .join("---\n\n");
      }
    }
  } else if (format === "html") {
    
    const notesWithContent = [];

    for (let i = 0; i < notes.length; i++) {
      const note = notes[i];
      const content = await getNoteContent(note.id);

      try {
        if (editorExportFunctions?.exportToHTML) {
          
          if (i === 0) {
            exportData = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Notes Export</title>
    <style>
        ${stylings()}
    </style>
</head>
<body>
`;
          }

          const htmlContent = await editorExportFunctions.exportToHTML(content);
          exportData += `    <p>\n${htmlContent}\n    </p>\n`;

          if (i === notes.length - 1) {
            exportData += `</body>\n</html>`;
          } else {
            exportData += '    <div class="note-separator"></div>\n';
          }
        } else {
          
          
          notesWithContent.push({
            title: note.title || note.name,
            blocks: [
              {
                id: crypto.randomUUID(),
                type: "paragraph",
                props: {},
                content: [
                  {
                    type: "text",
                    text: "Content could not be processed without editor export functions",
                  },
                ],
                children: [],
              },
            ],
          });
        }
      } catch (e) {
        console.error(`Error processing note ${note.id}:`, e);
        if (!editorExportFunctions?.exportToHTML) {
          
          notesWithContent.push({
            title: note.title || note.name,
            blocks: [
              {
                id: crypto.randomUUID(),
                type: "paragraph",
                props: {},
                content: [
                  { type: "text", text: "Error processing note content" },
                ],
                children: [],
              },
            ],
          });
        } else {
          
          exportData += `    <div class="note">\n        <h1>${
            note.title || note.name
          }</h1>\n        <p>Error: Could not process note content</p>\n    </div>\n`;
        }
      }

      processedCount++;
      if (onProgress) {
        onProgress((processedCount / totalNotes) * 100);
      }
    }

    
    if (notesWithContent.length > 0 && !editorExportFunctions?.exportToHTML) {
      try {
        exportData = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Notes Export</title>
    <style>
      ${stylings()}
    </style>
</head>
<body>
    ${notesWithContent
      .map(
        (note) => `
    <div class="note">
        <h1>${note.title}</h1>
        <p><em>Note content could not be exported - please use editor export functions</em></p>
    </div>`
      )
      .join('\n    <div class="note-separator"></div>\n')}
</body>
</html>`;
      } catch (error) {
        console.error("HTML export fallback failed:", error);
        exportData = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Notes Export</title>
    <style>
      ${stylings()}
    </style>
</head>
<body>
${notesWithContent
  .map(
    (note, index) =>
      `    <div class="note">
        <h1>${note.title}</h1>
        <p>Content could not be exported</p>
    </div>${
      index < notesWithContent.length - 1
        ? '\n    <div class="note-separator"></div>'
        : ""
    }`
  )
  .join("\n")}
</body>
</html>`;
      }
    }

    exportData += `</body>
</html>`;
  }

  
  const getFileExtension = (format: string) => {
    switch (format) {
      case "markdown":
        return "md";
      case "json":
        return "json";
      case "html":
        return "html";
      default:
        return format;
    }
  };

  const fileExtension = getFileExtension(format);
  const fileName = noteId
    ? `${notes[0].name}.${fileExtension}`
    : `notes.${fileExtension}`;

  const mimeType =
    format === "json"
      ? "application/json"
      : format === "html"
      ? "text/html"
      : "text/plain";

  const blob = new Blob([exportData], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};


export const downloadExportedContent = (
  content: string,
  filename: string,
  format: "json" | "markdown" | "html"
): void => {
  const mimeType =
    format === "json"
      ? "application/json"
      : format === "html"
      ? "text/html"
      : "text/plain";

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

export const initDB = async () => {
  console.log("Initializing database...");
  await checkDatabaseHealth();
  console.log("Database initialization completed");
};


export const getAllNoteContentBlocks = async (
  noteId: string
): Promise<BlockData[]> => {
  await openDbConnection();

  try {
    const tx = db.transaction(CONTENT_STORE, "readonly");
    const blocks = await tx.store.index("noteId").getAll(noteId);
    await tx.done;

    return blocks.sort((a, b) => a.order - b.order);
  } catch (error) {
    console.error("Error getting note content blocks:", error);
    return [];
  }
};


export const getNextBlockId = async (noteId: string): Promise<string> => {
  const blocks = await getAllNoteContentBlocks(noteId);
  return crypto.randomUUID(); 
};


export const getBlockCount = async (noteId: string): Promise<number> => {
  const blocks = await getAllNoteContentBlocks(noteId);
  return blocks.length;
};


export const findBlocksByType = async (
  noteId: string,
  blockType: string
): Promise<any[]> => {
  const content = await getNoteContent(noteId);
  return content.filter((block) => block.type === blockType);
};


export const blockExists = async (
  noteId: string,
  blockId: string
): Promise<boolean> => {
  const block = await getBlock(noteId, blockId);
  return block !== undefined;
};


export const cleanupOrphanedContent = async (): Promise<number> => {
  await openDbConnection();

  try {
    const notes = await db.getAll(NOTES_STORE_NAME);
    const validNoteIds = new Set(notes.map((note) => note.id));

    const tx = db.transaction(CONTENT_STORE, "readwrite");
    const allBlocks = await tx.store.getAll();

    let deletedCount = 0;
    for (const block of allBlocks) {
      if (!validNoteIds.has(block.noteId)) {
        await tx.store.delete(block.id);
        deletedCount++;
      }
    }

    await tx.done;
    console.log(`Cleaned up ${deletedCount} orphaned content blocks`);
    return deletedCount;
  } catch (error) {
    console.error("Error cleaning up orphaned content:", error);
    return 0;
  }
};
