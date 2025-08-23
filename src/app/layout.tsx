"use client";

import { Inter } from "next/font/google";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme/theme-provider";
import React from "react";
import { AppSidebar } from "@/components/element/AppSidebar";
import Logo from "@/components/Logo";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { usePathname } from "next/navigation";
import "@/app/globals.css";
import SwitchTheme from "@/components/theme/SwitchTheme";
import { NoteProvider } from "@/hooks/use-notes";
import { NoteOperationsPanel } from "@/components/element/NoteOperationsPanel";
import useKeyboardNavigation from "@/hooks/use-keyboard-navigation";
import { getKeyboardShortcuts } from "@/lib/command-menu-options";

const inter = Inter({ subsets: ["latin"] });

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const pathTree = pathname.replace("/", "").split("/");

  const keyboardShortcuts = getKeyboardShortcuts();
  useKeyboardNavigation(keyboardShortcuts);

  return (
    <html lang="en">
      <head>
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />

        <meta name="application-name" content="Silver Notes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Silver Notes" />
        <meta name="title" content="Silver Notes" />
        <meta
          name="description"
          content="Silver Notes - A powerful, modern note-taking application with AI features, rich text editing, and seamless organization."
        />
        <meta name="format-detection" content="telephone=no" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="msapplication-TileColor" content="#c0c0c0" />
        <meta name="msapplication-tap-highlight" content="no" />
        <meta name="theme-color" content="#c0c0c0" />

        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href="/favicon-32x32.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="16x16"
          href="/favicon-16x16.png"
        />
        <link rel="mask-icon" href="/maskable-icon.png" color="#c0c0c0" />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content="https://silver-notes.app" />
        <meta
          name="twitter:title"
          content="Silver Notes - Your Personal Note-Taking Companion"
        />
        <meta
          name="twitter:description"
          content="Silver Notes - A powerful, modern note-taking application with AI features, rich text editing, and seamless organization."
        />
        <meta
          name="twitter:image"
          content="https://silver-notes.app/preview.png"
        />
        <meta name="twitter:creator" content="@SilverNotes" />

        <meta property="og:type" content="website" />
        <meta
          property="og:title"
          content="Silver Notes - Your Personal Note-Taking Companion"
        />
        <meta
          property="og:description"
          content="A powerful, modern note-taking application with AI features, rich text editing, and seamless organization. Create, edit, and manage your notes with ease."
        />
        <meta property="og:site_name" content="Silver Notes" />
        <meta property="og:url" content="https://silver-notes.app" />
        <meta
          property="og:image"
          content="https://silver-notes.app/preview.png"
        />
      </head>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="dark">
          <SidebarProvider>
            <NoteProvider>
              <AppSidebar />
              <SidebarInset>
                <header className="flex h-16 shrink-0 items-center justify-between px-4 gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
                  <div className="flex items-center gap-2">
                    <SidebarTrigger className="-ml-1" />
                    <Separator orientation="vertical" className="h-4" />
                    <div className="flex flex-row items-center justify-between px-4">
                      <Logo />
                    </div>
                    <Breadcrumb>
                      <BreadcrumbList>
                        {pathTree.map((path, index) => {
                          const pathLink =
                            "/" + pathTree.slice(0, index + 1).join("/");
                          const isActive = pathLink === pathname;
                          const pathSlug =
                            path.charAt(0).toUpperCase() + path.slice(1);

                          return (
                            <React.Fragment key={`${path}-${index}`}>
                              <BreadcrumbSeparator />
                              <BreadcrumbItem>
                                {isActive ? (
                                  <BreadcrumbPage>{pathSlug}</BreadcrumbPage>
                                ) : (
                                  <BreadcrumbLink href={pathLink}>
                                    {pathSlug}
                                  </BreadcrumbLink>
                                )}
                              </BreadcrumbItem>
                            </React.Fragment>
                          );
                        })}
                      </BreadcrumbList>
                    </Breadcrumb>
                  </div>
                  <div className="flex items-center gap-2">
                    <NoteOperationsPanel />
                    <SwitchTheme />
                  </div>
                </header>
                <div className="flex flex-1 flex-col gap-4 p-4 m-4 pt-0">
                  <div>{children}</div>
                </div>
              </SidebarInset>
            </NoteProvider>
          </SidebarProvider>
        </ThemeProvider>
        <Toaster />
      </body>
    </html>
  );
}
