"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, Key, Eye, EyeOff, Trash2 } from "lucide-react";
import CryptoJS from "crypto-js";

interface AIKeyDialogProps {
  children: React.ReactNode;
  onKeyUpdate?: (hasKey: boolean) => void;
}

const SECRET_KEY = "blocknote-ai-key-secret";

export function getGeminiAPIKey(): string | null {
  try {
    const encrypted = localStorage.getItem("gemini_api_key");
    if (!encrypted) return null;

    const decrypted = CryptoJS.AES.decrypt(encrypted, SECRET_KEY);
    return decrypted.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error("Error retrieving API key:", error);
    return null;
  }
}

export function AIKeyDialog({ children, onKeyUpdate }: AIKeyDialogProps) {
  const [open, setOpen] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [hasStoredKey, setHasStoredKey] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const storedKey = getStoredAPIKey();
    setHasStoredKey(!!storedKey);
    onKeyUpdate?.(!!storedKey);
  }, [onKeyUpdate]);

  const storeAPIKey = (key: string) => {
    try {
      const encrypted = CryptoJS.AES.encrypt(key, SECRET_KEY).toString();
      localStorage.setItem("gemini_api_key", encrypted);
      return true;
    } catch (error) {
      console.error("Error storing API key:", error);
      return false;
    }
  };

  const getStoredAPIKey = (): string | null => {
    return getGeminiAPIKey();
  };

  const removeStoredAPIKey = () => {
    try {
      localStorage.removeItem("gemini_api_key");
      setHasStoredKey(false);
      setApiKey("");
      onKeyUpdate?.(false);
    } catch (error) {
      console.error("Error removing API key:", error);
    }
  };

  const handleSave = async () => {
    if (!apiKey.trim()) {
      alert("Please enter a valid API key");
      return;
    }

    setIsLoading(true);

    if (!apiKey.startsWith("AIza")) {
      alert(
        "Invalid Gemini API key format. Gemini API keys typically start with 'AIza'"
      );
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`
      );

      if (response.ok) {
        const success = storeAPIKey(apiKey);
        if (success) {
          setHasStoredKey(true);
          setApiKey("");
          setOpen(false);
          onKeyUpdate?.(true);
          alert("API key saved successfully!");
        } else {
          alert("Error saving API key");
        }
      } else {
        alert("Invalid API key or unable to connect to Gemini API");
      }
    } catch (error) {
      console.error("Error validating API key:", error);
      alert(
        "Error validating API key. Please check your internet connection and try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadExisting = () => {
    const stored = getStoredAPIKey();
    if (stored) {
      setApiKey(stored);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Key className="w-5 h-5" />
            Gemini AI Configuration
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {}
          <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
            <AlertCircle className="w-4 h-4" />
            <span className="text-sm">
              {hasStoredKey ? (
                <span className="text-green-600">✓ API key is configured</span>
              ) : (
                <span className="text-amber-600">⚠ No API key configured</span>
              )}
            </span>
          </div>

          {}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="apiKey">Gemini API Key</Label>
              <div className="relative">
                <Input
                  id="apiKey"
                  type={showKey ? "text" : "password"}
                  placeholder="Enter your Gemini API key (AIza...)"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-1 h-8 w-8 p-0"
                  onClick={() => setShowKey(!showKey)}
                >
                  {showKey ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="text-xs text-muted-foreground space-y-1">
              <p>
                • Get your API key from{" "}
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  Google AI Studio
                </a>
              </p>
            </div>
          </div>

          {}
          <div className="flex flex-col sm:flex-row gap-2">
            {hasStoredKey && (
              <Button
                type="button"
                variant="outline"
                onClick={handleLoadExisting}
                className="flex items-center gap-2"
              >
                <Eye className="w-4 h-4" />
                Show Current Key
              </Button>
            )}

            <Button
              onClick={handleSave}
              disabled={isLoading}
              className="flex items-center gap-2"
            >
              {isLoading ? "Validating..." : "Save API Key"}
            </Button>

            {hasStoredKey && (
              <Button
                type="button"
                variant="destructive"
                onClick={removeStoredAPIKey}
                className="flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Remove Key
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
