import "server-only";
import { db } from "@/db/db";
import { clean,generateSQLEmbedding,getImageUrls,getPlainText,isInappropriateCheck } from "@/lib/utils-server";
import { indexContent,deleteIndexedContent } from "@/lib/cloudflare-vectors";
export const updateFeedbackPostQuery=async({postId,orgId,userId,title,description}:{postId:string;orgId:string;userId:string;title:string;description:string})=>{
  await db.selectFrom("feedback").select("id").where("id","=",postId).where("orgId","=",orgId).where(eb=>eb.exists(eb.selectFrom("user_org").select("userId").where("userId","=",userId).where("orgId","=",orgId).where(e=>e.or([e("role","=","admin"),e("feedback.authorId","=",userId)])))).executeTakeFirstOrThrow();
  const plainText=title+': '+getPlainText(description);
  if(await isInappropriateCheck({orgId,plainText,imageUrls:getImageUrls(description)}))throw new Error("inappropriate-content");
  const embedding=await generateSQLEmbedding(plainText);
  const result=await db.updateTable("feedback").set({title,description:clean(description),embedding,updatedAt:new Date()})
    .where("id","=",postId).where("orgId","=",orgId).where(eb=>eb.exists(eb.selectFrom("user_org").select("userId").where("userId","=",userId).where("orgId","=",orgId).where(e=>e.or([e("role","=","admin"),e("feedback.authorId","=",userId)])))).returningAll().executeTakeFirstOrThrow();
  try{
    if(embedding)await indexContent(orgId,result.id,"feedback",JSON.parse(embedding));
    else await deleteIndexedContent([result.id]);
  }catch(error){console.error("Vector synchronization failed",error);}
  return result;
};
