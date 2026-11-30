// KUDOG's drawing: a cartoon puppy in vector art. White coat with a brown patch over his right eye, one dark and one
// brown ear, a brown tail tip and a few spots, big glossy brown eyes, an open smile, a leather collar with his silver
// bone tag and his headset. Every moving part has an id-free class so the puppet (kudog.js) can animate it:
// .kp-all (whole dog), .kp-head, .kp-earL, .kp-earR, .kp-tail, .kp-lidL/.kp-lidR (eyelids, scaleY 0..1),
// .kp-pupils (look direction), and one group per mouth in .kp-m-* (happy, smile, bark, think, worry, proud).
// Pivots (viewBox units): head 200,262 · ears 122,84 and 278,84 · tail 128,372 · lids at the top of each eye.

const C = {
  ink: '#5B3E2B', coat: '#FFFDF9', shade: '#EDE4D8', shade2: '#E2D6C6',
  brown: '#C9782F', brownD: '#A35A1E', brownL: '#DE9650',
  dark: '#4A4047', darkD: '#352D33', darkL: '#625660',
  iris: '#B4581F', irisD: '#6E2E0C', pupil: '#24140C', nose: '#4C4449', noseL: '#7A7176',
  mouth: '#6E1E17', tongue: '#EC6A5E', tongueD: '#C9473E', blush: '#F4A9A0',
  collar: '#9A5A26', collarD: '#6E3D16', collarL: '#C27E40', silver: '#D9DEE4', silverD: '#8C96A2',
  navy: '#1F3A5F', navyL: '#2F5684', lime: '#B9D84A',
};

