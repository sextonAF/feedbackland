import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";

export function oidcConfig() {
  const issuer=process.env.OIDC_ISSUER;
  const clientId=process.env.OIDC_CLIENT_ID;
  const secret=process.env.OIDC_CLIENT_SECRET;
  const origin=process.env.APP_ORIGIN;
  if(!issuer||!clientId||!secret||!origin) throw new Error("Missing OIDC configuration");
  if(new URL(issuer).protocol!=="https:"||new URL(origin).protocol!=="https:") throw new Error("HTTPS required");
  return {issuer,clientId,secret,origin,redirectUri:new URL("/api/auth/callback",origin).href};
}
export async function discovery(){
  const config=oidcConfig();
  const response=await fetch(config.issuer.replace(/\/$/,"")+"/.well-known/openid-configuration",{cache:"no-store"});
  if(!response.ok)throw new Error("OIDC discovery failed");
  const metadata=await response.json() as {issuer:string;authorization_endpoint:string;token_endpoint:string;jwks_uri:string};
  if(metadata.issuer!==config.issuer)throw new Error("OIDC issuer mismatch");
  for(const endpoint of [metadata.authorization_endpoint,metadata.token_endpoint,metadata.jwks_uri]){
    if(new URL(endpoint).protocol!=="https:")throw new Error("Insecure OIDC endpoint");
  }
  return {...config,...metadata};
}
export function randomToken(){
  return Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,"0")).join("");
}
export async function pkceChallenge(verifier:string){
  const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier)));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
export async function exchangeCode(code:string,verifier:string,nonce:string){
  const config=await discovery();
  const response=await fetch(config.token_endpoint,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({
    grant_type:"authorization_code",code,redirect_uri:config.redirectUri,client_id:config.clientId,client_secret:config.secret,code_verifier:verifier
  })});
  if(!response.ok)throw new Error("OIDC token exchange failed");
  const tokens=await response.json() as {id_token?:string};
  if(!tokens.id_token)throw new Error("Missing identity token");
  const {payload}=await jwtVerify(tokens.id_token,createRemoteJWKSet(new URL(config.jwks_uri)),{issuer:config.issuer,audience:config.clientId,algorithms:["RS256","ES256"]});
  if(payload.nonce!==nonce||typeof payload.sub!=="string"||typeof payload.email!=="string"||payload.email_verified!==true)throw new Error("Unverified OIDC identity");
  if(Array.isArray(payload.aud)&&payload.aud.length>1&&payload.azp!==config.clientId)throw new Error("Invalid authorized party");
  return {uid:payload.sub,email:payload.email.toLowerCase(),name:typeof payload.name==="string"?payload.name:null,photoURL:null};
}
