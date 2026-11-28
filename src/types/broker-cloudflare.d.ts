declare module "cloudflare:workers" { export const env: { BROKER_AI?: { run(model:string,input:Record<string,unknown>):Promise<unknown> } }; }
