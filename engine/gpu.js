// The two slow jobs of a render, done on the graphics card: moving 2D drawings into the 3D scene, and handing finished frames to the video encoder.
import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
let R; export const use = (renderer) => { R = renderer; };
const VERT = "void main(){gl_Position=vec4(position.xy,0.,1.);}", pass = (fragmentShader, uniforms) => new FullScreenQuad(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: "precision highp float;precision highp int;out vec4 o;" + fragmentShader, uniforms, blending: THREE.NoBlending, depthTest: false, depthWrite: false }));
const paint = (quad, target) => { const old = R.getRenderTarget(); R.setRenderTarget(target); quad.render(R); R.setRenderTarget(old); };
const plain = (c) => { const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; return t; };

// A texture for a canvas that is redrawn for every frame. Browsers need about 50 ms to copy a big canvas into an sRGB texture, but 1 ms into a plain one.
// So it is copied plain, and the graphics card makes the sRGB texture from it. The colours stay the same. Call redraw() after drawing.
let copy;
export function liveTexture(c) {
  const from = plain(c), to = new THREE.WebGLRenderTarget(c.width, c.height, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, depthBuffer: false });
  copy ??= pass("uniform sampler2D t;void main(){vec4 c=texelFetch(t,ivec2(gl_FragCoord.xy),0);o=vec4(mix(c.rgb/12.92,pow((c.rgb+.055)/1.055,vec3(2.4)),step(.04045,c.rgb)),c.a);}", { t: { value: null } });
  to.texture.redraw = () => { from.needsUpdate = true; copy.material.uniforms.t.value = from; paint(copy, to); }; to.texture.addEventListener("dispose", () => { to.dispose(); from.dispose(); }); return to.texture;
}

// Turns the finished picture plus the captions into video colours (BT.709, 4:2:0) and reads them back while the next frame is being drawn.
export function camera(hud, W, H, Q = 1) { // Q = how many times larger the picture is drawn
  const words = plain(hud), out = new THREE.WebGLRenderTarget(W / 4, H * 1.5, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); words.premultiplyAlpha = true;
  const quad = pass(`uniform sampler2D pic,hud;const int W=${W},H=${H},Q=${Q};
vec3 at(int x,int y){ivec2 p=ivec2(clamp(x,0,W-1),H-1-y);vec4 h=texelFetch(hud,p,0);vec3 c=vec3(0.);for(int j=0;j<Q*Q;j++)c+=clamp(texelFetch(pic,p*Q+ivec2(j%Q,j/Q),0).rgb,0.,1.);return c/float(Q*Q)*(1.-h.a)+h.rgb;}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 q;
if(p.y<H){for(int i=0;i<4;i++)q[i]=(16.+219.*dot(at(p.x*4+i,p.y),vec3(.2126,.7152,.0722)))/255.;o=q;return;}
int r=p.y-H,v=r/(H/4),y=(r-v*(H/4))*2+p.x/(W/8),x=(p.x%(W/8))*4;vec3 k=v==0?vec3(-.114572,-.385428,.5):vec3(.5,-.454153,-.045847);
for(int i=0;i<4;i++){int a=(x+i)*2,b=y*2;vec3 c=(at(a-1,b)+at(a-1,b+1)+at(a+1,b)+at(a+1,b+1)+2.*(at(a,b)+at(a,b+1)))/8.;q[i]=(128.+224.*dot(c,k))/255.;}o=q;}`, { pic: { value: null }, hud: { value: words } });
  return (picture) => { words.needsUpdate = true; quad.material.uniforms.pic.value = picture; paint(quad, out); return R.readRenderTargetPixelsAsync(out, 0, 0, W / 4, H * 1.5, new Uint8Array(W * H * 1.5)); };
}
