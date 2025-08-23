"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { X, Plus } from "lucide-react";
import { Note } from "@/types";
import { useNotes } from "@/hooks/use-notes";
import { v4 as uuidv4 } from "uuid";

interface NoteDialogProps {
  isOpen: boolean;
  onClose: () => void;
  note?: Note; 
  onSave?: (updatedNote: Note) => void; 
  onAddNote?: (note: Note) => void; 
}

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday", 
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

const PRIORITY_OPTIONS = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" }
];

export default function NoteDialog({ isOpen, onClose, note, onSave, onAddNote }: NoteDialogProps) {
  const { notes } = useNotes();
  const isEditMode = !!note;
  
  const [formData, setFormData] = useState({
    name: "",
    priority: "medium" as "low" | "medium" | "high",
    reviewDays: [] as string[],
    labels: [] as string[]
  });
  const [newLabel, setNewLabel] = useState("");

  
  const existingLabels = Array.from(new Set(notes.flatMap(n => n.labels)));

  
  useEffect(() => {
    if (isEditMode && note) {
      setFormData({
        name: note.name,
        priority: note.priority,
        reviewDays: [...note.reviewDays],
        labels: [...note.labels]
      });
    } else {
      
      setFormData({
        name: "",
        priority: "medium",
        reviewDays: [],
        labels: []
      });
    }
  }, [note, isEditMode, isOpen]);

  const handleSave = () => {
    if (isEditMode && note && onSave) {
      
      const updatedNote: Note = {
        ...note,
        name: formData.name.trim(),
        priority: formData.priority,
        reviewDays: formData.reviewDays,
        labels: formData.labels
      };
      onSave(updatedNote);
    } else if (!isEditMode && onAddNote) {
      
      const newNote: Note = {
        id: uuidv4(),
        name: formData.name.trim(),
        title: formData.name.trim(), 
        priority: formData.priority,
        reviewDays: formData.reviewDays,
        labels: formData.labels,
        status: "ACTIVE",
        content: JSON.stringify([
          {
            id: uuidv4(),
            type: "paragraph",
            props: {},
            content: [],
            children: [],
          },
        ]),
      };
      onAddNote(newNote);
    }
    onClose();
  };

  const handleCancel = () => {
    
    if (isEditMode && note) {
      setFormData({
        name: note.name,
        priority: note.priority,
        reviewDays: [...note.reviewDays],
        labels: [...note.labels]
      });
    } else {
      setFormData({
        name: "",
        priority: "medium",
        reviewDays: [],
        labels: []
      });
    }
    setNewLabel("");
    onClose();
  };

  const toggleReviewDay = (day: string) => {
    setFormData(prev => ({
      ...prev,
      reviewDays: prev.reviewDays.includes(day)
        ? prev.reviewDays.filter(d => d !== day)
        : [...prev.reviewDays, day]
    }));
  };

  const addLabel = () => {
    const trimmedLabel = newLabel.trim();
    if (trimmedLabel && !formData.labels.includes(trimmedLabel)) {
      setFormData(prev => ({
        ...prev,
        labels: [...prev.labels, trimmedLabel]
      }));
      setNewLabel("");
    }
  };

  const removeLabel = (labelToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      labels: prev.labels.filter(label => label !== labelToRemove)
    }));
  };

  const addExistingLabel = (label: string) => {
    if (!formData.labels.includes(label)) {
      setFormData(prev => ({
        ...prev,
        labels: [...prev.labels, label]
      }));
    }
  };

  const isFormValid = formData.name.trim().length > 0;

  return (
    <Dialog open={isOpen} onOpenChange={handleCancel}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditMode ? "Edit Note Details" : "Create New Note"}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {}
          <div className="space-y-2">
            <Label htmlFor="note-name">Name</Label>
            <Input
              id="note-name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Enter note name"
            />
          </div>

          {}
          <div className="space-y-2">
            <Label>Priority</Label>
            <Select 
              value={formData.priority} 
              onValueChange={(value) => setFormData(prev => ({ 
                ...prev, 
                priority: value as "low" | "medium" | "high" 
              }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITY_OPTIONS.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {}
          <div className="space-y-3">
            <Label>Review Days</Label>
            <div className="grid grid-cols-2 gap-2">
              {DAYS_OF_WEEK.map(day => (
                <div key={day} className="flex items-center space-x-2">
                  <Checkbox
                    id={`day-${day}`}
                    checked={formData.reviewDays.includes(day)}
                    onCheckedChange={() => toggleReviewDay(day)}
                  />
                  <Label htmlFor={`day-${day}`} className="text-sm">
                    {day}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          {}
          <div className="space-y-3">
            <Label>Labels</Label>
            
            {}
            {formData.labels.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.labels.map(label => (
                  <Badge key={label} variant="secondary" className="flex items-center gap-1">
                    {label}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 hover:bg-transparent"
                      onClick={() => removeLabel(label)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
              </div>
            )}

            {}
            <div className="flex gap-2">
              <Input
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Add new label"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addLabel();
                  }
                }}
              />
              <Button 
                type="button" 
                variant="outline" 
                size="icon"
                onClick={addLabel}
                disabled={!newLabel.trim()}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            {}
            {existingLabels.length > 0 && (
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Quick add existing labels:</Label>
                <div className="flex flex-wrap gap-1">
                  {existingLabels
                    .filter(label => !formData.labels.includes(label))
                    .map(label => (
                      <Button
                        key={label}
                        variant="outline"
                        size="sm"
                        className="h-6 text-xs"
                        onClick={() => addExistingLabel(label)}
                      >
                        {label}
                      </Button>
                    ))
                  }
                </div>
              </div>
            )}
          </div>

          {}
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!isFormValid}>
              {isEditMode ? "Save Changes" : "Create Note"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
