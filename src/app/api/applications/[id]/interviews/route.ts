import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

const schema=z.object({
  type:z.enum(["RECRUITER","TECHNICAL","BEHAVIORAL","CASE","OTHER"]).default("OTHER"),
  scheduledAt:z.coerce.date().optional(),
  location:z.string().trim().max(500).optional(),
  notes:z.string().max(10000).optional(),
}).strict();

type Context={params:Promise<{id:string}>};

export async function GET(_request:Request,context:Context){
  const user=await getCurrentUser();
  if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
  const {id}=await context.params;
  const application=await prisma.application.findFirst({where:{id,userId:user.id},select:{id:true}});
  if(!application)return NextResponse.json({ok:false,error:"Application not found."},{status:404});
  const interviews=await prisma.interview.findMany({where:{applicationId:id},orderBy:{scheduledAt:"asc"}});
  return NextResponse.json({ok:true,interviews});
}

export async function POST(request:Request,context:Context){
  if(!hasValidRequestOrigin(request))return NextResponse.json({ok:false,error:"Invalid request origin."},{status:403});
  if(!isJsonRequest(request))return NextResponse.json({ok:false,error:"JSON request required."},{status:415});

  const body = await readJsonBody(request, 16384);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  const user=await getCurrentUser();
  if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
  try{
    const {id}=await context.params;
    const input=schema.parse(body.value);
    const application=await prisma.application.findFirst({where:{id,userId:user.id},select:{id:true}});
    if(!application)return NextResponse.json({ok:false,error:"Application not found."},{status:404});
    const interview=await prisma.interview.create({data:{applicationId:id,type:input.type,scheduledAt:input.scheduledAt,location:input.location,notes:input.notes}});
    return NextResponse.json({ok:true,interview},{status:201});
  }catch(error){
    if(error instanceof z.ZodError)return NextResponse.json({ok:false,error:"Invalid interview details.",issues:error.issues},{status:400});
    return NextResponse.json({ok:false,error:"Unable to save interview."},{status:500});
  }
}
