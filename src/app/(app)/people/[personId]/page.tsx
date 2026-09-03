import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PersonDetailView } from "@/components/people/PersonDetailView";
import { getPersonById } from "@/lib/people/catalog";

interface PersonPageProps {
  params: Promise<{ personId: string }>;
}

export async function generateMetadata({ params }: PersonPageProps): Promise<Metadata> {
  const { personId } = await params;
  const person = getPersonById(personId);
  if (!person) return { title: "Person Preview" };

  return {
    title: `${person.name} · People Preview`,
    robots: { index: false, follow: false },
  };
}

export default async function PersonPreviewPage({ params }: PersonPageProps) {
  const { personId } = await params;
  const person = getPersonById(personId);
  if (!person) notFound();

  return <PersonDetailView person={person} />;
}
