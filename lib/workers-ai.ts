import "server-only";
import {getCloudflareContext} from "@opennextjs/cloudflare";
export const CHAT_MODEL="@cf/meta/llama-3.3-70b-instruct-fp8-fast";
type Message={role:string;content:string};
export async function completeText(messages:Message[],json=false,signal?:AbortSignal):Promise<string>{
 const {env}=getCloudflareContext();
 const ai=(env as unknown as {AI?:{run(model:string,input:unknown):Promise<unknown>}}).AI;
 if(!ai)throw new Error("Missing Workers AI binding");
 if(signal?.aborted)throw new Error("AI request aborted");
 const result=await ai.run(CHAT_MODEL,{messages,max_tokens:json?8192:2048,temperature:0.2,...(json?{response_format:{type:"json_object"}}:{})}) as {response?:unknown};
 if(signal?.aborted)throw new Error("AI request aborted");
 const value=result.response;
 if(typeof value==="string"&&value.trim())return value;
 if(json&&value&&typeof value==="object")return JSON.stringify(value);
 throw new Error("Empty Workers AI response");
}
