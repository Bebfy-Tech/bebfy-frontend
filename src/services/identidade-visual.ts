import {saasClient} from './saasAuth';
export type IdentidadeVisual={corPrincipal:string;corSecundaria:string;tema:'ESCURO'|'CLARO';logoBase64:string|null;usarLogoImpressao:boolean};
export type IdentidadeAdmin=IdentidadeVisual&{empresaId:number;nomeFantasia:string;slug:string;revisao:number};
export type IdentidadePublica=Omit<IdentidadeAdmin,'revisao'>&{subdominio?:string|null;aparencia:Aparencia|null;ativos:AtivosMarca};
export const identidadePadrao=():IdentidadeVisual=>({corPrincipal:'#32DCA0',corSecundaria:'#AAB7C3',tema:'ESCURO',logoBase64:null,usarLogoImpressao:false});
export const logoSrc=(base64:string|null|undefined)=>base64&&base64.length<=87384&&/^[A-Za-z0-9+/]+={0,2}$/.test(base64)?'data:image/jpeg;base64,'+base64:null;
const rgb=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
const luminancia=(hex:string)=>rgb(hex).map(v=>v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4)).reduce((s,v,i)=>s+v*[0.2126,0.7152,0.0722][i],0);
export function textoContraste(hex:string){return luminancia(hex)>0.179?'#000000':'#FFFFFF';}
export const identidadeApi={
 consultar:(id:number)=>saasClient.get<IdentidadeAdmin>('/saas/admin/empresas/'+id+'/identidade-visual').then(r=>r.data),
 salvar:(id:number,d:IdentidadeVisual&{revisao:number})=>saasClient.put<IdentidadeAdmin>('/saas/admin/empresas/'+id+'/identidade-visual',d).then(r=>r.data)
};

