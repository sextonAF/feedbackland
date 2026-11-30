import { imageBucket, imageKeyPattern } from "@/lib/r2-images";
export const dynamic = "force-dynamic";
export async function GET(_req:Request,{params}:{params:Promise<{key:string}>}) {
  const {key}=await params;
  if(!imageKeyPattern.test(key)) return new Response("Not found",{status:404});
  const object=await imageBucket().get(key);
  if(!object) return new Response("Not found",{status:404});
  const types:Record<string,string>={png:"image/png",jpg:"image/jpeg",gif:"image/gif",webp:"image/webp"};
  return new Response(object.body,{headers:{
    "Content-Type":types[key.split(".").pop()!] || "application/octet-stream",
    "X-Content-Type-Options":"nosniff",
    "Content-Security-Policy":"default-src 'none'; sandbox",
    "Cache-Control":"public, max-age=31536000, immutable",
    "ETag":object.httpEtag
  }});
}
