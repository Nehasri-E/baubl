import { SummaryClient } from "./summary-client";

export const metadata = { title: "Your tree" };

export default async function DesignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SummaryClient id={id} />;
}
