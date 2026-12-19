import { Suspense } from "react";
import { VendorsClient } from "./vendors-client";

export const metadata = { title: "Vendors" };

export default function VendorsPage() {
  return (
    <Suspense fallback={null}>
      <VendorsClient />
    </Suspense>
  );
}
