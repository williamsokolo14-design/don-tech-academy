import "server-only";

const apiBase = "https://api.cloudflare.com/client/v4";

function config() {
  const accountId = process.env.CLOUDFLARE_STREAM_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_STREAM_API_TOKEN;
  if (!accountId || !apiToken) throw new Error("Cloudflare Stream is not configured.");
  return { accountId, apiToken };
}

export async function createStreamDirectUpload(input: { name: string; maxDurationSeconds?: number }) {
  const { accountId, apiToken } = config();
  const response = await fetch(`${apiBase}/accounts/${accountId}/stream/direct_upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ maxDurationSeconds: input.maxDurationSeconds ?? 7200, requireSignedURLs: true, meta: { name: input.name } }),
    cache: "no-store"
  });
  const payload = await response.json() as { success?: boolean; errors?: Array<{ message?: string }>; result?: { uid?: string; uploadURL?: string } };
  if (!response.ok || !payload.success || !payload.result?.uid || !payload.result.uploadURL) {
    throw new Error(payload.errors?.[0]?.message || "Cloudflare could not create a direct upload.");
  }
  return { uid: payload.result.uid, uploadUrl: payload.result.uploadURL };
}

export async function createSignedPlaybackToken(uid: string) {
  const { accountId, apiToken } = config();
  if (!/^[a-f0-9]{32}$/i.test(uid)) throw new Error("Invalid Cloudflare Stream video ID.");
  const response = await fetch(`${apiBase}/accounts/${accountId}/stream/${uid}/token`, {
    method: "POST", headers: { Authorization: `Bearer ${apiToken}` }, cache: "no-store"
  });
  const payload = await response.json() as { success?: boolean; errors?: Array<{ message?: string }>; result?: { token?: string } };
  if (!response.ok || !payload.success || !payload.result?.token) {
    throw new Error(payload.errors?.[0]?.message || "Could not create a signed playback token.");
  }
  return payload.result.token;
}
