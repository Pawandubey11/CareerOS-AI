import { getCurrentUser } from "@/lib/auth/session";
import {NextResponse} from "next/server";
import {z} from "zod";
import {checkResumeText} from "@/lib/resume-guard";
const schema=z.object({text:z.string().max(30000)});
export async function POST(request:Request){
 const user = await getCurrentUser();
 if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });

 
 const user = await getCurrentUser();
 if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
try{const {text}=schema.parse(await request.json());return NextResponse.json(checkResumeText(text));}
 catch(error){if(error instanceof z.ZodError)return NextResponse.json({ok:false,error:"Resume text must be a string under 30,000 characters."},{status:400});return NextResponse.json({ok:false,error:"Unable to check resume."},{status:400});}
}
