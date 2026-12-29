"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};
/** The visitor's own time zone is known only in the browser, so the server leaves this blank. */
export default function LocalTime({ iso }: { iso: string | number }) {
  const text = useSyncExternalStore(never, () => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }), () => "");
  return <time dateTime={new Date(iso).toISOString()}>{text}</time>;
}
