"use client";

export default function BodyWrapper({ children }: { children: React.ReactNode }) {
  // Simple wrapper - navbar and banner handle their own spacing naturally
  // Content flows below them automatically without any padding needed
  return (
    <main className="w-full">
      {children}
    </main>
  );
}

