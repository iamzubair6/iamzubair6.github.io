// Precompute the distant sky and ridges once. The animated pass samples
// this panorama twice, once directly and once through the water normals.
export const screenVertex = `
varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}
`;
const noise = `
float hash(vec2 p){
 vec3 p3=fract(p.xyx*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float n(vec2 p){
 vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
`;
export const panorama = `
varying vec2 vUv;
${noise}
float fb(vec2 p){
 float f=0.,b=.54;
 for(int i=0;i<7;i++){f+=b*n(p); p=mat2(1.68,1.19,-1.19,1.68)*p+2.1;b*=.51;}
 return f;
}
float ridge(float x,float seed){
 return .74*fb(vec2(x*3.7,seed))+.26*fb(vec2(x*15.,seed+9.));
}
void main(){
 vec2 p=vec2((vUv.x-.5)*3.4,vUv.y-.23);
 float sun=exp(-abs(p.x-.28)*2.7);
 float y=max(0.,p.y);
 vec3 col=mix(vec3(.50,.59,.76),vec3(1.,.77,.55),sun);
 col=mix(col,vec3(.28,.39,.6),smoothstep(.01,.39,y));
 col=mix(col,vec3(.034,.063,.14),smoothstep(.15,.78,y));
 float cloud=fb(vec2(p.x*2.9,p.y*10.)+fb(p*5.));
 float sweep=fb(vec2(p.x*2.,p.y*24.+cloud*3.));
 col+=smoothstep(.38,.9,cloud*.45+sweep*.55)*vec3(.33,.22,.16)*(1.-smoothstep(.1,.65,y));
 col+=.045*(cloud-.5);
 col+=vec3(.94,.45,.15)*exp(-length((p-vec2(.28,.035))*vec2(5.,14.)));
 vec2 star=p*340.;
 col+=.76*step(.9974,hash(floor(star)))*(1.-smoothstep(.0,.37,length(fract(star)-.5)))*smoothstep(.22,.5,y);
 for(int i=0;i<5;i++){
 float j=float(i);
 float u=p.x+.72*j;
 float h=ridge(u,3.+j*11.);
 float valley=smoothstep(.02,.95,abs(p.x-.28));
 float peak=.025+.10*valley+.032*(4.-j)+(.13+.29*valley)*(h-.54);
 float depth=peak-p.y;
 if(depth>0.){
 float rock=fb(vec2(84.*u+depth*36.,9.*depth+81.*h));
 float slope=(ridge(u+.003,3.+j*11.)-h)*46.;
 float face=clamp(slope*sign(.28-p.x)+rock*.8-.14,0.,1.);
 float mist=sun*.30+exp(-max(0.,p.y)*14.)*.18;
 float snow=smoothstep(.4,.74,rock+face*.33-depth*2.9);
 vec3 cliff=mix(vec3(.27,.31,.44),vec3(.027,.045,.084),j*.25);
 cliff+=vec3(.22,.18,.17)*(face*.46+snow*.72)*(.89-.16*j);
 cliff+=vec3(.45,.31,.25)*mist;
 col=mix(cliff,col,.44-.11*j);
 }
 }
 col+=(hash(gl_FragCoord.xy)-.5)*.021;
 gl_FragColor=vec4(col,1.);
}`;
export const water = `
varying vec2 vUv;
uniform sampler2D sky;
uniform float time,aspect,progress,zoom,level;
uniform vec2 center,pan;
uniform float radius;
${noise}
void main(){
 vec2 p=vec2((vUv.x-.5)*aspect,vUv.y-level);
 vec2 uv=vec2(p.x/3.4,.0)+vec2(.5,.23)+pan;
 float y=abs(p.y);
 vec2 q=vec2(p.x,abs(p.y));
 float ripple=0.;
 if(p.y<0.){
 float z=1./(y+.045);
 vec2 w=vec2(p.x*z*3.,z*6.+time*.48);
 ripple=n(w)+.46*n(w*2.46-time*.41)+.26*n(w*5.1+time*.55)-.85;
 q.y+=ripple*(.012+y*.49);
 q.x+=ripple*(.009+y*.22);
 }
 vec2 sampleUV=(vec2(q.x/3.4,q.y)*zoom+vec2(.5,.23)+pan);
 vec3 col=texture2D(sky,clamp(sampleUV,vec2(.001),vec2(.999))).rgb;
 vec2 c=vec2((center.x-.5)*aspect,center.y-level);
 float d=length((q-c)*vec2(1.09,1.));
 float glow=abs(d-radius*.89);
 col+=vec3(.055,.177,.39)*exp(-glow*24.);
 if(p.y<0.){
 float fres=1.-smoothstep(0.,.52,y);
 col*=vec3(.57,.69,.8)*(.58+.42*fres);
 col+=vec3(.06,.18,.38)*exp(-abs(q.x-c.x)*8.)*max(.0,.6+ripple);
 col+=vec3(.16,.58,1.)*exp(-glow*145.)*(1.-.83*y);
 col+=vec3(.75,.53,.35)*exp(-abs(q.x-.28)*9.)*smoothstep(.16,.60,ripple);
 col+=vec3(.046,.086,.145)*ripple;
 }
 col=mix(col,vec3(.025,.046,.087),progress*.76);
 col*=1.-.28*dot(vUv-.5,vUv-.5);
 col+=(hash(gl_FragCoord.xy)-.5)*.017;
 gl_FragColor=vec4(col,1.);
}`;
// A brushed alloy shaded from world-space normals and reflected studio strips.
export const metalVertex = `
varying vec3 normalW,eye;varying vec2 vUv;
void main(){
 mat4 model=modelMatrix;
 #ifdef USE_INSTANCING
 model=modelMatrix*instanceMatrix;
 #endif
 vec4 world=model*vec4(position,1.);
 normalW=normalize(mat3(model)*normal);eye=world.xyz-cameraPosition;vUv=uv;
 gl_Position=projectionMatrix*viewMatrix*world;
}`;
export const metalFragment = `
varying vec3 normalW,eye;varying vec2 vUv;
uniform float dark;
void main(){
 vec3 N=normalize(normalW),V=normalize(eye),r=reflect(V,N);
 float f=pow(1.-abs(dot(N,V)),3.);
 float h=r.y*.7+r.x*.33+r.z*.23;
 float shine=smoothstep(.18,.49,h);
 vec3 col=mix(vec3(.024,.047,.09),vec3(.67,.79,.97),shine);
 col+=.21*sqrt(abs(r.x))*vec3(.42,.6,.9);
 col+=vec3(1.,.83,.68)*exp(-abs(h-.06)*43.);
 col+=vec3(.7,.89,1.)*exp(-abs(h+.44)*31.);
 col+=vec3(.145,.43,.95)*exp(-abs(h+.55)*12.);
 col+=.64*exp(-abs(r.x-.42)*24.);
 col*=1.-dark*.68;
 col+=f*vec3(.55,.71,.95);
 gl_FragColor=vec4(col,1.);
}`;
