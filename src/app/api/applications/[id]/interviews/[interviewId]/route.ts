import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

const schema=z.object({
  type:z.enum(["RECRUITER","TECHNICAL","BEHAVIORAL","CASE","OTHER"]).optional(),
  scheduledAt:z.coerce.date().nullable().optional(),
  location:z.string().trim().max(500).nullable().optional(),
  notes:z.string().max(10000).nullable().optional(),
}).strict().refine(data=>Object.keys(data).length>0,"At least one field is required.");

type Context={params:Promise<{id:string;interviewId:string}>};

export async function PATCH(request:Request,context:Context){
  if(!hasValidRequestOrigin(request))return NextResponse.json({ok:false,error:"Invalid request origin."},{status:403});
  if(!isJsonRequest(request))return NextResponse.json({ok:false,error:"JSON request required."},{status:415});

  const body = await readJsonBody(request, 16384);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  const user=await getCurrentUser();
  if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
  try{
    const {id,interviewId}=await context.params;
    const input=schema.parse(body.value);
    const existing=await prisma.interview.findFirst({where:{id:interviewId,applicationId:id,application:{userId:user.id}},select:{id:true}});
    if(!existing)return NextResponse.json({ok:false,error:"Interview not found."},{status:404});
    const interview=await prisma.interview.update({where:{id:interviewId},data:{
      ...(input.type!==undefined?{type:input.type}:{}),
      ...(input.scheduledAt!==undefined?{scheduledAt:input.scheduledAt}:{}),
      ...(input.location!==undefined?{location:input.location}:{}),
      ...(input.notes!==undefined?{notes:input.notes}:{}),
    }});
    return NextResponse.json({ok:true,interview});
  }catch(error){
    if(error instanceof z.ZodError)return NextResponse.json({ok:false,error:"Invalid interview update.",issues:error.issues},{status:400});
    return NextResponse.json({ok:false,error:"Unable to update interview."},{status:500});
  }
}

export async function DELETE(request:Request,context:Context){
  if(!hasValidRequestOrigin(request))return NextResponse.json({ok:false,error:"Invalid request origin."},{status:403});
  const user=await getCurrentUser();
  if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
  const {id,interviewId}=await context.params;
  const deleted=await prisma.interview.deleteMany({where:{id:interviewId,applicationId:id,application:{userId:user.id}}});
  if(deleted.count===0)return NextResponse.json({ok:false,error:"Interview not found."},{status:404});
  return NextResponse.json({ok:true});
}
