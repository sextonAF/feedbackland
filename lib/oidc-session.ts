import "server-only";
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE="__Host-feedbackland-session";
export const SESSION_SECONDS=8*60*60;
export type SessionIdentity={uid:string;email:string;name:string|null;photoURL:string|null};

function signingKey(){
  const value=process.env.SESSION_SECRET;
  if(!value || new TextEncoder().encode(value).length<32) throw new Error("SESSION_SECRET requires at least 32 bytes");
  return new TextEncoder().encode(value);
}
export async function issueSession(identity:SessionIdentity){
  return new SignJWT({email:identity.email,name:identity.name,photoURL:identity.photoURL})
    .setProtectedHeader({alg:"HS256"}).setSubject(identity.uid)
    .setIssuer("feedbackland").setAudience("feedbackland-session")
    .setIssuedAt().setExpirationTime(SESSION_SECONDS+"s").sign(signingKey());
}
export async function readSession(req:Request):Promise<SessionIdentity|null>{
  const value=req.headers.get("cookie")?.split(";").map(v=>v.trim()).find(v=>v.startsWith(SESSION_COOKIE+"="))?.slice(SESSION_COOKIE.length+1);
  if(!value)return null;
  try{
    const {payload}=await jwtVerify(value,signingKey(),{algorithms:["HS256"],issuer:"feedbackland",audience:"feedbackland-session"});
    if(typeof payload.sub!=="string"||typeof payload.email!=="string")return null;
    return {uid:payload.sub,email:payload.email,name:typeof payload.name==="string"?payload.name:null,photoURL:typeof payload.photoURL==="string"?payload.photoURL:null};
  }catch{return null;}
}
export function sameOrigin(req:Request){
  const origin=process.env.APP_ORIGIN;
  return !!origin && req.headers.get("origin")===origin;
}
