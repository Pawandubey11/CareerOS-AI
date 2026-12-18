import {NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/lib/prisma";
import {hasValidRequestOrigin,isJsonRequest,readJsonBody} from "@/lib/auth/request";
import {digestAuthToken} from "@/lib/auth/tokens";
const schema=z.object({token:z.string().min(32).max(128)}).strict();
export async function POST(request:Request){
 if(!hasValidRequestOrigin(request))return NextResponse.json({ok:false,error:"Invalid request origin."},{status:403});
 if(!isJsonRequest(request))return NextResponse.json({ok:false,error:"JSON request required."},{status:415});
 const body=await readJsonBody(request,4096);if(!body.ok)return NextResponse.json({ok:false,error:body.error},{status:body.status});
 const parsed=schema.safeParse(body.value);if(!parsed.success)return NextResponse.json({ok:false,error:"Invalid or expired verification link."},{status:400});
 const result=await prisma.$transaction(async tx=>{
  const token=await tx.authToken.findFirst({where:{tokenHash:digestAuthToken(parsed.data.token),kind:"EMAIL_VERIFICATION",expiresAt:{gt:new Date()}},select:{id:true,userId:true}});
  if(!token)return false;
  const consumed=await tx.authToken.deleteMany({where:{id:token.id,expiresAt:{gt:new Date()}}});
  if(consumed.count!==1)return false;
  await tx.user.update({where:{id:token.userId},data:{emailVerifiedAt:new Date()}});
  await tx.authToken.deleteMany({where:{userId:token.userId,kind:"EMAIL_VERIFICATION"}});
  return true;
 });
 if(!result)return NextResponse.json({ok:false,error:"Invalid or expired verification link."},{status:400});
 return NextResponse.json({ok:true,message:"Email address verified. You can now sign in."});
}
