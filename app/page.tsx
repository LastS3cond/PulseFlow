import React from "react";
import { loadHebbWorkspace } from "@/app/actions/hebb";
import { HebbDemoShell } from "@/components/hebb/HebbDemoShell";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialData = await loadHebbWorkspace();
  return <HebbDemoShell initialData={initialData} />;
}
