"server-only";

import { db } from "@/db/db";
import { indexContent } from "@/lib/cloudflare-vectors";
import {
  clean,
  generateSQLEmbedding,
  getImageUrls,
  getPlainText,
  isInappropriateCheck,
} from "@/lib/utils-server";

export async function createCommentQuery({
  orgId,
  content,
  authorId,
  postId,
  parentCommentId,
}: {
  orgId: string;
  content: string;
  authorId: string;
  postId: string;
  parentCommentId: string | null;
}) {
  try {
    await db.selectFrom("feedback").select("id").where("id","=",postId).where("orgId","=",orgId).executeTakeFirstOrThrow();
    if(parentCommentId) await db.selectFrom("comment").select("id").where("id","=",parentCommentId).where("postId","=",postId).executeTakeFirstOrThrow();
    const imageUrls = getImageUrls(content);
    const plainText = getPlainText(content);

    const [isInappropriate, embedding] = await Promise.all([
      isInappropriateCheck({
        orgId,
        plainText,
        imageUrls,
      }),
      generateSQLEmbedding(plainText),
    ]);

    if (isInappropriate) {
      throw new Error("inappropriate-content");
    }

    const comment = await db
      .insertInto("comment")
      .values({
        content: clean(content),
        authorId,
        postId,
        parentCommentId,
        embedding,
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    if (embedding) {
      try { await indexContent(orgId,comment.id,"comment",JSON.parse(embedding)); }
      catch(error) { console.error("Vector indexing failed",error); }
    }
    return comment;
  } catch (error) {
    throw error;
  }
}
