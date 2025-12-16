"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTopBanner } from "@/contexts/TopBannerContext";

export default function Navbar() {
  const { isVisible: isBannerVisible } = useTopBanner();
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const [navbarTop, setNavbarTop] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    // Find the TopBanner element in the DOM
    const bannerElement = document.querySelector('[data-top-banner]') as HTMLDivElement | null;
    if (bannerElement) {
      bannerRef.current = bannerElement;
    }

    const updateNavbarPosition = () => {
      if (isBannerVisible && bannerRef.current) {
        setNavbarTop(bannerRef.current.offsetHeight);
      } else {
        setNavbarTop(0);
      }
    };

    updateNavbarPosition();
    window.addEventListener('resize', updateNavbarPosition);
    
    // Small delay to ensure banner is rendered
    const timeoutId = setTimeout(updateNavbarPosition, 50);

    return () => {
      window.removeEventListener('resize', updateNavbarPosition);
      clearTimeout(timeoutId);
    };
  }, [isBannerVisible]);

  return (
    <header 
      className="sticky left-0 right-0 bg-white shadow-sm z-40 w-full transition-all duration-300"
      style={{ top: `${navbarTop}px` }}
    >
      <div className="max-w-[95%] md:max-w-[85%] mx-auto px-2 md:px-4 py-4 h-full">
        <div className="flex items-center justify-between">
          {/* Left: Logo */}
          <div className="flex items-center gap-1 md:gap-2">
            <Image
              src="/images/mockzen_logo.png"
              alt="MockZen Logo"
              width={28}
              height={28}
              className="w-6 h-6 md:w-7 md:h-7"
            />
            <span className="text-gray-700 font-bold text-lg md:text-2xl">MockZen</span>
          </div>

          {/* Center: Navigation Links */}
          <nav className="hidden md:flex items-center gap-8">
            <a href="#" className="text-gray-700 font-semibold px-3 py-2 rounded hover:bg-[#DBCEF2] transition-colors">AI-Generated</a>
            <a href="#" className="text-gray-700 font-semibold px-3 py-2 rounded hover:bg-[#DBCEF2] transition-colors">Exam Preparation</a>
            <a href="#" className="text-gray-700 font-semibold px-3 py-2 rounded hover:bg-[#DBCEF2] transition-colors">Performance</a>
            <a href="#" className="text-gray-700 font-semibold px-3 py-2 rounded hover:bg-[#DBCEF2] transition-colors">User-Friendly</a>
          </nav>

          {/* Right: Buttons and Hamburger */}
          <div className="flex items-center gap-1 md:gap-4">
            {/* Hamburger Menu Button (Mobile Only) */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 text-gray-700 focus:outline-none transition-transform duration-200 active:scale-95"
              aria-label="Toggle menu"
            >
              <div className="relative w-6 h-6">
                <svg 
                  className={`absolute inset-0 w-6 h-6 transition-opacity duration-200 ${isMobileMenuOpen ? 'opacity-0' : 'opacity-100'}`}
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                <svg 
                  className={`absolute inset-0 w-6 h-6 transition-opacity duration-200 ${isMobileMenuOpen ? 'opacity-100' : 'opacity-0'}`}
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            </button>

            {/* Desktop Buttons */}
            <button className="hidden md:block px-4 py-2  bg-[#E4E6EA] font-semibold text-black rounded cursor-pointer text-xs md:text-base whitespace-nowrap">
              Log in
            </button>
            <button className="hidden md:block px-4 py-2 bg-[#6E24F0] font-semibold text-white rounded cursor-pointer text-xs md:text-base whitespace-nowrap">
              Try for free
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <div 
          className={`md:hidden border-t border-gray-200 overflow-hidden transition-all duration-200 ease-in-out ${
            isMobileMenuOpen 
              ? 'max-h-96 opacity-100 mt-4 pt-4 pb-4' 
              : 'max-h-0 opacity-0 mt-0 pt-0 pb-0'
          }`}
        >
          <nav className="flex flex-col gap-4">
            <a 
              href="#" 
              className="text-gray-700 font-semibold px-3 py-2 rounded hover:bg-[#DBCEF2] transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              AI-Generated
            </a>
            <a 
              href="#" 
              className="text-gray-700 font-semibold px-3 py-2 rounded hover:bg-[#DBCEF2] transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Exam Preparation
            </a>
            <a 
              href="#" 
              className="text-gray-700 font-semibold px-3 py-2 rounded hover:bg-[#DBCEF2] transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Performance
            </a>
            <a 
              href="#" 
              className="text-gray-700 font-semibold px-3 py-2 rounded hover:bg-[#DBCEF2] transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              User-Friendly
            </a>
            <div className="flex flex-col gap-2 pt-2 border-t border-gray-200">
              <button className="w-full px-4 py-2 bg-[#E4E6EA] font-semibold text-black rounded cursor-pointer">
                Log in
              </button>
              <button className="w-full px-4 py-2 bg-[#6E24F0] font-semibold text-white rounded cursor-pointer">
                Try for free
              </button>
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}

