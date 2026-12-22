"use client"

import { usePathname } from "next/navigation"

import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"

// Benchmark pages are measured on their own, without the playground sidebar.
export function AppShell({ children }: { children: React.ReactNode }) {
  if (usePathname().startsWith("/benchmark")) return children
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="h-svh min-w-0">{children}</SidebarInset>
    </SidebarProvider>
  )
}
