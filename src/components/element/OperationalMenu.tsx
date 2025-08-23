"use client";

import { ChevronRight, type LucideIcon } from "lucide-react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function OperationalMenu({
  items,
}: {
  items: {
    title: string;
    function: () => void;
    primaryIcon?: LucideIcon;
    icon?: LucideIcon;
    isActive?: boolean | undefined;
    haveItems?: boolean;
    items?: {
      title: string;
      url: string;
    }[];
  }[];
}) {
  const pathname = usePathname();
  return (
    <SidebarGroup>
      <SidebarGroupLabel>Operations</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item, index) => (
          <Collapsible
            key={item.title}
            asChild
            defaultOpen={item.isActive}
            className="group/collapsible"
          >
            <SidebarMenuItem>
              {item.function ? (
                item.haveItems ? (
                  <>
                    <SidebarMenuButton
                      onClick={() => item.function()}
                      tooltip={item.title}
                      className="flex items-center justify-between group/plus"
                    >
                      <div className="flex flex-row items-center justify-center gap-2">
                        {item.primaryIcon && <item.primaryIcon size={16} />}
                        <span className={cn(index ? "" : "text-[#0000ff]")}>
                          {item.title}
                        </span>
                      </div>
                      {item.icon && (
                        <item.icon
                          className={cn(
                            "opacity-0 group-hover/plus:opacity-100 transition-all duration-75",
                            index ? "" : "text-[#0000ff]"
                          )}
                        />
                      )}
                    </SidebarMenuButton>
                  </>
                ) : (
                  <SidebarMenuButton
                    onClick={() => item.function()}
                    tooltip={item.title}
                  >
                    {item.icon && (
                      <item.icon
                        className={cn(index ? "" : "text-[#0000ff]")}
                      />
                    )}
                    <span className={cn(index ? "" : "text-[#0000ff]")}>
                      {item.title}
                    </span>
                  </SidebarMenuButton>
                )
              ) : (
                <CollapsibleTrigger asChild>
                  <SidebarMenuButton tooltip={item.title}>
                    {item.icon && <item.icon />}
                    <span>{item.title}</span>
                    <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                  </SidebarMenuButton>
                </CollapsibleTrigger>
              )}
              {!item.haveItems ? (
                <></>
              ) : (
                <CollapsibleContent>
                  <SidebarMenuSub>
                    {item.items?.map((subItem) => (
                      <SidebarMenuSubItem key={subItem.title}>
                        <SidebarMenuSubButton asChild>
                          <Link href={subItem.url}>
                            <span># {subItem.title}</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    ))}
                  </SidebarMenuSub>
                </CollapsibleContent>
              )}
            </SidebarMenuItem>
          </Collapsible>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}
