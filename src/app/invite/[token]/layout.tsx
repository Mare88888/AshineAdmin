import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin invite",
};

export default function InviteLayout({ children }: { children: React.ReactNode }) {
  return children;
}
