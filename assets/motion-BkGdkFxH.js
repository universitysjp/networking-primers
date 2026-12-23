import{t as e}from"./index-BWTX5829.js";var t=`var(--amt-panel, var(--diagram-panel, var(--panel, #fcfdff)))`,n=`var(--ic-bg)`,r=e=>`color-mix(in srgb, currentColor ${e}%, var(--ic-bg))`,i=r(8),a=r(16),o=r(26),s=r(40),c=`currentColor`,l=(e,t,r,i=0)=>i>0?`<circle cx="${e}" cy="${t}" r="${r}" fill="${c}" stroke="${n}" stroke-width="${i}"/>`:`<circle cx="${e}" cy="${t}" r="${r}" fill="${c}" stroke="none"/>`,u=(e,t,n)=>e===0&&t===0?n:`<g transform="translate(${e} ${t})">${n}</g>`,d=(e,t,n)=>{let r=[t,t+7.4];return e.map((e,t)=>e.map((e,i)=>`<rect x="${r[i]}" y="${n+t*8.95}" width="4.2" height="5.4" rx="1.1" fill="${e?c:o}" stroke="none"/>`).join(``)).join(``)},f={phone:`
    <path d="M46.7 23.2v6.6" stroke-width="2.3"/>
    <rect x="19" y="7" width="26" height="50" rx="7" fill="${n}"/>
    <rect x="22.8" y="11.6" width="18.4" height="38.8" rx="3.2" fill="${a}" stroke-width="2"/>
    <rect x="28.6" y="9.1" width="6.8" height="2.4" rx="1.2" fill="${c}" stroke="none"/>
    <rect x="26.4" y="34" width="2.8" height="5.6" rx="0.9" fill="${c}" stroke="none" opacity=".45"/>
    <rect x="30.5" y="31.2" width="2.8" height="8.4" rx="0.9" fill="${c}" stroke="none" opacity=".45"/>
    <rect x="34.6" y="28.2" width="2.8" height="11.4" rx="0.9" fill="${c}" stroke="none"/>
    <path d="M35.2 15.4 38.6 18.8" stroke="${n}" stroke-width="1.8" opacity=".8"/>
    <rect x="28.2" y="52.4" width="7.6" height="1.8" rx="0.9" fill="${c}" stroke="none"/>
  `,tower:u(0,-1.25,`
    <rect x="15" y="54" width="34" height="5.4" rx="2.7" fill="${o}"/>
    <path d="M32 20.5 46 54.2H18Z" fill="${i}"/>
    <path d="M28.1 30h7.8M24.4 39h15.2M20.7 48h22.6" stroke-width="2"/>
    <path d="M24.4 39 39.6 48M39.6 39 24.4 48" stroke-width="1.8" opacity=".85"/>
    <path d="M32 20.5V12" stroke-width="2.8"/>
    ${l(32,11,2.9)}
    <path d="M26.34 11.34a8 8 0 0 0 0 11.32" stroke-width="2.2"/>
    <path d="M37.66 11.34a8 8 0 0 1 0 11.32" stroke-width="2.2"/>
    <path d="M22.1 7.1a14 14 0 0 0 0 19.8" stroke-width="2.2" opacity=".72"/>
    <path d="M41.9 7.1a14 14 0 0 1 0 19.8" stroke-width="2.2" opacity=".72"/>
  `),controller:`
    <rect x="8" y="12.5" width="48" height="40.5" rx="8.5" fill="${i}"/>
    <rect x="13" y="17" width="38" height="6.4" rx="3.2" fill="${a}" stroke="none"/>
    ${l(19,20.2,1.5)}
    ${l(24.4,20.2,1.5)}
    <rect x="29.8" y="18.8" width="16" height="2.8" rx="1.4" fill="${s}" stroke="none"/>
    <circle cx="25.5" cy="36.5" r="8.7" fill="${n}"/>
    <circle cx="25.5" cy="36.5" r="4.1" fill="${o}" stroke="none"/>
    <path d="M25.5 36.5 29.8 32.2" stroke-width="2.5"/>
    <path d="M42 29.5v17.2M48.8 29.5v17.2" stroke-width="2.2" opacity=".5"/>
    <rect x="38.9" y="31.4" width="6.2" height="4.8" rx="2.2" fill="${c}" stroke="${n}" stroke-width="1.4"/>
    <rect x="45.7" y="39.6" width="6.2" height="4.8" rx="2.2" fill="${c}" stroke="${n}" stroke-width="1.4"/>
  `,switch:u(0,3.5,`
    <path d="M8 22 32 9.5 56 22 32 34.5Z" fill="${i}"/>
    <path d="M8 22 32 34.5v13L8 35Z" fill="${a}"/>
    <path d="M32 34.5 56 22v13L32 47.5Z" fill="${o}"/>
    <path d="M32 15.2 47.6 23 32 30.8 16.4 23Z" fill="none" stroke-width="1.7" opacity=".5"/>
    <path d="M12.2 29.28 15.4 31.01v5.4l-3.2-1.73ZM17 31.88l3.2 1.73v5.4L17 37.28ZM21.8 34.48l3.2 1.73v5.4l-3.2-1.73ZM26.6 37.08l3.2 1.73v5.4l-3.2-1.73Z" fill="${n}" stroke-width="1.7"/>
    <path d="M38.4 35.4 49 29.85M44 29.75l5 .1-2.8 4.15M50 34 39.4 39.55M42.2 35.4l-2.8 4.15 5-.1" stroke-width="2.1"/>
  `),router:u(0,-1.7,`
    <path d="M17.5 33V12.5M46.5 33V12.5" stroke-width="3"/>
    ${l(17.5,12,2.6)}
    ${l(46.5,12,2.6)}
    <path d="M32 25 55 36.5 32 48 9 36.5Z" fill="${i}"/>
    <path d="M9 36.5 32 48v10L9 46.5Z" fill="${a}"/>
    <path d="M32 48 55 36.5v10L32 58Z" fill="${o}"/>
    <rect x="23.2" y="35.2" width="3.4" height="2.6" rx="1.3" fill="${c}" stroke="none"/>
    <rect x="28.4" y="35.2" width="3.4" height="2.6" rx="1.3" fill="${c}" stroke="none" opacity=".5"/>
    <rect x="33.6" y="35.2" width="3.4" height="2.6" rx="1.3" fill="${c}" stroke="none"/>
    <rect x="38.8" y="35.2" width="3.4" height="2.6" rx="1.3" fill="${c}" stroke="none"/>
    <path d="M13.2 42.6 16.8 44.4v5.2l-3.6-1.8ZM19.4 45.7 23 47.5v5.2l-3.6-1.8Z" fill="${n}" stroke-width="1.8"/>
    ${l(37.5,50.25,1.9)}
    ${l(44,47,1.9)}
    ${l(50.5,43.75,1.9)}
  `),database:`
    <path d="M13 15v34a19 6.8 0 0 0 38 0V15Z" fill="${i}"/>
    <path d="M13 26.3a19 6.8 0 0 0 38 0v11.3a19 6.8 0 0 1-38 0Z" fill="${a}" stroke="none"/>
    <path d="M13 26.3a19 6.8 0 0 0 38 0M13 37.6a19 6.8 0 0 0 38 0" stroke-width="2.2"/>
    <ellipse cx="32" cy="15" rx="19" ry="6.8" fill="${o}"/>
    <ellipse cx="32" cy="15" rx="10" ry="3.1" fill="${n}" stroke-width="1.9"/>
    ${l(43.6,26.2,1.9)}
    ${l(43.6,37.6,1.9)}
  `,server:`
    <rect x="13" y="8.1" width="38" height="13" rx="4.2" fill="${a}"/>
    <rect x="13" y="25.5" width="38" height="13" rx="4.2" fill="${n}"/>
    <rect x="13" y="42.9" width="38" height="13" rx="4.2" fill="${n}"/>
    ${l(19.9,14.6,2.2)}
    ${l(19.9,32,2.2)}
    ${l(19.9,49.4,2.2)}
    <rect x="26.3" y="12" width="10.4" height="5.2" rx="1.6" fill="${o}" stroke="none"/>
    <rect x="26.3" y="29.4" width="10.4" height="5.2" rx="1.6" fill="${o}" stroke="none"/>
    <rect x="26.3" y="46.8" width="10.4" height="5.2" rx="1.6" fill="${o}" stroke="none"/>
    <path d="M41.4 12.4h5.4M41.4 16.8h5.4M41.4 29.8h5.4M41.4 34.2h5.4M41.4 47.2h5.4M41.4 51.6h5.4" stroke-width="2"/>
  `,gateway:u(0,-2.5,`
    <path d="M14 54V29a18 18 0 0 1 36 0v25Z" fill="${i}"/>
    <path d="M22 54V31a10 10 0 0 1 20 0v23Z" fill="${o}" stroke-width="2.2"/>
    ${l(32,17.2,2.1)}
    <path d="M3.5 39h56" stroke="${n}" stroke-width="7.6"/>
    <path d="M3.5 39h56.5" stroke-width="3.2"/>
    <path d="M52.4 32.1 59.8 39l-7.4 6.9" stroke-width="3.2"/>
    <rect x="9" y="53" width="46" height="5" rx="2.5" fill="${a}"/>
  `),cloud:`
    <path d="M17.6 50.5a11.2 11.2 0 1 1 1.39-22.31 13.7 13.7 0 1 1 27.3-.98 11.6 11.6 0 1 1 .51 23.19Z" fill="${i}"/>
    <path d="M25 27.6c2.2-3.4 5.4-5.2 9-5.4" stroke="${n}" stroke-width="2.4"/>
    ${l(25.6,39.2,2)}
    ${l(32,39.2,2)}
    ${l(38.4,39.2,2)}
  `,internet:`
    <path d="M5.11 42.86a29 10.2 -22 0 1 53.78-21.72" stroke-width="2" stroke-dasharray="4.4 4.4" opacity=".62"/>
    <circle cx="32" cy="32" r="21" fill="${i}"/>
    <ellipse cx="32" cy="32" rx="9" ry="21" stroke-width="2"/>
    <path d="M13.5 22c7.5 3.9 29.5 3.9 37 0M11 32c9 5.6 33 5.6 42 0M13.5 42c7.5 3.9 29.5 3.9 37 0" stroke-width="1.9" opacity=".82"/>
    <path d="M58.89 21.14a29 10.2 -22 0 1-53.78 21.72" stroke-width="2.2"/>
    ${l(50.55,33.52,2.8,1.6)}
  `,core:`
    <path d="M32 6 54.5 19 32 32 9.5 19Z" fill="${i}"/>
    <path d="M9.5 19 32 32v26L9.5 45Z" fill="${a}"/>
    <path d="M32 32 54.5 19v26L32 58Z" fill="${o}"/>
    <circle cx="32" cy="32" r="10.6" fill="${n}" stroke-width="2.4"/>
    <circle cx="32" cy="32" r="5.2" fill="${c}" stroke="none"/>
    ${l(32,16.6,2.1)}
    ${l(19.6,41.6,2.1)}
    ${l(44.4,41.6,2.1)}
  `,antenna:u(0,-2.9,`
    <path d="M13 57 17 49.5 21 57Z" fill="${o}"/>
    <path d="M17 51V16" stroke-width="3"/>
    ${l(17,15.6,2.8)}
    <path d="M17 21.5h3.5M17 39.5h3.5" stroke-width="2.4"/>
    <rect x="20.5" y="15.5" width="9" height="29.5" rx="4.5" fill="${c}" stroke="none"/>
    <path d="M25 21.5v17.5" stroke="${n}" stroke-width="2.2"/>
    <path d="M36.3 25.08a8 8 0 0 1 0 9.84" stroke-width="2.6"/>
    <path d="M41.82 20.77a15 15 0 0 1 0 18.46" stroke-width="2.6"/>
    <path d="M47.34 16.46a22 22 0 0 1 0 27.08" stroke-width="2.6"/>
  `),pc:`
    <rect x="7" y="9" width="50" height="33" rx="5.5" fill="${n}"/>
    <rect x="12.5" y="14.5" width="39" height="22" rx="3" fill="${a}" stroke-width="2"/>
    ${l(17.8,19.8,1.4)}
    ${l(22,19.8,1.4)}
    ${l(26.2,19.8,1.4)}
    <rect x="17" y="25" width="18" height="3.2" rx="1.6" fill="${c}" stroke="none"/>
    <rect x="17" y="30.4" width="11.5" height="3.2" rx="1.6" fill="${c}" stroke="none" opacity=".45"/>
    <rect x="40.6" y="24.4" width="2.7" height="6.6" rx="1.35" fill="${c}" stroke="none" opacity=".45"/>
    <rect x="44.6" y="20.2" width="2.7" height="10.8" rx="1.35" fill="${c}" stroke="none"/>
    ${l(32,39.2,1.5)}
    <path d="M28.6 42 27.4 50h9.2l-1.2-8Z" fill="${o}"/>
    <rect x="19" y="50" width="26" height="5.6" rx="2.8" fill="${a}"/>
  `,bridge:u(0,-1.15,`
    <path d="M20 14.5v40M44 14.5v40" stroke-width="3.2"/>
    ${l(20,14.5,2.7)}
    ${l(44,14.5,2.7)}
    <path d="M5.5 39.5 20 14.5Q32 32 44 14.5l14.5 25" stroke-width="2.4"/>
    <path d="M26 21.8v17.4M32 24v15.2M38 21.8v17.4" stroke-width="1.8" opacity=".75"/>
    <rect x="4" y="39.2" width="56" height="6" rx="3" fill="${a}"/>
    <path d="M9.5 42.2h45" stroke="${n}" stroke-width="1.8" stroke-dasharray="3 4.5"/>
  `),satellite:`
    <path d="M23 16.7a11 11 0 0 1 18 0" stroke-width="2.4"/>
    <path d="M27.08 19.56a6 6 0 0 1 9.84 0" stroke-width="2.4"/>
    <path d="M22.5 25c1.7 8.5 17.3 8.5 19 0Z" fill="${o}" stroke-width="2.4"/>
    <path d="M32 31.4V35" stroke-width="2.4"/>
    <rect x="3.5" y="36.5" width="17.5" height="13" rx="2.4" fill="${a}" stroke-width="2.4"/>
    <rect x="43" y="36.5" width="17.5" height="13" rx="2.4" fill="${a}" stroke-width="2.4"/>
    <path d="M9.33 36.5v13M15.17 36.5v13M3.5 43h17.5M48.83 36.5v13M54.67 36.5v13M43 43h17.5" stroke-width="1.7" opacity=".85"/>
    <path d="M21 43h3.5M39.5 43H43" stroke-width="2.8"/>
    <rect x="24.5" y="34.5" width="15" height="17" rx="4.8" fill="${n}"/>
    ${l(32,43,3.4)}
  `,building:u(-1,0,`
    <path d="M15 17.5 33 26.5V56L15 47Z" fill="${n}"/>
    <g transform="translate(15 17.5) skewY(26.565)">
      ${d([[1,0],[0,1],[1,1]],3.2,3.1)}
    </g>
    <path d="M33 26.5 51 17.5V47L33 56Z" fill="${i}"/>
    <g transform="translate(33 26.5) skewY(-26.565)">
      ${d([[0,1],[1,0],[1,0]],3.2,3.1)}
    </g>
    <path d="M33 8.5 51 17.5 33 26.5 15 17.5Z" fill="${o}"/>
    <path d="M33 11.9 44.2 17.5 33 23.1 21.8 17.5Z" fill="none" stroke="${n}" stroke-width="2.1" opacity=".8"/>
  `),firewall:u(0,.9,`
    <rect x="6" y="26.5" width="52" height="29.5" rx="4.5" fill="${i}"/>
    <rect x="24.6" y="27.8" width="14.8" height="7" rx="1.4" fill="${o}" stroke="none"/>
    <rect x="16" y="37.6" width="14.8" height="7.3" rx="1.4" fill="${s}" stroke="none"/>
    <rect x="33.2" y="37.6" width="14.8" height="7.3" rx="1.4" fill="${a}" stroke="none"/>
    <rect x="24.6" y="47.6" width="14.8" height="7.1" rx="1.4" fill="${o}" stroke="none"/>
    <path d="M6 36.2h52M6 46.1h52M23.33 26.5v9.7M40.67 26.5v9.7M14.67 36.2v9.9M32 36.2v9.9M49.33 36.2v9.9M23.33 46.1v9.9M40.67 46.1v9.9" stroke-width="2.2"/>
    <path d="M32 6.2c2.2 4 6.8 6.4 8.8 11 2.2 4.4 1.4 9.6-2.4 12-1.8 1.2-4 1.6-6.4 1.6-5.4 0-9.8-3-10.4-7.6-.4-3.4 1.2-6 3.4-7.6.4 2.6 1.8 3.6 3.2 2.6 1.6-2 1.8-6 3.8-12Z" fill="${c}" stroke="${n}" stroke-width="4.4"/>
    <path d="M32.4 17.8c1.6 3.2 5.2 4.8 5.2 8.2 0 2.6-2.4 4-5.4 4-3.2 0-5.4-1.6-5.4-4.6 0-1.8 1.2-2.8 2.2-3.8.4 1.6 1.4 2 2 1 .4-1.6.6-3.6 1.4-4.8Z" fill="${n}" stroke="none"/>
  `),modem:u(0,-8.5,`
    <path d="M24 39.8C16.5 38.4 10.2 41 9.4 46.5c-.5 3.7 1 6.1 1.7 8.1" stroke-width="2.4"/>
    <path d="M38 22 58 32 38 42 18 32Z" fill="${i}"/>
    <path d="M18 32 38 42v11L18 43Z" fill="${a}"/>
    <path d="M38 42 58 32v11L38 53Z" fill="${o}"/>
    <rect x="29.2" y="30.7" width="3.2" height="2.6" rx="1.3" fill="${c}" stroke="none"/>
    <rect x="34" y="30.7" width="3.2" height="2.6" rx="1.3" fill="${c}" stroke="none" opacity=".5"/>
    <rect x="38.8" y="30.7" width="3.2" height="2.6" rx="1.3" fill="${c}" stroke="none"/>
    <rect x="43.6" y="30.7" width="3.2" height="2.6" rx="1.3" fill="${c}" stroke="none"/>
    <path d="M43.5 43.9 52 39.65M43.5 47.2 52 42.95" stroke-width="2" opacity=".8"/>
    <rect x="6.8" y="53.4" width="10" height="5.6" rx="2" fill="${c}" stroke="${n}" stroke-width="2"/>
    <path d="M9.8 56.2h.01M12.6 56.2h.01M15.4 56.2h.01" stroke="${n}" stroke-width="1.8"/>
  `),laptop:u(0,1.2,`
    <rect x="13" y="7" width="38" height="32" rx="4.5" fill="${n}"/>
    <rect x="17" y="11" width="30" height="23.2" rx="2.4" fill="${a}" stroke-width="2"/>
    ${l(21.2,15.5,1.25)}
    ${l(24.8,15.5,1.25)}
    ${l(28.4,15.5,1.25)}
    <rect x="20.5" y="19.8" width="15" height="2.8" rx="1.4" fill="${c}" stroke="none"/>
    <rect x="20.5" y="24.4" width="9.5" height="2.8" rx="1.4" fill="${c}" stroke="none" opacity=".45"/>
    <rect x="38" y="19.8" width="5.2" height="7.4" rx="1.4" fill="${o}" stroke="none"/>
    <path d="M14.4 39.4 7 51.2Q5.8 53.2 8.2 54.6h47.6q2.4-1.4 1.2-3.4l-7.4-11.8Z" fill="${i}"/>
    <path d="M18.6 42.1h26.8l4.2 7.2H14.4Z" fill="${o}" stroke-width="1.9"/>
    <path d="M21.4 44.4h2.5M25.3 44.4h2.5M29.2 44.4h2.5M33.1 44.4h2.5M37 44.4h2.5M40.9 44.4h2.5M19.4 47h2.5M23.3 47h2.5M27.2 47h2.5M31.1 47h2.5M35 47h2.5M38.9 47h2.5M42.8 47h2.5" stroke-width="2" opacity=".85"/>
    <rect x="28.4" y="49.9" width="7.2" height="2.9" rx="1.2" fill="${n}" stroke-width="1.6"/>
  `),user:u(0,-2.35,`
    <path d="M13 54.6c0-9.6 7.6-17 19-17s19 7.4 19 17c0 1.9-1.3 3.2-3.2 3.2H16.2c-1.9 0-3.2-1.3-3.2-3.2Z" fill="${i}"/>
    <circle cx="32" cy="20.5" r="9.6" fill="${a}"/>
    <path d="M20.2 53.6c1.1-6.9 5.5-11.2 11.8-11.2s10.7 4.3 11.8 11.2" stroke-width="1.9" opacity=".45"/>
  `)},p=`unknown`,m=`<rect x="9" y="9" width="46" height="46" rx="12" fill="${i}" stroke-dasharray="6 5"/><path d="M32 20 44 32 32 44 20 32Z" fill="${o}" stroke-width="2.2"/>${l(32,32,2.4)}`;Object.freeze(Object.keys(f));function h(e,n,r,i=40){let a=Object.prototype.hasOwnProperty.call(f,e),o=a?e:p,s=a?f[o]:m,c=Number.isFinite(Number(n))?Number(n):0,l=Number.isFinite(Number(r))?Number(r):0,u=Number(i),d=Number.isFinite(u)&&u>0?u:40;return`<g class="amt-icon amt-icon-${o}" data-icon="${o}" transform="translate(${Math.round((c-d/2)*100)/100} ${Math.round((l-d/2)*100)/100}) scale(${Math.round(d/64*1e4)/1e4})" style="--ic-bg:${t}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${s}</g>`}var g=(e,t,n)=>Math.min(n,Math.max(t,e)),_=e=>(e%1+1)%1;function v(e,t){let n=e||{},r=g(Number(n.speed)>0?Number(n.speed):1,.1,10),i=Number(n.duration),a=g(Number.isFinite(i)&&i>0?i:t/r,300,12e4),o=g(Number(n.progress)||0,0,1),s=!!n.reducedMotion,c=!!n.playing&&!s,l=!c&&!s&&o>0&&o<1;return{speed:r,durMs:a,durS:a/1e3,progress:o,playing:c,reduced:s,frozen:l,animate:c||l}}function y(e,t,n=0){try{let n=e?.querySelector?.(`svg`);if(n&&typeof n.getCurrentTime==`function`&&t>0){let e=n.getCurrentTime();if(Number.isFinite(e))return g(e/t,0,1)}}catch{}return g(Number(n)||0,0,1)}var b=new Map;function x(e){if(!e)return 0;let t=b.get(e);if(t!==void 0)return t;let n=String(e).match(/[MLHVQCZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi)||[],r=0,i=``,a=0,o=0,s=0,c=0,l=0,u=()=>parseFloat(n[r++]),d=(e,t)=>{l+=Math.hypot(e-a,t-o),a=e,o=t};for(;r<n.length;)if(/[A-Za-z]/.test(n[r])&&(i=n[r++].toUpperCase()),i===`M`)a=u(),o=u(),s=a,c=o,i=`L`;else if(i===`L`)d(u(),u());else if(i===`H`)d(u(),o);else if(i===`V`)d(a,u());else if(i===`Q`){let e=u(),t=u(),n=u(),r=u(),i=a,s=o;for(let c=1;c<=24;c+=1){let u=c/24,d=1-u,f=d*d*i+2*d*u*e+u*u*n,p=d*d*s+2*d*u*t+u*u*r;l+=Math.hypot(f-a,p-o),a=f,o=p}a=n,o=r}else if(i===`C`){let e=u(),t=u(),n=u(),r=u(),i=u(),s=u(),c=a,d=o;for(let u=1;u<=24;u+=1){let f=u/24,p=1-f,m=p*p*p*c+3*p*p*f*e+3*p*f*f*n+f*f*f*i,h=p*p*p*d+3*p*p*f*t+3*p*f*f*r+f*f*f*s;l+=Math.hypot(m-a,h-o),a=m,o=h}a=i,o=s}else if(i===`Z`)d(s,c);else break;return b.set(e,l),l}function S(e){if(!e)return 0;for(let t of[`getCTM`,`getScreenCTM`])try{if(typeof e[t]!=`function`)continue;let n=e[t]();if(!n)continue;let r=Math.hypot(Number(n.a)||0,Number(n.b)||0);if(Number.isFinite(r)&&r>0)return r}catch{}return 0}function C(e){let t=e?.getAttribute?.(`viewBox`);if(!t)return 0;let n=t.trim().split(/[\s,]+/).map(Number);if(n.length<4||!(n[2]>0)||!(n[3]>0))return 0;let r=Number(e.clientWidth)||0,i=Number(e.clientHeight)||0;try{let t=e.getBoundingClientRect?.();t&&t.width>0&&t.height>0&&(r||=t.width,i||=t.height)}catch{}return r>0&&i>0?Math.min(r/n[2],i/n[3]):0}function w(e,t){return S(e)||S(t)||C(t)||1}function T(e,t){let n=0;try{typeof e.getTotalLength==`function`&&(n=e.getTotalLength())}catch{}return n>0||(n=x(e.getAttribute?.(`d`)||``)),Math.max(0,n*w(e,t))}function E(e,t){let n=Array.from(e.children||[]).find(e=>e.tagName?.toLowerCase()===`mpath`);if(n){let e=n.getAttribute(`href`)||n.getAttribute(`xlink:href`)||(typeof n.getAttributeNS==`function`?n.getAttributeNS(`http://www.w3.org/1999/xlink`,`href`):``);if(e&&e.charAt(0)===`#`){let n=e.slice(1).replace(/["\\]/g,`\\$&`),r=t.querySelector?.(`[id="${n}"]`);if(r)return T(r,t)}return 0}let r=e.getAttribute(`path`);return r?Math.max(0,x(r)*w(e.parentElement||t,t)):0}var D=e=>e.getAttribute(`data-motion`)===`sequence`;function O(t,n,r){let i=Number(r)||8400;return t.map((t,r)=>{let i=E(t,n);return{el:t,order:r,t0:g(Number(t.getAttribute(`data-t0`))||0,0,1),t1:g(Number(t.getAttribute(`data-t1`))||0,0,1),travel:i>0?e(i):0}}).sort((e,t)=>e.t0-t.t0||e.order-t.order).map((e,t,n)=>({...e,lead:t===0?e.t0*i:0,gap:t===0?0:Math.max(0,e.t0-n[t-1].t1)*i,tail:t===n.length-1?Math.max(0,1-e.t1)*i:0}))}function k(t,n){let r=!t||typeof t.querySelector!=`function`?null:t.querySelector(`svg`);if(!r)return 5500;let i=Array.from(r.querySelectorAll(`animateMotion`)),a=Number(n?.defaultBaseMs)||8400,o=0;for(let t of i){if(D(t))continue;let n=E(t,r);n>0&&(o=Math.max(o,e(n)))}let s=i.filter(D);if(s.length){let e=O(s,r,a).reduce((e,t)=>e+t.lead+t.gap+t.travel+t.tail,0)||0;o=Math.max(o,e)}return Math.max(5500,Math.ceil(o))}function A(e,t){let n=Number(e?.speed)>0?Number(e.speed):1;if(typeof e?.setBaseDuration==`function`){try{let n=Number(e.setBaseDuration(t));if(Number.isFinite(n)&&n>0)return n}catch{}return t/n}return e?.explicitDuration&&Number(e.fallbackDurMs)>0?Number(e.fallbackDurMs):t/n}function j(e,t,n){let r=Number(n.speed)>0?Number(n.speed):1,i=Number(n.durMs)||0,a=i>0?i*r:8400,o=O(e,t,Number(n.defaultBaseMs)||8400),s=o[0].lead,c=o.map(e=>e.gap),l=o[o.length-1].tail,u=s+c.reduce((e,t)=>e+t,0)+l,d=a-o.reduce((e,t)=>e+t.travel,0),f=0,p=0;d>=0&&(f=u>0?Math.min(1,d/u):0,p=Math.max(0,d-u));let m=s*f,h=o.map((e,t)=>{t>0&&(m+=c[t]*f);let n=m;return m+=e.travel,{...e,start:n,end:m}});m+=l*f+p;let _=Math.max(a,m,1),v=_/r/1e3;for(let e of h){let t=g(e.start/_,0,1),n=g(e.end/_,0,1),r=e.el;r.setAttribute(`dur`,`${v.toFixed(3)}s`),r.setAttribute(`begin`,`0s`),r.setAttribute(`calcMode`,`linear`),r.setAttribute(`keyPoints`,`0;0;1;1`),r.setAttribute(`keyTimes`,`0;${t.toFixed(4)};${n.toFixed(4)};1`),r.getAttribute(`repeatCount`)||r.setAttribute(`repeatCount`,`indefinite`);let i=r.parentElement,a=i?Array.from(i.children).find(e=>e.tagName?.toLowerCase()===`animate`&&e.getAttribute(`data-motion`)===`opacity`):null;if(a){let e=Math.max(1e-4,n-t),r=Math.min(.016,e*.22),i=(t+n)/2;a.setAttribute(`dur`,`${v.toFixed(3)}s`),a.setAttribute(`begin`,`0s`),a.setAttribute(`values`,`0;0;1;1;1;0;0`),a.setAttribute(`keyTimes`,`0;${t.toFixed(4)};${Math.min(t+r,n).toFixed(4)};${i.toFixed(4)};${Math.max(n-r,t).toFixed(4)};${n.toFixed(4)};1`)}}}function M(t,n){let r=Array.from(t.querySelectorAll(`animateMotion`));if(!r.length)return;let i=r.filter(D);i.length&&j(i,t,n);let a=Number(n.speed)>0?Number(n.speed):1;for(let n of r){if(D(n))continue;let r=E(n,t);if(!(r>0))continue;let i=Math.max(40,e(r)/a),o=_(Number(n.getAttribute(`data-phase`))||0);n.setAttribute(`dur`,`${(i/1e3).toFixed(3)}s`),n.setAttribute(`begin`,`${(-(o*i)/1e3).toFixed(3)}s`),n.getAttribute(`repeatCount`)||n.setAttribute(`repeatCount`,`indefinite`)}}function N(e,t,n){if(!n.animate)return;let r=(Number(n.durMs)||0)/1e3,i=g(Number(n.progress)||0,0,1),a=Number(n.timeS),o=Number.isFinite(a)?Math.max(0,a):i*r;try{n.frozen?t.pauseAnimations?.():t.unpauseAnimations?.()}catch{}try{t.setCurrentTime?.(o)}catch{}if(!n.frozen)try{let t=typeof e.getAnimations==`function`?e.getAnimations({subtree:!0}):[];for(let e of t)if(`animationName`in e)try{e.currentTime=o*1e3}catch{}}catch{}}function P(e,t){if(!e||typeof e.querySelector!=`function`)return()=>{};let n=e.firstElementChild,r=n&&(n.tagName?.toLowerCase()===`svg`?n:n.querySelector?.(`svg`))||e.querySelector(`svg`);if(!r)return()=>{};let i=n||e;M(r,t),N(i,r,t);let a=null;if(typeof ResizeObserver<`u`&&t.animate){let e=r.clientWidth,n=r.clientHeight;(a=new ResizeObserver(()=>{if(!a)return;if(r.isConnected===!1){a.disconnect(),a=null;return}let o=r.clientWidth,s=r.clientHeight,c;if(o===e&&s===n)return;e=o,n=s;try{typeof r.getCurrentTime==`function`&&(c=r.getCurrentTime())}catch{}let l=Number.isFinite(c)?{...t,timeS:c}:t;M(r,l),N(i,r,l)})).observe(r)}return()=>{a&&=(a.disconnect(),null)}}export{P as a,A as i,k as n,h as o,v as r,y as t};