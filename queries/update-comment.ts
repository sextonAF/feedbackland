import "server-only";
import { db } from "@/db/db";
import { clean,generateSQLEmbedding,getImageUrls,getPlainText,isInappropriateCheck } from "@/lib/utils-server";
import { indexContent,deleteIndexedContent } from "@/lib/cloudflare-vectors";
export const updateCommentQuery=async({commentId,orgId,userId,content}:{commentId:string;orgId:string;userId:string;content:string})=>{
  await db.selectFrom("comment").select("id").where("id","=",commentId).where(eb=>eb.exists(eb.selectFrom("feedback").select("id").whereRef("feedback.id","=","comment.postId").where("orgId","=",orgId))).where(eb=>eb.exists(eb.selectFrom("user_org").select("userId").where("userId","=",userId).where("orgId","=",orgId).where(e=>e.or([e("role","=","admin"),e("comment.authorId","=",userId)])))).executeTakeFirstOrThrow();
  const plainText=getPlainText(content);
  if(await isInappropriateCheck({orgId,plainText,imageUrls:getImageUrls(content)}))throw new Error("inappropriate-content");
  const embedding=await generateSQLEmbedding(plainText);
  const result=await db.updateTable("comment").set({content:clean(content),embedding,updatedAt:new Date()})
    .where("id","=",commentId).where(eb=>eb.exists(eb.selectFrom("feedback").select("id").whereRef("feedback.id","=","comment.postId").where("orgId","=",orgId))).where(eb=>eb.exists(eb.selectFrom("user_org").select("userId").where("userId","=",userId).where("orgId","=",orgId).where(e=>e.or([e("role","=","admin"),e("comment.authorId","=",userId)])))).returningAll().executeTakeFirstOrThrow();
  try{
    if(embedding)await indexContent(orgId,result.id,"comment",JSON.parse(embedding));
    else await deleteIndexedContent([result.id]);
  }catch(error){console.error("Vector synchronization failed",error);}
  return result;
};
