import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { getSignedInUser } from "@/lib/auth/session";


export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSignedInUser();

  if (!user) redirect("/login");

  return <AppShell user={user}>{children}</AppShell>;
}
