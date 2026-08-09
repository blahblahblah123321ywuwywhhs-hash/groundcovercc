import type { Metadata } from "next";
import { ProfileEditView } from "@/components/profile/ProfileEditView";
import { createPageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = createPageMetadata({
  title: "Edit Profile",
  description: "Update your username, bio, profile picture, and banner on GroundCover.",
  path: "/profile/edit",
  index: false,
});

export default function ProfileEditPage() {
  return <ProfileEditView />;
}
