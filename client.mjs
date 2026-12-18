// Framework-independent client. Inject a same-origin transport when embedding.
export async function experiment(input,{signal,onUpdate=()=>{},transport=fetch,url='/api/v1/experiments'}={}){
 const response=await transport(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal})
 if(!response.ok)throw Error((await response.text()).slice(0,120))
 const stream=response.body.pipeThrough(new TextDecoderStream()).getReader()
 let buffer='',done=false,results=[]
 while(true){
 const chunk=await stream.read();if(chunk.done)break
 buffer+=chunk.value
 const lines=buffer.split('\n');buffer=lines.pop()
 for(const line of lines){
 const e=JSON.parse(line)
 if(e.type==='failure')throw Error(e.message)
 if(e.type==='source')input=e.input
 if(e.type==='result')results.push(e)
 if(e.type==='done')done=true
 onUpdate(e)
 }
 }
 if(!done||results.length!==input.pages.length*2)throw Error('Incomplete stream. Retry the test.')
 return results
}
