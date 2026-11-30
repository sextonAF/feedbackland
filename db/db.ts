import "server-only";
import { Kysely } from "kysely";
import type { DB } from "@/db/schema";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { CloudflareD1Dialect, type D1Binding } from "./d1-dialect";

const dialect = new CloudflareD1Dialect(() => {
  const { env } = getCloudflareContext();
  const binding = (env as unknown as { DB?: D1Binding }).DB;
  if (!binding) throw new Error("Missing Cloudflare D1 binding: DB");
  return binding;
});

const db = new Kysely<DB>({ dialect });
export { dialect, db };
