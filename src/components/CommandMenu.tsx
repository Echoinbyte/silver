"use client";

import "@/styles/CommandMenuStyles.css";
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
} from "@/components/ui/command";
import React, { useMemo, useState, useEffect, useCallback } from "react";
import { GiCrossMark } from "react-icons/gi";
import { useRouter } from "next/navigation";
import { getCommandOptions } from "@/lib/command-menu-options";
import { useNotes } from "@/hooks/use-notes";
import { FaStickyNote } from "react-icons/fa";
import { Note } from "@/types";

export default function CommandBox({ closeMenu }: { closeMenu: () => void }) {
  const [inputValue, setInputValue] = useState("");
  const [hoverText, setHoverText] = useState("");
  const [searchResults, setSearchResults] = useState<Omit<Note, "content">[]>(
    []
  );
  const [isSearching, setIsSearching] = useState(false);
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const router = useRouter();
  const { notes, searchNotes } = useNotes();

  
  const debouncedSearchTermUpdate = useMemo(
    () => debounce((term: string) => setDebouncedSearchTerm(term), 150),
    []
  );

  
  const performSearch = useCallback(
    async (query: string) => {
      if (query.trim()) {
        setIsSearching(true);
        try {
          const results = await searchNotes(query);
          setSearchResults(results);
        } catch (error) {
          console.error("Search failed:", error);
          setSearchResults([]);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults([]);
        setIsSearching(false);
      }
    },
    [searchNotes]
  );

  const debouncedSearch = useMemo(
    () => debounce(performSearch, 300),
    [performSearch]
  );

  useEffect(() => {
    debouncedSearchTermUpdate(inputValue);
  }, [inputValue, debouncedSearchTermUpdate]);

  useEffect(() => {
    debouncedSearch(inputValue);
  }, [inputValue, debouncedSearch]);

  
  useEffect(() => {
    return () => {
      debouncedSearchTermUpdate.cancel?.();
      debouncedSearch.cancel?.();
    };
  }, [debouncedSearchTermUpdate, debouncedSearch]);

  const GroupOptions = useMemo(() => {
    const commandOptions = getCommandOptions();
    const notesGroup = {
      Heading: "All Notes",
      Options: notes.map((note) => ({
        value: note.id,
        label: note.name,
        link: `/notes?id=${note.id}`,
        shortCut: note.title || "",
        icon: FaStickyNote,
        note: note, 
      })),
    };

    
    if (inputValue.trim() && searchResults.length > 0) {
      const searchGroup = {
        Heading: "Search Results",
        Options: searchResults.map((note) => ({
          value: note.id,
          label: note.name,
          link: `/notes?id=${note.id}`,
          shortCut: note.title || "",
          icon: FaStickyNote,
          note: note,
        })),
      };
      return [searchGroup, ...commandOptions];
    }

    return [...commandOptions, notesGroup];
  }, [notes, searchResults, inputValue]);

  const handleSelect = (link: string) => {
    router.push(link);
    closeMenu();
  };

  
  const filteredGroupOptions = useMemo(() => {
    if (!debouncedSearchTerm.trim()) {
      return GroupOptions;
    }

    const searchTerm = debouncedSearchTerm.toLowerCase();

    return GroupOptions.map((group) => ({
      ...group,
      Options: group.Options.filter((option) => {
        
        const note = notes.find((n) => n.id === option.value);
        if (!note) {
          
          return (
            option.label.toLowerCase().includes(searchTerm) ||
            option.value.toLowerCase().includes(searchTerm)
          );
        }

        
        const searchableFields = [
          note.name || "",
          note.title || "",
          note.priority || "",
          ...(note.reviewDays || []),
          ...(note.labels || []),
        ];

        return searchableFields.some((field) =>
          field.toLowerCase().includes(searchTerm)
        );
      }),
    })).filter((group) => group.Options.length > 0);
  }, [GroupOptions, debouncedSearchTerm, notes]);

  return (
    <Command
      className="w-[90vw] sm:w-[74vw] lg:w-[46vw] rounded-lg pt-1 pb-4 px-1 bg-background dark:bg-background"
      shouldFilter={false}
    >
      <div className="w-full flex flex-row items-center px-4">
        <div className="flex-1">
          <CommandInput
            className="py-6 bg-transparent focus:bg-transparent border-none focus:border-none focus:ring-0 w-full"
            autoFocus
            placeholder="Type a command or search notes..."
            value={inputValue}
            onValueChange={setInputValue}
          />
        </div>
        <button
          onClick={closeMenu}
          className="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground p-2 rounded-full ml-2"
        >
          <GiCrossMark />
        </button>
      </div>
      <CommandList>
        {isSearching ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            Searching...
          </div>
        ) : (
          <>
            <CommandEmpty>No results found.</CommandEmpty>
            {filteredGroupOptions.map((GroupOption, index) => (
              <React.Fragment key={`${GroupOption.Heading}-${index}`}>
                <CommandGroup heading={GroupOption.Heading}>
                  {GroupOption.Options.map((option) => {
                    const Icon = option.icon;
                    return (
                      <CommandItem
                        key={option.value}
                        value={option.value}
                        onSelect={() => handleSelect(option.link)}
                        onMouseMove={() => setHoverText(option.value)}
                        onFocus={() => setHoverText(option.value)}
                        className="py-[10px] px-[8px] mx-[8px] rounded-md cursor-pointer"
                      >
                        <div className="flex flex-row gap-[10px] justify-between items-center w-full">
                          <div className="flex items-center gap-[10px]">
                            <Icon size={14}></Icon>
                            <div className="flex flex-col">
                              <span className="font-medium">
                                {option.label}
                              </span>
                            </div>
                          </div>
                        </div>
                        <CommandShortcut>
                          <kbd className="font-mono text-xs whitespace-nowrap">
                            {hoverText === option.value
                              ? `Jump to ${option.label}`
                              : option.shortCut}
                          </kbd>
                        </CommandShortcut>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
                {index < filteredGroupOptions.length - 1 && (
                  <CommandSeparator />
                )}
              </React.Fragment>
            ))}
          </>
        )}
      </CommandList>
    </Command>
  );
}


function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) & { cancel: () => void } {
  let timeout: NodeJS.Timeout;

  const debounced = (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };

  debounced.cancel = () => {
    clearTimeout(timeout);
  };

  return debounced;
}
