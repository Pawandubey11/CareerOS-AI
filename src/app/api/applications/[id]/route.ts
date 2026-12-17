import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";
import { canTransition, type ApplicationStage } from "@/lib/applications/status";

const schema=z.object({
  company:z.string().trim().min(1).max(160).optional(),
  roleTitle:z.string().trim().min(1).max(180).optional(),
  jobUrl:z.string().trim().url().max(2048).nullable().optional(),
  status:z.enum(["SAVED","PLANNING","APPLIED","ASSESSMENT","INTERVIEW","OFFER","REJECTED","WITHDRAWN"]).optional(),
  notes:z.string().max(10000).nullable().optional(),
  nextAction:z.string().trim().max(500).nullable().optional(),
  nextActionAt:z.coerce.date().nullable().optional(),
  appliedAt:z.coerce.date().nullable().optional(),
}).strict().refine(data=>Object.keys(data).length>0,"At least one field is required.");

type Context={params:Promise<{id:string}>};

export async function PATCH(request:Request,context:Context) {
  if(!hasValidRequestOrigin(request))return NextResponse.json({ok:false,error:"Invalid request origin."},{status:403});
  if(!isJsonRequest(request))return NextResponse.json({ok:false,error:"JSON request required."},{status:415});

  const body = await readJsonBody(request, 16384);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  const user=await getCurrentUser();
  if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
  try {
    const {id}=await context.params;
    const input=schema.parse(body.value);
    const result=await prisma.$transaction(async tx=>{
      const current=await tx.application.findFirst({where:{id,userId:user.id}});
      if(!current)return null;
      if(input.status && !canTransition(current.status as ApplicationStage,input.status as ApplicationStage)) {
        return {conflict:true as const};
      }
      const data={
        ...(input.company!==undefined?{company:input.company}:{}),
        ...(input.roleTitle!==undefined?{roleTitle:input.roleTitle}:{}),
        ...(input.jobUrl!==undefined?{jobUrl:input.jobUrl}:{}),
        ...(input.notes!==undefined?{notes:input.notes}:{}),
        ...(input.nextAction!==undefined?{nextAction:input.nextAction}:{}),
        ...(input.nextActionAt!==undefined?{nextActionAt:input.nextActionAt}:{}),
        ...(input.appliedAt!==undefined?{appliedAt:input.appliedAt}:{}),
        ...(input.status!==undefined?{status:input.status}:{}),
      };
      const changed=await tx.application.updateMany({where:{id,userId:user.id,status:current.status,updatedAt:current.updatedAt},data});
      if(changed.count!==1)return {conflict:true as const};
      if(input.status && input.status!==current.status) {
        await tx.applicationEvent.create({data:{applicationId:id,fromStatus:current.status,toStatus:input.status,note:"Status updated"}});
      }
      const application=await tx.application.findFirst({where:{id,userId:user.id},include:{events:{orderBy:{occurredAt:"desc"},take:20},interviews:true}});
      return {application};
    });
    if(!result)return NextResponse.json({ok:false,error:"Application not found."},{status:404});
    if("conflict" in result)return NextResponse.json({ok:false,error:"Application changed concurrently or status transition is not allowed."},{status:409});
    return NextResponse.json({ok:true,application:result.application});
  } catch(error) {
    if(error instanceof z.ZodError)return NextResponse.json({ok:false,error:"Invalid application update.",issues:error.issues},{status:400});
    return NextResponse.json({ok:false,error:"Unable to update application."},{status:500});
  }
}

export async function DELETE(request:Request,context:Context) {
  if(!hasValidRequestOrigin(request))return NextResponse.json({ok:false,error:"Invalid request origin."},{status:403});
  const user=await getCurrentUser();
  if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
  const {id}=await context.params;
  const deleted=await prisma.application.deleteMany({where:{id,userId:user.id}});
  if(deleted.count===0)return NextResponse.json({ok:false,error:"Application not found."},{status:404});
  return NextResponse.json({ok:true});
}
