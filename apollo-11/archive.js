'use strict';
// Key numbers are one-based indices into the final 24 fps image sequence.
window.apolloArchive = (() => {
 const images = 'https://images.nasa.gov/details/';
 const commons = 'https://commons.wikimedia.org/wiki/File:';
 const journal = 'https://apollojournals.org/alsj/a11/';
 const roll = images+'KSC_69-71212-sRGB';
 const e8 = commons+'Apollo_11_launch,_video_of_engines_at_500_fps_%28camera_E-8%29.ogv';
 const image = n => journal+'images11.html#'+n;
 const still = (label,id,src,url,title,copy,kind='Photograph',credit='NASA') => ({label,id,src,url,title,copy,kind,credit});
 const transfer = (label,t,title,copy) => ({label,id:'KSC 69-71212 · 70 mm',src:'roll',url:roll,title,copy,t,kind:'NASA film · 1 frame / s',credit:'NASA / MSFC'});
 const scene = (name,title,img,frame,sources) => ({name,title,img,frame,sources});
 return [
  scene('Pad 39A','A tower built to let go','pad',60,[
   still('The launcher','KSC-69PC-249','launch_07',images+'KSC-69PC-249','The tower travels with the rocket','The gray launch platform carries both the white Saturn V and the red service tower. This May rollout photograph shows the pair reaching the pad, before frost covered the fueled tanks.'),
   still('Swing arms','AS-506 · Fig. 8','facts_pad_tower','https://ntrs.nasa.gov/citations/19700011707','Nine arms at different heights','Trace the arms down the drawing. Each reached a different part of the stack. The uppermost arm led to the white room where the astronauts entered Columbia.','Engineering drawing'),
   transfer('Before ignition',8,'A fixed camera across the pad','Compare the crane at the crown of the tower with the squat launcher below. Scrub the original transfer to see which parts stay on the ground. Times on this roll are playback seconds, not the launch clock.')
  ]),
  scene('F-1 engines','Under the first stage','engine',242,[
   still('Camera E-8','Camera E-8 · 500 fps','cinema_e8_engine',e8,'A camera below the engines','The high-speed film resolves the dark interval between the first orange flame and the white-hot jet. Follow the lip of the bell through these six exposures.','16 mm film strip'),
   still('Ice and cables','Camera E-8 · 02:01.7','look_02',e8,'The pieces that fall back','The engine rises through the frame while ice and loose fragments scatter past the tail service masts. The timestamp belongs to the slow-motion transfer.','High-speed film'),
   still('Engine layout','KSC-69PC-419','look_05',image('KSC69PC419'),'Five bells below a single tank','Four outboard F-1 engines ring a fifth fixed engine. The fins and the letter markings identify which side of the stage the camera sees.')
  ]),
  scene('Liftoff','The two clouds at liftoff','lift',919,[
   still('Frost and smoke','GPN-2000-000630','look_03',commons+'Apollo_11_Launch_-_GPN-2000-000630.jpg','Ice falls while the rocket rises','The bright flecks near the stage are ice breaking loose. Compare their short paths with the large rolling edge of the cloud below.'),
   transfer('Launch camera',42,'Two outlets, two distinct clouds','Exhaust turned sideways beneath the launcher and poured from opposite ends of the flame trench. Watch the pale cloud swell on the left and the warmer one open on the right. Scrub through the first minute of the 70 mm transfer.'),
   still('Swing-arm release','S69-39963','look_04',commons+'Apollo_11_Launch_-_GPN-2000-000629.jpg','An arm moves clear','From high on the tower, arm 8 swings away beside the upper stack. The wide film view compresses the distance between that arm and the rocket.')
  ]),
  scene('Saturn V','A plume wider than the rocket','climb',1459,[
   still('Airborne view','GPN-2000-000628','look_06',commons+'Apollo_11_Launch_-_GPN-2000-000628.jpg','The shape of the exhaust changes','An aircraft tracked Apollo 11 above the denser layers of air. With less outside pressure confining the exhaust, the jet expands into a broad, pale fan. Look along the tail for the separate streams.'),
   still('Stage profile','Saturn V · Fig. 2-3','facts_saturn_stack','https://ntrs.nasa.gov/citations/19730060772','A change in diameter','The bottom two stages share a wide body. Follow the taper from the second stage to the narrower third stage, then up to the escape tower. The drawing locates the joints that open in the next sequence.','Engineering drawing'),
   still('Ground view','NASA · 6901057','launch_09',images+'6901057','An object at human scale','Before flight, a person standing near the launcher gives the fins, the ribbed platform and the massive hold-down hardware a scale that vanishes in the airborne view.')
  ]),
  scene('Staging','A ring falls toward Earth','ring',1748,[
   still('The interstage','68-HC-193 · Apollo 6','look_08',commons+'Apollo6Interstage.jpg','A view borrowed from Apollo 6','The camera looks back through the second-stage engines as the empty interstage ring drops away. This earlier flight supplied the viewing angle and the scale of the ring.','Earlier flight'),
   still('Separation film','Apollo 4 · staging','cinema_apollo4_onboard',commons+'Separation_of_Rocket_Stages_During_Apollo_4.webm','The geometry of a falling ring','In this onboard film from Apollo 4 the ring shrinks against the Earth. It is a useful reference for relative motion. The horizon and lighting in the reconstruction are specific to this shot.','Onboard film'),
   still('Apollo 11','S69-39958 · ALOTS','look_07',commons+'ALOTS_image_of_Apollo_11_S-IC_separation.jpg','The same launch, a different event','An airborne tracking camera caught Apollo 11 shedding its first stage. The interstage stayed with the second stage for a little longer before falling away as seen in the film frame.')
  ]),
  scene('Docking','Columbia turns back for Eagle','dock',2354,[
   still('Stowed module','AS11-36-5313','look_09',image(5313),'A spacecraft inside a stage','Seen through Columbia’s window, Eagle sits inside the opened adapter. In the wider film view, the command module has turned around, docked nose-first and pulled Eagle free.'),
   still('Outbound view','AS11-36-5403','look_10',image(5403),'Earth beyond the hardware','A small Earth appears past Eagle’s thrusters and docking target. The film moves the camera outside so the joined vehicles and the departing stage fit in one shot.')
  ]),
  scene('Eagle','Four feet and three probes','orbit',2942,[
   still('Landing gear','AS11-44-6576','look_14',image(6576),'The ladder has a clear path','Four legs reach out from the descent stage. Only three feet carry long contact probes. The foot below the ladder has none, leaving the route down clear.'),
   still('Underside','AS11-44-6574','facts_eagle_in_orbit',image(6574),'Looking underneath Eagle','The view from Columbia reveals the dark engine opening and the cross-bracing between the struts. Look for the narrow gap between the engine skirt and the plane of the feet.'),
   still('Thermal blankets','AS11-40-5922','look_16',image(5922),'A surface made of small folds','Light catches different facets of the gold-colored thermal blankets. This later surface photograph shows the seams, stand-offs and deflectors in detail.','After landing')
  ]),
  scene('Guidance','A gloved hand on Panel 4','dsky',3364,[
   still('Panel layout','LM-6 · closeout 28','look_28','https://apollojournals.org/alsj/a12/LM6-co28.jpg','The keyboard below the glass','This photograph shows the unpowered unit in Apollo 12’s lunar module. The lamp bank sits to the left of the readouts, with a hinged card below the keys. The green numbers in the film come from the descent sequence.','Apollo 12 reference','ALSJ'),
   still('Alarm readout','102:38:22 · first alarm','alarm',journal+'a11.landing.html#1023822','Five presses later','The next close-up reads 01202. The yellow PROG lamp had already warned the crew, but the number tells Houston which overload interrupted the program. The linked transcript records the exchange.','Film close-up','Film / transcript')
  ]),
  scene('Houston','Reading the descent from Houston','houston',3548,[
   still('Front wall','S69-40021','look_29','https://archive.org/details/S69-40021','A graph the whole room can read','Follow the white grid across the front wall. Colored traces show the descent against the plotted curves. This empty-room photograph records the layout with the clocks reset.'),
   still('Consoles','S69-39817','look_30',images+'S69-39817','Light at eye level','A later view during the moonwalk shows how the screens lit faces and paper on the consoles. The film keeps the room dim enough for the front plots to dominate.','During the EVA'),
   still('Seating','S69-39593','cinema_mocr',commons+'View_of_Mission_Control_during_lunar_surface_Apollo_11_EVA_(S69-39593).jpg','Rows facing a shared screen','The side view reveals the steps between the rows of desks. The film looks back over the gallery and compresses the room into horizontal bands.','During the EVA')
  ]),
  scene('Touchdown','The first thing to touch the Moon','foot',4874,[
   still('Contact probe','AS11-40-5920','facts_footpad_probe',image(5920),'A signal before the foot settles','The long probe below the foot bends against the soil. Its switch lights LUNAR CONTACT inside Eagle. In the later photograph the probe lies folded beside the footpad.','After landing'),
   still('Surface marks','AS11-40-5921','facts_engine_clearance',image(5921),'A shallow sweep under the engine','Look for streaks in the soil beneath the nozzle and the groove left by a probe. The descent exhaust cleared loose material without carving a deep crater.','After landing'),
   still('Window film','Apollo 11 · final approach','cinema_apollo11_16mm',commons+'AP11_FINAL_APPROACH.ogv','What the crew could see','The onboard camera sees the ground move sideways, then the shadow and dust sweep into view. The film cuts outside to reveal what that moving shadow hides.','16 mm film strip')
  ])
 ];
})();
