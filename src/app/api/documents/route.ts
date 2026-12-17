import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

const schema=z.object({
  kind:z.enum(["RESUME","COVER_LETTER","PORTFOLIO","OTHER"]).default("RESUME"),
  title:z.string().trim().min(1).max(180),
  contentText:z.string().max(100000).default(""),
}).strict();

export async function GET(){
  const user=await getCurrentUser();
  if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
  const documents=await prisma.careerDocument.findMany({where:{userId:user.id},select:{id:true,kind:true,title:true,version:true,mimeType:true,createdAt:true,updatedAt:true,contentText:true},orderBy:{updatedAt:"desc"},take:100});
  return NextResponse.json({ok:true,documents});
}

export async function POST(request:Request){
  if(!hasValidRequestOrigin(request))return NextResponse.json({ok:false,error:"Invalid request origin."},{status:403});
  if(!isJsonRequest(request))return NextResponse.json({ok:false,error:"JSON request required."},{status:415});

  const body = await readJsonBody(request, 120000);
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: body.status });
  const user=await getCurrentUser();
  if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
  try{
    const input=schema.parse(body.value);
    const document=await prisma.careerDocument.create({data:{userId:user.id,kind:input.kind,title:input.title,contentText:input.contentText}});
    return NextResponse.json({ok:true,document},{status:201});
  }catch(error){
    if(error instanceof z.ZodError)return NextResponse.json({ok:false,error:"Invalid document.",issues:error.issues},{status:400});
    return NextResponse.json({ok:false,error:"Unable to save document."},{status:500});
  }
}
