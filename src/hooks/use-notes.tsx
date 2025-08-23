"use client";

import {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { Note } from "@/types";
import {
  initDB,
  getNotes,
  getNoteContent,
  saveNoteContent,
  addNote,
  updateNote,
  deleteNote,
  searchNotes,
  importNotesStream,
  exportNotesStream,
  getLabels,
} from "@/lib/db";

interface NoteContextType {
  notes: Omit<Note, "content">[];
  isNotesLoaded: boolean;
  addNote: (note: Note) => void;
  updateNote: (note: Note) => void;
  updateNoteDebounced: (note: Note) => void;
  deleteNote: (note: Note) => void;
  archiveNote: (note: Note) => void;
  getNoteById: (id: string) => Note | undefined;
  loadNoteContent: (noteId: string) => Promise<any[]>;
  saveNoteContent: (noteId: string, blocks: any[]) => Promise<void>;
  searchNotes: (
    query: string,
    filters?: any
  ) => Promise<Omit<Note, "content">[]>;
  importNotes: (
    file: File,
    format?: "json" | "markdown" | "html",
    onProgress?: (progress: number) => void
  ) => Promise<void>;
  exportNotes: (
    format: "json" | "markdown" | "html",
    noteId?: string,
    onProgress?: (progress: number) => void,
    editorExportFunctions?: {
      exportToMarkdown: (blocks: any[]) => Promise<string>;
      exportToHTML: (blocks: any[]) => Promise<string>;
    }
  ) => Promise<void>;
  labels: any[];
  refreshNotes: () => Promise<void>;
}

const NoteContext = createContext<NoteContextType | undefined>(undefined);

export function NoteProvider({ children }: { children: ReactNode }) {
  const [notes, setNotes] = useState<Omit<Note, "content">[]>([]);
  const [labels, setLabels] = useState<any[]>([]);
  const [isNotesLoaded, setIsNotesLoaded] = useState(false);

  const updateTimeouts = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const pendingUpdates = useRef<Map<string, Note>>(new Map());

  useEffect(() => {
    const initializeDB = async () => {
      try {
        await initDB();
        await refreshNotes();
        await refreshLabels();
      } catch (error) {
        console.error("Failed to initialize database:", error);
        setNotes([]);
        setLabels([]);
      } finally {
        setIsNotesLoaded(true);
      }
    };

    initializeDB();
  }, []);

  const refreshNotes = async () => {
    try {
      const dbNotes = await getNotes();
      setNotes(dbNotes);
      setIsNotesLoaded(true);
    } catch (error) {
      console.error("Error refreshing notes:", error);
      setNotes([]);
      setIsNotesLoaded(true);
    }
  };

  const refreshLabels = async () => {
    try {
      const dbLabels = await getLabels();
      setLabels(dbLabels);
    } catch (error) {
      console.error("Error refreshing labels:", error);
      setLabels([]);
    }
  };

  const handleAddNote = async (note: Note) => {
    await addNote(note);
    await refreshNotes();
    await refreshLabels();
  };

  const handleUpdateNote = async (updatedNote: Note) => {
    await updateNote(updatedNote);
    await refreshNotes();
    await refreshLabels();
  };

  const handleUpdateNoteDebounced = useCallback((note: Note) => {
    const noteId = note.id;

    const existingTimeout = updateTimeouts.current.get(noteId);
    if (existingTimeout) {
      clearTimeout(existingTimeout);
    }

    pendingUpdates.current.set(noteId, note);

    const timeout = setTimeout(async () => {
      const pendingNote = pendingUpdates.current.get(noteId);
      if (pendingNote) {
        await updateNote(pendingNote);
        setNotes((prevNotes) =>
          prevNotes.map((n) =>
            n.id === noteId ? { ...n, ...pendingNote, content: undefined } : n
          )
        );
        await refreshLabels();
        pendingUpdates.current.delete(noteId);
        updateTimeouts.current.delete(noteId);
      }
    }, 1000);

    updateTimeouts.current.set(noteId, timeout);
  }, []);

  const handleArchiveNote = async (note: Note) => {
    note.status = "ARCHIVED";
    await updateNote(note);
    await refreshNotes();
  };

  const handleDeleteNote = async (note: Note) => {
    await deleteNote(note);
    await refreshNotes();
    await refreshLabels();
  };

  const getNoteById = useCallback(
    (id: string) => {
      return notes.find((note) => note.id === id);
    },
    [notes]
  );

  const loadNoteContent = async (noteId: string) => {
    return await getNoteContent(noteId);
  };

  const saveNoteContentHandler = async (noteId: string, blocks: any[]) => {
    await saveNoteContent(noteId, blocks);
    await refreshNotes();
    await refreshLabels();
  };

  const handleSearchNotes = async (query: string, filters?: any) => {
    return await searchNotes(query, filters);
  };

  const handleImportNotes = async (
    file: File,
    format?: "json" | "markdown" | "html",
    onProgress?: (progress: number) => void
  ) => {
    await importNotesStream(file, format || "json", onProgress);
    await refreshNotes();
    await refreshLabels();
  };

  const handleExportNotes = async (
    format: "json" | "markdown" | "html",
    noteId?: string,
    onProgress?: (progress: number) => void,
    editorExportFunctions?: {
      exportToMarkdown: (blocks: any[]) => Promise<string>;
      exportToHTML: (blocks: any[]) => Promise<string>;
    }
  ) => {
    if (
      !editorExportFunctions &&
      (format === "markdown" || format === "html")
    ) {
      const { blocksToHTML, blocksToMarkdown } = await import(
        "@/components/Editor"
      );

      const defaultEditorExportFunctions = {
        exportToMarkdown: async (blocks: any[]) =>
          await blocksToMarkdown(blocks),
        exportToHTML: async (blocks: any[]) => await blocksToHTML(blocks),
      };

      await exportNotesStream(
        format,
        noteId,
        onProgress,
        defaultEditorExportFunctions
      );
    } else {
      await exportNotesStream(
        format,
        noteId,
        onProgress,
        editorExportFunctions
      );
    }
  };

  useEffect(() => {
    const timeouts = updateTimeouts.current;
    return () => {
      timeouts.forEach((timeout) => clearTimeout(timeout));
    };
  }, []);

  return (
    <NoteContext.Provider
      value={{
        notes,
        isNotesLoaded,
        addNote: handleAddNote,
        updateNote: handleUpdateNote,
        updateNoteDebounced: handleUpdateNoteDebounced,
        deleteNote: handleDeleteNote,
        archiveNote: handleArchiveNote,
        getNoteById,
        loadNoteContent,
        saveNoteContent: saveNoteContentHandler,
        searchNotes: handleSearchNotes,
        importNotes: handleImportNotes,
        exportNotes: handleExportNotes,
        labels,
        refreshNotes,
      }}
    >
      {children}
    </NoteContext.Provider>
  );
}

export function useNotes() {
  const context = useContext(NoteContext);
  if (context === undefined) {
    throw new Error("useNotes must be used within a NoteProvider");
  }
  return context;
}
