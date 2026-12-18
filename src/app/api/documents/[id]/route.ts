import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";
import { deletePrivateObject } from "@/lib/storage/private-objects";

const schema=z.object({
  kind:z.enum(["RESUME","COVER_LETTER","PORTFOLIO","OTHER"]).optional(),
  title:z.string().trim().min(1).max(180).optional(),
  contentText:z.string().max(100000).optional(),
}).strict().refine(data=>Object.keys(data).length>0,"At least one field is required.");
type Context={params:Promise<{id:string}>};

export async function GET(_request:Request,context:Context){
  const user=await getCurrentUser();
  if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
  const {id}=await context.params;
  const document=await prisma.careerDocument.findFirst({
    where:{id,userId:user.id},
    select:{id:true,kind:true,title:true,contentText:true,mimeType:true,version:true,createdAt:true,updatedAt:true},
  });
  if(!document)return NextResponse.json({ok:false,error:"Document not found."},{status:404});
  return NextResponse.json({ok:true,document});
}

export async function PATCH(request:Request,context:Context){
  if(!hasValidRequestOrigin(request))return NextResponse.json({ok:false,error:"Invalid request origin."},{status:403});
  if(!isJsonRequest(request))return NextResponse.json({ok:false,error:"JSON request required."},{status:415});
  const user=await getCurrentUser();
  if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
  const body = await readJsonBody(request, 120000);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  try{
    const {id}=await context.params;
    const input=schema.parse(body.value);
    const changed=await prisma.careerDocument.updateMany({where:{id,userId:user.id},data:{
      ...(input.kind!==undefined?{kind:input.kind}:{}),
      ...(input.title!==undefined?{title:input.title}:{}),
      ...(input.contentText!==undefined?{contentText:input.contentText}:{}),
      version:{increment:1},
    }});
    if(changed.count===0)return NextResponse.json({ok:false,error:"Document not found."},{status:404});
    const document=await prisma.careerDocument.findFirst({where:{id,userId:user.id}});
    return NextResponse.json({ok:true,document});
  }catch(error){
    if(error instanceof z.ZodError)return NextResponse.json({ok:false,error:"Invalid document update.",issues:error.issues},{status:400});
    return NextResponse.json({ok:false,error:"Unable to update document."},{status:500});
  }
}

export async function DELETE(request:Request,context:Context){
  if(!hasValidRequestOrigin(request))return NextResponse.json({ok:false,error:"Invalid request origin."},{status:403});
  const user=await getCurrentUser();
  if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
  const {id}=await context.params;
  const document=await prisma.careerDocument.findFirst({where:{id,userId:user.id},select:{storageKey:true}});
  if(!document)return NextResponse.json({ok:false,error:"Document not found."},{status:404});
  const deleted=await prisma.careerDocument.deleteMany({where:{id,userId:user.id}});
  if(deleted.count===0)return NextResponse.json({ok:false,error:"Document not found."},{status:404});
  if(document.storageKey){
    try{await deletePrivateObject(document.storageKey);}
    catch{return NextResponse.json({ok:true,storageCleanupPending:true});}
  }
  return NextResponse.json({ok:true});
}
