"use client";
import { Button } from "@/components/ui/button";
import { useAuth, type Session } from "@/hooks/use-auth";
import { LogIn, VenetianMaskIcon } from "lucide-react";
import type { Method } from "../sign-up-in";
export function SignIn({onSuccess,includeAnonymous}:{
 onSuccess:(session:Session)=>void;
 onSelectedMethodChange?:(method:Method)=>void;
 includeAnonymous?:boolean;
}){
 const {signInWithOIDC}=useAuth();
 return <div className="flex flex-col space-y-4">
  <Button size="lg" onClick={()=>void signInWithOIDC()}><LogIn className="size-5"/>Sign in with Authentik</Button>
  {includeAnonymous&&<Button variant="outline" size="lg" onClick={()=>onSuccess(null)}><VenetianMaskIcon className="size-5"/>Submit Anonymously</Button>}
 </div>;
}
