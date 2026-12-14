import type { Metadata } from "next";
import { AdminShell } from "@/components/business/admin/shell";

export const metadata: Metadata = { title: "Platform admin", robots: { index: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
