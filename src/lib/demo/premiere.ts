import { getAllLaunches } from "@/lib/launch/registry";
import { getFollowerCount } from "@/lib/follows/store";
import { getAllUsers } from "@/lib/users/registry";
import type { PremiereLaunch, RapDevProfile } from "@/lib/demo/types";

const DEMO_PREMIERES: PremiereLaunch[] = [
  {
    id: "premiere-demo-1",
    symbol: "DEMO",
    name: "GroundCover Demo Drop",
    premiereAt: Date.now() + 2 * 86_400_000 + 4 * 3_600_000,
    artistName: "Demo Artist",
    artistUserId: "demo-artist-1",
    description: "Premiere countdown demo — full chart + holder board on launch day.",
    mint: "DEMO111111111111111111111111111111111111111",
    poolAddress: "DEMOPOOL11111111111111111111111111111111111",
  },
  {
    id: "premiere-demo-2",
    symbol: "NIGHT",
    name: "Midnight Tape",
    premiereAt: Date.now() + 5 * 86_400_000,
    artistName: "Luna B",
    artistUserId: "demo-artist-2",
    spotifyArtistName: "Luna B",
    description: "Late-night drop with max wallet safeguards and artist vesting.",
  },
  {
    id: "premiere-demo-3",
    symbol: "TAPE",
    name: "Tape Loop",
    premiereAt: Date.now() + 9 * 86_400_000 + 12 * 3_600_000,
    artistName: "Kairo",
    artistUserId: "demo-artist-3",
    description: "Community LP launch with 88% fair distribution.",
  },
];

function launchToPremiere(launch: Awaited<ReturnType<typeof getAllLaunches>>[number]): PremiereLaunch | null {
  if (!launch.premiereAt || launch.premiereAt <= Date.now()) return null;

  return {
    id: launch.id,
    symbol: launch.config.symbol,
    name: launch.config.name,
    imageUrl: launch.config.imageUrl || undefined,
    premiereAt: launch.premiereAt,
    artistName: launch.ownerEmail?.split("@")[0] ?? "Rap Dev",
    artistUserId: launch.ownerUserId,
    artistEmail: launch.ownerEmail,
    description: launch.config.description,
    mint: launch.mint,
    poolAddress: launch.poolAddress,
  };
}

export async function fetchPremiereLaunches(): Promise<PremiereLaunch[]> {
  const launches = await getAllLaunches();
  const live = launches
    .map(launchToPremiere)
    .filter((entry): entry is PremiereLaunch => entry !== null);

  const combined = [...live, ...DEMO_PREMIERES].sort(
    (a, b) => a.premiereAt - b.premiereAt,
  );

  return combined;
}

export async function fetchRapDevProfiles(): Promise<RapDevProfile[]> {
  const users = await getAllUsers();
  const premieres = await fetchPremiereLaunches();

  const approved = users.filter((user) => user.rapDevStatus === "approved");

  const profiles: RapDevProfile[] = await Promise.all(
    approved.map(async (user) => ({
      userId: user.id,
      name: user.name ?? user.email.split("@")[0] ?? "Rap Dev",
      email: user.email,
      username: user.username,
      image: user.image,
      spotifyArtistName: user.spotifyArtistName,
      spotifyMonthlyListeners: user.spotifyMonthlyListeners,
      upcomingPremieres: premieres.filter((premiere) => premiere.artistUserId === user.id)
        .length,
      followerCount: await getFollowerCount(user.id),
    })),
  );

  if (profiles.length === 0) {
    return DEMO_PREMIERES.map((premiere) => ({
      userId: premiere.artistUserId,
      name: premiere.artistName,
      email: `${premiere.artistUserId}@demo.groundcover`,
      username: null,
      image: null,
      spotifyArtistName: premiere.spotifyArtistName ?? null,
      spotifyMonthlyListeners: null,
      upcomingPremieres: 1,
      followerCount: 0,
    }));
  }

  return profiles.sort((a, b) => b.upcomingPremieres - a.upcomingPremieres);
}
