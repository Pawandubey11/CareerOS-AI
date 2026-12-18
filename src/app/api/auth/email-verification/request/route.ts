import {NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/lib/prisma";
import {hasValidRequestOrigin,isJsonRequest,readJsonBody} from "@/lib/auth/request";
import {authRateKey,consumeAuthAttempt} from "@/lib/auth/rate-limit";
import {issueAuthToken} from "@/lib/auth/tokens";
import {sendVerificationEmail} from "@/lib/auth/email";
const schema=z.object({email:z.string().trim().email().max(254)}).strict();
export async function POST(request:Request){
 if(!hasValidRequestOrigin(request))return NextResponse.json({ok:false,error:"Invalid request origin."},{status:403});
 if(!isJsonRequest(request))return NextResponse.json({ok:false,error:"JSON request required."},{status:415});
 const body=await readJsonBody(request,4096);if(!body.ok)return NextResponse.json({ok:false,error:body.error},{status:body.status});
 const parsed=schema.safeParse(body.value);if(!parsed.success)return NextResponse.json({ok:false,error:"Invalid email address."},{status:400});
 const email=parsed.data.email.toLowerCase();
 if(!(await consumeAuthAttempt(authRateKey("verify-email",email),4,60*60)))return NextResponse.json({ok:false,error:"Too many requests. Try again later."},{status:429});
 const user=await prisma.user.findUnique({where:{email},select:{id:true,emailVerifiedAt:true}});
 if(!user||user.emailVerifiedAt)return NextResponse.json({ok:true,message:"If the address needs verification, an email will be sent."},{status:202});
 try{
  const token=await issueAuthToken(user.id,"EMAIL_VERIFICATION",30);
  await sendVerificationEmail(email,token);
 }catch{return NextResponse.json({ok:false,error:"Email delivery is not configured or is temporarily unavailable."},{status:503});}
 return NextResponse.json({ok:true,message:"If the address needs verification, an email will be sent."},{status:202});
}
