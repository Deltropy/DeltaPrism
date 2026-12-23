export function SeedOrbit() {
  return <svg viewBox="0 0 1440 820" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="seed-orbit">
    <defs>
      <linearGradient id="seed-stroke" x2="0" y2="1">
        <stop stopColor="#90bb51" stopOpacity="0"/>
        <stop offset=".55" stopColor="#32ad86" stopOpacity=".55"/>
        <stop offset="1" stopColor="#208e83" stopOpacity=".04"/>
      </linearGradient>
    </defs>
    {[0,1].map(side=><g key={side} transform={side?'translate(1440 0) scale(-1 1)':undefined}>
      <g className="seed-frond">
        {Array.from({length:42},(_,i)=>
          <path key={i} d={`M-120 ${50+i*10} C ${460-i*9} ${165+i*4} ${-80+i*9} 740 810 810`}
            fill="none" stroke="url(#seed-stroke)" strokeWidth=".85"/>)}
      </g>
    </g>)}
  </svg>
}
