import { getCurrentUser } from "@/lib/auth/session";
import {NextResponse} from "next/server";
import {z} from "zod";
import {deduplicateJobs} from "@/lib/jobs/deduplicate";
const schema=z.object({jobs:z.array(z.object({id:z.string().min(1).max(100),company:z.string().min(1).max(120),title:z.string().min(1).max(160),location:z.string().max(120).optional().nullable(),url:z.string().max(2000).optional().nullable(),requisitionId:z.string().max(100).optional().nullable(),postedAt:z.string().optional().nullable()})).max(500)});
export async function POST(request:Request){
 const user = await getCurrentUser();
 if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });

 const user = await getCurrentUser();
 if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
try{const body=schema.parse(await request.json());return NextResponse.json({ok:true,groups:deduplicateJobs(body.jobs)});}catch(error){if(error instanceof z.ZodError)return NextResponse.json({ok:false,error:"Invalid job list",issues:error.issues},{status:400});return NextResponse.json({ok:false,error:"Unable to deduplicate jobs."},{status:400});}}
