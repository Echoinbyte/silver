"use client";

import * as React from "react";
import { Suspense } from "react";
import { FaFileImport, FaFileExport } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { useNotes } from "@/hooks/use-notes";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function NoteOperationsContent() {
  const { importNotes, exportNotes } = useNotes();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [exportFormat, setExportFormat] = React.useState<string>("json");
  const [importFormat, setImportFormat] = React.useState<string>("json");
  const [exportDialogOpen, setExportDialogOpen] = React.useState(false);
  const [importDialogOpen, setImportDialogOpen] = React.useState(false);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const fileName = file.name.toLowerCase();
      let selectedFormat = importFormat;

      
      if (importFormat === "auto") {
        if (
          fileName.endsWith(".md") ||
          fileName.endsWith(".markdown") ||
          fileName.endsWith(".txt")
        ) {
          selectedFormat = "markdown";
        } else if (fileName.endsWith(".json")) {
          selectedFormat = "json";
        } else {
          alert("Unsupported file format. Please select a valid format.");
          return;
        }
      }

      await importNotes(file, selectedFormat as "json" | "markdown");
      setImportDialogOpen(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error) {
      console.error("Import failed:", error);
      alert("Failed to import notes. Please check the file format.");
    }
  };

  const handleExportClick = async () => {
    try {
      await exportNotes(exportFormat as "json" | "markdown" | "html");
      setExportDialogOpen(false);
    } catch (error) {
      console.error("Export failed:", error);
      alert("Failed to export notes.");
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <FaFileExport className="mr-2 h-4 w-4" />
            Export
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Export Notes</DialogTitle>
            <DialogDescription>
              {pathname.includes("/notes") && searchParams.get("id")
                ? "Export the current note in your preferred format."
                : "Export all your notes in your preferred format."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <label htmlFor="export-format" className="text-sm font-medium">
                Export Format
              </label>
              <Select value={exportFormat} onValueChange={setExportFormat}>
                <SelectTrigger>
                  <SelectValue placeholder="Select format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="json">JSON</SelectItem>
                  <SelectItem value="markdown">Markdown</SelectItem>
                  <SelectItem value="html">HTML</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setExportDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleExportClick}>Export</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <FaFileImport className="mr-2 h-4 w-4" />
            Import
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Import Notes</DialogTitle>
            <DialogDescription>
              Import notes from a file. Supported formats: JSON, Markdown.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <label htmlFor="import-format" className="text-sm font-medium">
                Import Format
              </label>
              <Select value={importFormat} onValueChange={setImportFormat}>
                <SelectTrigger>
                  <SelectValue placeholder="Select format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto-detect</SelectItem>
                  <SelectItem value="json">JSON</SelectItem>
                  <SelectItem value="markdown">Markdown</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label htmlFor="file-upload" className="text-sm font-medium">
                Select File
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,.md,.markdown,.txt"
                onChange={handleFileChange}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OperationsLoadingSkeleton() {
  return (
    <div className="flex items-center gap-2">
      <div className="h-9 w-20 bg-muted animate-pulse rounded-md"></div>
      <div className="h-9 w-20 bg-muted animate-pulse rounded-md"></div>
    </div>
  );
}

export function NoteOperationsPanel() {
  return (
    <Suspense fallback={<OperationsLoadingSkeleton />}>
      <NoteOperationsContent />
    </Suspense>
  );
}
