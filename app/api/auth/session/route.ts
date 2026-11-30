import { readSession } from "@/lib/oidc-session";
export const dynamic="force-dynamic";
export async function GET(req:Request){
  const user=await readSession(req);
  return Response.json({user},{headers:{"Cache-Control":"no-store"}});
}
