import {z} from "zod";
const responseSchema=z.object({choices:z.array(z.object({message:z.object({content:z.string()})})).min(1)});
export type AiRequest={system:string;user:string;temperature?:number};
export interface AiProvider{generate(request:AiRequest):Promise<string>}
export class OpenAiCompatibleProvider implements AiProvider{
 constructor(private readonly config:{baseUrl:string;apiKey:string;model:string}){}
 async generate(request:AiRequest){const endpoint=new URL(this.config.baseUrl.replace(/\\/+$/,"")+"/chat/completions");const response=await fetch(endpoint,{method:"POST",headers:{"content-type":"application/json","authorization":"Bearer "+this.config.apiKey},body:JSON.stringify({model:this.config.model,temperature:request.temperature??0.2,messages:[{role:"system",content:request.system},{role:"user",content:request.user}]}),signal:AbortSignal.timeout(45000),cache:"no-store"});if(!response.ok)throw new Error("AI provider request failed ("+response.status+").");const data=responseSchema.parse(await response.json());return data.choices[0].message.content;}
}
export function createAiProvider():AiProvider|null{const key=process.env.AI_API_KEY,baseUrl=process.env.AI_BASE_URL,model=process.env.AI_MODEL;if(!key||!baseUrl||!model)return null;const parsed=new URL(baseUrl);if(parsed.protocol!=="https:"&&parsed.hostname!=="localhost"&&parsed.hostname!=="127.0.0.1")throw new Error("AI endpoint must use HTTPS.");return new OpenAiCompatibleProvider({baseUrl:parsed.toString(),apiKey:key,model});}
