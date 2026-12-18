import {NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/lib/prisma";
import {hashPassword} from "@/lib/auth/password";
import {hasValidRequestOrigin,isJsonRequest,readJsonBody} from "@/lib/auth/request";
import {digestAuthToken} from "@/lib/auth/tokens";
const schema=z.object({token:z.string().min(32).max(128),password:z.string().min(12).max(256)}).strict();
export async function POST(request:Request){
 if(!hasValidRequestOrigin(request))return NextResponse.json({ok:false,error:"Invalid request origin."},{status:403});
 if(!isJsonRequest(request))return NextResponse.json({ok:false,error:"JSON request required."},{status:415});
 const body=await readJsonBody(request,8192);if(!body.ok)return NextResponse.json({ok:false,error:body.error},{status:body.status});
 const parsed=schema.safeParse(body.value);if(!parsed.success)return NextResponse.json({ok:false,error:"Invalid reset details. Passwords must be at least 12 characters."},{status:400});
 const passwordHash=await hashPassword(parsed.data.password);
 const changed=await prisma.$transaction(async tx=>{
  const token=await tx.authToken.findFirst({where:{tokenHash:digestAuthToken(parsed.data.token),kind:"PASSWORD_RESET",expiresAt:{gt:new Date()}},select:{id:true,userId:true}});
  if(!token)return false;
  const consumed=await tx.authToken.deleteMany({where:{id:token.id,expiresAt:{gt:new Date()}}});
  if(consumed.count!==1)return false;
  await tx.user.update({where:{id:token.userId},data:{passwordHash:passwordHash}});
  await tx.authSession.deleteMany({where:{userId:token.userId}});
  await tx.authToken.deleteMany({where:{userId:token.userId}});
  return true;
 });
 if(!changed)return NextResponse.json({ok:false,error:"Invalid or expired reset link."},{status:400});
 return NextResponse.json({ok:true,message:"Password updated. All existing sessions have been signed out."});
}
