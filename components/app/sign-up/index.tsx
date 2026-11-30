"use client";
import { SignIn } from "../sign-in";
import type {Session} from "@/hooks/use-auth";
import type {Method} from "../sign-up-in";
export function SignUp(props:{onSuccess:(session:Session)=>void;onSelectedMethodChange?:(method:Method)=>void}){
 return <SignIn {...props}/>;
}
