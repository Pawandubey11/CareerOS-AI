import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

type Resource = "contacts" | "tasks" | "notes" | "stories";
type Delegate = {
  updateMany(args: object): Promise<{count:number}>;
  deleteMany(args: object): Promise<{count:number}>;
};
const delegates=prisma as unknown as Record<string,Delegate>;
const model:Record<Resource,string>={contacts:"careerContact",tasks:"careerTask",notes:"careerNote",stories:"interviewStory"};
const schemas:Record<Resource,z.ZodType>={
 contacts:z.object({name:z.string().trim().min(1).max(160).optional(),company:z.string().trim().max(160).nullable().optional(),role:z.string().trim().max(160).nullable().optional(),email:z.string().email().max(254).nullable().optional(),profileUrl:z.string().url().max(2048).nullable().optional(),notes:z.string().max(5000).nullable().optional()}).strict().refine(x=>Object.keys(x).length>0),
 tasks:z.object({title:z.string().trim().min(1).max(200).optional(),description:z.string().max(5000).nullable().optional(),dueAt:z.coerce.date().nullable().optional(),completedAt:z.coerce.date().nullable().optional()}).strict().refine(x=>Object.keys(x).length>0),
 notes:z.object({title:z.string().trim().min(1).max(200).optional(),content:z.string().min(1).max(20000).optional()}).strict().refine(x=>Object.keys(x).length>0),
 stories:z.object({title:z.string().trim().min(1).max(200).optional(),situation:z.string().min(1).max(5000).optional(),task:z.string().min(1).max(5000).optional(),action:z.string().min(1).max(8000).optional(),result:z.string().min(1).max(5000).optional(),skills:z.array(z.string().trim().min(1).max(80)).max(30).optional()}).strict().refine(x=>Object.keys(x).length>0)
};
function getResource(value:string):Resource|null{return Object.hasOwn(model,value)?value as Resource:null;}

export async function PATCH(request:Request,context:{params:Promise<{resource:string;id:string}>}){
 if(!hasValidRequestOrigin(request))return NextResponse.json({ok:false,error:"Invalid request origin."},{status:403});
 if(!isJsonRequest(request))return NextResponse.json({ok:false,error:"JSON request required."},{status:415});
 const user=await getCurrentUser();if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
 const body=await readJsonBody(request,32_768);if(!body.ok)return NextResponse.json({ok:false,error:body.error},{status:body.status});
 const {resource:raw,id}=await context.params;const resource=getResource(raw);if(!resource)return NextResponse.json({ok:false,error:"Unknown workspace resource."},{status:404});
 const parsed=schemas[resource].safeParse(body.value);if(!parsed.success)return NextResponse.json({ok:false,error:"Invalid workspace update.",issues:parsed.error.issues},{status:400});
 const result=await delegates[model[resource]].updateMany({where:{id,userId:user.id},data:parsed.data});
 return result.count?NextResponse.json({ok:true}):NextResponse.json({ok:false,error:"Item not found."},{status:404});
}

export async function DELETE(request:Request,context:{params:Promise<{resource:string;id:string}>}){
 if(!hasValidRequestOrigin(request))return NextResponse.json({ok:false,error:"Invalid request origin."},{status:403});
 const user=await getCurrentUser();if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
 const {resource:raw,id}=await context.params;const resource=getResource(raw);if(!resource)return NextResponse.json({ok:false,error:"Unknown workspace resource."},{status:404});
 const result=await delegates[model[resource]].deleteMany({where:{id,userId:user.id}});
 return result.count?NextResponse.json({ok:true}):NextResponse.json({ok:false,error:"Item not found."},{status:404});
}
