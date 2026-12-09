import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { PageBoundary } from "@/components/page-boundary";
import { getCurrentUser } from "@/features/auth/session";
import { categoryOptions } from "@/features/inventory/categories";
import { ItemForm } from "@/features/inventory/components/item-form";
import { getItem, listCategories, listUnitsByItem } from "@/features/inventory/queries";

export const metadata: Metadata = { title: "Edit item" };

async function Content({ params }: PageProps<"/items/[id]/edit">) {
  await getCurrentUser();
  const { id } = await params;
  const [item, categories, units] = await Promise.all([getItem(id), listCategories(), listUnitsByItem(id)]);
  if (!item) notFound();

  return (
    <>
      <PageHeader title={`Edit ${item.name}`} />
      <ItemForm
        // A newer copy of the item starts the form over, so it never shows fields from before the last save.
        key={item.updatedAt}
        item={item}
        units={units.get(id) ?? []}
        categories={categoryOptions(categories)}
      />
    </>
  );
}

export default function EditItemPage(props: PageProps<"/items/[id]/edit">) {
  return (
    <PageBoundary>
      <Content {...props} />
    </PageBoundary>
  );
}
