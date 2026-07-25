"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, useTheme } from "next-themes";
import { useState } from "react";
import { Toaster } from "sonner";
import { SmoothScroll } from "./smooth-scroll";

function ThemeAwareToaster() {
  const { theme, resolvedTheme } = useTheme();
  const toasterTheme = theme === "warm" ? "light" : resolvedTheme === "light" ? "light" : "dark";
  return <Toaster theme={toasterTheme} richColors position="top-center" />;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }));
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      themes={["dark", "light", "warm"]}
      storageKey="revauto-theme"
    >
      <QueryClientProvider client={queryClient}>
        <SmoothScroll />
        {children}
        <ThemeAwareToaster />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
