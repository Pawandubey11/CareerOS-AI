import {NextResponse} from "next/server";
import {z} from "zod";
import {checkAtsStructure} from "@/lib/resume/ats-check";
const schema=z.object({text:z.string().min(1).max(40000)});
export async function POST(request:Request){try{const {text}=schema.parse(await request.json());return NextResponse.json({ok:true,...checkAtsStructure(text)});}catch(error){if(error instanceof z.ZodError)return NextResponse.json({ok:false,error:"Resume text must be under 40,000 characters."},{status:400});return NextResponse.json({ok:false,error:"Unable to check resume."},{status:400});}}
