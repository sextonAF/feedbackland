import { NextResponse } from "next/server";
import { SESSION_COOKIE,sameOrigin } from "@/lib/oidc-session";
export async function POST(req:Request){
  if(!sameOrigin(req))return new Response("Forbidden",{status:403});
  const response=NextResponse.json({success:true},{headers:{"Cache-Control":"no-store"}});
  response.cookies.set(SESSION_COOKIE,"",{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:0});
  return response;
}
