import {createContext,useContext,useEffect,useMemo,useState} from 'react';
import type {CSSProperties,ReactNode} from 'react';
import axios from 'axios';
import {aparenciaPadrao,contraste,imagemMarcaSrc,logoSrc,textoContraste} from '../services/identidade-visual';
import type {IdentidadePublica,Aparencia,TipoAtivo} from '../services/identidade-visual';
import {BebfyBrand} from '../components/BebfyBrand';
import {registrarMarcaImpressao} from '../services/marca-impressao';
import './tenant-brand.css';
type Tema='dark'|'light';
type Marca={active:boolean;empresaId?:number;nome:string;aparencia:Aparencia;theme:Tema;toggleTheme:()=>void;style?:CSSProperties;logo:(area:'login'|'sidebar'|'reduzido'|'impressao')=>string|null};
const fallback:Marca={active:false,nome:'Bebfy',aparencia:aparenciaPadrao(),theme:'dark',toggleTheme:()=>{},logo:()=>null};
const Context=createContext<Marca>(fallback);
// Separate public client: never send a tenant JWT or administrative credentials to the branding endpoint.
const publico=axios.create({baseURL:import.meta.env.VITE_API_URL||'http://localhost:3000',timeout:10000});
const hex=(v:unknown):v is string=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
function visualValido(v:IdentidadePublica,slug:string){
 if(!v||(v.slug!==slug&&v.subdominio!==slug))return false;
 if(!v||!Number.isSafeInteger(v.empresaId)||typeof v.nomeFantasia!=='string'||!hex(v.corPrincipal)||!hex(v.corSecundaria)||!['CLARO','ESCURO'].includes(v.tema))return false;
 if(v.aparencia){for(const k of ['escuro','claro'] as const){const p=v.aparencia[k];if(!p||!['fundo','menu','painel','campo','texto','textoSecundario','borda'].every(x=>hex(p[x as keyof typeof p])))return false;}}
 return true;
}
export function TenantBrandProvider({slug,children}:{slug:string;children:ReactNode}){
 const [data,setData]=useState<IdentidadePublica|null>(null),[escolha,setEscolha]=useState<Tema|null>(null);
 useEffect(()=>{
  let alive=true,controller:AbortController|undefined,loading=false,last=0;
  const consultar=async()=>{if(loading||Date.now()-last<4000)return;loading=true;last=Date.now();controller=new AbortController();try{
   const {data:d}=await publico.get<IdentidadePublica>('/identidade-visual',{headers:{'x-tenant':slug},signal:controller.signal});
   if(alive)setData(visualValido(d,slug)?d:null);
  }catch(e){if(alive&&axios.isAxiosError(e)&&(e.response?.status===404||e.response?.status===403))setData(null);}
  finally{loading=false;}};
  void consultar();const focus=()=>{if(!document.hidden)void consultar()};
  const timer=window.setInterval(focus,60000);window.addEventListener('focus',focus);document.addEventListener('visibilitychange',focus);
  return()=>{alive=false;controller?.abort();window.clearInterval(timer);window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',focus)};
 },[slug]);
 const marca=useMemo<Marca>(()=>{
  if(!data)return fallback;
  const active=!!data.aparencia||!!data.logoBase64||Object.keys(data.ativos??{}).length>0||data.corPrincipal.toUpperCase()!=='#32DCA0'||data.corSecundaria.toUpperCase()!=='#AAB7C3'||data.tema==='CLARO';
  const a=data.aparencia??aparenciaPadrao(),theme=escolha??(data.tema==='CLARO'?'light':'dark'),p=a[theme==='light'?'claro':'escuro'];
  const prim=data.corPrincipal,sec=data.corSecundaria,ink=textoContraste(prim);
  // Use a readable accent for text/icons and a separate original brand color for filled buttons.
  const accent=contraste(prim,p.painel)>=4.5&&contraste(prim,p.menu)>=4.5&&contraste(prim,p.fundo)>=4.5?prim:p.texto;
  const fonte=a.fonte==='ARIAL'?'Arial,sans-serif':a.fonte==='VERDANA'?'Verdana,sans-serif':'DM Sans,system-ui,sans-serif';
  const style={'--brand-bg':p.fundo,'--brand-menu':p.menu,'--brand-panel':p.painel,'--brand-field':p.campo,'--brand-text':p.texto,'--brand-muted':p.textoSecundario,'--brand-border':p.borda,'--brand-primary':prim,'--brand-secondary':sec,'--brand-ink':ink,'--brand-accent':accent,'--brand-radius':a.raio==='RETO'?'0px':a.raio==='ARREDONDADO'?'14px':'7px','--brand-font':fonte,'--brand-size':a.tamanhoTexto==='COMPACTO'?'12px':a.tamanhoTexto==='AMPLIADO'?'14px':'13px','--brand-shadow':a.estiloPainel==='ELEVADO'?'0 4px 14px #0002':'none'} as CSSProperties;
  const logo=(area:'login'|'sidebar'|'reduzido'|'impressao')=>{
   const modo:TipoAtivo=theme==='dark'?'ESCURO':'CLARO';
   const ord:TipoAtivo[]=area==='impressao'?['IMPRESSAO','CLARO','PRINCIPAL']:area==='reduzido'?['REDUZIDO',modo,'PRINCIPAL']:area==='login'? [modo,'HORIZONTAL','PRINCIPAL']:['HORIZONTAL',modo,'PRINCIPAL'];
   return ord.map(k=>imagemMarcaSrc(data.ativos?.[k])).find(Boolean)??logoSrc(data.logoBase64);
  };
  return {active,empresaId:data.empresaId,nome:a.nomeExibicao||data.nomeFantasia,aparencia:a,theme,toggleTheme:()=>setEscolha(theme==='dark'?'light':'dark'),style:active?style:undefined,logo};
 },[data,escolha]);
 useEffect(()=>{
  if(!marca.active||!data)return;
  const prev=document.title;document.title=marca.nome+' · Bebfy';
  const src=imagemMarcaSrc(data.ativos?.FAVICON);
  const existing=document.querySelector<HTMLLinkElement>('link[rel="icon"]'),old=existing?.getAttribute('href');
  const link=existing??(src?document.createElement('link'):null);
  if(src&&link){link.rel='icon';link.href=src;if(!existing)document.head.appendChild(link);}
  return()=>{document.title=prev;if(src&&link){if(existing){if(old===null||old===undefined)link.removeAttribute('href');else link.setAttribute('href',old);}else link.remove();}};
 },[marca.active,marca.nome,data]);
 useEffect(()=>{return registrarMarcaImpressao(slug,marca.active&&data?data:null);},[slug,data,marca.active]);
 return <Context.Provider value={marca}>{children}</Context.Provider>;
}
export const useTenantBrand=()=>useContext(Context);
export function TenantBrandMark({area}:{area:'login'|'sidebar'}){
 const b=useTenantBrand(),src=b.logo(area);
 return src?<img className="bf-tenant-logo" src={src} alt={'Logotipo de '+b.nome}/>:<BebfyBrand light={b.theme==='dark'} compact/>;
}
