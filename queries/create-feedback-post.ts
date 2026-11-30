import { completeText } from "@/lib/workers-ai";
"server-only";

import { db } from "@/db/db";
import { indexContent } from "@/lib/cloudflare-vectors";
import { FeedbackCategory } from "@/lib/typings";
import {
  clean,
  generateSQLEmbedding,
  getImageUrls,
  getPlainText,
  isInappropriateCheck,
} from "@/lib/utils-server";

const getTitleAndCategory = async ({ plainText }: { plainText: string }) => {
  try {
    const prompt = `
      You are an expert at creating concise, natural-sounding titles and categorizing descriptions.
      Given a description provided by a user, create a short title that sounds like it was written by a human.
      Also categorize the description as either a 'idea', 'issue' or 'general feedback'.

      You MUST respond with only a valid JSON object that exactly matches the following schema:
      {
        "$schema": "http://json-schema.org/draft-07/schema#",
        "type": "object",
        "properties": {
          "title": {
            "type": "string",
            "description": "A brief human-like title"
          },
          "category": {
            "type": "string",
            "enum": ["idea", "issue", "general feedback"],
            "description": "The category of the feedback"
          }
        },
        "required": ["title", "category"],
        "additionalProperties": false
      }

      An example of what the output JSON object may look like:
      {
        "title": "Add a dark mode to the UI",
        "category": "idea"
      }

      Remember: Return ONLY the JSON object, nothing else!
    `;

    const content=await completeText([{role:"system",content:prompt},{role:"user",content:plainText}],true);

    const parsedContent = JSON.parse(content) as {
      title: string;
      category: Exclude<FeedbackCategory,null>;
    };

    const { title, category } = parsedContent;
    if(typeof title!=="string"||!title.trim()||!["idea","issue","general feedback"].includes(category))throw new Error("Invalid AI categorization");

    return { title, category };
  } catch (error) {
    throw error;
  }
};

export async function createFeedbackPostQuery({
  description,
  authorId,
  orgId,
}: {
  description: string;
  authorId: string | null;
  orgId: string;
}) {
  try {
    const imageUrls = getImageUrls(description);
    const plainText = getPlainText(description);

    const [isInappropriate, { title, category }] = await Promise.all([
      isInappropriateCheck({
        orgId,
        plainText,
        imageUrls,
      }),
      getTitleAndCategory({
        plainText,
      }),
    ]);

    if (isInappropriate) {
      throw new Error("inappropriate-content");
    }

    const embedding = await generateSQLEmbedding(`${title}: ${plainText}`);

    const feedbackPost = await db
      .insertInto("feedback")
      .values({
        title,
        description: clean(description),
        category,
        authorId,
        orgId,
        embedding,
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    if (embedding) {
      try { await indexContent(orgId,feedbackPost.id,"feedback",JSON.parse(embedding)); }
      catch(error) { console.error("Vector indexing failed",error); }
    }
    return feedbackPost;
  } catch (error) {
    throw error;
  }
}
