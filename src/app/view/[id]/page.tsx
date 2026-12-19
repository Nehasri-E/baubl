import { ViewClient } from "./view-client";

export const metadata = { title: "Shared tree" };

export default async function ViewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ViewClient id={id} />;
}
