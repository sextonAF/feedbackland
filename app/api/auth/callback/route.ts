import { NextRequest,NextResponse } from "next/server";
import { exchangeCode,oidcConfig } from "@/lib/oidc";
import { issueSession,SESSION_COOKIE,SESSION_SECONDS } from "@/lib/oidc-session";

export const dynamic="force-dynamic";
export async function GET(req:NextRequest){
  try{
    const config=oidcConfig();
    const raw=req.cookies.get("__Host-feedbackland-oidc")?.value;
    const code=req.nextUrl.searchParams.get("code");
    const state=req.nextUrl.searchParams.get("state");
    if(!raw||!code||!state)throw new Error("Missing authentication state");
    const flow=JSON.parse(raw) as {state:string;nonce:string;verifier:string;returnTo:string};
    if(state!==flow.state||!flow.nonce||!flow.verifier)throw new Error("Invalid authentication state");
    const identity=await exchangeCode(code,flow.verifier,flow.nonce);
    const target=new URL(flow.returnTo,config.origin);
    if(target.origin!==config.origin)throw new Error("Invalid redirect");
    const response=NextResponse.redirect(target);
    response.cookies.set(SESSION_COOKIE,await issueSession(identity),{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:SESSION_SECONDS});
    response.cookies.set("__Host-feedbackland-oidc","",{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:0});
    response.headers.set("Cache-Control","no-store");
    return response;
  }catch{
    const response=new NextResponse("Sign-in failed. Please start again.",{status:401,headers:{"Cache-Control":"no-store"}});
    response.cookies.set("__Host-feedbackland-oidc","",{httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:0});
    return response;
  }
}
