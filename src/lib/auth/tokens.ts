import {createHash,randomBytes} from "node:crypto";
import {prisma} from "@/lib/prisma";
export function digestAuthToken(token:string):string{return createHash("sha256").update(token).digest("hex");}
export async function issueAuthToken(userId:string,kind:"EMAIL_VERIFICATION"|"PASSWORD_RESET",ttlMinutes:number):Promise<string>{
 const token=randomBytes(32).toString("base64url");
 await prisma.$transaction(async tx=>{
  await tx.authToken.deleteMany({where:{userId,kind}});
  await tx.authToken.create({data:{userId,kind,tokenHash:digestAuthToken(token),expiresAt:new Date(Date.now()+ttlMinutes*60_000)}});
 });
 return token;
}
