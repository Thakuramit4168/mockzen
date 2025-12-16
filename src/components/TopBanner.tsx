"use client";

import { useTopBanner } from "@/contexts/TopBannerContext";

export default function TopBanner() {
  const { isVisible, setIsVisible } = useTopBanner();

  if (!isVisible) return null;

  return (
    <div 
      data-top-banner
      className="sticky top-0 left-0 right-0 bg-[#6E24F0] text-white text-center py-2 md:py-2 z-50 w-full"
    >
      <div className="max-w-[85%] mx-auto flex items-center justify-center relative px-8 md:px-0 h-full">
        <p className="text-sm md:text-base pr-6 md:pr-0">Start your free trial today</p>
        <button
          onClick={() => setIsVisible(false)}
          className="absolute right-2 md:right-0 text-white hover:text-gray-200 transition-colors cursor-pointer shrink-0"
          aria-label="Close banner"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}

