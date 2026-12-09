import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { PageBoundary } from "@/components/page-boundary";
import { getCurrentUser } from "@/features/auth/session";
import { categoryOptions } from "@/features/inventory/categories";
import { ItemForm } from "@/features/inventory/components/item-form";
import { listCategories } from "@/features/inventory/queries";

export const metadata: Metadata = { title: "Add item" };

async function Content() {
  await getCurrentUser();
  const categories = await listCategories();
  return (
    <>
      <PageHeader title="Add item" description="Add the item once. Stock is recorded separately, each time a delivery arrives." />
      <ItemForm categories={categoryOptions(categories)} />
    </>
  );
}

export default function NewItemPage() {
  return (
    <PageBoundary>
      <Content />
    </PageBoundary>
  );
}
