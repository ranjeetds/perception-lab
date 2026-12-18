import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {instruction,grade} from './protocol.mjs'
export {validate,grade} from './protocol.mjs'
export const models={DeepSeek:'deepseek-v4p1-flash-1214-ultrafast',Kimi:'kimi-k3p1-pro-ultrafast'}
export async function evaluate(input,index,name,signal){
 const source=input.pages[index], start=Date.now()
 const model=models[name]
 const prompt=JSON.stringify({buyer:input.persona,page:source,questions:input.checks.map((c,i)=>({id:i+1,question:c.question}))})
 let rows,error
 try{
 const raw=await ask(model,instruction,prompt,signal)
 rows=grade(raw,source,input.checks)
 }catch(e){
 error=signal.aborted?'Stopped':e.killed?'Timed out':'No valid response. Check Nexus access or retry.'
 rows=input.checks.map(c=>({question:c.question,state:'Error',reason:error}))
 }
 return {index,name,model,ms:Date.now()-start,rows,error}
}

export async function ask(model,instruction,prompt,signal){
 const job=promisify(execFile)('claude',['-p','--model',model,'--tools','','--strict-mcp-config','--no-session-persistence','--setting-sources','user','--system-prompt',instruction,'--output-format','json'],{signal,timeout:65000,env:{HOME:process.env.HOME,PATH:process.env.PATH,TERM:'dumb'}})
 job.child.stdin.on('error',()=>{})
 job.child.stdin.end(prompt)

 const {stdout}=await job
 const response=JSON.parse(stdout)
 if(response.is_error)throw Error()
 const raw=response.result.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'')
 return JSON.parse(raw)
}
