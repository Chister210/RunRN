// Lush, animated pink chrysanthemum bouquet SVG for RunRN's menu hero

function ChrysanthemumBloom({
  cx,
  cy,
  scale = 1,
  className = '',
}: {
  cx: number;
  cy: number;
  scale?: number;
  className?: string;
}) {
  const outerPetals = Array.from({ length: 16 }, (_, i) => i * 22.5);
  const midPetals = Array.from({ length: 14 }, (_, i) => i * (360 / 14) + 12);
  const innerPetals = Array.from({ length: 10 }, (_, i) => i * 36 + 6);

  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      <g className={className}>
        {/* Outer rose-pink petals */}
        {outerPetals.map((deg, idx) => (
          <ellipse
            key={`o-${idx}`}
            cx={0}
            cy={-30}
            rx={7.2}
            ry={20}
            fill={idx % 2 === 0 ? '#FF6FA6' : '#FF85B5'}
            stroke="#FF4D91"
            strokeWidth={0.9}
            transform={`rotate(${deg})`}
          />
        ))}

        {/* Middle sakura-blush petals */}
        {midPetals.map((deg, idx) => (
          <ellipse
            key={`m-${idx}`}
            cx={0}
            cy={-21}
            rx={6}
            ry={15.5}
            fill={idx % 2 === 0 ? '#FFA3C7' : '#FFB8D4'}
            stroke="#FF6FA6"
            strokeWidth={0.7}
            transform={`rotate(${deg})`}
          />
        ))}

        {/* Inner soft pastel-white-pink petals */}
        {innerPetals.map((deg, idx) => (
          <ellipse
            key={`i-${idx}`}
            cx={0}
            cy={-12}
            rx={4.6}
            ry={10.5}
            fill={idx % 2 === 0 ? '#FFD6E7' : '#FFF0F6'}
            transform={`rotate(${deg})`}
          />
        ))}

        {/* Warm golden-pink chrysanthemum center */}
        <circle cx={0} cy={0} r={9.5} fill="#FFE08A" stroke="#F7B733" strokeWidth={1.2} />
        <circle cx={-3} cy={-2} r={2} fill="#FFF7D6" />
        <circle cx={3} cy={2.5} r={1.6} fill="#F59E0B" opacity={0.5} />
        <circle cx={2.5} cy={-3} r={1.4} fill="#F59E0B" opacity={0.45} />
      </g>
    </g>
  );
}

export function PinkChrysanthemums() {
  return (
    <div className="chrysanthemum-stage" aria-label="Blooming pink chrysanthemums">
      <svg
        viewBox="0 0 320 170"
        width="100%"
        height="100%"
        style={{ maxWidth: 300, overflow: 'visible', display: 'block', margin: '0 auto' }}
      >
        {/* Soft green chrysanthemum leaves */}
        <g className="chrys-sway">
          <path
            d="M160 112 C110 108, 72 126, 46 146 C86 148, 124 138, 160 118 Z"
            fill="#7DD3A8"
            stroke="#4CB885"
            strokeWidth="1.5"
          />
          <path
            d="M160 112 C210 108, 248 126, 274 146 C234 148, 196 138, 160 118 Z"
            fill="#6BCB9B"
            stroke="#4CB885"
            strokeWidth="1.5"
          />
          <path
            d="M110 105 C78 78, 56 80, 38 96 C66 106, 90 112, 114 110 Z"
            fill="#98E2BD"
            stroke="#59C28F"
            strokeWidth="1.3"
          />
          <path
            d="M210 105 C242 78, 264 80, 282 96 C254 106, 230 112, 206 110 Z"
            fill="#98E2BD"
            stroke="#59C28F"
            strokeWidth="1.3"
          />
        </g>

        {/* Left & Right smaller pink chrysanthemums */}
        <ChrysanthemumBloom cx={84} cy={98} scale={0.74} className="chrys-bloom-left" />
        <ChrysanthemumBloom cx={236} cy={98} scale={0.74} className="chrys-bloom-right" />

        {/* Center hero blooming pink chrysanthemum */}
        <ChrysanthemumBloom cx={160} cy={82} scale={1.06} className="chrys-bloom-center" />

        {/* Floating twinkling sparkles & drifting petals */}
        <g className="chrys-petal-float-1">
          <ellipse cx={54} cy={46} rx={5.5} ry={3} fill="#FF9EC5" transform="rotate(-28 54 46)" />
        </g>
        <g className="chrys-petal-float-2">
          <ellipse cx={268} cy={44} rx={5.5} ry={3} fill="#FFB8D4" transform="rotate(24 268 44)" />
        </g>
        <g className="chrys-petal-float-3">
          <ellipse cx={124} cy={22} rx={4.5} ry={2.4} fill="#FF70A8" transform="rotate(-14 124 22)" />
        </g>

        {/* Sparkle stars */}
        <path
          d="M210 24 Q210 31 217 31 Q210 31 210 38 Q210 31 203 31 Q210 31 210 24 Z"
          fill="#FF5C93"
          className="chrys-sparkle"
        />
        <path
          d="M98 34 Q98 39 103 39 Q98 39 98 44 Q98 39 93 39 Q98 39 98 34 Z"
          fill="#FF85B5"
          className="chrys-sparkle-delay"
        />
      </svg>
    </div>
  );
}
