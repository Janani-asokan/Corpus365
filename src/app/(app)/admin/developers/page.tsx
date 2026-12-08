import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/server/auth/guards";
import { listDevelopers } from "@/server/services/developer.service";
import { setDeveloperVerifiedAction } from "@/server/actions/admin.actions";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Table, Td, Th } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = { title: "Publishers" };

export default async function AdminDevelopersPage() {
  await requireUser(["admin"]);
  const rows = await listDevelopers();
  return (
    <>
      <PageHeader title="Publishers" description="Verify a publisher once you've confirmed their business identity. Verified publishers show a badge on their applications." />
      <Card>
        {rows.length === 0 ? <EmptyState title="No publishers yet" /> : (
          <Table>
            <thead><tr><Th>Publisher</Th><Th>Contact</Th><Th>Applications</Th><Th>Joined</Th><Th>Verification</Th></tr></thead>
            <tbody>
              {rows.map(({ profile, user, apps, published }) => (
                <tr key={profile.userId}>
                  <Td><Link href={`/developers/${profile.slug}`} className="font-medium text-ink hover:text-brand">{profile.displayName}</Link><p className="text-xs">{profile.country}{profile.website && ` · ${profile.website}`}</p></Td>
                  <Td><p>{user.name}</p><p className="text-xs">{user.email} · support {profile.supportEmail}</p></Td>
                  <Td>{published} published / {apps}</Td>
                  <Td className="whitespace-nowrap">{formatDate(user.createdAt)}</Td>
                  <Td>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={profile.verifiedAt ? "approved" : "pending"} label={profile.verifiedAt ? "Verified" : "Unverified"} />
                      <form action={setDeveloperVerifiedAction}>
                        <input type="hidden" name="developerId" value={profile.userId} />
                        <input type="hidden" name="verified" value={profile.verifiedAt ? "false" : "true"} />
                        <button type="submit" className={buttonStyles({ variant: "ghost", size: "sm" })}>{profile.verifiedAt ? "Remove" : "Verify"}</button>
                      </form>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
