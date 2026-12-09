import test from 'node:test';
import assert from 'node:assert/strict';
import {consultarCep,normalizarCep,montarEnderecoCep} from '../src/services/cep.ts';

test('CEP: formato, projeção, cache, inexistente e falha sem rede real',async t=>{
 assert.equal(normalizarCep('01001-000'),'01001000');
 assert.equal(normalizarCep('01001000'),'01001000');
 assert.equal(normalizarCep('01001abc000'),null);
 let chamadas=0;
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  chamadas++;
  assert.equal(opts.credentials,'omit');
  assert.equal(opts.referrerPolicy,'no-referrer');
  assert.equal(opts.headers.Authorization,undefined);
  if(url.endsWith('/01001000/json/'))return new Response(JSON.stringify({cep:'01001-000',logradouro:'Praça da Sé',bairro:'Sé',localidade:'São Paulo',uf:'SP',complemento:'lado ímpar',ibge:'3550308'}));
  if(url.endsWith('/99999999/json/'))return new Response(JSON.stringify({erro:'true'}));
  if(url.endsWith('/74000000/json/'))return new Response(JSON.stringify({cep:'74000-000',logradouro:'',bairro:'',localidade:'Goiânia',uf:'GO'}));
  if(url.endsWith('/11111111/json/'))return new Response(JSON.stringify({cep:'01001-000',logradouro:'Outro',bairro:'Outro',localidade:'São Paulo',uf:'SP'}));
  return new Response('',{status:503});
 });
 await assert.rejects(consultarCep('123'));
 assert.equal(chamadas,0);
 const a=await consultarCep('01001-000');
 assert.deepEqual(a,{cep:'01001000',logradouro:'Praça da Sé',bairro:'Sé',cidade:'São Paulo',uf:'SP'});
 a.logradouro='Alterado localmente';
 assert.equal((await consultarCep('01001000')).logradouro,'Praça da Sé');
 assert.equal(chamadas,1);
 assert.equal(await consultarCep('99999999'),null);
 assert.equal((await consultarCep('74000000')).logradouro,'');
 await assert.rejects(consultarCep('11111111'));
 await assert.rejects(consultarCep('22222222'));
 const ac=new AbortController();ac.abort();
 const antes=chamadas;
 await assert.rejects(consultarCep('01001000',ac.signal),{name:'AbortError'});
 assert.equal(chamadas,antes);
});

test('endereço completo mantém número e complemento informados pelo usuário',()=>{
 const d={cep:'01001000',logradouro:'Praça da Sé',bairro:'Sé',cidade:'São Paulo',uf:'SP'};
 assert.equal(montarEnderecoCep(d,' 100 ',' Sala 2 '),'Praça da Sé, 100, Sala 2, Sé, São Paulo - SP, CEP 01001-000');
 assert.equal(montarEnderecoCep({...d,logradouro:'',bairro:''},'',''),'São Paulo - SP, CEP 01001-000');
});
