"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Home, ArrowLeft, Plus } from "lucide-react";
import Image from "next/image";
import notFoundImage from "../../public/404.svg";

interface NotFoundMessageProps {
  title?: string;
  subtitle?: string;
  description?: string;
  actionText?: string;
  actionHref?: string;
  showHomeButton?: boolean;
}

export default function NotFoundMessage({
  title = "No",
  subtitle = "Silver Found",
  description = "It looks like there's nothing here yet. Get started by creating your first item.",
  actionText,
  actionHref,
  showHomeButton = false,
}: NotFoundMessageProps) {
  return (
    <div className="min-h-[80vh] bg-background flex items-center justify-center">
      <div className="text-center max-w-md mx-auto px-6">
        <div className="flex flex-row justify-center items-center mb-6">
          <Image
            src={notFoundImage}
            loading="lazy"
            alt="Not found"
            width={96}
            height={96}
          />
        </div>
        <h1 className="text-6xl font-bold mb-4 text-foreground">{title}</h1>
        <h2 className="text-2xl font-semibold mb-4 text-foreground">
          {subtitle}
        </h2>
        <p className="text-muted-foreground mb-8 leading-relaxed">
          {description}
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {actionText && actionHref && (
            <Button asChild className="w-full sm:w-auto">
              <Link href={actionHref} className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                {actionText}
              </Link>
            </Button>
          )}

          {showHomeButton && (
            <Button variant="outline" asChild className="w-full sm:w-auto">
              <Link href="/" className="flex items-center gap-2">
                <Home className="h-4 w-4" />
                Go to Home
              </Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
