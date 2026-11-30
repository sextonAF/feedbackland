"use client";
import {createContext,useCallback,useContext,useEffect,useState} from "react";
import {useQueryClient} from "@tanstack/react-query";
import type {User,Org,UserOrg} from "@/db/schema";
import type {Selectable} from "kysely";
import {getSubdomain} from "@/lib/utils";

export type Session={user:Selectable<User>;userOrg:Selectable<UserOrg>;org:Selectable<Org>}|null;
type AuthContextType={
  session:Session;isLoaded:boolean;isAdmin:boolean;
  signInWithOIDC:()=>Promise<Session>;
  signInWithEmail:(input:{email:string;password:string})=>Promise<Session>;
  signUpWithEmail:(input:{name:string;email:string;password:string})=>Promise<Session>;
  signOnWithGoogle:()=>Promise<Session>;
  signOnWithMicrosoft:()=>Promise<Session>;
  signOut:()=>Promise<null>;refreshSession:()=>void;
};
const noop=async()=>null;
const AuthContext=createContext<AuthContextType>({session:null,isLoaded:false,isAdmin:false,
 signInWithOIDC:noop,signInWithEmail:noop,signUpWithEmail:noop,signOnWithGoogle:noop,signOnWithMicrosoft:noop,signOut:noop,refreshSession:()=>{}});
export const AuthProvider=({children}:{children:React.ReactNode})=>{
  const queryClient=useQueryClient();
  const [session,setSession]=useState<Session>(null);
  const [isLoaded,setIsLoaded]=useState(false);
  const refreshSession=useCallback(async()=>{
    try{
      const response=await fetch("/api/auth/session",{cache:"no-store"});
      if(!response.ok)throw new Error("Session unavailable");
      const {user}=await response.json();
      const orgSubdomain=getSubdomain();
      if(!user||!orgSubdomain){setSession(null);return;}
      const provision=await fetch("/api/user/upsert-user",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orgSubdomain})});
      if(!provision.ok)throw new Error("User provisioning failed");
      const data=await provision.json();
      for(const record of [data.user,data.org]){
        for(const key of ["createdAt","updatedAt"])if(typeof record?.[key]==="string")record[key]=new Date(record[key]);
      }
      setSession(data as Session);
      void queryClient.invalidateQueries();
    }catch{setSession(null);}finally{setIsLoaded(true);}
  },[queryClient]);
  useEffect(()=>{void refreshSession();},[refreshSession]);
  const signInWithOIDC=async()=>{
    const returnTo=window.location.pathname+window.location.search;
    window.location.assign("/api/auth/login?"+new URLSearchParams({returnTo}));
    return null;
  };
  const signOut=async()=>{
    const response=await fetch("/api/auth/logout",{method:"POST"});
    if(!response.ok)throw new Error("Sign out failed");
    queryClient.clear();setSession(null);
    const slug=getSubdomain();
    window.location.assign(slug?"/"+encodeURIComponent(slug):"/");
    return null;
  };
  return <AuthContext.Provider value={{session,isLoaded,isAdmin:session?.userOrg.role==="admin",
    signInWithOIDC,signInWithEmail:signInWithOIDC,signUpWithEmail:signInWithOIDC,
    signOnWithGoogle:signInWithOIDC,signOnWithMicrosoft:signInWithOIDC,signOut,refreshSession}}>
    {children}
  </AuthContext.Provider>;
};
export const useAuth=()=>useContext(AuthContext);
