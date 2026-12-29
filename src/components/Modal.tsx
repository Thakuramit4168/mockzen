"use client";

import { useEffect, useRef } from "react";

/** A bottom sheet on phones and a centred dialog on larger screens. */
export default function Modal({ label, onClose, wide, children }: { label: string; onClose: () => void; wide?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} aria-label={label} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()} className={`mx-auto mt-auto mb-0 max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white text-body backdrop:bg-ink/60 sm:my-auto sm:rounded-2xl ${wide ? "max-w-5xl" : "max-w-lg"}`}>
      <div className={`flex justify-end px-3 pt-2 ${wide ? "" : "sm:hidden"}`}>
        <button type="button" onClick={onClose} className="min-h-11 px-3 font-semibold text-ink">Close</button>
      </div>
      {children}
    </dialog>
  );
}
