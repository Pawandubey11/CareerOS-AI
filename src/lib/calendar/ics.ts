export type CalendarEvent={id:string;title:string;description?:string|null;location?:string|null;start:Date;end?:Date|null};
const escapeText=(value:string)=>value.replace(/\\/g,"\\\\").replace(/\r?\n/g,"\\n").replace(/,/g,"\\,").replace(/;/g,"\\;");
const stamp=(date:Date)=>date.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
export function buildCalendar(events:CalendarEvent[],now=new Date()):string{
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//CareerOS AI//Career Calendar//EN","CALSCALE:GREGORIAN","METHOD:PUBLISH"];
 for(const event of events){
  lines.push("BEGIN:VEVENT","UID:"+escapeText(event.id)+"@careeros.local","DTSTAMP:"+stamp(now),"DTSTART:"+stamp(event.start),"DTEND:"+stamp(event.end??new Date(event.start.getTime()+30*60*1000)),"SUMMARY:"+escapeText(event.title));
  if(event.description)lines.push("DESCRIPTION:"+escapeText(event.description));
  if(event.location)lines.push("LOCATION:"+escapeText(event.location));
  lines.push("END:VEVENT");
 }
 lines.push("END:VCALENDAR");
 return lines.join("\r\n")+"\r\n";
}
