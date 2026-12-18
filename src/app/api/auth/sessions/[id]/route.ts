import {NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";
import {getCurrentUser} from "@/lib/auth/session";
import {hasValidRequestOrigin} from "@/lib/auth/request";
export async function DELETE(request:Request,context:{params:Promise<{id:string}>}){
 if(!hasValidRequestOrigin(request))return NextResponse.json({ok:false,error:"Invalid request origin."},{status:403});
 const user=await getCurrentUser();if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
 const {id}=await context.params;
 const result=await prisma.authSession.deleteMany({where:{id,userId:user.id}});
 return result.count?NextResponse.json({ok:true}):NextResponse.json({ok:false,error:"Session not found."},{status:404});
}
