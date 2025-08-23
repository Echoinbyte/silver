"use client";

import { useState, useEffect, Suspense } from "react";
import { useNotes } from "@/hooks/use-notes";
import { Note } from "@/types";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import NotFoundMessage from "@/components/NotFoundMessage";

function HomeContent() {
  const { notes, searchNotes } = useNotes();
  const searchParams = useSearchParams();

  const timeFrame = searchParams.get("timeFrame");
  const status = searchParams.get("status");

  const [filteredNotes, setFilteredNotes] = useState<Omit<Note, "content">[]>(
    []
  );

  useEffect(() => {
    const applyFilters = async () => {
      const filters: any = {};

      if (status) {
        filters.status = [status];
      } else {
        filters.status = ["ACTIVE"];
      }

      if (timeFrame) {
        filters.timeFrame = timeFrame;
      }

      try {
        const results = await searchNotes("", filters);
        setFilteredNotes(results);
      } catch (error) {
        console.error("Failed to filter notes:", error);
        let newFilteredNotes = notes;

        if (status) {
          newFilteredNotes = newFilteredNotes.filter(
            (note) => note.status === status
          );
        } else {
          newFilteredNotes = newFilteredNotes.filter(
            (note) => note.status === "ACTIVE"
          );
        }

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

        if (timeFrame === "today") {
          newFilteredNotes = newFilteredNotes.filter((note) =>
            note.reviewDays.includes(todayString)
          );
        } else if (timeFrame === "upcoming") {
          newFilteredNotes = newFilteredNotes.filter((note) => {
            if (note.reviewDays.length === 0) return true;
            const reviewDays = note.reviewDays.map((day) => {
              const dayIndex = daysOfWeek.indexOf(day);
              const diff = dayIndex - today.getDay();
              const nextDay = new Date();
              nextDay.setDate(today.getDate() + diff);
              return nextDay;
            });
            return reviewDays.some((day) => day > today);
          });
        }

        setFilteredNotes(newFilteredNotes);
      }
    };

    applyFilters();
  }, [notes, timeFrame, status, searchNotes]);

  return (
    <section className="text-black dark:text-white mt-4 px-2.5 w-full h-full flex flex-col justify-start items-start gap-4">
      <div className="w-full">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">
            {timeFrame === "today" && "Today's Notes"}
            {timeFrame === "upcoming" && "Upcoming Notes"}
            {status === "ACTIVE" && !timeFrame && "Active Notes"}
            {status === "ARCHIVED" && "Archived Notes"}
            {!timeFrame && !status && "All Notes"}
          </h2>
          <span className="text-sm text-gray-500">
            {filteredNotes.length} note{filteredNotes.length !== 1 ? "s" : ""}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotes.map((note) => (
            <Link key={note.id} href={`/notes?id=${note.id}`}>
              <div className="p-4 rounded-lg border cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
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
                  {note.labels.map((label) => (
                    <span
                      key={label}
                      className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                    >
                      {label}
                    </span>
                  ))}
                </div>
                {note.reviewDays.length > 0 && (
                  <div className="mt-2">
                    <p className="text-xs text-gray-400">
                      Review: {note.reviewDays.join(", ")}
                    </p>
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>

        {filteredNotes.length === 0 && <NotFoundMessage />}
      </div>
    </section>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <HomeContent />
    </Suspense>
  );
}
