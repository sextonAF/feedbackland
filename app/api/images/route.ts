import { imageBucket, detectImage, MAX_IMAGE_BYTES } from "@/lib/r2-images";
import { checkRateLimit } from "@/queries/check-rate-limit";
import imageSize from "image-size";

export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const expected = process.env.APP_ORIGIN;
  if (!expected || origin !== expected) return new Response("Forbidden", {status:403});
  const ip = req.headers.get("cf-connecting-ip") || "unknown";
  const allowed = await checkRateLimit({key:"image-upload:"+ip.slice(0,45),limit:10,windowSeconds:60});
  if (!allowed.allowed) return new Response("Too many requests",{status:429});
  const global = await checkRateLimit({key:"image-upload:global",limit:100,windowSeconds:60});
  if (!global.allowed) return new Response("Too many requests",{status:429});
  const length=Number(req.headers.get("content-length"));
  if (length>MAX_IMAGE_BYTES) return new Response("Image too large",{status:413});
  if (!req.body) return new Response("Missing image",{status:400});
  const reader=req.body.getReader();
  const chunks:Uint8Array[]=[];
  let size=0;
  try {
    while(true) {
      const {done,value}=await reader.read();
      if(done) break;
      size+=value.byteLength;
      if(size>MAX_IMAGE_BYTES) {await reader.cancel();return new Response("Image too large",{status:413});}
      chunks.push(value);
    }
  } finally {reader.releaseLock();}
  const bytes=new Uint8Array(size);
  let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  const type=detectImage(bytes);
  if(!type) return new Response("Unsupported image",{status:415});
  try {
    const dimensions=imageSize(bytes);
    if(!dimensions.width||!dimensions.height||dimensions.width*dimensions.height>40000000)
      return new Response("Invalid image dimensions",{status:400});
  } catch {return new Response("Invalid image",{status:400});}
  const key=crypto.randomUUID()+"."+type.extension;
  await imageBucket().put(key,bytes.buffer,{httpMetadata:{contentType:type.contentType}});
  return Response.json({publicUrl:new URL("/api/images/"+key,expected).href});
}
