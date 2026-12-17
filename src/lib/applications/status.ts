export const APPLICATION_STAGES=["SAVED","PLANNING","APPLIED","ASSESSMENT","INTERVIEW","OFFER","REJECTED","WITHDRAWN"] as const;
export type ApplicationStage=typeof APPLICATION_STAGES[number];
const allowed:Record<ApplicationStage,ApplicationStage[]>={SAVED:["PLANNING","APPLIED","WITHDRAWN"],PLANNING:["SAVED","APPLIED","WITHDRAWN"],APPLIED:["ASSESSMENT","INTERVIEW","OFFER","REJECTED","WITHDRAWN"],ASSESSMENT:["INTERVIEW","OFFER","REJECTED","WITHDRAWN"],INTERVIEW:["ASSESSMENT","OFFER","REJECTED","WITHDRAWN"],OFFER:["REJECTED","WITHDRAWN"],REJECTED:["PLANNING"],WITHDRAWN:["PLANNING"]};
export function canTransition(from:ApplicationStage,to:ApplicationStage){return from===to||allowed[from].includes(to);}
export function transitionApplication(from:ApplicationStage,to:ApplicationStage){if(!canTransition(from,to))throw new Error("Invalid application status transition: "+from+" -> "+to);return {from,to,changed:from!==to,occurredAt:new Date().toISOString()};}
