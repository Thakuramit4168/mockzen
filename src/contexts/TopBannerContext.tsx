"use client";

import { createContext, useContext, useState, ReactNode } from "react";

interface TopBannerContextType {
  isVisible: boolean;
  setIsVisible: (visible: boolean) => void;
}

const TopBannerContext = createContext<TopBannerContextType | undefined>(undefined);

export function TopBannerProvider({ children }: { children: ReactNode }) {
  const [isVisible, setIsVisible] = useState(true);

  return (
    <TopBannerContext.Provider value={{ isVisible, setIsVisible }}>
      {children}
    </TopBannerContext.Provider>
  );
}

export function useTopBanner() {
  const context = useContext(TopBannerContext);
  if (context === undefined) {
    throw new Error("useTopBanner must be used within a TopBannerProvider");
  }
  return context;
}

