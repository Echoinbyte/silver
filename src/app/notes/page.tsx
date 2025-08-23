import { Suspense } from "react";
import NoteEditor from "./NoteEditor";

function NoteLoadingSkeleton() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="text-muted-foreground">Loading note...</div>
    </div>
  );
}

export default function NotesPage() {
  return (
    <Suspense fallback={<NoteLoadingSkeleton />}>
      <NoteEditor />
    </Suspense>
  );
}
