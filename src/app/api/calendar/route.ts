import {NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";
import {getCurrentUser} from "@/lib/auth/session";
import {buildCalendar} from "@/lib/calendar/ics";

export async function GET(){
 const user=await getCurrentUser();
 if(!user)return NextResponse.json({ok:false,error:"Authentication required."},{status:401});
 const [interviews,tasks]=await Promise.all([
  prisma.interview.findMany({where:{application:{userId:user.id},scheduledAt:{not:null}},include:{application:{select:{company:true,roleTitle:true}}},take:500}),
  prisma.careerTask.findMany({where:{userId:user.id,completedAt:null,dueAt:{not:null}},take:500})
 ]);
 const events=[
  ...interviews.filter(x=>x.scheduledAt).map(x=>({id:"interview-"+x.id,title:x.application.roleTitle+" — "+x.application.company+" ("+x.type.toLowerCase()+")",description:x.notes,location:x.location,start:x.scheduledAt!})),
  ...tasks.filter(x=>x.dueAt).map(x=>({id:"task-"+x.id,title:"Career task: "+x.title,description:x.description,start:x.dueAt!}))
 ];
 const calendar=buildCalendar(events);
 return new NextResponse(calendar,{headers:{"content-type":"text/calendar; charset=utf-8","content-disposition":"attachment; filename=\"careeros-calendar.ics\"","cache-control":"private, no-store"}});
}
