import { NextRequest, NextResponse } from "next/server";
import { discovery,randomToken,pkceChallenge } from "@/lib/oidc";

export const dynamic="force-dynamic";
export async function GET(req:NextRequest){
  const config=await discovery();
  const state=randomToken(),nonce=randomToken(),verifier=randomToken();
  const requested=req.nextUrl.searchParams.get("returnTo")||"/";
  let returnTo="/";
  if(requested.startsWith("/")&&!requested.startsWith("//")&&!requested.includes("\\")){
    const destination=new URL(requested,config.origin);
    if(destination.origin===config.origin)returnTo=destination.pathname+destination.search;
  }
  const authorization=new URL(config.authorization_endpoint);
  authorization.search=new URLSearchParams({client_id:config.clientId,redirect_uri:config.redirectUri,response_type:"code",scope:"openid email profile",state,nonce,code_challenge:await pkceChallenge(verifier),code_challenge_method:"S256"}).toString();
  const response=NextResponse.redirect(authorization);
  response.cookies.set("__Host-feedbackland-oidc",JSON.stringify({state,nonce,verifier,returnTo}),{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:600});
  response.headers.set("Cache-Control","no-store");
  return response;
}
