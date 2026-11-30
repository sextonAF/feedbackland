import "server-only";
import {getCloudflareContext} from "@opennextjs/cloudflare";

export const EMBEDDING_MODEL="@cf/baai/bge-base-en-v1.5";
export const EMBEDDING_DIMENSIONS=768;
interface AiBinding {run(model:string,input:unknown):Promise<unknown>}
interface VectorBinding {
 upsert(vectors:{id:string;values:number[];namespace:string;metadata?:Record<string,string>}[]):Promise<unknown>;
 query(vector:number[],options:{namespace:string;topK:number;returnMetadata:"none"}):Promise<{matches:{id:string;score:number}[]}>;
 deleteByIds(ids:string[]):Promise<unknown>;
}
function bindings(){
 const {env}=getCloudflareContext();
 return env as unknown as {AI?:AiBinding;VECTORS?:VectorBinding};
}
export async function embedText(text:string):Promise<number[]>{
 const ai=bindings().AI;
 if(!ai)throw new Error("Missing AI binding");
 const result=await ai.run(EMBEDDING_MODEL,{text:[text]}) as {data?:number[][]};
 const vector=result.data?.[0];
 if(!vector||vector.length!==EMBEDDING_DIMENSIONS||!vector.every(Number.isFinite))throw new Error("Invalid embedding");
 return vector;
}
export async function indexContent(orgId:string,id:string,kind:"feedback"|"comment",values:number[]){
 const vectors=bindings().VECTORS;
 if(!vectors)throw new Error("Missing VECTORS binding");
 if(values.length!==EMBEDDING_DIMENSIONS||!values.every(Number.isFinite))throw new Error("Invalid vector");
 await vectors.upsert([{id,values,namespace:orgId,metadata:{kind}}]);
}
export async function searchContent(orgId:string,vector:number[],limit=100){
 const vectors=bindings().VECTORS;
 if(!vectors)throw new Error("Missing VECTORS binding");
 const result=await vectors.query(vector,{namespace:orgId,topK:Math.max(1,Math.min(100,limit)),returnMetadata:"none"});
 return result.matches.map(match=>({id:match.id,distance:1-match.score}));
}
export async function deleteIndexedContent(ids:string[]){
 if(!ids.length)return;
 const vectors=bindings().VECTORS;
 if(!vectors)throw new Error("Missing VECTORS binding");
 await vectors.deleteByIds(ids);
}
