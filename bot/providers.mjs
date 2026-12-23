// Only the server selects the adapter. A model name or chat message cannot select an endpoint.
export function ollama({host=process.env.OLLAMA_HOST_URL||'http://host.docker.internal:11434',request=fetch}={}){
  return {
    id:'ollama',label:'Ollama',defaultModel:process.env.GRIDBOT_MODEL||'qwen3:8b',
    async models(){
      const result=await request(host+'/api/tags',{signal:AbortSignal.timeout(5000),redirect:'error'});
      if(!result.ok)throw Error('Modellliste fehlt.');
      return (await result.json()).models.filter(m=>!m.remote_host&&!m.name.includes('cloud')).map(m=>m.name);
    },
    async complete({model,messages,signal}){
      if(!(await this.models()).includes(model))throw Error('Modell nicht verfügbar. Prüfe die GridBot-Einstellungen.');
      const body={model,messages,stream:false,options:{num_ctx:8192,num_predict:1100,temperature:0.2}};
      if(model.startsWith('gpt-oss'))body.think='low';
      else if(model.startsWith('qwen3'))body.think=false;
      const response=await request(host+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(body),signal,redirect:'error'});
      if(!response.ok)throw Error('Modell nicht verfügbar. Prüfe die GridBot-Einstellungen.');
      return (await response.json()).message?.content;
    }
  };
}
export const localProvider=ollama();
