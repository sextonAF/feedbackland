import { readSession,sameOrigin } from "@/lib/oidc-session";
import { upsertUserQuery } from "@/queries/upsert-user";
import { orgSubdomainSchema } from "@/lib/schemas";
export async function POST(request:Request){
  if(!sameOrigin(request))return new Response("Forbidden",{status:403});
  const identity=await readSession(request);
  if(!identity)return new Response("Unauthorized",{status:401});
  try{
    const body=await request.json();
    const orgSubdomain=orgSubdomainSchema.parse(body.orgSubdomain);
    const result=await upsertUserQuery({userId:identity.uid,email:identity.email,name:identity.name,photoURL:identity.photoURL,orgSubdomain});
    return Response.json(result,{headers:{"Cache-Control":"no-store"}});
  }catch{return Response.json({error:"Unable to provision user"},{status:400});}
}
