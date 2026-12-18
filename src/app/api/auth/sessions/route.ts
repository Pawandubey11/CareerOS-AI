import {createHash} from "node:crypto";
import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";
import {getCurrentUser,revokeCurrentSession} from "@/lib/auth/session";
import {hasValidRequestOrigin} from "@/lib/auth/request";
const COOKIE="careeros_session";
export async function GET(){
 const user=await getCurrentUser();if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
 const jar=await cookies();const token=jar.get(COOKIE)?.value;const tokenHash=token?createHash("sha256").update(token).digest("hex"):"";
 const sessions=await prisma.authSession.findMany({where:{userId:user.id,expiresAt:{gt:new Date()}},select:{id:true,createdAt:true,expiresAt:true},orderBy:{createdAt:"desc"},take:50});
 const currentId=await awaitCurrentId(tokenHash);
 return NextResponse.json({ok:true,sessions:sessions.map(s=>({...s,current:s.id===currentId}))});
}
async function awaitCurrentId(tokenHash:string){if(!tokenHash)return "";const row=await prisma.authSession.findUnique({where:{tokenHash},select:{id:true}});return row?.id??"";}
export async function DELETE(request:Request){
 if(!hasValidRequestOrigin(request))return NextResponse.json({ok:false,error:"Invalid request origin."},{status:403});
 const user=await getCurrentUser();if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
 await revokeCurrentSession();return NextResponse.json({ok:true});
}
