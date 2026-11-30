"use server";

import { actionClient } from "@/lib/safe-action";
import { createOrgQuery } from "@/queries/create-org";
import { hasClaimedOrgQuery } from "@/queries/has-claimed-org";
import { createOrgSchema } from "./validations";
import { claimOrgSchema } from "@/lib/schemas";
import { claimOrgQuery } from "@/queries/claim-org";
import { readSession, SESSION_COOKIE } from "@/lib/oidc-session";
import { cookies } from "next/headers";
import { db } from "@/db/db";
import { getIsSelfHosted } from "@/lib/utils";

export const createOrgAction = actionClient
  .inputSchema(createOrgSchema)
  .action(async ({ parsedInput: { orgName, orgSubdomain } }) => {
    try {
      const cookie=(await cookies()).get(SESSION_COOKIE)?.value;
      const identity=await readSession(new Request("https://internal.invalid",{headers:{cookie:cookie?SESSION_COOKIE+"="+cookie:""}}));
      if(!identity || identity.email.toLowerCase()!==process.env.SETUP_ADMIN_EMAIL?.toLowerCase()) return {success:false,message:"Sign in as the designated setup administrator first."};
      // On a self-hosted instance /get-started is a one-time setup step, not a
      // public signup funnel. Once the operator has claimed a board, close the
      // door — otherwise anyone who finds the URL can create orgs (and their
      // seed rows) without limit. The hosted service keeps the funnel open.
      if (getIsSelfHosted("server") && (await hasClaimedOrgQuery())) {
        return {
          success: false,
          message: "Organization creation is disabled on this instance.",
        };
      }

      const org = await createOrgQuery({ orgName, orgSubdomain });
      return { success: true, org };
    } catch (error) {
      return {
        success: false,
        message:
          error instanceof Error
            ? error?.message
            : "An unknown error occured trying to create the org",
      };
    }
  });

export const claimOrgAction = actionClient
  .inputSchema(claimOrgSchema)
  .action(async ({ parsedInput: { orgId } }) => {
    try {
      const cookie=(await cookies()).get(SESSION_COOKIE)?.value;
      const identity=await readSession(new Request("https://internal.invalid",{headers:{cookie:cookie?SESSION_COOKIE+"="+cookie:""}}));
      if(!identity || identity.email.toLowerCase()!==process.env.SETUP_ADMIN_EMAIL?.toLowerCase()) throw new Error("Not authorized to claim organization");
      const uid=identity.uid;
      await db.selectFrom("org").select("id").where("id","=",orgId).executeTakeFirstOrThrow();
      await db.insertInto("user").values({id:uid,email:identity.email,name:identity.name,photoURL:identity.photoURL}).onConflict(oc=>oc.column("id").doNothing()).execute();
      const org = await claimOrgQuery({ userId: uid, orgId });

      return { success: true, org };
    } catch (error) {
      return {
        success: false,
        message:
          error instanceof Error
            ? error?.message
            : "An unknown error occured trying to claim the org",
      };
    }
  });
