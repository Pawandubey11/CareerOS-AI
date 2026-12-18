import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasValidRequestOrigin, isJsonRequest, readJsonBody } from "@/lib/auth/request";

type Resource = "contacts" | "tasks" | "notes" | "stories";
type Delegate = {
  findMany(args: object): Promise<unknown[]>;
  create(args: object): Promise<unknown>;
};
const delegates = prisma as unknown as Record<string, Delegate>;
const model: Record<Resource, string> = { contacts: "careerContact", tasks: "careerTask", notes: "careerNote", stories: "interviewStory" };
const schemas: Record<Resource, z.ZodType> = {
  contacts: z.object({ name:z.string().trim().min(1).max(160), company:z.string().trim().max(160).optional(), role:z.string().trim().max(160).optional(), email:z.string().email().max(254).optional(), profileUrl:z.string().url().max(2048).optional(), notes:z.string().max(5000).optional() }).strict(),
  tasks: z.object({ title:z.string().trim().min(1).max(200), description:z.string().max(5000).optional(), dueAt:z.coerce.date().optional() }).strict(),
  notes: z.object({ title:z.string().trim().min(1).max(200), content:z.string().min(1).max(20000) }).strict(),
  stories: z.object({ title:z.string().trim().min(1).max(200), situation:z.string().min(1).max(5000), task:z.string().min(1).max(5000), action:z.string().min(1).max(8000), result:z.string().min(1).max(5000), skills:z.array(z.string().trim().min(1).max(80)).max(30).default([]) }).strict()
};
function getResource(value: string): Resource | null { return Object.hasOwn(model, value) ? value as Resource : null; }

export async function GET(_request: Request, context: { params: Promise<{ resource: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok:false,error:"Authentication required." },{status:401});
  const {resource: raw}=await context.params; const resource=getResource(raw);
  if (!resource) return NextResponse.json({ok:false,error:"Unknown workspace resource."},{status:404});
  const items=await delegates[model[resource]].findMany({where:{userId:user.id},orderBy:{updatedAt:"desc"},take:200});
  return NextResponse.json({ok:true,items});
}

export async function POST(request: Request, context: { params: Promise<{ resource: string }> }) {
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ok:false,error:"Invalid request origin."},{status:403});
  if (!isJsonRequest(request)) return NextResponse.json({ok:false,error:"JSON request required."},{status:415});
  const user=await getCurrentUser(); if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
  const body=await readJsonBody(request, 32_768); if(!body.ok)return NextResponse.json({ok:false,error:body.error},{status:body.status});
  const {resource:raw}=await context.params; const resource=getResource(raw);
  if(!resource)return NextResponse.json({ok:false,error:"Unknown workspace resource."},{status:404});
  const parsed=schemas[resource].safeParse(body.value);
  if(!parsed.success)return NextResponse.json({ok:false,error:"Invalid workspace item.",issues:parsed.error.issues},{status:400});
  const values=parsed.data as Record<string, unknown>;
  const item=await delegates[model[resource]].create({data:{...values,userId:user.id}});
  return NextResponse.json({ok:true,item},{status:201});
}
