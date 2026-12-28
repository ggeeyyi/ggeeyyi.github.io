/* An orbitable reconstruction of the launch build. Scene units are metres,
   Z is up. The player supplies the time, including when scrubbing backwards. */
window.launchWorld=async function(surface,{signal,failed,reduced,readout,mesh,yieldIdle,background}){
 // Choose the sampling method once, never in response to a gesture.
 // Smaller displays can fit four subpixels per display pixel inside UHD.
 // At larger sizes keep the driver's multisampling at native resolution.
 const ss=(window.innerWidth*(devicePixelRatio||1)<=1440&&window.innerHeight*(devicePixelRatio||1)<=1080)?2:1;
 const gl=surface.getContext('webgl2',{alpha:false,antialias:ss===1,preserveDrawingBuffer:false,powerPreference:'high-performance'});
 if(!gl)throw Error('WebGL2 unavailable');
 const coarse={"1":{"center":[-0.04150390625,-0.23565673828125,-10.6203031539917],"scale":761.499755859375,"start":0,"glow":2.83,"ranges":[["water",0,20,0,24],["land",20,7397,24,6717],["pad",7417,6900,6741,5534]],"offset":0,"length":357820},"2":{"center":[0.0,9.799956321716309,-1.3402233123779297],"scale":26.282955169677734,"start":0,"glow":3.42,"ranges":[["deck",0,15098,0,10475]],"offset":357820,"length":317944},"3":{"center":[0.0,23.704280853271484,61.180870056152344],"scale":58.53363037109375,"start":0.04,"glow":5.72,"ranges":[["steel",0,18996,0,15894]],"offset":675764,"length":421932},"4":{"center":[-7.257670879364014,23.334896087646484,121.625],"scale":19.04832887649536,"start":2.75,"glow":4.18,"ranges":[["crane",0,13296,0,8461]],"offset":1097696,"length":269560},"5":{"center":[-0.0027871131896972656,23.560060501098633,60.5],"scale":43.5,"start":3.4,"glow":5.25,"ranges":[["arms",0,14992,0,12087]],"offset":1367256,"length":341268},"6":{"center":[-1.430511474609375e-06,-0.04694700241088867,122.89008712768555],"scale":53.29843521118164,"start":0.08,"glow":8.28,"ranges":[["rocket",0,13400,0,8296],["bands",13400,1999,8296,2826]],"offset":1708524,"length":343240},"7":{"center":[-5.252181521352962,5.179911732259732,73.16464082507667],"scale":2.686373403201003,"start":7.32,"glow":3.12,"ranges":[["fin",0,2750,0,2479]],"offset":2051764,"length":68072},"8":{"center":[2.6226043701171875e-05,-0.03833198547363281,68.3314208984375],"scale":5.645540714263916,"start":7.45,"glow":4.43,"ranges":[["engines",0,18996,0,5565]],"offset":2119836,"length":338820},"14":{"center":[2.8547322750091553,0.23696017265319824,70.50254821777344],"scale":9.711053848266602,"start":8.79,"glow":4.73,"ranges":[["ice",0,5195,0,1740]],"offset":2458656,"length":92652}};
 const detailed={"1":{"center":[-0.04150390625,-0.23565673828125,-10.6203031539917],"scale":761.499755859375,"start":0,"glow":2.83,"ranges":[["water",0,20,0,24],["land",20,45966,24,29367],["pad",45986,39796,29391,23020]]},"2":{"center":[0.0,9.799956321716309,-1.3402233123779297],"scale":26.282955169677734,"start":0,"glow":3.42,"ranges":[["deck",0,139431,0,96674]]},"3":{"center":[0.0,23.704280853271484,61.180870056152344],"scale":58.53363037109375,"start":0.04,"glow":5.72,"ranges":[["steel",0,136888,0,119975]]},"4":{"center":[-7.257670879364014,23.334896087646484,121.625],"scale":19.04832887649536,"start":2.75,"glow":4.18,"ranges":[["crane",0,65000,0,46041]]},"5":{"center":[-0.0027871131896972656,23.560060501098633,60.5],"scale":43.5,"start":3.4,"glow":5.25,"ranges":[["arms",0,114975,0,96664]]},"6":{"center":[-1.430511474609375e-06,-0.04694700241088867,122.89008712768555],"scale":53.29843521118164,"start":0.08,"glow":8.28,"ranges":[["rocket",0,123886,0,111142],["bands",123886,6976,111142,8872]]},"7":{"center":[-5.252181521352962,5.179911732259732,73.16464082507667],"scale":2.686373403201003,"start":7.32,"glow":3.12,"ranges":[["fin",0,33206,0,12230]]},"8":{"center":[2.6226043701171875e-05,-0.03833198547363281,68.3314208984375],"scale":5.645540714263916,"start":7.45,"glow":4.43,"ranges":[["engines",0,175999,0,108706]]},"14":{"center":[2.8547322750091553,0.23696017265319824,70.50254821777344],"scale":9.711053848266602,"start":8.79,"glow":4.73,"ranges":[["ice",0,73497,0,32933]]}};
 const clouds={"9":{"center":[0.26171302795410156,-0.1604328155517578,25.115030765533447],"scale":40.650548458099365,"first":0,"count":27500,"start":13.7},"10":{"center":[-0.47607994079589844,13.05548095703125,11.620418548583984],"scale":72.338623046875,"first":27500,"count":22100,"mist":[27500,18500],"jets":[46000,3600],"start":12.05},"11":{"center":[-6.057021073997021,18.101389408111572,39.91884231567383],"scale":25.23855209350586,"first":49600,"count":11500,"start":9.65},"12":{"center":[-8.637372504244347,-152.04867961077557,72.59934464725094],"scale":111.21128716522443,"first":61100,"count":38000,"start":17.94},"13":{"center":[9.635076115659764,187.17908713471053,48.87680481905211],"scale":114.13698379271051,"first":99100,"count":38000,"start":17.94}};
 const path=[[-0.349066,1.064651,196.0,-84.0,-15.0,522.732607,6.37037,-0.0,-0.075],[-0.337428,1.053951,192.422027,-81.357717,-13.820938,513.558402,6.37037,-0.0,-0.075],[-0.307036,1.025509,183.014184,-74.605625,-10.724021,489.591873,6.37037,-0.0,-0.075],[-0.264671,0.984808,169.765587,-65.505857,-6.369652,456.544486,6.37037,-0.0,-0.075],[-0.217113,0.937332,154.66535,-55.820549,-1.418233,419.765721,6.37037,-0.0,-0.075],[-0.171143,0.888565,139.702588,-47.311833,3.469833,383.597911,6.37037,-0.0,-0.075],[-0.129547,0.840018,125.120392,-40.728706,7.942997,347.110686,6.37037,-0.0,-0.075],[-0.083623,0.782668,106.928801,-33.820453,12.649477,302.203941,6.37037,-0.0,-0.075],[-0.034397,0.718183,86.286657,-26.706892,17.61168,255.623561,6.37037,-0.0,-0.075],[0.016136,0.649229,64.808956,-19.749732,22.781854,212.809787,6.37037,-0.0,-0.075],[0.065983,0.578474,44.110692,-13.310677,28.112246,176.641853,6.37037,-0.0,-0.075],[0.113148,0.508586,25.806861,-7.751434,33.555105,148.090866,6.37037,-0.0,-0.075],[0.155637,0.442231,11.512459,-3.433709,39.062678,127.033106,6.37037,-0.0,-0.075],[0.191456,0.382077,2.842482,-0.71921,44.587213,112.948609,6.37037,-0.0,-0.075],[0.219427,0.329907,0.811664,0.183402,50.173735,105.049287,6.37037,-0.0,-0.075],[0.24506,0.28019,0.407858,0.583213,56.442716,99.371085,6.37037,-0.0,-0.075],[0.266126,0.235651,0.139953,0.854808,62.77651,95.215214,6.37037,-0.0,-0.075],[0.278059,0.201538,0.01152,0.987873,68.254577,92.926374,6.37037,-0.0,-0.075],[0.2773,0.179958,0.0,1.0,72.306025,92.451131,6.37037,-0.0,-0.075],[0.266166,0.161043,0.0,1.0,75.866868,92.241062,6.37037,-0.0,-0.075],[0.246807,0.143589,0.0,1.0,79.128078,92.09347,6.37037,-0.0,-0.075],[0.221096,0.127645,0.0,1.0,82.151424,91.986675,6.37037,-0.0,-0.075],[0.190907,0.113263,0.0,1.0,84.998672,91.899177,6.37037,-0.0,-0.075],[0.158113,0.100493,0.0,1.0,87.731593,91.809579,6.37037,-0.0,-0.075],[0.124589,0.089385,0.0,1.0,90.411955,91.696575,6.37037,-0.0,-0.075],[0.092207,0.079991,0.0,1.0,93.101525,91.538975,6.37037,-0.0,-0.075],[0.062842,0.07236,-0.0,1.0,95.862072,91.315784,6.37037,-0.0,-0.075],[0.03708,0.066363,0.0,1.052761,98.818324,90.771138,6.37037,-0.0,-0.075],[0.010883,0.061229,0.0,1.349274,102.182066,89.043899,6.37037,-0.0,-0.075],[-0.015874,0.056753,-0.0,1.853866,105.794808,86.314921,6.37037,-0.0,-0.075],[-0.042785,0.052806,-0.0,2.505796,109.463277,82.888701,6.37037,-0.0,-0.075],[-0.069441,0.049258,0.0,3.244324,112.994198,79.056024,6.37037,-0.0,-0.075],[-0.095434,0.04598,-0.0,4.008707,116.194298,75.07705,6.37037,-0.0,-0.075],[-0.120357,0.042843,-0.0,4.738206,118.870303,71.172866,6.37037,-0.0,-0.075],[-0.143802,0.039718,-0.0,5.372078,120.82894,67.524156,6.37037,-0.0,-0.075],[-0.165361,0.036474,-0.0,5.849582,121.876935,64.275246,6.37037,-0.0,-0.075],[-0.185394,0.033094,0.0,6.146727,121.846614,61.439953,6.37037,-0.0,-0.075],[-0.206637,0.029994,-0.0,6.408452,120.846713,58.604172,6.37037,-0.0,-0.075],[-0.227308,0.027065,0.0,6.642272,119.118934,55.804186,6.37037,-0.0,-0.075],[-0.244999,0.024114,0.0,6.830554,116.901622,53.13292,6.37037,-0.0,-0.075],[-0.257298,0.020949,0.0,6.955668,114.433125,50.666083,6.37037,-0.0,-0.075],[-0.261798,0.017377,0.0,7.0,111.951482,48.464736,6.37037,-0.0,-0.075],[-0.25838,0.013091,-0.0,7.0,108.950479,46.559453,6.37037,-0.0,-0.075],[-0.249326,0.008173,0.0,7.0,105.186291,44.847706,6.37037,-0.0,-0.075],[-0.236018,0.002987,0.0,7.0,101.200248,43.199037,6.37037,-0.0,-0.075],[-0.218034,-0.002084,-0.0,6.984686,97.407504,41.522616,6.37037,-0.0,-0.075],[-0.182926,-0.006752,-0.0,6.838141,93.221057,39.917463,6.37037,-0.0,-0.075],[-0.132421,-0.011259,0.0,6.568231,88.760218,38.378463,6.37037,-0.0,-0.075],[-0.071904,-0.01592,0.0,6.214226,84.374142,36.86816,6.37037,-0.0,-0.075],[-0.006763,-0.02105,-0.0,5.815397,80.411982,35.354718,6.37037,-0.0,-0.075],[0.057618,-0.026964,0.0,5.411014,77.222894,33.811789,6.37037,-0.0,-0.075],[0.115854,-0.033976,0.0,5.040349,75.15603,32.218594,6.37037,-0.0,-0.075],[0.171873,-0.042807,0.0,4.694181,74.003927,30.504187,6.37037,-0.0,-0.075],[0.235494,-0.053996,0.0,4.319638,73.024956,28.647832,6.37037,-0.0,-0.075],[0.30258,-0.067183,0.0,3.927486,72.184998,26.756844,6.37037,-0.0,-0.075],[0.368822,-0.081996,0.0,3.529323,71.459388,24.919466,6.37037,-0.0,-0.075],[0.429911,-0.098064,0.0,3.13675,70.823457,23.203486,6.37037,-0.0,-0.075],[0.481537,-0.115015,-0.0,2.761368,70.252541,21.658496,6.37037,-0.0,-0.075],[0.519393,-0.132478,0.0,2.414776,69.721974,20.319538,6.37037,-0.0,-0.075],[0.539169,-0.150082,0.0,2.108573,69.207088,19.211432,6.37037,-0.0,-0.075],[0.541052,-0.169434,-0.0,1.838547,68.701569,18.317836,6.37037,-0.0,-0.075],[0.541052,-0.195799,0.0,1.561784,68.257326,17.515336,6.37037,-0.0,-0.075],[0.541052,-0.22398,0.0,1.306811,67.860438,16.814232,6.37037,-0.0,-0.075],[0.541052,-0.247747,-0.0,1.109837,67.488901,16.236795,6.37037,-0.0,-0.075],[0.541052,-0.260867,-0.0,1.007073,67.120709,15.802974,6.37037,-0.0,-0.075],[0.534494,-0.260552,0.040933,1.01873,66.757032,15.493897,6.37037,-0.0,-0.075],[0.50467,-0.254771,0.217356,1.109493,66.440443,15.209769,6.37037,-0.0,-0.075],[0.457754,-0.245404,0.470445,1.266339,66.138704,14.960821,6.37037,-0.0,-0.075],[0.401506,-0.233692,0.731132,1.478994,65.814178,14.764697,6.37037,-0.0,-0.075],[0.343682,-0.220882,0.930348,1.737185,65.429227,14.638464,6.37037,-0.0,-0.075],[0.291941,-0.208198,0.999511,2.033645,64.946128,14.602924,6.37037,-0.0,-0.075],[0.241036,-0.194659,0.945945,2.680076,64.326642,15.065681,6.37037,-0.0,-0.075],[0.185764,-0.179278,0.821575,3.769567,63.566691,16.232051,6.37037,-0.0,-0.075],[0.128326,-0.162327,0.651688,5.129913,62.6754,18.049541,6.37037,-0.0,-0.075],[0.070927,-0.14408,0.461572,6.588908,61.661894,20.471025,6.37037,-0.0,-0.075],[0.01577,-0.12481,0.276513,7.974344,60.535297,23.402713,6.37037,-0.0,-0.075],[-0.034944,-0.104791,0.121799,9.114016,59.304734,26.651305,6.37037,-0.0,-0.075],[-0.079009,-0.084296,0.022716,9.835718,57.979329,29.879198,6.37037,-0.0,-0.075],[-0.114579,-0.063268,-0.0,9.992736,56.537482,32.651817,6.37037,-0.0,-0.075],[-0.145749,-0.037334,0.0,9.874521,54.557052,35.496705,6.37037,-0.0,-0.075],[-0.174501,-0.006871,-0.0,9.641443,52.054249,38.643544,6.37037,-0.0,-0.075],[-0.201079,0.025769,-0.0,9.332306,49.228061,42.005444,6.37037,-0.0,-0.075],[-0.225731,0.058235,-0.0,8.985916,46.277477,45.457482,6.37037,-0.0,-0.075],[-0.248703,0.088175,0.0,8.641078,43.401484,48.832372,6.37037,-0.0,-0.075],[-0.270239,0.113239,0.0,8.336598,40.799072,51.921161,6.37037,-0.0,-0.075],[-0.290587,0.131074,0.0,8.11128,38.669227,54.481187,6.37037,-0.0,-0.075],[-0.309992,0.139329,0.0,8.003932,37.210939,56.253014,6.37037,-0.0,-0.075],[-0.328414,0.138686,0.0,8.051052,36.347159,57.210898,6.37037,-0.0,-0.075],[-0.345425,0.135032,-0.0,8.231651,35.581174,57.820408,6.37037,-0.0,-0.075],[-0.361166,0.12916,0.0,8.481583,34.927944,58.255416,6.37037,-0.0,-0.075],[-0.375805,0.121645,0.0,8.73605,34.423072,58.683016,6.37037,-0.0,-0.075],[-0.389506,0.113063,-0.0,8.930256,34.10216,59.275834,6.37037,-0.0,-0.075],[-0.402447,0.103957,-0.0,8.999612,34.005014,60.221548,6.37037,-0.0,-0.075],[-0.416296,0.089797,-0.0,8.933701,34.805316,62.825321,6.37037,-0.0,-0.075],[-0.430596,0.069843,0.0,8.770683,36.584501,67.508298,6.37037,-0.0,-0.075],[-0.443085,0.048101,0.000365,8.533653,38.784257,73.587336,6.37037,-0.0,-0.074961],[-0.451502,0.028557,0.063065,8.258055,40.843572,80.141288,6.37037,-4.2e-05,-0.068269],[-0.453765,0.014967,0.220792,7.966961,42.232232,85.958296,6.37037,-0.000146,-0.051435],[-0.453187,0.003726,0.455342,7.507609,43.343623,91.95995,6.37037,-0.0003,-0.026402],[-0.451934,-0.007562,0.748511,6.847763,44.468581,98.859694,6.37037,-0.000493,0.004888],[-0.450163,-0.01865,1.082095,6.040324,45.580781,106.530951,6.37037,-0.000713,0.040491],[-0.448033,-0.029291,1.437888,5.138193,46.653901,114.787538,6.37037,-0.000948,0.078465],[-0.445703,-0.039238,1.797686,4.194271,47.661619,123.367987,6.37037,-0.001185,0.116866],[-0.443329,-0.048243,2.143285,3.26146,48.577609,131.924485,6.37037,-0.001413,0.153752],[-0.441071,-0.05606,2.456479,2.392659,49.375551,140.019953,6.37037,-0.001619,0.187179],[-0.439087,-0.06244,2.719065,1.640772,50.02912,147.137183,6.37037,-0.001792,0.215204],[-0.437534,-0.067138,2.912837,1.058697,50.511993,152.703619,6.37037,-0.00192,0.235886],[-0.436572,-0.069905,3.019591,0.699337,50.797848,156.133828,6.37037,-0.00199,0.24728],[-0.438171,-0.070566,3.034671,0.608396,50.866989,156.976759,6.37037,-0.002,0.248889]];
 const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
 const radians=Math.PI/180,lerp=(a,b,t)=>a+(b-a)*t;
 const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
 const shade=`#version 300 es
 precision highp float;
 precision highp int;
 invariant gl_Position;
 uniform mat3 basis;
 uniform vec3 pivot;
 uniform vec2 proj,shift;
 uniform vec4 shape;
 uniform float dist,time,age;
 uniform int id;
 layout(location=0) in vec3 vertex;
 vec4 project(vec3 p){
  float d=dist-p.z;
  return vec4(p.xy*proj-shift*d,d-max(.045,dist*.003),d);
 }
 `;
 const meshes=shade+`
 layout(location=3) in float gap;
 uniform float focal;
 out float ink;
 out vec3 rest,view;
 out float stepTime;
 float dollyEase5(float x) {
    x = clamp(x,0.,1.);
    return x*x*x*(10.+x*(-15.+6.*x));
}
// Approximate each original arm's object pivot by the nearest platform level.
float armLevel(float z) {
    if (z<32.55) return 24.;
    if (z<43.55) return 41.1;
    if (z<49.50) return 46.;
    if (z<59.50) return 53.;
    if (z<69.50) return 66.;
    if (z<78.50) return 73.;
    if (z<90.) return 84.;
    if (z<98.17) return 96.;
    return 100.34;
}
vec3 assembledPosition(int id, vec3 rest, float sceneTime, float phase, out float armPhase) {
    vec3 p = rest;
    armPhase = phase;
    if (id==2) p.z -= 13.*(1.-dollyEase5(phase/2.87));
    if (id==4) p.z += 26.*(1.-dollyEase5(phase/3.7));
    if (id==5) {
        armPhase -= clamp((108.-armLevel(rest.z))*.01,0.,1.)*1.66;
        p.y -= 6.*(1.-dollyEase5(armPhase/2.76));
    }
    if ((id>=6 && id<=8) || id==14)
        p.y -= 25.*(1.-dollyEase5((sceneTime-2.36)/6.88));
    if (id==7) p.xy += vec2(-5.2,5.2)*(1.-dollyEase5(phase/2.9));
    if (id==8) p.z -= 10.*(1.-dollyEase5(phase/3.7));
    return p;
}

 void main(){
  rest=shape.xyz+vertex*shape.w;
 #ifdef SETTLED
  vec3 p=rest;
 #else
  vec3 p=assembledPosition(id,rest,time,age,stepTime);
  if(id==14){
   float k=clamp((age-.22)/4.35,0.,1.);
   p.z+=5.2*(1.-k*k);
  }
 #endif
  view=basis*(p-pivot);
  gl_Position=project(view);
  ink=clamp(gap*focal/max(.01,gl_Position.w)*.2,.14,1.);
 }
 `;
 const skin=`#version 300 es
 precision highp float;
 precision highp int;
 in float ink;
 in vec3 rest,view;
 in float stepTime;
 uniform int id,material;
 uniform float age,dist,time,heat;
 uniform vec3 accent;
 uniform float lineWeight;
 out vec4 color;
 bool visibleAt(int id, vec3 rest, float phase, float armPhase) {
    if (phase<0.) return false;
    if (id==2 && phase<2.8) return rest.z <= -25.+35.*smoothstep(-.2,2.53,phase);
    if (id==3 && phase<5.35) return rest.z <= 3.4+123.*smoothstep(0.,5.35,phase);
    if (id==4 && phase<2.5) return rest.z <= 105.+34.*smoothstep(-.4,2.26,phase);
    if (id==5 && phase<3.6) return armPhase>=0. && -rest.x <= -5.+18.*smoothstep(-.2,1.63,armPhase);
    if (id==6 && phase<6.78) return rest.z <= 95.+91.*smoothstep(-.36,6.78,phase)
                                     && rest.z >= 91.-30.*smoothstep(-.1,5.47,phase);
    if (id==7 && phase<2.4) return -rest.x <= 2.8+5.*smoothstep(-.28,1.89,phase);
    if (id==8 && phase<2.45) return -rest.z <= -71.35+6.5*smoothstep(-.28,2.2,phase);
    return true;
}
// Material 1 expands across 25 m survey cells. Keep the water distinct.
float terrainCoverage(vec2 xy, float sceneTime, bool water) {
    vec2 g=xy/25., k=floor(g), a=fract(g);
    float side=a.x>a.y ? 1. : 0.;
    float bias=sin(k.x*2.23+k.y*5.7)*.068+sin(k.x*.53-k.y*.63)*.14;
    float q=sceneTime-.00117*dot(abs(k+.5),vec2(22.,18.))-bias-.067*side;
    if(water) q=sceneTime-.00096*length(xy)-.15-.065*sin(.23*k.y+k.x*.45)-.042*side;
    return max(smoothstep(.024,.37,q),smoothstep(2.36,3.95,sceneTime));
}

 void main(){
  vec3 normal=cross(dFdx(view),dFdy(view));
  float z=dist-view.z;
 #ifndef SETTLED
  if(!visibleAt(id,rest,age,stepTime))discard;
 #endif
  vec3 deep=vec3(.018,.038,.061);
  if(id==1){
   bool water=material==1;
   float visible=1.;
 #ifndef SETTLED
   visible=terrainCoverage(rest.xy,time+.22,water);
   if(visible<.002)discard;
 #endif
   float haze=1.-.92*smoothstep(170.,820.+max(0.,dist-1200.)*.16,length(rest.xy));
 #ifdef EDGES
   float opacity=visible*haze*(water?.08:.44);
   color=vec4(mix(vec3(.43,.66,.78),accent,heat*.48)*opacity*lineWeight,opacity*lineWeight);return;
 #else
   vec3 soil=water?vec3(.037,.115,.165):material==2?vec3(.14,.228,.282):vec3(.24,.34,.41);
   if(water)soil+=.012*cos(rest.x*.021+rest.y*.21)*vec3(.23,.85,1.);
 #ifndef SETTLED
   vec2 g=rest.xy/25.;
   vec2 a=fract(g);
   float line=min(min(a.x,1.-a.x),min(min(a.y,1.-a.y),.707*abs(a.x-a.y)));
   float grid=1.-smoothstep(.001,.001+max(.002,min(.085,.6*length(fwidth(g)))),line);
   float fade=1.-smoothstep(1.6,3.9,time);
   soil+=accent*grid*fade*(.15+.68*(1.-visible))*.7;
 #endif
   color=vec4(mix(deep,soil,haze*visible),1.);return;
 #endif
  }
  float air=1.-smoothstep(1.,max(dist*1.1,90.),z-dist)*.64;
 #ifdef EDGES
   float alpha=min(1.,mix(.56,.82,heat)*air*ink*lineWeight);
   vec3 line=mix(vec3(.63,.79,.92),accent,heat*.76);
   color=vec4(line*alpha,alpha);return;
 #else
  vec3 n=normalize(normal+vec3(0.,0.,1e-12));
  vec3 eye=normalize(vec3(-view.xy,z));
  vec3 key=normalize(vec3(-.56,.79,.58));
  float lit=max(dot(n,key),0.);
  float rim=pow(1.-clamp(dot(n,eye),0.,1.),3.);
  float gloss=pow(max(0.,dot(n,normalize(eye+key))),23.);
  vec3 steel=vec3(.55,.695,.83);
  if(id==6)steel=material==3?vec3(.26,.4,.55):vec3(.78,.86,.93);
  if(id==2||id==3)steel*=.82;
  if(id==4)steel=vec3(.88,.72,.42);
  if(id==14)steel=vec3(.82,.93,1.);
  vec3 body=mix(steel,accent,heat*.83)*(.32+.62*lit+.07*n.y);
  body+=vec3(.62,.85,1.)*(.21*rim+.32*gloss);
  if((id==8||id==2||id==3)&&time>13.7){
   float h=length(rest.xy);
   body+=vec3(.6,.24,.06)*smoothstep(13.7,15.6,time)*(1.-smoothstep(4.,27.,h))*(1.-smoothstep(65.,80.,rest.z));
  }
  color=vec4(mix(deep,body,air),1.);
 #endif
 }
 `;
 const particle=shade+`
 layout(location=1) in vec4 rgba;
 layout(location=2) in float size;
 uniform float focal,pointLimit;
 flat out float radius2;
 flat out vec4 tint;
 void main(){
  vec3 p=shape.xyz+vertex*shape.w;
  vec3 rgb=rgba.rgb;
  float alpha=rgba.a;
  if(id==9){
   float t=smoothstep(0.,3.4,age);
   float h=max(0.,65.65-p.z),wave=sin(1.4*h-time*25.+2.*p.x);
   float plume=smoothstep(0.,9.,91.*t-h);
   alpha*=plume*(1.+.095*wave);
   p.z+=1.2*(1.-plume);
   p.x+=.13*wave*smoothstep(0.,8.,h);
  }else if(id==10){
   float t=smoothstep(0.,3.4,age);
   if(gl_VertexID>=46000){
    float f=float((gl_VertexID-46000)%900)/899.;
    alpha*=smoothstep(0.,.15,1.15*t-f);
   }else alpha*=smoothstep(.0,.25,1.25*t-length(p.xy)/83.);
   rgb=mix(rgb*vec3(.48,.78,1.15),rgb,smoothstep(13.7,16.,time));
  }else if(id==11){
   float a=smoothstep(0.,4.,age);
   float z=gl_VertexID<52600?23.7:gl_VertexID<55600?40.5:gl_VertexID<58600?46.:gl_VertexID<60475?52.3:65.5;
   float h=max(z-p.z,0.);
   alpha*=smoothstep(0.,.32,1.32*a-min(.95,.07*h));
   p.z+=h*.47*(1.-a);
  }else{
   float u=smoothstep(0.,2.60,age);
   vec3 m=vec3(0.,id==12?-58.:86.,-20.);
   vec3 q=p-m;
   float f=clamp((abs(q.y)+.7*max(q.z,0.)+.18*abs(q.x))/290.,0.,1.);
   float g=smoothstep(0.,.34,1.34*u-f+.07*sin(.11*p.x+.12*p.z)*sin(.097*p.y)*(1.-u));
   p=m+q*mix(.68,1.,u);
   p.x+=1.5*sin(.05*p.y+.04*p.z-1.5*time);
   alpha*=g;
  }
  vec3 v=basis*(p-pivot);
  gl_Position=project(v);
  float px=focal*size*shape.w/max(.1,gl_Position.w);
  gl_PointSize=clamp(px,2.,pointLimit);
  tint=vec4(rgb,1.)*(alpha*min(1.,px*px*.25));
  float peak=max(tint.r,max(tint.g,tint.b));
  radius2=clamp(.25*log(max(.0001,peak)*510.),.30,1.);
  gl_PointSize*=sqrt(radius2);
  if(peak<.0018||gl_Position.w<=.01)gl_Position=vec4(2.,2.,2.,1.);
 }
 `;
 const splat=`#version 300 es
 precision highp float;
 precision highp int;
 flat in float radius2;
 flat in vec4 tint;
 out vec4 color;
 void main(){
  vec2 xy=gl_PointCoord*2.-1.;
  float r=dot(xy,xy);
  color=tint*(exp2(-5.77078016*radius2*r)*step(r,1.));
 }
 `;
 const buffers=[],vaos=[],programs=[];
 const parallel=gl.getExtension('KHR_parallel_shader_compile');
 async function pipeline(vs,fs){
  const p=gl.createProgram();
  programs.push(p);
  for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const s=gl.createShader(type);
   gl.shaderSource(s,src);gl.compileShader(s);
   gl.attachShader(p,s);gl.deleteShader(s)
  }
  gl.linkProgram(p);
  while(parallel&&background()&&!gl.getProgramParameter(p,parallel.COMPLETION_STATUS_KHR)){
   if(gl.isContextLost())throw Error('WebGL context lost');
   await yieldIdle()
  }
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const u={program:p};
  const count=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
  for(let i=0;i<count;i++){
   const name=gl.getActiveUniform(p,i).name;
   u[name]=gl.getUniformLocation(p,name)
  }
  // Inactive uniforms in a specialised pass are no-ops in WebGL.
  for(const name of ['focal','id','age','time','material'])u[name]??=null;
  return u
 }
 const cache=window.launchWorld.decoded??=new Map();
 async function data(name,priority='low'){
  if(cache.has(name))return cache.get(name);
  return window.launchTheater.read(name,signal,priority)
 }
 function bind(a,target=gl.ARRAY_BUFFER){
  const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(target,b);gl.bufferData(target,a,gl.STATIC_DRAW)
 }
 function array(){
  const v=gl.createVertexArray();vaos.push(v);gl.bindVertexArray(v);return v
 }
 function attr(i,n,kind,stride,at){
  gl.vertexAttribPointer(i,n,kind,true,stride,at);gl.enableVertexAttribArray(i)
 }
 // World-space boxes enclose both triangles and lines in the unposed mesh.
 // The rocket parts have known translations. Test other objects only
 // once their construction is complete and their vertices are at rest.
 function visibleMesh(blocks,id,m,t,pose,basis,aspect){
  const age=t-m.start;if(age<0)return [];
  const [,,x,y,z,span,fy,ox,oy]=pose,dist=span*fy;
  function quint(q){q=Math.min(1,Math.max(0,q));return q*q*q*(10+q*(-15+6*q))}
  function smooth(a,b){const q=Math.min(1,Math.max(0,(age-a)/(b-a)));return q*q*(3-2*q)}
  const fin=id===7?5.2*(1-quint(age/2.9)):0;
  const dx=-x-fin,dy=-y+fin-(id>=6&&id<=8?25*(1-quint((t-2.36)/6.88)):0),dz=-z-(id===8?10*(1-quint(age/3.7)):0);
  const lowX=id===7&&age<2.4?-2.8-5*smooth(-.28,1.89):-Infinity;
  const lowZ=id===6&&age<6.78?91-30*smooth(-.1,5.47):
   id===8&&age<2.45?71.35-6.5*smooth(-.28,2.2):-Infinity;
  const highZ=id===6&&age<6.78?95+91*smooth(-.36,6.78):Infinity;
  // The shader projects xy*proj-shift*d, z=d-near and w=d. There is
  // no far plane. A small guard band covers line width and float rounding.
  function plane(i,k,w,near=0){
   const a=k*basis[i]-w*basis[2],b=k*basis[i+3]-w*basis[5],c=k*basis[i+6]-w*basis[8];
   return [a,b,c,a*dx+b*dy+c*dz+w*dist-near+.003*(Math.abs(a)+Math.abs(b)+Math.abs(c)),a<0?5:8,b<0?6:9,c<0?7:10]
  }
  const planes=[plane(0,0,1,.5*Math.max(.045,.003*dist)),
   plane(0,fy/aspect,1.01-ox),plane(0,-fy/aspect,1.01+ox),
   plane(1,fy,1.01-oy),plane(1,-fy,1.01+oy)];
  const ranges=[];let last;
  outer:for(const b of blocks){
   if(b[8]<lowX-.003||b[10]<lowZ-.003||b[7]>highZ+.003)continue
   for(const p of planes)if(p[0]*b[p[4]]+p[1]*b[p[5]]+p[2]*b[p[6]]+p[3]<0)continue outer
   // Bridge short gaps instead of issuing many tiny draws on mobile GPUs.
   if(last&&last[0]===b[0]&&b[1]-last[1]-last[2]+.5*(b[3]-last[3]-last[4])<=1200){
    last[2]=b[1]+b[2]-last[1];last[4]=b[3]+b[4]-last[3]
   }
   else{last=b.slice(0,5);ranges.push(last)}
  }
  return ranges
 }
 // Bound contiguous ranges of the base scene without changing its
 // material or vertex order. Most of the pad is outside a close view.
 function boundsOf(m,verts,idx,faces){
  const blocks=[];
  for(const [mat,f,n,e,l] of m.ranges){
   const pieces=Math.max(1,Math.ceil(Math.max(n,l)/512));
   for(let k=0;k<pieces;k++){
    const a=f+Math.floor(n*k/pieces),b=f+Math.floor(n*(k+1)/pieces);
    const c=e+Math.floor(l*k/pieces),d=e+Math.floor(l*(k+1)/pieces);
    const box=[mat,a,b-a,c,d-c,32767,32767,32767,-32767,-32767,-32767];
    const end=faces*3;
    for(const [lo,hi] of [[3*a,3*b],[end+2*c,end+2*d]]){
     for(let j=lo;j<hi;j++){
      const v=3*idx[j];
      for(let axis=0;axis<3;axis++){
       const x=verts[v+axis];
       if(x<box[axis+5])box[axis+5]=x;
       if(x>box[axis+8])box[axis+8]=x
      }
     }
    }
    for(let j=0;j<6;j++)box[5+j]=m.center[j%3]+box[5+j]*(m.scale/32767);
    blocks.push(box)
   }
  }
  return blocks
 }
 function geometry(a,m,prepared){
  const off=m.offset||0,[n,faces,edges]=new Uint32Array(a,off,3),end=12+n*6+n%2*2;
  if(!n||end+12*faces+8*edges!==(m.length||a.byteLength))throw Error('Invalid geometry');
  const verts=new Int16Array(a,off+12,n*3),idx=new Uint32Array(a,off+end,faces*3+edges*2);
  const vao=array();
  bind(verts);attr(0,3,gl.SHORT,6,0);
  const short=n<65536;
  bind(short?new Uint16Array(idx):idx,gl.ELEMENT_ARRAY_BUFFER);
  let gap=prepared?.gap;
  if(!gap){
   // Attenuate dense, subpixel edges at a distance.
   gap=new Float32Array(n).fill(1e4);
   for(let i=faces*3;i<idx.length;i+=2){
    const u=idx[i],v=idx[i+1],j=3*u,k=3*v;
    const x=verts[j]-verts[k],y=verts[j+1]-verts[k+1],z=verts[j+2]-verts[k+2];
    const d=m.scale*Math.sqrt(x*x+y*y+z*z)/32767;
    if(d){gap[u]=Math.min(gap[u],d);gap[v]=Math.min(gap[v],d)}
   }
  }
  bind(gap);attr(3,1,gl.FLOAT,4,0);
  return {vao,faces,type:short?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,bytes:short?2:4,blocks:prepared?.blocks||boundsOf(m,verts,idx,faces),...m}
 }
 signal.addEventListener('abort',()=>{
  cancelAnimationFrame(raf);worker?.terminate();for(const {sync} of frames)gl.deleteSync(sync);
  for(const v of vaos)gl.deleteVertexArray(v);
  for(const b of buffers)gl.deleteBuffer(b);
  for(const p of programs)gl.deleteProgram(p)
 },{once:true});
 surface.addEventListener('webglcontextlost',e=>{e.preventDefault();failed()},{signal});
 let worker=null,driven=false,retry=false,W=0,H=0;
 const frames=[];
 let raf=0,now=0,pose=null,style='track',transition=null;

 // The finished passes have no fragment discard, so hidden surfaces
 // can fail the depth test before lighting. Edges need no lighting.
 const solids=[[],[]];
 for(const lines of [0,1])for(const done of [0,1]){
  const defs=(done?'#define SETTLED\n':'')+(lines?'#define EDGES\n':'');
  const variant=src=>src.replace('300 es\n','300 es\n'+defs);
  if(background())await yieldIdle();
  signal.throwIfAborted();
  solids[lines][done]=await pipeline(variant(meshes),variant(skin))
 }
 // Scene seconds when both the reveal and the final movement have ended.
 const settled={1:4,2:2.87,3:5.39,4:6.45,5:7.84,6:9.24,7:10.22,8:11.15,14:13.36};
 const parts=[];
 for(const [i,m] of Object.entries(coarse)){
  if(background())await yieldIdle();
  signal.throwIfAborted();parts.push({i:+i,low:geometry(mesh,m)})
 }
 let fx=null,fog=null;
 async function loadEffects(){
  if(background())await yieldIdle();
  const f=await data('world-fx.bin?v=1',background()?'low':'auto');
  if(signal.aborted)return;
  if(f.byteLength!==4+new Uint32Array(f,0,1)[0]*12)throw Error('Invalid effects');
  cache.set('world-fx.bin?v=1',f);
  if(background())await yieldIdle();
  fog=await pipeline(particle,splat);
  if(signal.aborted)return;
  fx=array();
  bind(new Uint8Array(f,4));attr(0,3,gl.SHORT,12,0);attr(1,4,gl.UNSIGNED_BYTE,12,6);attr(2,1,gl.SHORT,12,10);
  schedule()
 }
 const effects=loadEffects().catch(e=>{if(!signal.aborted)failed(e)});
 const pointLimit=gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];
 gl.clearColor(.018,.038,.061,1);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.polygonOffset(1,1);
 const mixPose=(a,b,f)=>a.map((x,i)=>{
  const d=b[i]-x;
  return i===0?x+Math.atan2(Math.sin(d),Math.cos(d))*f:i===5?Math.exp(lerp(Math.log(x),Math.log(b[i]),f)):lerp(x,b[i],f)
 });
 function camera(mode,t,ratio){
  if(mode==='track'){
   const k=clamp(t*24/5,0,path.length-1),i=Math.min(path.length-2,Math.floor(k));
   const p=mixPose(path[i],path[i+1],k-i);
   const r=Math.min(1,ratio*9/16);
   p[5]/=r;p[6]*=r;p[7]*=r;p[8]*=r;
   return p
  }
  const wide=Math.max(1,.8/ratio);
  if(mode==='top')return [-.36,1.505,0,5,0,178*wide,2.9,0,0];
  if(mode==='engines')return [.56,-.29,0,0,68,13*wide,3.6,0,0];
  return [-.54,.21,0,9,73,135*wide,3.25,0,0]
 }
 // The player owns the frame clock during playback. Input only updates the
 // camera. When paused we request a frame on demand and never queue old poses.
 function schedule(){
  if(!raf&&!driven&&!signal.aborted)raf=requestAnimationFrame(()=>{raf=0;draw(now)})
 }
 const prepared=window.launchWorld.prepared??=new Map();
 let canPrepare=!!window.Worker;
 function ready(result){
  if(signal.aborted)return;
  prepared.set(result.id,result);
  parts.find(p=>p.i===result.id).pending=result;
  schedule()
 }
 function detail(part){
  if(part.requested||navigator.connection?.saveData)return;
  part.requested=true;
  const id=part.i,m=detailed[id];
  if(prepared.has(id)){part.pending=prepared.get(id);return}
  data('models/'+String(id).padStart(2,'0')+'.bin?v=3','auto').then(buffer=>{
   if(signal.aborted)return;
   if(canPrepare){
    try{
     if(!worker){
      worker=new Worker('assets/world-mesh.js?v=steady1');
      worker.onmessage=e=>ready(e.data);
      worker.onerror=e=>{
       e.preventDefault();worker.terminate();worker=null;canPrepare=false;
       for(const other of parts)if(other.requested&&!other.high&&!other.pending){
        other.requested=false;detail(other)
       }
      }
     }
     worker.postMessage({buffer,id,m},[buffer]);return
    }catch{canPrepare=false}
   }
   ready({id,buffer})
  }).catch(()=>{})
 }
 function draw(at){
  if(raf){cancelAnimationFrame(raf);raf=0}
  now=at;retry=false;
  if(signal.aborted||surface.hidden||gl.isContextLost())return;
  // A slightly late frame should not halve the refresh rate. Allow
  // one more command buffer in flight, never a backlog of stale views.
  while(frames.length){
   const {sync,sent}=frames[0];
   if(gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED){
    if(driven&&frames.length===1&&performance.now()-sent<27)break;
    retry=true;schedule();return
   }
   gl.deleteSync(sync);frames.shift()
  }
  W=surface.clientWidth;H=surface.clientHeight;
  if(!W||!H)return;
  // Size to the actual display, with the same UHD ceiling in every mode.
  const native=Math.min(devicePixelRatio||1,3840/W,2160/H);
  const px=Math.min(native*ss,3840/W,2160/H),samples=px/native;
  const w=Math.round(px*W),h=Math.round(px*H);
  if(surface.width!==w)surface.width=w;
  if(surface.height!==h)surface.height=h;
  if(style!=='free'){
   pose=camera(style,at,w/h);
   if(transition){
    const k=ease((performance.now()-transition.at)/600);
    pose=mixPose(transition.pose,pose,k);
    if(k<1)schedule();else transition=null
   }
  }
  const [az,el,x,y,z,span,fy,ox,oy]=pose;
  const c=Math.cos(az),s=Math.sin(az),b=Math.sin(el),d=Math.cos(el);
  const basis=[-s,-c*b,c*d, c,-s*b,s*d, 0,d,b];
  const dist=span*fy,t=at<22.5?at*.8:at-4.5;
  function frame(u){
   gl.useProgram(u.program);
   gl.uniform3f(u.pivot,x,y,z);gl.uniformMatrix3fv(u.basis,false,basis);
   gl.uniform1f(u.dist,dist);gl.uniform2f(u.proj,fy*h/w,fy);
   gl.uniform2f(u.shift,ox,oy);gl.uniform1f(u.time,t);gl.uniform1f(u.focal,h*.5*fy/(u===fog?1:samples));
   if(u.lineWeight)gl.uniform1f(u.lineWeight,1+.46*(samples-1))
  }
  function shape(u,id,m){
   gl.uniform4f(u.shape,...m.center,m.scale);
   gl.uniform1f(u.age,t-m.start);gl.uniform1i(u.id,id)
  }
  gl.viewport(0,0,w,h);gl.depthMask(true);gl.disable(gl.BLEND);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const active=parts.filter(({low})=>t>=low.start);
  let uploaded=false;
  for(const part of active){
   const {i,low}=part;
   // Start decoding before the close-up. Separate enter/leave distances
   // prevent oscillation when zooming near the change of scale.
   if(i>=6&&i<=8){
    if(span<56||style==='engines')detail(part);
    if(part.pending&&!uploaded){
     part.high=geometry(part.pending.buffer,detailed[i],part.pending);
     part.pending=null;uploaded=true;retry=true;schedule()
    }
    part.near=span<(part.near?46:36)
   }
   const m=part.current=part.near&&part.high||low;
   part.done=Number(t>=settled[i]+.001);
   part.visible=part.done||i>=6&&i<=8?visibleMesh(m.blocks,i,m,t,pose,basis,w/h):m.ranges
  }
  // Keep the order of blended lines, but shade the ground last behind
  // already opaque structures. Each pass shares the same visibility list.
  for(const lines of [0,1]){
   if(lines){
    gl.disable(gl.POLYGON_OFFSET_FILL);gl.depthMask(false);gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
   }else gl.enable(gl.POLYGON_OFFSET_FILL);
   let current;
   for(const {i,current:m,visible,done} of lines?active:active.slice().reverse()){
    if(!visible.length)continue;
    const u=solids[lines][done];
    if(current!==u){frame(u);current=u}
    gl.bindVertexArray(m.vao);shape(u,i,m);
    const age=t-m.start;
    gl.uniform1f(u.heat,ease(age/.42)*(1-ease((age-m.glow+.89)/.89)));
    gl.uniform3fv(u.accent,[1,4,6,8].includes(i)?[.42,.86,1]:[.73,.91,.41]);
    for(const [mat,start,count,begin,n] of visible){
     gl.uniform1i(u.material,({water:1,land:2,bands:3})[mat]||0);
     if(lines){
      if(n)gl.drawElements(gl.LINES,n*2,m.type,(m.faces*3+2*begin)*m.bytes)
     }else if(count)gl.drawElements(gl.TRIANGLES,count*3,m.type,start*3*m.bytes)
    }
   }
  }
  if(fx&&t>=9.65){
   frame(fog);gl.bindVertexArray(fx);
   gl.uniform1f(fog.pointLimit,Math.min(pointLimit,60*samples));
   gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);
   for(const [id,m] of Object.entries(clouds)){
    if(t<m.start)continue;
    shape(fog,+id,m);
    gl.drawArrays(gl.POINTS,m.first,m.count)
   }
  }
  const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(sync)frames.push({sync,sent:performance.now()});
  gl.flush();
  gl.bindVertexArray(null);
  readout(122/span,style)
 }
 function select(mode,animate=true){
  transition=pose&&animate&&!reduced()?{pose,at:performance.now()}:null;
  style=mode;schedule()
 }
 function manual(){
  if(!pose)return false;
  transition=null;style='free';return true
 }
 function shift(dx,dy){
  const [az,el]=pose,c=Math.cos(az),s=Math.sin(az),b=Math.sin(el);
  const k=2*pose[5]/H;
  pose[2]=clamp(pose[2]+(dx*s-dy*c*b)*k,-760,760);
  pose[3]=clamp(pose[3]+(-dx*c-dy*s*b)*k,-760,760);
  pose[4]=clamp(pose[4]+dy*Math.cos(el)*k,-22,208)
 }
 function bounds(){
  const min=Math.asin(clamp((-18-pose[4])/(pose[5]*pose[6]),-.997,.997));
  pose[1]=clamp(pose[1],min,89*radians)
 }
 // Most drivers build their native draw pipelines on the first draw.
 // Exercise each material pass once at idle with just one primitive on
 // the hidden canvas. Never resize to 4K or run a second animation clock.
 if(background()&&surface.hidden){
  const m=parts[0].low;
  passes:for(const lines of [0,1])for(const u of solids[lines]){
   await yieldIdle();
   if(!background())break passes;
   gl.viewport(0,0,1,1);gl.useProgram(u.program);gl.bindVertexArray(m.vao);
   gl.uniform1f(u.dist,1);
   if(lines){
    gl.disable(gl.POLYGON_OFFSET_FILL);gl.depthMask(false);gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawElements(gl.LINES,2,m.type,m.faces*3*m.bytes)
   }else{
    gl.enable(gl.POLYGON_OFFSET_FILL);gl.depthMask(true);gl.disable(gl.BLEND);
    gl.drawElements(gl.TRIANGLES,3,m.type,0)
   }
   gl.bindVertexArray(null);gl.flush()
  }
 }
 return {
  draw,select,effects,
  drive(on){
   driven=on;
   if(on&&raf){cancelAnimationFrame(raf);raf=0}
   if(!on&&(retry||transition))schedule()
  },
  move(dx,dy,pan){
   if((!dx&&!dy)||!manual())return;
   if(pan)shift(dx,dy);
   else{
    pose[0]-=dx*4.2/Math.max(240,W);
    pose[1]+=dy*2.75/Math.max(240,H)
   }
   bounds();schedule()
  },
  scale(f,x,y){
   if(f===1||!manual())return;
   const prev=pose[5],next=clamp(prev/f,2,1200);
   const k=1-next/prev;
   shift(-k*(x+pose[7]*W/2),-k*(y-pose[8]*H/2));
   pose[5]=next;bounds();schedule()
  }
 }
};
