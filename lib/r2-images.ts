import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

interface ImageObject {
  body: ReadableStream<Uint8Array>;
  httpMetadata?: {contentType?: string};
  httpEtag: string;
}
interface ImageBucket {
  put(key:string, value:ArrayBuffer, options:{httpMetadata:{contentType:string}}): Promise<unknown>;
  get(key:string): Promise<ImageObject|null>;
}
export function imageBucket(): ImageBucket {
  const {env}=getCloudflareContext();
  const bucket=(env as unknown as {IMAGES?:ImageBucket}).IMAGES;
  if (!bucket) throw new Error("Missing R2 IMAGES binding");
  return bucket;
}
export const MAX_IMAGE_BYTES=5*1024*1024;
export const imageKeyPattern=/^[a-f0-9-]{36}\.(png|jpg|gif|webp)$/;
export function detectImage(bytes:Uint8Array): {extension:string;contentType:string}|null {
  const matches=(offset:number,signature:number[])=>signature.every((n,i)=>bytes[offset+i]===n);
  if(matches(0,[137,80,78,71,13,10,26,10])) return {extension:"png",contentType:"image/png"};
  if(matches(0,[255,216,255])) return {extension:"jpg",contentType:"image/jpeg"};
  if(matches(0,[71,73,70,56,55,97])||matches(0,[71,73,70,56,57,97])) return {extension:"gif",contentType:"image/gif"};
  if(matches(0,[82,73,70,70])&&matches(8,[87,69,66,80])) return {extension:"webp",contentType:"image/webp"};
  return null;
}
