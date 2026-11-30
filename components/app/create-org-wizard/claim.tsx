"use client";
import {Card,CardContent,CardHeader,CardTitle} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {useAction} from "next-safe-action/hooks";
import {claimOrgAction} from "./actions";
import {CreateOrgWrapper} from "./wrapper";
import {useAuth} from "@/hooks/use-auth";
import {useOrg} from "@/hooks/use-org";
import {useState} from "react";

export function CreateOrgClaim({onSuccess}:{onSuccess:()=>void}){
 const {session,isLoaded,signInWithOIDC,refreshSession}=useAuth();
 const {query:{data:org}}=useOrg();
 const {executeAsync:claimOrg,isPending}=useAction(claimOrgAction);
 const [error,setError]=useState("");
 const claim=async()=>{
   if(!org?.id)return;
   const result=await claimOrg({orgId:org.id});
   if(!result?.data?.success){setError(result?.data?.message||"Unable to claim board");return;}
   await refreshSession();
   onSuccess();
 };
 return <CreateOrgWrapper><Card className="w-full max-w-[420px]">
 <CardHeader><CardTitle className="h3 text-center">Claim your feedback board</CardTitle></CardHeader>
 <CardContent className="space-y-4">
 {error&&<p className="text-destructive">{error}</p>}
 {isLoaded&&(session?<Button className="w-full" disabled={!org?.id||isPending} onClick={()=>void claim()}>Claim board</Button>:<Button className="w-full" onClick={()=>void signInWithOIDC()}>Sign in with Authentik</Button>)}
 </CardContent></Card></CreateOrgWrapper>;
}
