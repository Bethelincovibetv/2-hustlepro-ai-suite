import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@4";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_mail/gmail/v1";

const SendSchema = z.object({
  action: z.literal("send"),
  to: z.string().email().max(320),
  subject: z.string().trim().min(1).max(998),
  body: z.string().trim().min(1).max(100000),
});

const ProfileSchema = z.object({ action: z.literal("profile") });

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function encodeBase64Url(value: string) {
  const bytes = new TextEncoder().encode(value);
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function encodeBase64(value: string) {
  const bytes = new TextEncoder().encode(value);
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
  return btoa(binary);
}

function headerValue(value: string) {
  const clean = value.replace(/[\r\n]/g, " ");
  if (/^[\x00-\x7F]*$/.test(clean)) return clean;
  return `=?UTF-8?B?${encodeBase64(clean)}?=`;
}

function rawEmail({ sender, to, subject, body }: { sender: string; to: string; subject: string; body: string }) {
  return encodeBase64Url([
    `From: ${headerValue(sender)}`,
    `To: ${to}`,
    `Subject: ${headerValue(subject)}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "",
    body,
  ].join("\r\n"));
}

async function gatewayRequest(path: string, init: RequestInit = {}) {
  const lovableKey = Deno.env.get("LOVABLE_API_KEY");
  const gmailKey = Deno.env.get("GOOGLE_MAIL_API_KEY");
  if (!lovableKey || !gmailKey) throw new Error("Gmail is not connected yet.");

  const response = await fetch(`${GATEWAY_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": gmailKey,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  const text = await response.text();
  let data: unknown = text;
  try { data = JSON.parse(text); } catch { /* provider returned plain text */ }
  if (!response.ok) {
    console.error(`Gmail request failed [${response.status}]: ${text}`);
    throw new Error(typeof data === "object" && data !== null && "error" in data ? String((data as { error: unknown }).error) : `Gmail request failed (${response.status}).`);
  }
  return data as Record<string, unknown>;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Only POST is supported." }, 405);

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: userData } = await userClient.auth.getUser();
    if (!userData.user) return json({ error: "Please sign in before sending email." }, 401);

    const input: unknown = await req.json();
    const profileInput = ProfileSchema.safeParse(input);
    if (profileInput.success) {
      const profile = await gatewayRequest("/users/me/profile");
      return json({ emailAddress: profile.emailAddress ?? null });
    }

    const parsed = SendSchema.safeParse(input);
    if (!parsed.success) return json({ error: "Recipient, subject and message are required." }, 400);

    const profile = await gatewayRequest("/users/me/profile");
    const sender = String(profile.emailAddress ?? "");
    if (!sender) return json({ error: "The connected Gmail account did not return a sender address." }, 502);

    const result = await gatewayRequest("/users/me/messages/send", {
      method: "POST",
      body: JSON.stringify({ raw: rawEmail({ sender, ...parsed.data }) }),
    });

    await userClient.from("activity_log").insert({
      user_id: userData.user.id,
      event_type: "email_sent",
      label: `Email sent to ${parsed.data.to}`,
      meta: { subject: parsed.data.subject, message_id: result.id ?? null, sender },
    });

    return json({ ok: true, sender, messageId: result.id ?? null });
  } catch (error) {
    console.error("send-gmail-message error", error);
    return json({ error: error instanceof Error ? error.message : "The email could not be sent." }, 500);
  }
});