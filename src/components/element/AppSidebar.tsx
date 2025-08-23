"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Calendar,
  Clock,
  CheckCircle,
  Tags,
  ChevronUp,
  ChevronDown,
  Archive,
  Notebook,
} from "lucide-react";
import { OperationalMenu } from "@/components/element/OperationalMenu";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";
import { UserMenu } from "@/components/element/UserMenu";
import NoteDialog from "../NoteDialog";
import { useNotes } from "@/hooks/use-notes";
import { Note } from "@/types";
import CommandBox from "../CommandMenu";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const [isAddNoteOpen, setAddNoteOpen] = React.useState(false);
  const [menuVisible, setMenuVisible] = React.useState(false);
  const [notesExpanded, setNotesExpanded] = React.useState(true);
  const closeMenu = () => setMenuVisible(false);
  const { notes, addNote } = useNotes();
  const router = useRouter();

  const operations = [
    {
      title: "Add Note",
      function: () => setAddNoteOpen(true),
      icon: Plus,
    },
    {
      title: "Search",
      function: () => setMenuVisible(true),
      icon: Search,
    },
    {
      title: "Today",
      function: () => router.push("/?timeFrame=today"),
      icon: Calendar,
    },
    {
      title: "Upcoming",
      function: () => router.push("/?timeFrame=upcoming"),
      icon: Clock,
    },
    {
      title: "Active",
      function: () => router.push("/?status=ACTIVE"),
      icon: CheckCircle,
    },
    {
      title: "Archived",
      function: () => router.push("/?status=ARCHIVED"),
      icon: Archive,
    },
    {
      title: "Labels",
      function: () => router.push("/labels"),
      icon: Tags,
    },

    {
      title: "Notes",
      primaryIcon: Notebook,
      function: () => setNotesExpanded(!notesExpanded),
      icon: notesExpanded ? ChevronUp : ChevronDown,
      isActive: notesExpanded,
      haveItems: true,
      items: notesExpanded
        ? notes.map((note: Note) => ({
            title: note.name,
            url: `/notes?id=${note.id}`,
          }))
        : [],
    },
  ];

  return (
    <>
      {menuVisible && (
        <div className="absolute top-1/2 left-1/2 -translate-y-1/2 -translate-x-1/2 z-[1501]">
          <CommandBox closeMenu={closeMenu} />
        </div>
      )}
      <NoteDialog
        isOpen={isAddNoteOpen}
        onClose={() => setAddNoteOpen(false)}
        onAddNote={addNote}
      />
      <Sidebar collapsible="icon" {...props}>
        <SidebarHeader>
          <UserMenu user={{ name: "User", avatar: "/logo.svg" }} />
        </SidebarHeader>
        <SidebarContent>
          <OperationalMenu items={operations} />
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
    </>
  );
}