export function puppySVG({ uid = 'kp' } = {}) {
  const g = (id) => `${uid}-${id}`;
  const S = `stroke="${C.ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const s2 = `stroke="${C.ink}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
  // One eye: white, iris, pupil, glints, and an eyelid in the colour of the fur around it.
  const eye = (cx, cy, lidFill, side) => `
    <g class="kp-eye">
      <clipPath id="${g('ec' + side)}"><ellipse cx="${cx}" cy="${cy}" rx="27" ry="31"/></clipPath>
      <ellipse cx="${cx}" cy="${cy}" rx="27" ry="31" fill="#fff"/>
      <g clip-path="url(#${g('ec' + side)})">
        <ellipse cx="${cx}" cy="${cy - 22}" rx="30" ry="12" fill="${C.shade}" opacity=".7"/>
        <g class="kp-pupils">
          <circle cx="${cx + 2}" cy="${cy + 3}" r="21" fill="url(#${g('iris')})"/>
          <circle cx="${cx + 2}" cy="${cy + 3}" r="21" fill="none" stroke="${C.irisD}" stroke-width="2.4"/>
          <circle cx="${cx + 2}" cy="${cy + 4}" r="11.5" fill="${C.pupil}"/>
          <ellipse cx="${cx + 10}" cy="${cy - 6}" rx="7.5" ry="8.5" fill="#fff"/>
          <circle cx="${cx - 6}" cy="${cy + 13}" r="3.6" fill="#fff" opacity=".95"/>
          <path d="M${cx - 14} ${cy + 10} a17 17 0 0 0 30 4" fill="none" stroke="#E79A5C" stroke-width="2" opacity=".7"/>
        </g>
        <g class="kp-lid${side}" style="transform-box:view-box;transform-origin:${cx}px ${cy - 31}px;transform:scaleY(0)">
          <rect x="${cx - 30}" y="${cy - 33}" width="60" height="66" fill="${lidFill}"/>
          <path d="M${cx - 30} ${cy + 33} H${cx + 30}" stroke="${C.ink}" stroke-width="3.2"/>
        </g>
      </g>
      <ellipse cx="${cx}" cy="${cy}" rx="27" ry="31" fill="none" ${S}/>
    </g>`;
  return `<svg class="kp" viewBox="0 0 400 460" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="${g('iris')}" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#E0884A"/><stop offset=".55" stop-color="${C.iris}"/><stop offset="1" stop-color="${C.irisD}"/></radialGradient>
    <radialGradient id="${g('head')}" cx=".45" cy=".35" r=".75"><stop offset=".55" stop-color="${C.coat}"/><stop offset="1" stop-color="${C.shade}"/></radialGradient>
    <radialGradient id="${g('body')}" cx=".5" cy=".25" r=".85"><stop offset=".45" stop-color="${C.coat}"/><stop offset="1" stop-color="${C.shade2}"/></radialGradient>
    <linearGradient id="${g('brown')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.brownL}"/><stop offset="1" stop-color="${C.brownD}"/></linearGradient>
    <linearGradient id="${g('dark')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.darkL}"/><stop offset="1" stop-color="${C.darkD}"/></linearGradient>
    <linearGradient id="${g('collar')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.collarL}"/><stop offset=".5" stop-color="${C.collar}"/><stop offset="1" stop-color="${C.collarD}"/></linearGradient>
    <linearGradient id="${g('silver')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4F6F9"/><stop offset=".5" stop-color="${C.silver}"/><stop offset="1" stop-color="${C.silverD}"/></linearGradient>
    <linearGradient id="${g('navy')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.navyL}"/><stop offset="1" stop-color="${C.navy}"/></linearGradient>
    <clipPath id="${g('hc')}"><path d="${HEAD}"/></clipPath>
    <clipPath id="${g('bc')}"><path d="${BODY}"/></clipPath>
  </defs>
  <ellipse class="kp-shadow" cx="200" cy="446" rx="138" ry="12" fill="#5B3E2B" opacity=".14"/>
  <g class="kp-all">
    <g class="kp-tail" style="transform-box:view-box;transform-origin:128px 408px">
      <path d="M130 416 C92 412 62 384 54 346 C48 316 52 292 62 274 C68 294 68 314 74 334 C82 362 104 382 140 392 Z" fill="url(#${g('body')})" ${S}/>
      <path d="M62 274 C52 266 48 254 52 242 L58 254 L60 238 L67 252 L72 242 C76 256 72 268 68 282 C66 279 64 276 62 274 Z" fill="url(#${g('brown')})" ${s2}/>
    </g>
    <!-- body -->
    <path d="${BODY}" fill="url(#${g('body')})" ${S}/>
    <g clip-path="url(#${g('bc')})">
      <ellipse cx="200" cy="282" rx="80" ry="28" fill="${C.shade}"/>
      <ellipse cx="262" cy="326" rx="24" ry="30" transform="rotate(-20 262 326)" fill="url(#${g('dark')})"/>
    </g>
    <path d="M186 312 L194 326 L200 314 L206 326 L214 312" fill="none" stroke="${C.shade2}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- back legs (haunches) -->
    <clipPath id="${g('hl')}"><path d="${HAUNCH_L}"/></clipPath>
    <path d="${HAUNCH_L}" fill="url(#${g('body')})" ${S}/>
    <g clip-path="url(#${g('hl')})"><ellipse cx="104" cy="374" rx="28" ry="24" transform="rotate(-25 104 374)" fill="url(#${g('brown')})"/></g>
    <path d="${HAUNCH_L}" fill="none" ${S}/>
    <path d="${HAUNCH_R}" fill="url(#${g('body')})" ${S}/>
    <path d="M300 376 C302 398 294 416 280 426" fill="none" stroke="${C.shade2}" stroke-width="4" stroke-linecap="round"/>
    <!-- back paws -->
    <path d="M70 432 C66 416 86 408 108 410 C128 412 140 422 134 436 C116 444 84 444 70 432 Z" fill="${C.coat}" ${S}/>
    <path d="M330 432 C334 416 314 408 292 410 C272 412 260 422 266 436 C284 444 316 444 330 432 Z" fill="${C.coat}" ${S}/>
    <path d="M90 436 v-8 M106 438 v-8 M310 436 v-8 M294 438 v-8" ${s2} fill="none"/>
    <!-- front legs -->
    <path d="M156 322 C148 360 148 398 150 426 L250 426 C252 398 252 360 244 322 Z" fill="url(#${g('body')})"/>
    <ellipse cx="176" cy="350" rx="15" ry="19" transform="rotate(10 176 350)" fill="url(#${g('brown')})"/>
    <path d="M156 322 C148 360 148 398 150 424 M244 322 C252 360 252 398 250 424 M200 352 C200 380 199 404 200 424" fill="none" ${S}/>
    <path d="M168 352 C164 380 164 400 166 416 M232 352 C236 380 236 400 234 416" fill="none" stroke="${C.shade2}" stroke-width="4" stroke-linecap="round"/>
    <!-- front paws -->
    <path d="M146 430 C144 412 158 406 174 406 C192 406 202 414 200 430 C198 444 150 446 146 430 Z" fill="${C.coat}" ${S}/>
    <path d="M254 430 C256 412 242 406 226 406 C208 406 198 414 200 430 C202 444 250 446 254 430 Z" fill="${C.coat}" ${S}/>
    <path d="M164 431 v-9 M180 433 v-10 M236 431 v-9 M220 433 v-10" ${s2} fill="none"/>
    <!-- head -->
    <g class="kp-head" style="transform-box:view-box;transform-origin:200px 262px">
      <g class="kp-earL" style="transform-box:view-box;transform-origin:122px 84px">
        <path d="M134 74 C104 52 62 62 46 98 C34 128 40 168 56 196 L64 184 L70 200 L80 184 L88 196 C94 168 98 136 116 110 C122 100 128 88 134 74 Z" fill="url(#${g('dark')})" ${S}/>
        <path d="M110 84 C84 82 66 104 60 134 C58 150 60 166 64 178 C72 150 84 118 112 96 Z" fill="${C.darkD}" opacity=".5"/>
      </g>
      <g class="kp-earR" style="transform-box:view-box;transform-origin:278px 84px">
        <path d="M266 74 C296 52 338 62 354 98 C366 128 360 168 344 196 L336 184 L330 200 L320 184 L312 196 C306 168 302 136 284 110 C278 100 272 88 266 74 Z" fill="url(#${g('brown')})" ${S}/>
        <path d="M290 84 C316 82 334 104 340 134 C342 150 340 166 336 178 C328 150 316 118 288 96 Z" fill="${C.brownD}" opacity=".45"/>
      </g>
      <path d="${HEAD}" fill="url(#${g('head')})" ${S}/>
      <g clip-path="url(#${g('hc')})">
        <ellipse cx="136" cy="124" rx="64" ry="70" transform="rotate(-18 136 124)" fill="url(#${g('brown')})"/>
        <path d="M196 120 C192 158 170 186 140 190 C162 172 176 150 182 124 Z" fill="${C.brownD}" opacity=".3"/>
        <ellipse cx="200" cy="236" rx="74" ry="44" fill="${C.coat}"/>
        <ellipse cx="200" cy="270" rx="110" ry="22" fill="${C.shade}" opacity=".8"/>
      </g>
      <path d="${HEAD}" fill="none" ${S}/>
      <!-- brows -->
      <path class="kp-browL" d="M122 104 C134 92 156 90 170 98" fill="none" stroke="${C.brownD}" stroke-width="6" stroke-linecap="round"/>
      <path class="kp-browR" d="M230 98 C244 90 266 92 278 104" fill="none" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>
      ${eye(150, 140, C.brown, 'L')}
      ${eye(250, 140, C.coat, 'R')}
      <!-- blush -->
      <ellipse cx="118" cy="204" rx="17" ry="9" fill="${C.blush}" opacity=".45"/>
      <ellipse cx="282" cy="204" rx="17" ry="9" fill="${C.blush}" opacity=".45"/>
      <!-- muzzle -->
      <path d="M144 214 C150 236 176 244 200 236 C224 244 250 236 256 214" fill="none" stroke="${C.shade2}" stroke-width="4" stroke-linecap="round"/>
      <!-- mouths -->
      <g class="kp-m kp-m-happy">
        <path d="M150 214 C158 252 182 274 200 272 C218 274 242 252 250 214 C236 230 218 234 200 226 C182 234 164 230 150 214 Z" fill="${C.mouth}" ${S}/>
        <path d="M172 250 C170 286 186 300 200 300 C214 300 230 286 228 250 C216 258 184 258 172 250 Z" fill="${C.tongue}" ${S}/>
        <path d="M200 260 C198 274 196 282 196 288" fill="none" stroke="${C.tongueD}" stroke-width="3" stroke-linecap="round"/>
        <path d="M180 258 C190 262 210 262 220 258" fill="none" stroke="#F79C92" stroke-width="3" stroke-linecap="round" opacity=".8"/>
      </g>
      <g class="kp-m kp-m-smile" style="display:none">
        <path d="M156 218 C170 238 188 236 200 224 C212 236 230 238 244 218" fill="none" ${S} stroke-width="3.4"/>
      </g>
      <g class="kp-m kp-m-bark" style="display:none">
        <path d="M172 224 C170 262 186 276 200 276 C214 276 230 262 228 224 C214 232 186 232 172 224 Z" fill="${C.mouth}" ${S}/>
        <path d="M182 258 C190 270 210 270 218 258 C210 254 190 254 182 258 Z" fill="${C.tongue}"/>
      </g>
      <g class="kp-m kp-m-think" style="display:none">
        <path d="M176 230 C190 236 208 234 226 224" fill="none" ${S} stroke-width="3.4"/>
      </g>
      <g class="kp-m kp-m-worry" style="display:none">
        <path d="M170 236 C182 226 196 226 200 230 C204 226 218 226 230 236" fill="none" ${S} stroke-width="3.4"/>
      </g>
      <g class="kp-m kp-m-proud" style="display:none">
        <path d="M152 216 C160 248 182 262 200 260 C218 262 240 248 248 216 C234 230 218 232 200 226 C182 232 166 230 152 216 Z" fill="${C.mouth}" ${S}/>
        <path d="M178 244 C184 258 216 258 222 244 C210 250 190 250 178 244 Z" fill="${C.tongue}"/>
      </g>
      <!-- nose -->
      <path d="M200 226 V214" ${S} fill="none"/>
      <path d="M170 192 C168 176 232 176 230 192 C228 208 212 218 200 218 C188 218 172 208 170 192 Z" fill="${C.nose}" ${S}/>
      <ellipse cx="190" cy="187" rx="11" ry="6" fill="${C.noseL}"/>
      <ellipse cx="186" cy="185" rx="4" ry="2.4" fill="#fff" opacity=".8"/>
      <!-- headset -->
      <path d="M92 150 C84 86 132 36 200 34 C268 36 316 86 308 150" fill="none" stroke="${C.ink}" stroke-width="17" stroke-linecap="round"/>
      <path d="M92 150 C84 86 132 36 200 34 C268 36 316 86 308 150" fill="none" stroke="url(#${g('navy')})" stroke-width="11" stroke-linecap="round"/>
      <path d="M120 74 C146 50 172 44 200 43" fill="none" stroke="#5F86B5" stroke-width="3" stroke-linecap="round" opacity=".8"/>
      <g>
        <rect x="70" y="128" width="34" height="56" rx="15" fill="url(#${g('navy')})" ${S}/>
        <rect x="80" y="138" width="14" height="36" rx="7" fill="${C.lime}"/>
      </g>
      <g>
        <rect x="296" y="128" width="34" height="56" rx="15" fill="url(#${g('navy')})" ${S}/>
        <rect x="306" y="138" width="14" height="36" rx="7" fill="${C.lime}"/>
        <path d="M304 176 C300 214 286 236 262 242" fill="none" stroke="${C.ink}" stroke-width="8" stroke-linecap="round"/>
        <path d="M304 176 C300 214 286 236 262 242" fill="none" stroke="${C.navy}" stroke-width="4" stroke-linecap="round"/>
        <rect x="244" y="232" width="24" height="18" rx="9" fill="#2A2A30" ${s2}/>
      </g>
    </g>
    <!-- collar and tag (over the neck, under the chin) -->
    <path d="M136 270 C168 292 232 292 264 270 L268 290 C234 314 166 314 132 290 Z" fill="url(#${g('collar')})" ${S}/>
    <path d="M142 280 C172 299 228 299 258 280" fill="none" stroke="#E0A86A" stroke-width="1.8" stroke-dasharray="5 5" opacity=".9"/>
    <g class="kp-tag" style="transform-box:view-box;transform-origin:200px 304px">
      <circle cx="200" cy="308" r="7" fill="none" stroke="${C.silverD}" stroke-width="4"/>
      <path d="M170 322 a9 9 0 1 1 12 -6 h36 a9 9 0 1 1 12 6 a9 9 0 1 1 -12 6 h-36 a9 9 0 1 1 -12 -6 Z" fill="url(#${g('silver')})" ${s2}/>
      <text x="200" y="326" text-anchor="middle" font-family="Nunito, Arial, sans-serif" font-weight="900" font-size="11" fill="#4B5563" letter-spacing=".5">KUDOG</text>
    </g>
  </g>
</svg>`;
}

const HEAD = 'M200 46 C272 46 318 92 318 152 C318 182 314 202 306 218 L318 224 L303 230 L310 242 L292 244 C272 266 238 276 200 276 C162 276 128 266 108 244 L90 242 L97 230 L82 224 L94 218 C86 202 82 182 82 152 C82 92 128 46 200 46 Z';
const BODY = 'M150 256 C120 284 106 326 108 370 C110 412 140 436 200 436 C260 436 290 412 292 370 C294 326 280 284 250 256 Z';
const HAUNCH_L = 'M156 344 C118 326 78 350 76 394 C74 424 96 440 128 438 C150 436 162 420 162 398 C162 380 160 360 156 344 Z';
const HAUNCH_R = 'M244 344 C282 326 322 350 324 394 C326 424 304 440 272 438 C250 436 238 420 238 398 C238 380 240 360 244 344 Z';
