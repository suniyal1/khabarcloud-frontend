import { StudioShell } from "@/components/shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <StudioShell>{children}</StudioShell>;
}
