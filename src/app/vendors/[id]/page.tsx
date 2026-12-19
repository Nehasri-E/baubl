import { Suspense } from "react";
import { VendorDetailClient } from "./vendor-detail-client";

export const metadata = { title: "Vendor" };

export default async function VendorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={null}>
      <VendorDetailClient id={id} />
    </Suspense>
  );
}
