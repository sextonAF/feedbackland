"use client";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
export function ForgotPasswordForm({onGoBack}:{onGoBack:()=>void}){
 const {signInWithOIDC}=useAuth();
 return <div className="space-y-4">
 <p className="text-sm text-muted-foreground">Account recovery is managed by your identity provider.</p>
 <Button className="w-full" onClick={()=>void signInWithOIDC()}>Continue to Authentik</Button>
 <Button variant="outline" className="w-full" onClick={onGoBack}>Go back</Button>
 </div>;
}
