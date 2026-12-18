import nodemailer from "nodemailer";

export function isAuthEmailConfigured():boolean{return Boolean(process.env.SMTP_HOST?.trim()&&process.env.SMTP_FROM?.trim());}
function config(){
 const host=process.env.SMTP_HOST?.trim();
 const from=process.env.SMTP_FROM?.trim();
 const port=Number(process.env.SMTP_PORT||587);
 if(!host||!from||!Number.isInteger(port)||port<1||port>65535)throw new Error("SMTP email delivery is not configured.");
 const user=process.env.SMTP_USER;
 const pass=process.env.SMTP_PASS;
 return {host,from,port,user,pass};
}
function appUrl(path:string,token:string):string{
 const base=new URL(process.env.NEXT_PUBLIC_APP_URL||process.env.APP_ORIGIN||"http://localhost:3000");
 if(process.env.NODE_ENV==="production"&&base.protocol!=="https:")throw new Error("Account email links must use HTTPS in production.");
 const url=new URL(path,base);url.searchParams.set("token",token);return url.toString();
}
async function deliver(to:string,subject:string,text:string){
 const cfg=config();
 const transport=nodemailer.createTransport({host:cfg.host,port:cfg.port,secure:cfg.port===465,requireTLS:cfg.port!==465,auth:cfg.user&&cfg.pass?{user:cfg.user,pass:cfg.pass}:undefined});
 await transport.sendMail({from:cfg.from,to,subject,text});
}
export async function sendVerificationEmail(to:string,token:string){
 const link=appUrl("/verify-email",token);
 await deliver(to,"Verify your CareerOS email","Confirm your email address using this link (valid for 30 minutes):\n\n"+link+"\n\nIf you did not request this, ignore this email.");
}
export async function sendPasswordResetEmail(to:string,token:string){
 const link=appUrl("/reset-password",token);
 await deliver(to,"Reset your CareerOS password","Use this one-time link to choose a new password (valid for 30 minutes):\n\n"+link+"\n\nIf you did not request this, ignore this email.");
}
