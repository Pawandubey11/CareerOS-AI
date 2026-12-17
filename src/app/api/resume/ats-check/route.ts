import { getCurrentUser } from "@/lib/auth/session";
import {NextResponse} from "next/server";
import {z} from "zod";
import {analyzeAts} from "@/lib/resume/ats-check";
const schema=z.object({text:z.string().min(1).max(40000),jobDescription:z.string().max(12000).optional()});
export async function POST(request:Request){
 const user = await getCurrentUser();
 if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });

 
 const user = await getCurrentUser();
 if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
try{
  const {text,jobDescription}=schema.parse(await request.json());
  return NextResponse.json({ok:true,...analyzeAts(text,jobDescription)});
 }catch(error){
  if(error instanceof z.ZodError)return NextResponse.json({ok:false,error:"Resume text must be under 40,000 characters and job description under 12,000 characters."},{status:400});
  return NextResponse.json({ok:false,error:"Unable to check resume."},{status:400});
 }
}
