import { notFound } from "next/navigation";
import { TokenDetailView } from "@/components/token/TokenDetailView";
import { fetchOhlcv, fetchTokenDetail } from "@/lib/gecko";
import { buildTokenAnalytics } from "@/lib/token/analytics";
import { sanitizeMintParam } from "@/lib/security/validation";

interface TokenPageProps {
  params: Promise<{ pool: string }>;
}

export default async function TokenPage({ params }: TokenPageProps) {
  const { pool: rawPool } = await params;
  const pool = sanitizeMintParam(rawPool);

  if (!pool) notFound();

  const token = await fetchTokenDetail(pool);

  if (!token) notFound();

  const [chart, analytics] = await Promise.all([
    fetchOhlcv(pool),
    buildTokenAnalytics(token),
  ]);

  return <TokenDetailView token={token} chart={chart} analytics={analytics} />;
}
