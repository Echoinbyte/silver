"use client";

import { useNotes } from "@/hooks/use-notes";
import { useSearchParams, useRouter } from "next/navigation";
import AppEditor from "@/components/AppEditor";
import { useRef, useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Trash2, Archive, Settings } from "lucide-react";
import { Note } from "@/types";
import NotFoundMessage from "@/components/NotFoundMessage";
import NoteDialog from "@/components/NoteDialog";

export default function NoteEditor() {
  const {
    getNoteById,
    updateNoteDebounced,
    deleteNote,
    loadNoteContent,
    archiveNote,
    isNotesLoaded,
  } = useNotes();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [note, setNote] = useState<Note | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const editorRef = useRef<{
    getEditorContent: () => string;
    exportToMarkdown: (blocks?: any[]) => Promise<string>;
    exportToHTML: (blocks?: any[]) => Promise<string>;
  }>(null);
  const [title, setTitle] = useState("");
  const [isUserTyping, setIsUserTyping] = useState(false);

  const titleDebounceRef = useRef<NodeJS.Timeout>(null);
  const contentDebounceRef = useRef<NodeJS.Timeout>(null);

  useEffect(() => {
    if (!isNotesLoaded) return;

    const noteId = searchParams.get("id");
    if (!noteId) {
      setIsLoading(false);
      return;
    }

    const noteMetadata = getNoteById(noteId);
    if (noteMetadata) {
      loadNoteContent(noteId).then((contentBlocks) => {
        const contentString = JSON.stringify(contentBlocks);
        const fullNote = { ...noteMetadata, content: contentString };
        setNote(fullNote);
        setTitle(fullNote.title || "");
        setIsLoading(false);
      });
    } else {
      setIsLoading(false);
    }
  }, [searchParams, isNotesLoaded, getNoteById, loadNoteContent]);

  const debouncedTitleUpdate = useCallback(
    (newTitle: string) => {
      if (titleDebounceRef.current) {
        clearTimeout(titleDebounceRef.current);
      }

      titleDebounceRef.current = setTimeout(() => {
        if (note && newTitle !== note.title) {
          const updatedNote = { ...note, title: newTitle };
          setNote(updatedNote);
          updateNoteDebounced(updatedNote);
        }
        setIsUserTyping(false);
      }, 400);
    },
    [note, updateNoteDebounced]
  );

  const debouncedContentUpdate = useCallback(() => {
    if (contentDebounceRef.current) {
      clearTimeout(contentDebounceRef.current);
    }

    contentDebounceRef.current = setTimeout(() => {
      if (note && editorRef.current) {
        const content = editorRef.current.getEditorContent();

        if (content !== note.content) {
          const updatedNote = { ...note, content };
          setNote(updatedNote);
          updateNoteDebounced(updatedNote);
        }
      }
    }, 600);
  }, [note, updateNoteDebounced]);

  const handleContentChange = useCallback(() => {
    debouncedContentUpdate();
  }, [debouncedContentUpdate]);

  useEffect(() => {
    return () => {
      if (titleDebounceRef.current) clearTimeout(titleDebounceRef.current);
      if (contentDebounceRef.current) clearTimeout(contentDebounceRef.current);
    };
  }, []);

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!note) {
    return (
      <NotFoundMessage
        title="Note"
        subtitle="Not Found"
        description="The note you're looking for doesn't exist or may have been deleted. Try going back to your notes list."
        actionText="Create New Note"
      />
    );
  }

  const handleDeleteNote = () => {
    if (note) {
      deleteNote(note);
      router.push("/home");
    }
  };

  const handleArchiveNote = () => {
    if (note) {
      archiveNote(note);
      router.push("/?status=ARCHIVED");
    }
  };

  const handleSaveNoteMetadata = (updatedNote: Note) => {
    setNote(updatedNote);
    updateNoteDebounced(updatedNote);
  };

  return (
    <section className="text-black dark:text-white mt-4 px-2.5 w-full h-full flex flex-col justify-start items-start gap-2">
      <div className="w-full flex justify-between items-center">
        <input
          type="text"
          name="title"
          id="title"
          className="border-none outline-none bg-transparent w-full text-3xl caret-transparent focus:caret-[#a0bdf5] hover:ring-1 hover:ring-slate-500/50 p-2 rounded-md"
          placeholder="Title"
          value={title}
          onChange={(e) => {
            const newTitle = e.target.value;
            setTitle(newTitle);
            setIsUserTyping(true);
            debouncedTitleUpdate(newTitle);
          }}
        />
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsEditDialogOpen(true)}
            title="Edit Note Settings"
          >
            <Settings />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleArchiveNote}
            title="Archive Note"
          >
            <Archive />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleDeleteNote}
            title="Delete Note"
          >
            <Trash2 />
          </Button>
        </div>
      </div>
      <div className="w-full mt-10">
        <AppEditor
          ref={editorRef}
          initialContent={note.content}
          onContentChange={handleContentChange}
          enableAI={true}
        />
      </div>

      <NoteDialog
        isOpen={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        note={note}
        onSave={handleSaveNoteMetadata}
      />
    </section>
  );
}
