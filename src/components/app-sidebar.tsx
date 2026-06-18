import React from "react";
import { Home, MessageSquare, Dna } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarInput,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";

const navItems = [
  { label: "Home", path: "/", icon: Home },
  { label: "Genomic Cockpit", path: "/genomics", icon: Dna },
  { label: "AI Chat Co-Pilot", path: "/ai-chat", icon: MessageSquare },
];

export function AppSidebar(): JSX.Element {
  const { pathname } = useLocation();

  return (
    <Sidebar className="border-r border-slate-800 bg-slate-950 text-slate-100">
      <SidebarHeader className="border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2 px-2 py-1">
          <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-teal-400 via-indigo-500 to-purple-600 flex items-center justify-center">
            <Dna className="h-4.5 w-4.5 text-white" />
          </div>
          <span className="text-sm font-bold tracking-tight bg-gradient-to-r from-teal-400 to-indigo-400 bg-clip-text text-transparent">
            HelixGenius
          </span>
        </div>
      </SidebarHeader>
      <SidebarContent className="bg-slate-950">
        <SidebarGroup>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.path}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === item.path}
                  className="hover:bg-slate-900 text-slate-300 hover:text-white"
                >
                  <Link to={item.path}>
                    <item.icon className="h-4 w-4" />
                    <span className="font-semibold text-xs">{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-slate-900 py-3 bg-slate-950">
        <div className="px-2 text-[10px] text-slate-500">
          HelixGenius v1.0.0
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
