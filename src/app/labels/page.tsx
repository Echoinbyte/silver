"use client";

import { useNotes } from "@/hooks/use-notes";
import { useState, useMemo, useEffect } from "react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import NotFoundMessage from "@/components/NotFoundMessage";

const labelColors = [
  { background: "bg-red-200", text: "text-red-800", border: "border-red-300" },
  {
    background: "bg-orange-200",
    text: "text-orange-800",
    border: "border-orange-300",
  },
  {
    background: "bg-amber-200",
    text: "text-amber-800",
    border: "border-amber-300",
  },
  {
    background: "bg-yellow-200",
    text: "text-yellow-800",
    border: "border-yellow-300",
  },
  {
    background: "bg-lime-200",
    text: "text-lime-800",
    border: "border-lime-300",
  },
  {
    background: "bg-green-200",
    text: "text-green-800",
    border: "border-green-300",
  },
  {
    background: "bg-emerald-200",
    text: "text-emerald-800",
    border: "border-emerald-300",
  },
  {
    background: "bg-teal-200",
    text: "text-teal-800",
    border: "border-teal-300",
  },
  {
    background: "bg-cyan-200",
    text: "text-cyan-800",
    border: "border-cyan-300",
  },
  { background: "bg-sky-200", text: "text-sky-800", border: "border-sky-300" },
  {
    background: "bg-blue-200",
    text: "text-blue-800",
    border: "border-blue-300",
  },
  {
    background: "bg-indigo-200",
    text: "text-indigo-800",
    border: "border-indigo-300",
  },
  {
    background: "bg-violet-200",
    text: "text-violet-800",
    border: "border-violet-300",
  },
  {
    background: "bg-purple-200",
    text: "text-purple-800",
    border: "border-purple-300",
  },
  {
    background: "bg-fuchsia-200",
    text: "text-fuchsia-800",
    border: "border-fuchsia-300",
  },
  {
    background: "bg-pink-200",
    text: "text-pink-800",
    border: "border-pink-300",
  },
  {
    background: "bg-rose-200",
    text: "text-rose-800",
    border: "border-rose-300",
  },
];

export default function Page() {
  const { notes, searchNotes, labels } = useNotes();
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [filteredNotes, setFilteredNotes] = useState<any[]>([]);

  const allLabels = useMemo(
    () => Array.from(new Set(notes.flatMap((note) => note.labels))),
    [notes]
  );

  useEffect(() => {
    setSelectedLabels(allLabels);
  }, [allLabels]);

  useEffect(() => {
    const filterNotes = async () => {
      if (selectedLabels.length === 0) {
        setFilteredNotes([]);
        return;
      }

      try {
        const results = await searchNotes("", { labels: selectedLabels });
        setFilteredNotes(results);
      } catch (error) {
        console.error("Failed to search notes by labels:", error);
        const filtered = notes.filter((note) =>
          selectedLabels.every((label) => note.labels.includes(label))
        );
        setFilteredNotes(filtered);
      }
    };

    filterNotes();
  }, [selectedLabels, notes, searchNotes]);

  const labelColorMap = useMemo(() => {
    const map = new Map<string, (typeof labelColors)[0]>();
    allLabels.forEach((label, index) => {
      map.set(label, labelColors[index % labelColors.length]);
    });
    return map;
  }, [allLabels]);

  const handleLabelClick = (label: string) => {
    setSelectedLabels((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    );
  };

  const labelUsageCount = useMemo(() => {
    const counts = new Map<string, number>();
    notes.forEach((note) => {
      note.labels.forEach((label) => {
        counts.set(label, (counts.get(label) || 0) + 1);
      });
    });
    return counts;
  }, [notes]);

  return (
    <section className="text-black dark:text-white mt-4 px-2.5 w-full h-full flex flex-col justify-start items-start gap-4">
      <div className="w-full">
        {allLabels.length === 0 ? (
          <NotFoundMessage
            title="No"
            subtitle="Labels Found"
            description="Labels help you organize and categorize your notes. Create your first note with labels to get started."
            actionText="Create Note"
          />
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Labels</h2>
              <span className="text-sm text-gray-500">
                {allLabels.length} label{allLabels.length !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="flex flex-wrap gap-2 mb-6">
              {allLabels.map((label) => {
                const isSelected = selectedLabels.includes(label);
                const colors = labelColorMap.get(label);
                const usageCount = labelUsageCount.get(label) || 0;

                return (
                  <button
                    key={label}
                    onClick={() => handleLabelClick(label)}
                    className={cn(
                      "flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-full transition-all duration-300 border",
                      isSelected
                        ? `${colors?.background} ${colors?.text} ${colors?.border}`
                        : "bg-transparent border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800"
                    )}
                  >
                    <span>{label}</span>
                    <span className="bg-white dark:bg-gray-700 px-1.5 py-0.5 rounded-full text-xs">
                      {usageCount}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
              {filteredNotes.map((note) => (
                <Link
                  key={note.id}
                  href={`/notes?id=${note.id}`}
                  className="block"
                >
                  <div className="p-4 rounded-lg border cursor-pointer h-full hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                    <h3 className="font-bold">{note.name}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {note.title}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <span
                        className={`px-2 py-1 text-xs rounded ${
                          note.priority === "high"
                            ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                            : note.priority === "medium"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            : "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        }`}
                      >
                        {note.priority}
                      </span>
                      {note.labels.map((label: string) => (
                        <span
                          key={label}
                          className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                        >
                          {label}
                        </span>
                      ))}
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {selectedLabels.length === 0 && (
              <NotFoundMessage
                title="No"
                subtitle="Notes Found"
                description="No notes match the selected labels. Try selecting different labels or create a new note with these labels."
                actionText="Create Note"
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}
