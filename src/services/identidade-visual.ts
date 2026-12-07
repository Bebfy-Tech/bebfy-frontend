import {saasClient} from './saasAuth';
export type IdentidadeVisual={corPrincipal:string;corSecundaria:string;tema:'ESCURO'|'CLARO';logoBase64:string|null;usarLogoImpressao:boolean};
export type IdentidadeAdmin=IdentidadeVisual&{empresaId:number;nomeFantasia:string;slug:string;revisao:number};
export type IdentidadePublica=Omit<IdentidadeAdmin,'revisao'>;
export const identidadePadrao=():IdentidadeVisual=>({corPrincipal:'#32DCA0',corSecundaria:'#AAB7C3',tema:'ESCURO',logoBase64:null,usarLogoImpressao:false});
export const logoSrc=(base64:string|null|undefined)=>base64&&base64.length<=87384&&/^[A-Za-z0-9+/]+={0,2}$/.test(base64)?'data:image/jpeg;base64,'+base64:null;
const rgb=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
const luminancia=(hex:string)=>rgb(hex).map(v=>v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4)).reduce((s,v,i)=>s+v*[0.2126,0.7152,0.0722][i],0);
export function textoContraste(hex:string){return luminancia(hex)>0.179?'#000000':'#FFFFFF';}
export const identidadeApi={
 consultar:(id:number)=>saasClient.get<IdentidadeAdmin>('/saas/admin/empresas/'+id+'/identidade-visual').then(r=>r.data),
 salvar:(id:number,d:IdentidadeVisual&{revisao:number})=>saasClient.put<IdentidadeAdmin>('/saas/admin/empresas/'+id+'/identidade-visual',d).then(r=>r.data)
};
