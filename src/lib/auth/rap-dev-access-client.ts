export async function fetchRapDevAccess(): Promise<{
  approved: boolean;
  isAdmin: boolean;
}> {
  const response = await fetch("/api/users/rap-dev");
  const json = (await response.json()) as {
    approved?: boolean;
    isAdmin?: boolean;
    error?: string;
  };

  if (!response.ok) {
    throw new Error(json.error ?? "Could not check Rap Dev access.");
  }

  return {
    approved: Boolean(json.approved),
    isAdmin: Boolean(json.isAdmin),
  };
}

export async function enterRapDevMode(
  update: (data?: { mode: "dev" }) => Promise<unknown>,
): Promise<void> {
  await fetch("/api/users/mode", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "dev" }),
  }).then(async (response) => {
    const json = (await response.json()) as { error?: string };
    if (!response.ok) {
      throw new Error(json.error ?? "Could not switch to Rap Dev.");
    }
  });

  await update({ mode: "dev" });
}
