/*! ModernBlog · https://github.com/XJTLUmedia/Modernblog
MIT License

Copyright (c) 2026 XJTLUmedia

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

MIT License

Copyright (c) Emotion team and other contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

BSD 3-Clause License

Copyright (c) 2017 Google LLC. All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
BSD 3-Clause License

Copyright (c) 2017 Google LLC. All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

MIT License

Copyright (c) 2026 Open Spaced Repetition

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

MIT License

Copyright (c) Fabian Hiller

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

*/
"use strict";(()=>{/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */var Y=globalThis,ee=Y.ShadowRoot&&(Y.ShadyCSS===void 0||Y.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,we=Symbol(),Qe=new WeakMap,U=class{constructor(e,t,n){if(this._$cssResult$=!0,n!==we)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(ee&&e===void 0){let n=t!==void 0&&t.length===1;n&&(e=Qe.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),n&&Qe.set(t,e))}return e}toString(){return this.cssText}},Ye=i=>new U(typeof i=="string"?i:i+"",void 0,we),Ae=(i,...e)=>{let t=i.length===1?i[0]:e.reduce((n,s,r)=>n+(u=>{if(u._$cssResult$===!0)return u.cssText;if(typeof u=="number")return u;throw Error("Value passed to 'css' function must be a 'css' function result: "+u+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(s)+i[r+1],i[0]);return new U(t,i,we)},et=(i,e)=>{if(ee)i.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let n=document.createElement("style"),s=Y.litNonce;s!==void 0&&n.setAttribute("nonce",s),n.textContent=t.cssText,i.appendChild(n)}},Ee=ee?i=>i:i=>i instanceof CSSStyleSheet?(e=>{let t="";for(let n of e.cssRules)t+=n.cssText;return Ye(t)})(i):i;/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */var{is:Ot,defineProperty:Nt,getOwnPropertyDescriptor:qt,getOwnPropertyNames:Pt,getOwnPropertySymbols:Rt,getPrototypeOf:zt}=Object,te=globalThis,tt=te.trustedTypes,jt=tt?tt.emptyScript:"",Tt=te.reactiveElementPolyfillSupport,H=(i,e)=>i,$e={toAttribute(i,e){switch(e){case Boolean:i=i?jt:null;break;case Object:case Array:i=i==null?i:JSON.stringify(i)}return i},fromAttribute(i,e){let t=i;switch(e){case Boolean:t=i!==null;break;case Number:t=i===null?null:Number(i);break;case Object:case Array:try{t=JSON.parse(i)}catch{t=null}}return t}},it=(i,e)=>!Ot(i,e),nt={attribute:!0,type:String,converter:$e,reflect:!1,useDefault:!1,hasChanged:it};Symbol.metadata??=Symbol("metadata"),te.litPropertyMetadata??=new WeakMap;var E=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=nt){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),s=this.getPropertyDescriptor(e,n,t);s!==void 0&&Nt(this.prototype,e,s)}}static getPropertyDescriptor(e,t,n){let{get:s,set:r}=qt(this.prototype,e)??{get(){return this[t]},set(u){this[t]=u}};return{get:s,set(u){let o=s?.call(this);r?.call(this,u),this.requestUpdate(e,o,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??nt}static _$Ei(){if(this.hasOwnProperty(H("elementProperties")))return;let e=zt(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(H("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(H("properties"))){let t=this.properties,n=[...Pt(t),...Rt(t)];for(let s of n)this.createProperty(s,t[s])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[n,s]of t)this.elementProperties.set(n,s)}this._$Eh=new Map;for(let[t,n]of this.elementProperties){let s=this._$Eu(t,n);s!==void 0&&this._$Eh.set(s,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let s of n)t.unshift(Ee(s))}else e!==void 0&&t.push(Ee(e));return t}static _$Eu(e,t){let n=t.attribute;return n===!1?void 0:typeof n=="string"?n:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return et(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),s=this.constructor._$Eu(e,n);if(s!==void 0&&n.reflect===!0){let r=(n.converter?.toAttribute!==void 0?n.converter:$e).toAttribute(t,n.type);this._$Em=e,r==null?this.removeAttribute(s):this.setAttribute(s,r),this._$Em=null}}_$AK(e,t){let n=this.constructor,s=n._$Eh.get(e);if(s!==void 0&&this._$Em!==s){let r=n.getPropertyOptions(s),u=typeof r.converter=="function"?{fromAttribute:r.converter}:r.converter?.fromAttribute!==void 0?r.converter:$e;this._$Em=s;let o=u.fromAttribute(t,r.type);this[s]=o??this._$Ej?.get(s)??o,this._$Em=null}}requestUpdate(e,t,n,s=!1,r){if(e!==void 0){let u=this.constructor;if(s===!1&&(r=this[e]),n??=u.getPropertyOptions(e),!((n.hasChanged??it)(r,t)||n.useDefault&&n.reflect&&r===this._$Ej?.get(e)&&!this.hasAttribute(u._$Eu(e,n))))return;this.C(e,t,n)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:s,wrapped:r},u){n&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,u??t??this[e]),r!==!0||u!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),s===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[s,r]of this._$Ep)this[s]=r;this._$Ep=void 0}let n=this.constructor.elementProperties;if(n.size>0)for(let[s,r]of n){let{wrapped:u}=r,o=this[s];u!==!0||this._$AL.has(s)||o===void 0||this.C(s,void 0,r,o)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(n=>n.hostUpdate?.()),this.update(t)):this._$EM()}catch(n){throw e=!1,this._$EM(),n}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};E.elementStyles=[],E.shadowRootOptions={mode:"open"},E[H("elementProperties")]=new Map,E[H("finalized")]=new Map,Tt?.({ReactiveElement:E}),(te.reactiveElementVersions??=[]).push("2.1.2");/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */var Me=globalThis,st=i=>i,ne=Me.trustedTypes,rt=ne?ne.createPolicy("lit-html",{createHTML:i=>i}):void 0,Ce="$lit$",$=`lit$${Math.random().toFixed(9).slice(2)}$`,De="?"+$,Ft=`<${De}>`,O=document,B=()=>O.createComment(""),V=i=>i===null||typeof i!="object"&&typeof i!="function",Ie=Array.isArray,ft=i=>Ie(i)||typeof i?.[Symbol.iterator]=="function",Se=`[ 	
\f\r]`,G=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,ut=/-->/g,ot=/>/g,D=RegExp(`>|${Se}(?:([^\\s"'>=/]+)(${Se}*=${Se}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),lt=/'/g,at=/"/g,pt=/^(?:script|style|textarea|title)$/i,Oe=i=>(e,...t)=>({_$litType$:i,strings:e,values:t}),v=Oe(1),Dn=Oe(2),In=Oe(3),N=Symbol.for("lit-noChange"),y=Symbol.for("lit-nothing"),ct=new WeakMap,I=O.createTreeWalker(O,129);function ht(i,e){if(!Ie(i)||!i.hasOwnProperty("raw"))throw Error("invalid template strings array");return rt!==void 0?rt.createHTML(e):e}var yt=(i,e)=>{let t=i.length-1,n=[],s,r=e===2?"<svg>":e===3?"<math>":"",u=G;for(let o=0;o<t;o++){let l=i[o],c,p,f=-1,_=0;for(;_<l.length&&(u.lastIndex=_,p=u.exec(l),p!==null);)_=u.lastIndex,u===G?p[1]==="!--"?u=ut:p[1]!==void 0?u=ot:p[2]!==void 0?(pt.test(p[2])&&(s=RegExp("</"+p[2],"g")),u=D):p[3]!==void 0&&(u=D):u===D?p[0]===">"?(u=s??G,f=-1):p[1]===void 0?f=-2:(f=u.lastIndex-p[2].length,c=p[1],u=p[3]===void 0?D:p[3]==='"'?at:lt):u===at||u===lt?u=D:u===ut||u===ot?u=G:(u=D,s=void 0);let m=u===D&&i[o+1].startsWith("/>")?" ":"";r+=u===G?l+Ft:f>=0?(n.push(c),l.slice(0,f)+Ce+l.slice(f)+$+m):l+$+(f===-2?o:m)}return[ht(i,r+(i[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),n]},X=class i{constructor({strings:e,_$litType$:t},n){let s;this.parts=[];let r=0,u=0,o=e.length-1,l=this.parts,[c,p]=yt(e,t);if(this.el=i.createElement(c,n),I.currentNode=this.el.content,t===2||t===3){let f=this.el.content.firstChild;f.replaceWith(...f.childNodes)}for(;(s=I.nextNode())!==null&&l.length<o;){if(s.nodeType===1){if(s.hasAttributes())for(let f of s.getAttributeNames())if(f.endsWith(Ce)){let _=p[u++],m=s.getAttribute(f).split($),A=/([.?@])?(.*)/.exec(_);l.push({type:1,index:r,name:A[2],strings:m,ctor:A[1]==="."?se:A[1]==="?"?re:A[1]==="@"?ue:P}),s.removeAttribute(f)}else f.startsWith($)&&(l.push({type:6,index:r}),s.removeAttribute(f));if(pt.test(s.tagName)){let f=s.textContent.split($),_=f.length-1;if(_>0){s.textContent=ne?ne.emptyScript:"";for(let m=0;m<_;m++)s.append(f[m],B()),I.nextNode(),l.push({type:2,index:++r});s.append(f[_],B())}}}else if(s.nodeType===8)if(s.data===De)l.push({type:2,index:r});else{let f=-1;for(;(f=s.data.indexOf($,f+1))!==-1;)l.push({type:7,index:r}),f+=$.length-1}r++}}static createElement(e,t){let n=O.createElement("template");return n.innerHTML=e,n}};function q(i,e,t=i,n){if(e===N)return e;let s=n!==void 0?t._$Co?.[n]:t._$Cl,r=V(e)?void 0:e._$litDirective$;return s?.constructor!==r&&(s?._$AO?.(!1),r===void 0?s=void 0:(s=new r(i),s._$AT(i,t,n)),n!==void 0?(t._$Co??=[])[n]=s:t._$Cl=s),s!==void 0&&(e=q(i,s._$AS(i,e.values),s,n)),e}var ie=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,s=(e?.creationScope??O).importNode(t,!0);I.currentNode=s;let r=I.nextNode(),u=0,o=0,l=n[0];for(;l!==void 0;){if(u===l.index){let c;l.type===2?c=new R(r,r.nextSibling,this,e):l.type===1?c=new l.ctor(r,l.name,l.strings,this,e):l.type===6&&(c=new oe(r,this,e)),this._$AV.push(c),l=n[++o]}u!==l?.index&&(r=I.nextNode(),u++)}return I.currentNode=O,s}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings!==void 0?(n._$AI(e,n,t),t+=n.strings.length-2):n._$AI(e[t])),t++}},R=class i{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,s){this.type=2,this._$AH=y,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=q(this,e,t),V(e)?e===y||e==null||e===""?(this._$AH!==y&&this._$AR(),this._$AH=y):e!==this._$AH&&e!==N&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):ft(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==y&&V(this._$AH)?this._$AA.nextSibling.data=e:this.T(O.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,s=typeof n=="number"?this._$AC(e):(n.el===void 0&&(n.el=X.createElement(ht(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===s)this._$AH.p(t);else{let r=new ie(s,this),u=r.u(this.options);r.p(t),this.T(u),this._$AH=r}}_$AC(e){let t=ct.get(e.strings);return t===void 0&&ct.set(e.strings,t=new X(e)),t}k(e){Ie(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,n,s=0;for(let r of e)s===t.length?t.push(n=new i(this.O(B()),this.O(B()),this,this.options)):n=t[s],n._$AI(r),s++;s<t.length&&(this._$AR(n&&n._$AB.nextSibling,s),t.length=s)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let n=st(e).nextSibling;st(e).remove(),e=n}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},P=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,s,r){this.type=1,this._$AH=y,this._$AN=void 0,this.element=e,this.name=t,this._$AM=s,this.options=r,n.length>2||n[0]!==""||n[1]!==""?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=y}_$AI(e,t=this,n,s){let r=this.strings,u=!1;if(r===void 0)e=q(this,e,t,0),u=!V(e)||e!==this._$AH&&e!==N,u&&(this._$AH=e);else{let o=e,l,c;for(e=r[0],l=0;l<r.length-1;l++)c=q(this,o[n+l],t,l),c===N&&(c=this._$AH[l]),u||=!V(c)||c!==this._$AH[l],c===y?e=y:e!==y&&(e+=(c??"")+r[l+1]),this._$AH[l]=c}u&&!s&&this.j(e)}j(e){e===y?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},se=class extends P{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===y?void 0:e}},re=class extends P{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==y)}},ue=class extends P{constructor(e,t,n,s,r){super(e,t,n,s,r),this.type=5}_$AI(e,t=this){if((e=q(this,e,t,0)??y)===N)return;let n=this._$AH,s=e===y&&n!==y||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,r=e!==y&&(n===y||s);s&&this.element.removeEventListener(this.name,this,n),r&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},oe=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){q(this,e)}},dt={M:Ce,P:$,A:De,C:1,L:yt,R:ie,D:ft,V:q,I:R,H:P,N:re,U:ue,B:se,F:oe},Lt=Me.litHtmlPolyfillSupport;Lt?.(X,R),(Me.litHtmlVersions??=[]).push("3.3.3");var mt=(i,e,t)=>{let n=t?.renderBefore??e,s=n._$litPart$;if(s===void 0){let r=t?.renderBefore??null;n._$litPart$=s=new R(e.insertBefore(B(),r),r,void 0,t??{})}return s._$AI(i),s};/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */var Ne=globalThis,C=class extends E{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=mt(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return N}};C._$litElement$=!0,C.finalized=!0,Ne.litElementHydrateSupport?.({LitElement:C});var Ut=Ne.litElementPolyfillSupport;Ut?.({LitElement:C});(Ne.litElementVersions??=[]).push("4.2.2");/**
 * @license
 * Copyright 2022 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 *//**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */var vt=i=>(...e)=>({_$litDirective$:i,values:e}),le=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}};/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */var{I:Vn}=dt;var Ht={},gt=(i,e=Ht)=>i._$AH=e;/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */var _t=vt(class extends le{constructor(){super(...arguments),this.key=y}render(i,e){return this.key=i,e}update(i,[e,t]){return e!==this.key&&(gt(i),this.key=e),t}});var ae,Gt={lang:void 0,message:void 0,abortEarly:void 0,abortPipeEarly:void 0};function bt(i){return!i&&!ae?Gt:{lang:i?.lang??ae?.lang,message:i?.message,abortEarly:i?.abortEarly??ae?.abortEarly,abortPipeEarly:i?.abortPipeEarly??ae?.abortPipeEarly}}var Bt;function Vt(i){return Bt?.get(i)}var Xt;function Zt(i){return Xt?.get(i)}var Jt;function Wt(i,e){return Jt?.get(i)?.get(e)}function ce(i){let e=typeof i;return e==="string"?`"${i}"`:e==="number"||e==="bigint"||e==="boolean"?`${i}`:e==="object"||e==="function"?(i&&Object.getPrototypeOf(i)?.constructor?.name)??"null":e}function b(i,e,t,n,s){let r=s&&"input"in s?s.input:t.value,u=s?.expected??i.expects??null,o=s?.received??ce(r),l={kind:i.kind,type:i.type,input:r,expected:u,received:o,message:`Invalid ${e}: ${u?`Expected ${u} but r`:"R"}eceived ${o}`,requirement:i.requirement,path:s?.path,issues:s?.issues,lang:n.lang,abortEarly:n.abortEarly,abortPipeEarly:n.abortPipeEarly},c=i.kind==="schema",p=s?.message??i.message??Wt(i.reference,l.lang)??(c?Zt(l.lang):null)??n.message??Vt(l.lang);p!==void 0&&(l.message=typeof p=="function"?p(l):p),c&&(t.typed=!1),t.issues?t.issues.push(l):t.issues=[l]}function Kt(i,e){return i===e||Number.isNaN(i)&&Number.isNaN(e)}function z(i){return i["~standard"]={version:1,vendor:"valibot",validate:e=>i["~run"]({value:e},bt())},i}function Z(i,e){return{kind:"validation",type:"check",reference:Z,async:!1,expects:null,requirement:i,message:e,"~run"(t,n){return t.typed&&!this.requirement(t.value)&&b(this,"input",t,n),t}}}function qe(i){return{kind:"validation",type:"integer",reference:qe,async:!1,expects:null,requirement:Number.isInteger,message:i,"~run"(e,t){return e.typed&&!this.requirement(e.value)&&b(this,"integer",e,t),e}}}function J(i,e){return{kind:"validation",type:"max_length",reference:J,async:!1,expects:`<=${i}`,requirement:i,message:e,"~run"(t,n){return t.typed&&t.value.length>this.requirement&&b(this,"length",t,n,{received:`${t.value.length}`}),t}}}function W(i,e){return{kind:"validation",type:"min_length",reference:W,async:!1,expects:`>=${i}`,requirement:i,message:e,"~run"(t,n){return t.typed&&t.value.length<this.requirement&&b(this,"length",t,n,{received:`${t.value.length}`}),t}}}function Pe(i,e){return{kind:"validation",type:"min_value",reference:Pe,async:!1,expects:`>=${i instanceof Date?i.toJSON():ce(i)}`,requirement:i,message:e,"~run"(t,n){return t.typed&&!(t.value>=this.requirement)&&b(this,"value",t,n,{received:t.value instanceof Date?t.value.toJSON():ce(t.value)}),t}}}function Re(i){return{kind:"validation",type:"non_empty",reference:Re,async:!1,expects:"!0",message:i,"~run"(e,t){return e.typed&&e.value.length===0&&b(this,"length",e,t,{received:"0"}),e}}}function ze(i,e){return{kind:"validation",type:"regex",reference:ze,async:!1,expects:`${i}`,requirement:i,message:e,"~run"(t,n){return t.typed&&!this.requirement.test(t.value)&&b(this,"format",t,n),t}}}function je(){return{kind:"transformation",type:"trim",reference:je,async:!1,"~run"(i){return i.value=i.value.trim(),i}}}function Qt(i,e,t){return typeof i.fallback=="function"?i.fallback(e,t):i.fallback}function Yt(i,e,t){return typeof i.default=="function"?i.default(e,t):i.default}function fe(i,e){return z({kind:"schema",type:"array",reference:fe,expects:"Array",async:!1,item:i,message:e,"~run"(t,n){let s=t.value;if(Array.isArray(s)){t.typed=!0,t.value=[];for(let r=0;r<s.length;r++){let u=s[r],o=this.item["~run"]({value:u},n);if(o.issues){let l={type:"array",origin:"value",input:s,key:r,value:u};for(let c of o.issues)c.path?c.path.unshift(l):c.path=[l],t.issues?.push(c);if(t.issues||(t.issues=o.issues),n.abortEarly){t.typed=!1;break}}o.typed||(t.typed=!1),t.value.push(o.value)}}else b(this,"type",t,n);return t}})}function Te(i,e){return z({kind:"schema",type:"literal",reference:Te,expects:ce(i),async:!1,literal:i,message:e,"~run"(t,n){return Kt(t.value,this.literal)?t.typed=!0:b(this,"type",t,n),t}})}function Fe(i){return z({kind:"schema",type:"number",reference:Fe,expects:"number",async:!1,message:i,"~run"(e,t){return typeof e.value=="number"&&!isNaN(e.value)?e.typed=!0:b(this,"type",e,t),e}})}function pe(i,e){return z({kind:"schema",type:"strict_object",reference:pe,expects:"Object",async:!1,entries:i,message:e,"~run"(t,n){let s=t.value;if(s&&typeof s=="object"){t.typed=!0,t.value={};for(let r in this.entries){let u=this.entries[r],o=r in s;if(o||(u.type==="exact_optional"||u.type==="optional"||u.type==="nullish")&&u.default!==void 0){let l=o?s[r]:Yt(u),c=u["~run"]({value:l},n);if(c.issues){let p={type:"object",origin:"value",input:s,key:r,value:l};for(let f of c.issues)f.path?f.path.unshift(p):f.path=[p],t.issues?.push(f);if(t.issues||(t.issues=c.issues),n.abortEarly){t.typed=!1;break}}c.typed||(t.typed=!1),t.value[r]=c.value}else if(u.fallback!==void 0)t.value[r]=Qt(u);else if(u.type!=="exact_optional"&&u.type!=="optional"&&u.type!=="nullish"&&(b(this,"key",t,n,{input:void 0,expected:`"${r}"`,path:[{type:"object",origin:"key",input:s,key:r,value:s[r]}]}),n.abortEarly))break}if(!t.issues||!n.abortEarly){for(let r in s)if(!Object.prototype.hasOwnProperty.call(this.entries,r)){b(this,"key",t,n,{input:r,expected:"never",path:[{type:"object",origin:"key",input:s,key:r,value:s[r]}]});break}}}else b(this,"type",t,n);return t}})}function Le(i){return z({kind:"schema",type:"string",reference:Le,expects:"string",async:!1,message:i,"~run"(e,t){return typeof e.value=="string"?e.typed=!0:b(this,"type",e,t),e}})}function S(...i){return z({...i[0],pipe:i,"~run"(e,t){for(let n of i)if(n.kind!=="metadata"){if(e.issues&&(n.kind==="schema"||n.kind==="transformation")){e.typed=!1;break}(!e.issues||!t.abortEarly&&!t.abortPipeEarly)&&(e=n["~run"](e,t))}return e}})}function xt(i,e,t){let n=i["~run"]({value:e},bt(t));return{typed:n.typed,success:!n.issues,output:n.value,issues:n.issues}}var ye=i=>i.replace(/\s+/gu," ").trim(),j=i=>S(Le(),je(),Re(),J(i)),kt=S(j(80),ze(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/)),tn=S(pe({id:kt,prompt:j(500),choices:S(fe(j(320)),W(2),J(6)),answer:S(Fe(),qe(),Pe(0)),explanation:j(900),quote:S(j(800),W(10))}),Z(i=>i.answer<i.choices.length,"Select an answer from the available choices."),Z(i=>new Set(i.choices.map(e=>ye(e).toLowerCase())).size===i.choices.length,"Choices must be distinct.")),nn=S(pe({version:Te(1),id:kt,title:j(120),questions:S(fe(tn),W(1),J(25))}),Z(i=>new Set(i.questions.map(e=>e.id)).size===i.questions.length,"Question IDs must be distinct.")),he=512*1024;function wt(i){if(i.length>he||new TextEncoder().encode(i).length>he)throw new Error("Quiz exceeds 512 KiB.");let e;try{e=JSON.parse(i)}catch{throw new Error("Expected a JSON quiz file.")}let t=xt(nn,e,{abortEarly:!0});if(t.success)return t.output;let n=t.issues[0],s=n.path?.map(r=>String(r.key)).join(".")||"quiz";throw new Error("Check "+s+". "+(n.type==="check"?n.message:"Missing or invalid value."))}var Ge=class i extends Error{constructor(e="FSRS Error"){super(e),this.name="FSRSError",Error.captureStackTrace?.(this,i)}},g=class i extends Ge{constructor(e){super(e),this.name="FSRSValidationError",Error.captureStackTrace?.(this,i)}},h=(i=>(i[i.New=0]="New",i[i.Learning=1]="Learning",i[i.Review=2]="Review",i[i.Relearning=3]="Relearning",i))(h||{}),a=(i=>(i[i.Manual=0]="Manual",i[i.Again=1]="Again",i[i.Hard=2]="Hard",i[i.Good=3]="Good",i[i.Easy=4]="Easy",i))(a||{}),d=class i{static card(e){return{...e,state:i.state(e.state),due:i.time(e.due),last_review:e.last_review?i.time(e.last_review):void 0}}static rating(e){if(typeof e=="string"){let t=e.charAt(0).toUpperCase(),n=e.slice(1).toLowerCase(),s=a[`${t}${n}`];if(s===void 0)throw new g(`Invalid rating:[${e}]`);return s}else if(typeof e=="number")return e;throw new g(`Invalid rating:[${e}]`)}static state(e){if(typeof e=="string"){let t=e.charAt(0).toUpperCase(),n=e.slice(1).toLowerCase(),s=h[`${t}${n}`];if(s===void 0)throw new g(`Invalid state:[${e}]`);return s}else if(typeof e=="number")return e;throw new g(`Invalid state:[${e}]`)}static time(e){if(e instanceof Date)return e;let t=new Date(e);if(typeof e=="object"&&e!==null&&!Number.isNaN(Date.parse(e)||+t))return t;if(typeof e=="string"){let n=Date.parse(e);if(Number.isNaN(n))throw new g(`Invalid date:[${e}]`);return new Date(n)}else if(typeof e=="number")return new Date(e);throw new g(`Invalid date:[${e}]`)}static review_log(e){return{...e,due:i.time(e.due),rating:i.rating(e.rating),state:i.state(e.state),review:i.time(e.review)}}};/* istanbul ignore next -- @preserve */Date.prototype.scheduler=function(i,e){return k(this,i,e)};/* istanbul ignore next -- @preserve */Date.prototype.diff=function(i,e){return T(this,i,e)};/* istanbul ignore next -- @preserve */Date.prototype.format=function(){return sn(this)};/* istanbul ignore next -- @preserve */Date.prototype.dueFormat=function(i,e,t){return rn(this,i,e,t)};function k(i,e,t){return new Date(t?d.time(i).getTime()+e*24*60*60*1e3:d.time(i).getTime()+e*60*1e3)}function T(i,e,t){if(!i||!e)throw new g("Invalid date");let n=d.time(i).getTime()-d.time(e).getTime(),s=0;switch(t){case"days":s=Math.floor(n/(1440*60*1e3));break;case"minutes":s=Math.floor(n/(60*1e3));break}return s}function sn(i){let e=d.time(i),t=e.getFullYear(),n=e.getMonth()+1,s=e.getDate(),r=e.getHours(),u=e.getMinutes(),o=e.getSeconds();return`${t}-${K(n)}-${K(s)} ${K(r)}:${K(u)}:${K(o)}`}function K(i){return i<10?`0${i}`:`${i}`}var Ue=[60,60,24,31,12],He=["second","min","hour","day","month","year"];function rn(i,e,t,n=He){i=d.time(i),e=d.time(e),n.length!==He.length&&(n=He);let s=i.getTime()-e.getTime(),r=0;for(s/=1e3,r=0;r<Ue.length&&!(s<Ue[r]);r++)s/=Ue[r];return`${Math.floor(s)}${t?n[r]:""}`}/* istanbul ignore next -- @preserve *//* istanbul ignore next -- @preserve *//* istanbul ignore next -- @preserve */var un=Object.freeze([a.Again,a.Hard,a.Good,a.Easy]),on=[{start:2.5,end:7,factor:.15},{start:7,end:20,factor:.1},{start:20,end:1/0,factor:.05}];function ln(i,e,t){let n=1;for(let u of on)n+=u.factor*Math.max(Math.min(i,u.end)-u.start,0);i=Math.min(i,t);let s=Math.max(2,Math.round(i-n)),r=Math.min(Math.round(i+n),t);return i>e&&(s=Math.max(s,e+1)),s=Math.min(s,r),{min_ivl:s,max_ivl:r}}function w(i,e,t){return Math.min(Math.max(i,e),t)}function x(i,e){let t=10**e;return Math.round(i*t)/t}function an(i,e){let t=Date.UTC(i.getUTCFullYear(),i.getUTCMonth(),i.getUTCDate()),n=Date.UTC(e.getUTCFullYear(),e.getUTCMonth(),e.getUTCDate());return Math.floor((n-t)/864e5)}var cn=i=>{let e=i.slice(-1),t=parseInt(i.slice(0,-1),10);if(Number.isNaN(t)||!Number.isFinite(t)||t<0)throw new g(`Invalid step value: ${i}`);switch(e){case"m":return t;case"h":return t*60;case"d":return t*1440;default:throw new g(`Invalid step unit: ${i}, expected m/h/d`)}},fn=(i,e,t)=>{let n=e===h.Relearning||e===h.Review?i.relearning_steps:i.learning_steps,s=n.length;if(s===0||t>=s)return{};let r=n[0],u=cn,o=()=>u(r),l=()=>{if(s===1)return Math.round(u(r)*1.5);let m=n[1];return Math.round((u(r)+u(m))/2)},c=m=>m<0||m>=s?null:n[m],p=m=>u(m),f={},_=c(Math.max(0,t));if(e===h.Review)return f[a.Again]={scheduled_minutes:u(_),next_step:0},f;{f[a.Again]={scheduled_minutes:o(),next_step:0},f[a.Hard]={scheduled_minutes:l(),next_step:t};let m=c(t+1);if(m){let A=p(m);A&&(f[a.Good]={scheduled_minutes:Math.round(A),next_step:t+1})}}return f};function pn(){let i=this.review_time.getTime(),e=this.current.reps,t=this.current.difficulty*this.current.stability;return`${i}_${e}_${t}`}var _e=(i=>(i.SCHEDULER="Scheduler",i.LEARNING_STEPS="LearningSteps",i.SEED="Seed",i))(_e||{}),me=class{last;current;review_time;next=new Map;algorithm;strategies;elapsed_days=0;constructor(e,t,n,s){this.algorithm=n,this.last=d.card(e),this.current=d.card(e),this.review_time=d.time(t),this.strategies=s,this.init()}checkGrade(e){if(!Number.isFinite(e)||e<1||e>4)throw new g(`Invalid grade "${e}",expected 1-4`)}init(){let{state:e,last_review:t}=this.current,n=0;e!==h.New&&t&&(n=an(t,this.review_time)),this.current.last_review=this.review_time,this.elapsed_days=n,this.current.elapsed_days=n,this.current.reps+=1;let s=pn;if(this.strategies){let r=this.strategies.get(_e.SEED);r&&(s=r)}this.algorithm.seed=s.call(this)}preview(){return{[a.Again]:this.review(a.Again),[a.Hard]:this.review(a.Hard),[a.Good]:this.review(a.Good),[a.Easy]:this.review(a.Easy),[Symbol.iterator]:this.previewIterator.bind(this)}}*previewIterator(){for(let e of un)yield this.review(e)}review(e){let{state:t}=this.last,n;switch(this.checkGrade(e),t){case h.New:n=this.newState(e);break;case h.Learning:case h.Relearning:n=this.learningState(e);break;case h.Review:n=this.reviewState(e);break}return n}buildLog(e){let{last_review:t,due:n,elapsed_days:s}=this.last;return{rating:e,state:this.current.state,due:t||n,stability:this.current.stability,difficulty:this.current.difficulty,elapsed_days:this.elapsed_days,last_elapsed_days:s,scheduled_days:this.current.scheduled_days,learning_steps:this.current.learning_steps,review:this.review_time}}},Be=class{c;s0;s1;s2;constructor(e){let t=hn();this.c=1,this.s0=t(" "),this.s1=t(" "),this.s2=t(" "),e==null&&(e=Date.now()),this.s0-=t(e),this.s0<0&&(this.s0+=1),this.s1-=t(e),this.s1<0&&(this.s1+=1),this.s2-=t(e),this.s2<0&&(this.s2+=1)}next(){let e=2091639*this.s0+this.c*23283064365386963e-26;return this.s0=this.s1,this.s1=this.s2,this.c=e|0,this.s2=e-this.c,this.s2}set state(e){this.c=e.c,this.s0=e.s0,this.s1=e.s1,this.s2=e.s2}get state(){return{c:this.c,s0:this.s0,s1:this.s1,s2:this.s2}}};function hn(){let i=4022871197;return function(t){t=String(t);for(let n=0;n<t.length;n++){i+=t.charCodeAt(n);let s=.02519603282416938*i;i=s>>>0,s-=i,s*=i,i=s>>>0,s-=i,i+=s*4294967296}return(i>>>0)*23283064365386963e-26}}function yn(i){let e=new Be(i),t=()=>e.next();return t.int32=()=>e.next()*4294967296|0,t.double=()=>t()+(t()*2097152|0)*11102230246251565e-32,t.state=()=>e.state,t.importState=n=>(e.state=n,t),t}var dn="5.4.2",mn=.9,vn=36500,gn=!1,be=!0,_n=Object.freeze(["1m","10m"]),bn=Object.freeze(["10m"]),ni=`v${dn} using FSRS-6.0`,M=.001;var de=100,At=.5,xn=.1542,Et=Object.freeze([.212,1.2931,2.3065,8.2956,6.4133,.8334,3.0194,.001,1.8722,.1666,.796,1.4835,.0614,.2629,1.6483,.6014,1.8729,.5425,.0912,.0658,xn]),$t=2,kn=(i,e=be)=>[[M,de],[M,de],[M,de],[M,de],[1,10],[.001,4],[.001,4],[.001,.75],[0,4.5],[0,.8],[.001,3.5],[.001,5],[.001,.25],[.001,.9],[0,4],[0,1],[1,6],[0,i],[0,i],[e?.01:0,.8],[.1,.8]],F=(i,e,t=be)=>{let n=kn($t,t).slice(0,i.length);if(Math.max(0,e)>1){let s=w(i[11]||0,n[11][0],n[11][1]),r=w(i[13]||0,n[13][0],n[13][1]),u=w(i[14]||0,n[14][0],n[14][1]),o=-(Math.log(s)+Math.log(Math.pow(2,r)-1)+u*.3)/e,l=w(x(Math.sqrt(Math.max(o,0)),8),.01,$t);n[17]&&(n[17]=[n[17][0],l]),n[18]&&(n[18]=[n[18][0],l])}return n.map(([s,r],u)=>w(i[u]||0,s,r))};var We=(i,e=0,t=be)=>{if(i===void 0)return[...Et];switch(i.length){case 21:return F(Array.from(i),e,t);case 19:return console.debug("[FSRS-6]auto fill w from 19 to 21 length"),F(Array.from(i),e,t).concat([0,At]);case 17:{let n=F(Array.from(i),e,t);return n[4]=+(n[5]*2+n[4]).toFixed(8),n[5]=+(Math.log(n[5]*3+1)/3).toFixed(8),n[6]=+(n[6]+.5).toFixed(8),console.debug("[FSRS-6]auto fill w from 17 to 21 length"),n.concat([0,0,0,At])}default:return console.warn("[FSRS]Invalid parameters length, using default parameters"),[...Et]}},wn=i=>{let e=Array.isArray(i?.learning_steps)?i.learning_steps:_n,t=Array.isArray(i?.relearning_steps)?i.relearning_steps:bn,n=i?.enable_short_term??be,s=We(i?.w,t.length,n);return{request_retention:i?.request_retention||mn,maximum_interval:i?.maximum_interval||vn,w:s,enable_fuzz:i?.enable_fuzz??gn,enable_short_term:n,learning_steps:e,relearning_steps:t}};function L(i,e){let t={due:i?d.time(i):new Date,stability:0,difficulty:0,elapsed_days:0,scheduled_days:0,reps:0,lapses:0,learning_steps:0,state:h.New,last_review:void 0};return e&&typeof e=="function"?e(t):t}var St=i=>{let e=typeof i=="number"?-i:-i[20],t=Math.exp(Math.pow(e,-1)*Math.log(.9))-1;return{decay:e,factor:x(t,8)}};function Ve(i,e,t){let{decay:n,factor:s}=St(i);return x(Math.pow(1+s*e/t,n),8)}var Xe=class{param;intervalModifier;_seed;constructor(e){this.param=new Proxy(this.prepare_parameters(e),this.params_handler_proxy()),this.intervalModifier=this.calculate_interval_modifier(this.param.request_retention),this.forgetting_curve=Ve.bind(this,this.param.w)}get interval_modifier(){return this.intervalModifier}set seed(e){this._seed=e}calculate_interval_modifier(e){if(e<=0||e>1)throw new g("Requested retention rate should be in the range (0,1]");let{decay:t,factor:n}=St(this.param.w);return x((Math.pow(e,1/t)-1)/n,8)}get parameters(){return this.param}set parameters(e){this.update_parameters(e)}params_handler_proxy(){let e=this;return{set:function(t,n,s){return n==="request_retention"&&Number.isFinite(s)?e.intervalModifier=e.calculate_interval_modifier(Number(s)):n==="w"&&(s=We(s,t.relearning_steps.length,t.enable_short_term),s=F(Array.from(s),t.relearning_steps.length,t.enable_short_term),e.forgetting_curve=Ve.bind(this,s),e.intervalModifier=e.calculate_interval_modifier(Number(t.request_retention))),Reflect.set(t,n,s),!0}}}update_parameters(e){let t=this.prepare_parameters(e);for(let n in t){let s=n;this.param[s]=t[s]}}prepare_parameters=e=>{let t=wn(e);return t.w=F(Array.from(t.w),t.relearning_steps.length,t.enable_short_term),t};init_stability(e){return Math.max(this.param.w[e-1],.1)}init_difficulty(e){let t=this.param.w,n=t[4]-Math.exp((e-1)*t[5])+1;return x(n,8)}apply_fuzz(e,t){if(!this.param.enable_fuzz||e<2.5)return Math.round(e);let s=yn(this._seed)(),{min_ivl:r,max_ivl:u}=ln(e,t,this.param.maximum_interval);return Math.floor(s*(u-r+1)+r)}next_interval(e,t){let n=Math.min(Math.max(1,Math.round(e*this.intervalModifier)),this.param.maximum_interval);return this.apply_fuzz(n,t)}linear_damping(e,t){return x(e*(10-t)/9,8)}next_difficulty(e,t){let n=-this.param.w[6]*(t-3),s=e+this.linear_damping(n,e);return w(this.mean_reversion(this.init_difficulty(a.Easy),s),1,10)}mean_reversion(e,t){let n=this.param.w;return x(n[7]*e+(1-n[7])*t,8)}next_recall_stability(e,t,n,s){let r=this.param.w,u=a.Hard===s?r[15]:1,o=a.Easy===s?r[16]:1;return x(w(t*(1+Math.exp(r[8])*(11-e)*Math.pow(t,-r[9])*(Math.exp((1-n)*r[10])-1)*u*o),M,36500),8)}next_forget_stability(e,t,n){let s=this.param.w;return x(w(s[11]*Math.pow(e,-s[12])*(Math.pow(t+1,s[13])-1)*Math.exp((1-n)*s[14]),M,36500),8)}next_short_term_stability(e,t){let n=this.param.w,s=Math.pow(e,-n[19])*Math.exp(n[17]*(t-3+n[18])),r=t>=a.Hard?Math.max(s,1):s;return x(w(e*r,M,36500),8)}forgetting_curve;next_state(e,t,n,s){let{difficulty:r,stability:u}=e??{difficulty:0,stability:0};if(t<0)throw new g(`Invalid delta_t "${t}"`);if(n<0||n>4)throw new g(`Invalid grade "${n}"`);if(r===0&&u===0)return{difficulty:w(this.init_difficulty(n),1,10),stability:this.init_stability(n)};if(n===0)return{difficulty:r,stability:u};if(r<1||u<M)throw new g(`Invalid memory state { difficulty: ${r}, stability: ${u} }`);let o=this.param.w;s=typeof s=="number"?s:this.forgetting_curve(t,u);let l;if(t===0&&this.param.enable_short_term)l=this.next_short_term_stability(u,n);else if(n===1){let p=this.next_forget_stability(r,u,s),[f,_]=[0,0];this.param.enable_short_term&&(f=o[17],_=o[18]);let m=u/Math.exp(f*_);l=w(x(m,8),M,p)}else l=this.next_recall_stability(r,u,s,n);return{difficulty:this.next_difficulty(r,n),stability:l}}},ve=class extends me{learningStepsStrategy;constructor(e,t,n,s){super(e,t,n,s);let r=fn;if(this.strategies){let u=this.strategies.get(_e.LEARNING_STEPS);u&&(r=u)}this.learningStepsStrategy=r}getLearningInfo(e,t){let n=this.algorithm.parameters;e.learning_steps=e.learning_steps||0;let s=this.learningStepsStrategy(n,e.state,e.learning_steps),r=Math.max(0,s[t]?.scheduled_minutes??0),u=Math.max(0,s[t]?.next_step??0);return{scheduled_minutes:r,next_steps:u}}applyLearningSteps(e,t,n){let{scheduled_minutes:s,next_steps:r}=this.getLearningInfo(this.current,t);if(s>0&&s<1440)e.learning_steps=r,e.scheduled_days=0,e.state=n,e.due=k(this.review_time,Math.round(s),!1);else if(e.state=h.Review,s>=1440)e.learning_steps=r,e.due=k(this.review_time,Math.round(s),!1),e.scheduled_days=Math.floor(s/1440);else{e.learning_steps=0;let u=this.algorithm.next_interval(e.stability,this.elapsed_days);e.scheduled_days=u,e.due=k(this.review_time,u,!0)}}newState(e){let t=this.next.get(e);if(t)return t;let n=this.next_ds(this.elapsed_days,e);this.applyLearningSteps(n,e,h.Learning);let s={card:n,log:this.buildLog(e)};return this.next.set(e,s),s}learningState(e){let t=this.next.get(e);if(t)return t;let n=this.next_ds(this.elapsed_days,e);this.applyLearningSteps(n,e,this.last.state);let s={card:n,log:this.buildLog(e)};return this.next.set(e,s),s}reviewState(e){let t=this.next.get(e);if(t)return t;let n=this.elapsed_days,s=this.algorithm.forgetting_curve(n,this.current.stability),r=this.next_ds(n,a.Again,s),u=this.next_ds(n,a.Hard,s),o=this.next_ds(n,a.Good,s),l=this.next_ds(n,a.Easy,s);this.next_interval(u,o,l,n),this.next_state(u,o,l),this.applyLearningSteps(r,a.Again,h.Relearning),r.lapses+=1;let c={card:r,log:this.buildLog(a.Again)},p={card:u,log:super.buildLog(a.Hard)},f={card:o,log:super.buildLog(a.Good)},_={card:l,log:super.buildLog(a.Easy)};return this.next.set(a.Again,c),this.next.set(a.Hard,p),this.next.set(a.Good,f),this.next.set(a.Easy,_),this.next.get(e)}next_ds(e,t,n){let s=this.algorithm.next_state({difficulty:this.current.difficulty,stability:this.current.stability},e,t,n),r=d.card(this.current);return r.difficulty=s.difficulty,r.stability=s.stability,r}next_interval(e,t,n,s){let r,u;r=this.algorithm.next_interval(e.stability,s),u=this.algorithm.next_interval(t.stability,s),r=Math.min(r,u),u=Math.max(u,r+1);let o=Math.max(this.algorithm.next_interval(n.stability,s),u+1);e.scheduled_days=r,e.due=k(this.review_time,r,!0),t.scheduled_days=u,t.due=k(this.review_time,u,!0),n.scheduled_days=o,n.due=k(this.review_time,o,!0)}next_state(e,t,n){e.state=h.Review,e.learning_steps=0,t.state=h.Review,t.learning_steps=0,n.state=h.Review,n.learning_steps=0}},ge=class extends me{newState(e){let t=this.next.get(e);if(t)return t;this.current.scheduled_days=0,this.current.elapsed_days=0;let n=0,s=this.next_ds(n,a.Again),r=this.next_ds(n,a.Hard),u=this.next_ds(n,a.Good),o=this.next_ds(n,a.Easy);return this.next_interval(s,r,u,o,n),this.next_state(s,r,u,o),this.update_next(s,r,u,o),this.next.get(e)}next_ds(e,t,n){let s=this.algorithm.next_state({difficulty:this.current.difficulty,stability:this.current.stability},e,t,n),r=d.card(this.current);return r.difficulty=s.difficulty,r.stability=s.stability,r}learningState(e){return this.reviewState(e)}reviewState(e){let t=this.next.get(e);if(t)return t;let n=this.elapsed_days,s=this.algorithm.forgetting_curve(n,this.current.stability),r=this.next_ds(n,a.Again,s),u=this.next_ds(n,a.Hard,s),o=this.next_ds(n,a.Good,s),l=this.next_ds(n,a.Easy,s);return this.next_interval(r,u,o,l,n),this.next_state(r,u,o,l),r.lapses+=1,this.update_next(r,u,o,l),this.next.get(e)}next_interval(e,t,n,s,r){let u,o,l,c;u=this.algorithm.next_interval(e.stability,r),o=this.algorithm.next_interval(t.stability,r),l=this.algorithm.next_interval(n.stability,r),c=this.algorithm.next_interval(s.stability,r),u=Math.min(u,o),o=Math.max(o,u+1),l=Math.max(l,o+1),c=Math.max(c,l+1),e.scheduled_days=u,e.due=k(this.review_time,u,!0),t.scheduled_days=o,t.due=k(this.review_time,o,!0),n.scheduled_days=l,n.due=k(this.review_time,l,!0),s.scheduled_days=c,s.due=k(this.review_time,c,!0)}next_state(e,t,n,s){e.state=h.Review,e.learning_steps=0,t.state=h.Review,t.learning_steps=0,n.state=h.Review,n.learning_steps=0,s.state=h.Review,s.learning_steps=0}update_next(e,t,n,s){let r={card:e,log:this.buildLog(a.Again)},u={card:t,log:super.buildLog(a.Hard)},o={card:n,log:super.buildLog(a.Good)},l={card:s,log:super.buildLog(a.Easy)};this.next.set(a.Again,r),this.next.set(a.Hard,u),this.next.set(a.Good,o),this.next.set(a.Easy,l)}},Ze=class{fsrs;constructor(e){this.fsrs=e}replay(e,t,n){return this.fsrs.next(e,t,n)}handleManualRating(e,t,n,s,r,u,o){if(typeof t>"u")throw new g("reschedule: state is required for manual rating");let l,c;if(t===h.New)l={rating:a.Manual,state:t,due:o??n,stability:e.stability,difficulty:e.difficulty,elapsed_days:s,last_elapsed_days:e.elapsed_days,scheduled_days:e.scheduled_days,learning_steps:e.learning_steps,review:n},c=L(n),c.last_review=n;else{if(typeof o>"u")throw new g("reschedule: due is required for manual rating");let p=T(o,n,"days");l={rating:a.Manual,state:e.state,due:e.last_review||e.due,stability:e.stability,difficulty:e.difficulty,elapsed_days:s,last_elapsed_days:e.elapsed_days,scheduled_days:e.scheduled_days,learning_steps:e.learning_steps,review:n},c={...e,state:t,due:o,last_review:n,stability:r||e.stability,difficulty:u||e.difficulty,elapsed_days:s,scheduled_days:p,reps:e.reps+1}}return{card:c,log:l}}reschedule(e,t){let n=[],s=L(e.due);for(let r of t){let u;if(r.review=d.time(r.review),r.rating===a.Manual){let o=0;s.state!==h.New&&s.last_review&&(o=T(r.review,s.last_review,"days")),u=this.handleManualRating(s,r.state,r.review,o,r.stability,r.difficulty,r.due?d.time(r.due):void 0)}else u=this.replay(s,r.review,r.rating);n.push(u),s=u.card}return n}calculateManualRecord(e,t,n,s){if(!n)return null;let{card:r,log:u}=n,o=d.card(e);return o.due.getTime()===r.due.getTime()?null:(o.scheduled_days=T(r.due,o.due,"days"),this.handleManualRating(o,r.state,d.time(t),u.elapsed_days,s?r.stability:void 0,s?r.difficulty:void 0,r.due))}};function Q(i,e){return typeof e=="function"?e(i):i}var Je=class extends Xe{strategyHandler=new Map;Scheduler;constructor(e){super(e);let{enable_short_term:t}=this.parameters;this.Scheduler=t?ve:ge}params_handler_proxy(){let e=this;return{set:function(t,n,s){return n==="request_retention"&&Number.isFinite(s)?e.intervalModifier=e.calculate_interval_modifier(Number(s)):n==="enable_short_term"?e.Scheduler=s===!0?ve:ge:n==="w"&&(s=We(s,t.relearning_steps.length,t.enable_short_term),s=F(Array.from(s),t.relearning_steps.length,t.enable_short_term),e.forgetting_curve=Ve.bind(this,s),e.intervalModifier=e.calculate_interval_modifier(Number(t.request_retention))),Reflect.set(t,n,s),!0}}}useStrategy(e,t){return this.strategyHandler.set(e,t),this}clearStrategy(e){return e?this.strategyHandler.delete(e):this.strategyHandler.clear(),this}getScheduler(e,t){let s=this.strategyHandler.get(_e.SCHEDULER)||this.Scheduler;return new s(e,t,this,this.strategyHandler)}repeat(e,t,n){let r=this.getScheduler(e,t).preview();return Q(r,n)}next(e,t,n,s){let r=this.getScheduler(e,t),u=d.rating(n);if(u===a.Manual)throw new g("Cannot review a manual rating");let o=r.review(u);return Q(o,s)}get_retrievability(e,t,n=!0){let s=d.card(e);t=t?d.time(t):new Date;let r=s.state!==h.New?Math.max(T(t,s.last_review,"days"),0):0,u=s.state!==h.New?this.forgetting_curve(r,+s.stability.toFixed(8)):0;return n?`${(u*100).toFixed(2)}%`:u}rollback(e,t,n){let s=d.card(e),r=d.review_log(t);if(r.rating===a.Manual)throw new g("Cannot rollback a manual rating");let u,o,l;switch(r.state){case h.New:u=r.due,o=void 0,l=0;break;case h.Learning:case h.Relearning:case h.Review:u=r.review,o=r.due,l=s.lapses-(r.rating===a.Again&&r.state===h.Review?1:0);break}let c={...s,due:u,stability:r.stability,difficulty:r.difficulty,elapsed_days:r.last_elapsed_days,scheduled_days:r.scheduled_days,reps:Math.max(0,s.reps-1),lapses:Math.max(0,l),learning_steps:r.learning_steps,state:r.state,last_review:o};return Q(c,n)}forget(e,t,n=!1,s){let r=d.card(e);t=d.time(t);let u=r.state===h.New?0:T(t,r.due,"days"),o={rating:a.Manual,state:r.state,due:r.due,stability:r.stability,difficulty:r.difficulty,elapsed_days:0,last_elapsed_days:r.elapsed_days,scheduled_days:u,learning_steps:r.learning_steps,review:t},c={card:{...r,due:t,stability:0,difficulty:0,elapsed_days:0,scheduled_days:0,reps:n?0:r.reps,lapses:n?0:r.lapses,learning_steps:0,state:h.New,last_review:r.last_review},log:o};return Q(c,s)}reschedule(e,t=[],n={}){let{recordLogHandler:s,reviewsOrderBy:r,skipManual:u=!0,now:o=new Date,update_memory_state:l=!1}=n;r&&typeof r=="function"&&t.sort(r),u&&(t=t.filter(A=>A.rating!==a.Manual));let c=new Ze(this),p=c.reschedule(n.first_card||L(),t),f=p.length,_=d.card(e),m=c.calculateManualRecord(_,o,f?p[f-1]:void 0,l);return{collections:typeof s=="function"?p.map(s):p,reschedule_item:m?Q(m,s):null}}},Mt=i=>new Je(i||{});function Ct(i){for(var e=0,t,n=0,s=i.length;s>=4;++n,s-=4)t=i.charCodeAt(n)&255|(i.charCodeAt(++n)&255)<<8|(i.charCodeAt(++n)&255)<<16|(i.charCodeAt(++n)&255)<<24,t=(t&65535)*1540483477+((t>>>16)*59797<<16),t^=t>>>24,e=(t&65535)*1540483477+((t>>>16)*59797<<16)^(e&65535)*1540483477+((e>>>16)*59797<<16);switch(s){case 3:e^=(i.charCodeAt(n+2)&255)<<16;case 2:e^=(i.charCodeAt(n+1)&255)<<8;case 1:e^=i.charCodeAt(n)&255,e=(e&65535)*1540483477+((e>>>16)*59797<<16)}return e^=e>>>13,e=(e&65535)*1540483477+((e>>>16)*59797<<16),((e^e>>>15)>>>0).toString(36)}var xe=i=>Ct(JSON.stringify(i).replace(/[^\x00-\x7f]/g,e=>"\\u"+e.charCodeAt(0).toString(16).padStart(4,"0")));var Dt=Mt({enable_fuzz:!1});function An(i,e){if(!i||typeof i.correct!="boolean")return!1;let t=JSON.stringify(e);if(i.fingerprint!==xe(t)&&i.fingerprint!==t)return!1;let n=i.card;return n&&Number.isFinite(new Date(n.due).valueOf())&&n.last_review&&Number.isFinite(new Date(n.last_review).valueOf())&&[0,1,2,3].includes(Number(n.state))&&[n.stability,n.difficulty,n.elapsed_days,n.scheduled_days,n.learning_steps,n.reps,n.lapses].every(s=>Number.isFinite(s)&&s>=0)}var ke=class{constructor(e,t){this.entries=new Map;if(this.key="modernblog:1:"+e.id,this.persistent=t,!!t)try{let n=localStorage.getItem(this.key);if(!n||n.length>6e5)return;let s=JSON.parse(n);for(let r of e.questions)An(s?.[r.id],r)&&this.entries.set(r.id,{...s[r.id],fingerprint:xe(JSON.stringify(r))})}catch(n){n instanceof SyntaxError||(this.persistent=!1)}}get count(){return this.entries.size}missed(e){return this.entries.get(e.id)?.correct===!1}seen(e){return this.entries.has(e.id)}due(e){let t=this.entries.get(e.id)?.card;return!!t&&new Date(t.due).valueOf()<=Date.now()}get next(){let e=Array.from(this.entries.values(),t=>new Date(t.card.due).valueOf());return e.length?new Date(Math.min(...e)):null}record(e,t){let n=this.entries.get(e.id)?.card,s=new Date,r=t?a.Good:a.Again,u;try{u=Dt.next(n??L(s),s,r).card}catch{u=Dt.next(L(s),s,r).card}if(this.entries.set(e.id,{fingerprint:xe(JSON.stringify(e)),correct:t,card:u}),this.persistent)try{localStorage.setItem(this.key,JSON.stringify(Object.fromEntries(this.entries)))}catch{this.persistent=!1}}clear(){if(this.entries.clear(),this.persistent)try{localStorage.removeItem(this.key)}catch{this.persistent=!1}}};var It=Ae`
  :host {
    display: block;
    min-width: 0;
    container-type: inline-size;
    --accent: var(--modern-accent, #5734c7);
    --paper: #fff;
    --ink: #201b36;
    --dim: #625d74;
    --edge: #e1dfeb;
    --tint: #f5f2ff;
    --right: #ecfaf3;
    --positive: #17654b;
    --wrong: #fff0eb;
    --negative: #993623;
    font:
      400 16px/1.5 ui-sans-serif,
      system-ui,
      sans-serif;
    color: var(--ink);
    text-align: start;
    letter-spacing: normal;
    text-transform: none;
    overflow-wrap: anywhere;
  }
  @media (prefers-color-scheme: dark) {
    :host(:not([theme='light'])) {
      --paper: #211e30;
      --ink: #fcfaff;
      --dim: #cbc5d9;
      --edge: #534c61;
      --tint: #322948;
      --accent: var(--modern-accent, #c5b6ff);
      --right: #16392e;
      --positive: #9ef6c6;
      --negative: #ffc1ae;
      --wrong: #492827;
      --button-text: #191133;
      color-scheme: dark;
    }
  }
  :host([theme='dark']) {
    --paper: #211e30;
    --ink: #fcfaff;
    --dim: #cbc5d9;
    --edge: #534c61;
    --tint: #322948;
    --accent: var(--modern-accent, #c5b6ff);
    --right: #16392e;
    --positive: #9ef6c6;
    --negative: #ffc1ae;
    --wrong: #492827;
    --button-text: #191133;
    color-scheme: dark;
  }
  :host([theme='light']) {
    color-scheme: light;
  }
  * {
    box-sizing: border-box;
  }
  .box {
    border: 1px solid var(--edge);
    border-radius: 22px;
    padding: clamp(18px, 6cqi, 32px);
    background: var(--paper);
    box-shadow: 0 8px 28px -14px #281f5626;
  }
  header,
  header div,
  .buttons,
  .primary,
  label {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  header,
  .primary {
    justify-content: space-between;
  }
  header div {
    color: var(--accent);
    font-weight: 750;
    line-height: 1.3;
  }
  svg,
  header span,
  input {
    flex: none;
  }
  header span {
    font:
      600 13px/1.4 ui-monospace,
      monospace;
    color: var(--dim);
  }
  .bar {
    display: flex;
    gap: 5px;
    margin: 17px 0 23px;
  }
  i {
    flex: 1;
    background: var(--edge);
    height: 4px;
    border-radius: 5px;
  }
  i.on {
    background: var(--accent);
  }
  h2 {
    margin: 20px 0;
    font-size: clamp(19px, 5cqi, 24px);
    font-weight: 690;
    line-height: 1.3;
    letter-spacing: -0.035em;
  }
  fieldset {
    display: grid;
    gap: 10px;
    padding: 0;
    border: 0;
    margin: 0 0 20px;
    min-inline-size: 0;
  }
  label {
    cursor: pointer;
    padding: 13px 15px;
    line-height: 1.45;
    min-height: 52px;
    border-radius: 12px;
    font-size: 15px;
    font-weight: 500;
    border: 1px solid var(--edge);
    gap: 12px;
  }
  label span {
    flex: 1;
    min-width: 0;
  }
  input {
    margin: 0;
    width: 17px;
    height: 17px;
    accent-color: var(--accent);
  }
  fieldset:disabled label {
    cursor: default;
  }
  fieldset:not(:disabled) label:hover,
  .active {
    border-color: var(--accent);
    background: var(--tint);
  }
  .right {
    background: var(--right);
    border-color: var(--positive);
    color: var(--positive);
  }
  .wrong {
    background: var(--wrong);
    border-color: var(--negative);
    color: var(--negative);
  }
  button {
    font: inherit;
    color: var(--button-text, #fff);
    font-size: 15px;
    font-weight: 650;
    line-height: 1.4;
    border: 1px solid transparent;
    cursor: pointer;
    padding: 12px 17px;
    background: var(--accent);
    border-radius: 11px;
  }
  .primary {
    width: 100%;
    min-height: 48px;
  }
  button:disabled {
    background: var(--tint);
    color: var(--dim);
    cursor: default;
  }
  button:enabled:hover {
    filter: brightness(0.93);
  }
  .primary span {
    font-size: 21px;
    line-height: 1;
  }
  .outline {
    border-color: var(--edge);
    background: var(--paper);
    color: var(--ink);
  }
  .link {
    background: transparent;
    color: var(--accent);
    padding: 5px 0;
    border-radius: 2px;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .reset {
    margin-top: 14px;
    color: var(--dim);
    font-size: 14px;
  }
  .feedback {
    margin: 0 0 18px;
    font-size: 15px;
  }
  .feedback p {
    margin: 0.4em 0;
  }
  blockquote {
    margin: 12px 0 6px;
    padding: 10px 15px;
    background: var(--tint);
    border-inline-start: 3px solid var(--accent);
  }
  .buttons {
    flex-wrap: wrap;
    margin-top: 18px;
  }
  .small,
  [role='status'] {
    color: var(--dim);
    font-size: 14px;
    display: block;
    margin: 10px 0 0;
  }
  :focus-visible {
    outline: 3px solid var(--accent);
    outline-offset: 3px;
  }
  .back {
    position: fixed;
    z-index: 10000;
    right: 20px;
    bottom: 20px;
    box-shadow: 0 3px 15px #17122333;
  }
  @container (max-width:340px) {
    label {
      font-size: 14px;
      padding: 11px;
      gap: 8px;
    }
    header {
      font-size: 14px;
    }
    .bar {
      gap: 2px;
    }
  }
`;async function En(i,e){let t=new URL(i,document.baseURI);if(!["https:","http:"].includes(t.protocol))throw new Error("Use an HTTP or HTTPS quiz URL.");let n=await fetch(t,{credentials:"omit",referrerPolicy:"no-referrer",signal:e});if(!n.ok||!n.body)throw new Error("Could not load this quiz. Check its URL and access settings.");let s=n.body.getReader(),r=new TextDecoder,u=0,o="";try{for(;;){let{value:l,done:c}=await s.read();if(c)return o+r.decode();if(u+=l.byteLength,u>he)throw new Error("Quiz exceeds 512 KiB.");o+=r.decode(l,{stream:!0})}}finally{await s.cancel()}}var Ke=class extends C{constructor(){super(...arguments);this.error="";this.queue=[];this.index=0;this.score=0;this.choice=-1;this.checked=!1;this.reviewOnly=!1;this.finding="";this.confirmReset=!1}static{this.styles=It}static{this.properties={src:{type:String},data:{attribute:"data-quiz"},ephemeral:{type:Boolean}}}connectedCallback(){super.connectedCallback(),this.hasUpdated&&this.load()}disconnectedCallback(){super.disconnectedCallback(),this.request?.abort(),this.highlight?.cancel(),clearTimeout(this.timer),this.timer=void 0}updated(t){(t.has("src")||t.has("data")||t.has("ephemeral")||!this.request)&&this.load()}async load(){this.request?.abort();let t=this.request=new AbortController;this.highlight?.cancel(),this.quiz=void 0,this.error="",clearTimeout(this.timer),this.timer=void 0,this.requestUpdate();let n=window.setTimeout(()=>t.abort(),15e3);try{if(!!this.src==!!this.data)throw new Error("Supply either src or data-quiz.");let s=this.data||await En(this.src,t.signal);if(t!==this.request||!this.isConnected)return;let r=wt(s);this.progress=new ke(r,!this.ephemeral),this.quiz=r,this.begin(this.progress.count?[]:r.questions,!1)}catch(s){if(t!==this.request||!this.isConnected)return;this.error=t.signal.aborted?"The quiz took too long to load.":s instanceof TypeError?"Quiz unavailable. Check the URL, network and CORS settings.":s.message,this.requestUpdate()}finally{clearTimeout(n)}}async focusOn(t){await this.updateComplete;let n=this.renderRoot.querySelector(t);n?.focus({preventScroll:!0}),n&&(n.getBoundingClientRect().top<0||n.getBoundingClientRect().bottom>innerHeight)&&n.scrollIntoView({block:"center"})}begin(t,n=!0){this.queue=t,this.index=this.score=0,this.reviewOnly=!t.length,this.confirmReset=!1,this.advanceState(),n&&this.focusOn("h2")}advanceState(){this.choice=-1,this.checked=!1,this.finding="",this.highlight?.cancel(),clearTimeout(this.timer),this.timer=void 0,this.requestUpdate()}check(){let t=this.queue[this.index];if(this.checked||this.choice<0||!t)return;let n=this.choice===t.answer;this.checked=!0,n&&this.score++,this.progress.record(t,n),this.requestUpdate(),this.focusOn(".feedback")}next(){this.index++,this.advanceState(),this.focusOn("h2")}findSource(t){let n=this.closest("article")||this.closest("main")||document,s=(this.passageNodes??Array.from(n.querySelectorAll("p,li,blockquote"))).filter(u=>!u.querySelector("p,li,blockquote")&&u.getClientRects().length&&ye(u.innerText||"").includes(ye(t)));if(s.length!==1){this.finding=s.length?"There are several matches. Check the quote above.":"This passage is missing from the visible page. Check the quote above.",this.requestUpdate();return}this.finding="found",this.requestUpdate();let r=s[0];r.scrollIntoView({block:"center"}),this.highlight?.cancel(),this.highlight=r.animate?.([{backgroundColor:"#ffe28399"},{backgroundColor:"#ffe28399"}],8e3),this.focusOn(".back")}session(){let t=this.quiz.questions,n=t.filter(o=>this.progress.missed(o)),s=t.filter(o=>!this.progress.seen(o)),r=t.filter(o=>this.progress.due(o)),u=this.progress.next;return u&&!r.length&&!this.timer&&(this.timer=window.setTimeout(()=>{this.timer=void 0,this.requestUpdate()},Math.min(2147483647,Math.max(200,u.valueOf()-Date.now()+50)))),v`
      <h2 tabindex="-1">
        ${this.reviewOnly?"Welcome back":this.score+" of "+this.queue.length+" correct this round"}
      </h2>
      <p>${this.progress.count} of ${t.length} practiced · ${n.length} missed</p>
      ${u?v`<p class="small">
              ${r.length?"You have questions due for review.":"Next review on this device \xB7 "+u.toLocaleString(void 0,{dateStyle:"medium",timeStyle:"short"})}
            </p>`:y}
      <div class="buttons">
        ${s.length?v`<button @click=${()=>this.begin(s)}>Continue (${s.length})</button>`:y}
        ${r.length?v`<button @click=${()=>this.begin(r)}>Review due (${r.length})</button>`:y}
        ${n.length&&(n.length!==r.length||n.some(o=>!r.includes(o)))?v`<button @click=${()=>this.begin(n)}>Retry missed (${n.length})</button>`:y}
        <button class="outline" @click=${()=>this.begin(t)}>Practice all</button>
      </div>
      ${this.confirmReset?v`<div class="buttons">
              <span>Clear this quiz’s review history?</span>
              <button
                class="link"
                @click=${()=>{this.progress.clear(),this.begin(t)}}
              >
                Yes, clear
              </button>
              <button
                class="link"
                @click=${()=>{this.confirmReset=!1,this.requestUpdate()}}
              >
                Cancel
              </button>
            </div>`:v`<button
              class="link reset"
              @click=${()=>{this.confirmReset=!0,this.requestUpdate()}}
            >
              Reset progress
            </button>`}
    `}question(t){let n=this.choice===t.answer;return v`
      <h2 tabindex="-1" id="prompt">${t.prompt}</h2>
      <fieldset aria-labelledby="prompt" ?disabled=${this.checked}>
        ${t.choices.map((s,r)=>v`
            <label
              class=${this.checked&&r===t.answer?"right":this.choice===r?this.checked?"wrong":"active":""}
            >
              <input
                type="radio"
                name="answer"
                .checked=${this.choice===r}
                @change=${()=>{this.choice=r,this.requestUpdate()}}
              />
              <span>${s}</span>
              ${this.checked&&r===t.answer?v`<strong aria-label="Correct answer">✓</strong>`:this.checked&&r===this.choice?v`<strong aria-label="Your answer">×</strong>`:y}
            </label>
          `)}
      </fieldset>
      ${this.checked?v` <div
                class="feedback"
                tabindex="-1"
                role="group"
                aria-labelledby="result"
                aria-describedby="explanation"
              >
                <strong id="result"
                  >${n?"Correct":"Correct answer \xB7 "+t.choices[t.answer]}</strong
                >
                <p id="explanation">${t.explanation}</p>
                <blockquote>${t.quote}</blockquote>
                <button class="link source" @click=${()=>this.findSource(t.quote)}>
                  Find in article <span aria-hidden="true">↗</span>
                </button>
                ${this.finding==="found"?v`<button
                        class="back"
                        @click=${()=>{this.finding="",this.highlight?.cancel(),this.requestUpdate(),this.focusOn(".source")}}
                      >
                        Back to question ↓
                      </button>`:v`<span role="status">${this.finding}</span>`}
              </div>
              <button class="primary" @click=${this.next}>
                ${this.index===this.queue.length-1?"See results":"Next question"}
                <span aria-hidden="true">→</span>
              </button>`:v`<button class="primary" ?disabled=${this.choice===-1} @click=${this.check}>
              Check answer <span aria-hidden="true">→</span>
            </button>`}
    `}render(){if(this.error)return v`<div class="box" role="alert">
        ${this.error} <button class="link" @click=${this.load}>Retry</button>
      </div>`;if(!this.quiz)return v`<div role="status">Loading quiz…</div>`;let t=this.queue[this.index];return v`<section class="box" aria-label=${this.quiz.title}>
      <header>
        <div>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"
              fill="currentColor"
            /></svg
          >${this.quiz.title}
        </div>
        ${t?v`<span>${this.index+1} / ${this.queue.length}</span>`:y}
      </header>
      ${t?v`<div class="bar" aria-hidden="true">
                ${this.queue.map((n,s)=>v`<i class=${s<=this.index?"on":""}></i>`)}
              </div>
              ${_t(t.id,this.question(t))}`:this.session()}
      ${!this.progress.persistent&&!this.ephemeral?v`<p class="small">Storage unavailable. Progress lasts for this session.</p>`:y}
    </section>`}};customElements.get("modern-quiz")||customElements.define("modern-quiz",Ke);})();
