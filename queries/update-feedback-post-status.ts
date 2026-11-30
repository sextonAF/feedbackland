import "server-only";
import {db} from "@/db/db";
import type {FeedbackStatus} from "@/lib/typings";
export const updateFeedbackPostStatusQuery=async({postId,status,userId,orgId}:{postId:string;status:FeedbackStatus;userId:string;orgId:string})=>
 db.updateTable("feedback").set({status,updatedAt:new Date()}).where("id","=",postId).where("orgId","=",orgId)
 .where(eb=>eb.exists(eb.selectFrom("user_org").select("userId").where("userId","=",userId).where("orgId","=",orgId).where("role","=","admin")))
 .returningAll().executeTakeFirstOrThrow();
