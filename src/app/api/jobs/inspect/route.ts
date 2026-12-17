import { getCurrentUser } from "@/lib/auth/session";
import {NextResponse} from "next/server";
import {z} from "zod";
import {inspectJobPosting} from "@/lib/security/posting-safety";
const schema=z.object({description:z.string().min(1).max(30000)});
export async function POST(request:Request){
 const user = await getCurrentUser();
 if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });

 const user = await getCurrentUser();
 if (!user) return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401 });
try{const {description}=schema.parse(await request.json());return NextResponse.json({ok:true,...inspectJobPosting(description)});}catch(error){if(error instanceof z.ZodError)return NextResponse.json({ok:false,error:"Description must be between 1 and 30,000 characters."},{status:400});return NextResponse.json({ok:false,error:"Unable to inspect posting."},{status:400});}}