export type Paleta={fundo:string;menu:string;painel:string;campo:string;texto:string;textoSecundario:string;borda:string};
export type Aparencia={escuro:Paleta;claro:Paleta;nomeExibicao:string;slogan:string;mensagemLogin:string;rodapeDocumento:string;fonte:'SISTEMA'|'ARIAL'|'VERDANA';tamanhoTexto:'COMPACTO'|'NORMAL'|'AMPLIADO';densidadeMenu:'COMPACTA'|'CONFORTAVEL';raio:'RETO'|'SUAVE'|'ARREDONDADO';estiloPainel:'CONTORNO'|'ELEVADO';layoutLogin:'CENTRAL'|'LATERAL';cabecalhoDocumento:'CENTRAL'|'ESQUERDA'};
export type ConfigAparencia=Pick<IdentidadeVisual,'corPrincipal'|'corSecundaria'|'tema'>&{aparencia:Aparencia};
export const tiposAtivo=['PRINCIPAL','HORIZONTAL','REDUZIDO','CLARO','ESCURO','IMPRESSAO','FAVICON'] as const;
export type TipoAtivo=typeof tiposAtivo[number];
export type ImagemMarca={mime:'image/png'|'image/jpeg';base64:string};
export type AtivosMarca=Partial<Record<TipoAtivo,ImagemMarca>>;
export const imagemMarcaSrc=(v?:ImagemMarca)=>v&&['image/png','image/jpeg'].includes(v.mime)&&v.base64.length<=87384&&/^[A-Za-z0-9+/]+={0,2}$/.test(v.base64)?'data:'+v.mime+';base64,'+v.base64:null;
export type Rascunho={token:string;baseRevisao:number;configuracao:ConfigAparencia;ativos:AtivosMarca;atualizadoEm:string};
export type Estudio={empresaId:number;nomeFantasia:string;slug:string;publicada:IdentidadeVisual&{revisao:number;aparencia:Aparencia|null;ativos:AtivosMarca};rascunho:Rascunho|null};
export type HistoricoAparencia={total:number;pagina:number;limite:number;itens:{revisao:number;publicadoPor:string;publicadoEm:string;arquivadoEm:string}[]};
const estudioRoot=(id:number)=>'/saas/admin/empresas/'+id+'/identidade-visual';
export const estudioApi={
 consultar:(id:number)=>saasClient.get<Estudio>(estudioRoot(id)+'/estudio').then(r=>r.data),
 rascunho:(id:number,d:{baseRevisao:number;token:string|null;configuracao:ConfigAparencia})=>saasClient.put<Rascunho>(estudioRoot(id)+'/rascunho',d).then(r=>r.data),
 ativo:(id:number,d:{token:string;baseRevisao:number;tipo:TipoAtivo;imagem:ImagemMarca|null})=>saasClient.put<Rascunho>(estudioRoot(id)+'/rascunho/ativo',d).then(r=>r.data),
 publicar:(id:number,d:{token:string;baseRevisao:number})=>saasClient.post(estudioRoot(id)+'/publicar',d).then(r=>r.data),
 descartar:(id:number,d:{token:string;baseRevisao:number})=>saasClient.post(estudioRoot(id)+'/descartar',d).then(r=>r.data),
 historico:(id:number,pagina:number)=>saasClient.get<HistoricoAparencia>(estudioRoot(id)+'/historico',{params:{pagina}}).then(r=>r.data),
 restaurar:(id:number,d:{token:string|null;baseRevisao:number;revisaoVersao:number})=>saasClient.post<Rascunho>(estudioRoot(id)+'/restaurar',d).then(r=>r.data)
};
export const aparenciaPadrao=():Aparencia=>({
 escuro:{fundo:'#121518',menu:'#191D22',painel:'#20262D',campo:'#252C35',texto:'#EFF3F6',textoSecundario:'#AAB7C3',borda:'#8795A5'},
 claro:{fundo:'#F4F5F7',menu:'#FFFFFF',painel:'#FFFFFF',campo:'#FFFFFF',texto:'#17212B',textoSecundario:'#475569',borda:'#64748B'},
 nomeExibicao:'',slogan:'',mensagemLogin:'',rodapeDocumento:'',fonte:'SISTEMA',tamanhoTexto:'NORMAL',densidadeMenu:'CONFORTAVEL',raio:'SUAVE',estiloPainel:'CONTORNO',layoutLogin:'LATERAL',cabecalhoDocumento:'CENTRAL'
});
export function contraste(a:string,b:string){const x=luminancia(a),y=luminancia(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)}
export function problemasContraste(a:Aparencia){
 const erros:string[]=[];
 for(const modo of ['escuro','claro'] as const){const t=a[modo];for(const campo of ['fundo','menu','painel','campo'] as const){if(contraste(t.texto,t[campo])<4.5)erros.push(modo+' · texto / '+campo);if(contraste(t.textoSecundario,t[campo])<4.5)erros.push(modo+' · texto secundário / '+campo);}if(contraste(t.borda,t.campo)<3)erros.push(modo+' · borda / campo');}
 return erros;
}
export const temasPremium=[
 {id:'bebfy',nome:'Bebfy Original',principal:'#32DCA0',secundaria:'#AAB7C3',modo:'ESCURO',cores:['#121518','#191D22','#20262D','#252C35']},
 {id:'gold',nome:'Black Gold',principal:'#D4AF37',secundaria:'#E9D9A7',modo:'ESCURO',cores:['#111111','#191919','#242424','#2B2B2B']},
 {id:'blue',nome:'Blue Corporate',principal:'#4385F5',secundaria:'#A7C7FF',modo:'ESCURO',cores:['#101925','#172337','#202C40','#25334A']},
 {id:'red',nome:'Red Premium',principal:'#E05252',secundaria:'#F0B5B5',modo:'ESCURO',cores:['#191315','#231A1D','#302328','#38292E']},
 {id:'purple',nome:'Purple Elite',principal:'#A078ED',secundaria:'#CBB7F7',modo:'ESCURO',cores:['#181321','#211A2D','#292239','#30283F']},
 {id:'white',nome:'Clean White',principal:'#334155',secundaria:'#64748B',modo:'CLARO',cores:['#121518','#191D22','#20262D','#252C35']}
] as const;
export function aplicarTemaPremium(id:string,atual:ConfigAparencia):ConfigAparencia{
 const t=temasPremium.find(x=>x.id===id);if(!t)return atual;
 const p=aparenciaPadrao(),[fundo,menu,painel,campo]=t.cores;
 return {...atual,corPrincipal:t.principal,corSecundaria:t.secundaria,tema:t.modo,aparencia:{...atual.aparencia,escuro:{...p.escuro,fundo,menu,painel,campo},claro:p.claro}};
}
// Canvas re-encoding strips imported metadata, maintains alpha and limits decoded dimensions.
export async function comprimirMarca(file:File,tipo:TipoAtivo):Promise<ImagemMarca>{
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024)throw new Error('Selecione PNG, JPG ou WebP de até 8 MB.');
 const b=await createImageBitmap(file);try{
  if(!b.width||!b.height||b.width*b.height>40000000)throw new Error('Dimensões da imagem muito grandes.');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw new Error('Não foi possível processar a imagem.');
  for(const n of (tipo==='FAVICON'?[64,48,32]:[640,480,360,256,160,96])){
   const s=Math.min(1,n/Math.max(b.width,b.height));canvas.width=Math.max(1,Math.round(b.width*s));canvas.height=Math.max(1,Math.round(b.height*s));ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(b,0,0,canvas.width,canvas.height);
   const base64=canvas.toDataURL('image/png').split(',')[1];if(base64&&base64.length<=87384&&Math.floor(base64.length*3/4)-(base64.endsWith('==')?2:base64.endsWith('=')?1:0)<=65536)return {mime:'image/png',base64};
  }
  throw new Error('Não foi possível compactar a imagem transparente até 64 KB.');
 }finally{b.close();}
}
