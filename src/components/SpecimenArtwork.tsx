export function SpecimenArtwork({
  type,
  className = 'w-full h-full',
}: {
  type: 'poster-energy' | 'infographic-water' | 'layout-campus';
  className?: string;
}) {
  if (type === 'poster-energy') {
    return (
      <svg
        viewBox="0 0 640 420"
        className={className}
        role="img"
        aria-label="โปสเตอร์รณรงค์ประหยัดพลังงานโทนสีฟ้า-ขาว"
      >
        <rect width="640" height="420" fill="#F8FBFF" />
        {/* Modular Background Grid */}
        <g stroke="#E2ECF7" strokeWidth="1">
          <line x1="80" y1="0" x2="80" y2="420" />
          <line x1="213" y1="0" x2="213" y2="420" />
          <line x1="346" y1="0" x2="346" y2="420" />
          <line x1="480" y1="0" x2="480" y2="420" />
          <line x1="0" y1="105" x2="640" y2="105" />
          <line x1="0" y1="210" x2="640" y2="210" />
          <line x1="0" y1="315" x2="640" y2="315" />
        </g>
        {/* Left Navy Focal Block */}
        <rect x="44" y="42" width="318" height="336" rx="16" fill="#0C4A6E" />
        <circle cx="203" cy="242" r="92" fill="#0284C7" opacity="0.28" />
        <circle cx="203" cy="242" r="64" fill="#38BDF8" opacity="0.35" />
        {/* Stylized Light Bulb Icon */}
        <path
          d="M203 190c-22 0-39 17-39 38 0 14 7 26 18 33 4 3 6 7 6 12v5h30v-5c0-5 2-9 6-12 11-7 18-19 18-33 0-21-17-38-39-38z"
          fill="#FFFFFF"
        />
        <rect x="190" y="282" width="26" height="6" rx="3" fill="#BAE6FD" />
        <rect x="194" y="292" width="18" height="5" rx="2.5" fill="#7DD3FC" />
        {/* Rays */}
        <g stroke="#BAE6FD" strokeWidth="3" strokeLinecap="round">
          <line x1="203" y1="168" x2="203" y2="178" />
          <line x1="152" y1="196" x2="160" y2="202" />
          <line x1="254" y1="196" x2="246" y2="202" />
        </g>
        <text
          x="74"
          y="96"
          fill="#BAE6FD"
          fontFamily="Prompt, sans-serif"
          fontSize="14"
          fontWeight="500"
        >
          โครงการอาชีวะสีเขียว
        </text>
        <text
          x="74"
          y="138"
          fill="#FFFFFF"
          fontFamily="Prompt, sans-serif"
          fontSize="30"
          fontWeight="700"
        >
          ปิดไฟทุกครั้ง
        </text>
        <text
          x="74"
          y="168"
          fill="#E0F2FE"
          fontFamily="Sarabun, sans-serif"
          fontSize="18"
          fontWeight="500"
        >
          เมื่อเลิกใช้งานห้องปฏิบัติการ
        </text>
        <text
          x="74"
          y="350"
          fill="#E0F2FE"
          fontFamily="Sarabun, sans-serif"
          fontSize="13"
        >
          งานประชาสัมพันธ์ · ฝ่ายอาคารสถานที่
        </text>

        {/* Right Quantitative Side */}
        <text
          x="398"
          y="96"
          fill="#64748B"
          fontFamily="Prompt, sans-serif"
          fontSize="13"
          fontWeight="500"
        >
          เป้าหมายลดค่าไฟรายภาคเรียน
        </text>
        <text
          x="396"
          y="196"
          fill="#0284C7"
          fontFamily="Prompt, sans-serif"
          fontSize="94"
          fontWeight="700"
        >
          30%
        </text>
        <line x1="398" y1="220" x2="594" y2="220" stroke="#CBD5E1" strokeWidth="1" />

        {/* Simple Comparison Bars */}
        <text x="398" y="252" fill="#334155" fontFamily="Sarabun, sans-serif" fontSize="14" fontWeight="600">
          ก่อนรณรงค์ (100%)
        </text>
        <rect x="398" y="262" width="196" height="16" rx="4" fill="#CBD5E1" />

        <text x="398" y="308" fill="#0C4A6E" fontFamily="Sarabun, sans-serif" fontSize="14" fontWeight="600">
          เป้าหมายใหม่ (70%)
        </text>
        <rect x="398" y="318" width="138" height="16" rx="4" fill="#0284C7" />
        <rect x="536" y="318" width="58" height="16" rx="4" fill="#E0F2FE" />

        <rect x="398" y="352" width="196" height="28" rx="8" fill="#E0F2FE" />
        <text
          x="496"
          y="371"
          textAnchor="middle"
          fill="#0C4A6E"
          fontFamily="Prompt, sans-serif"
          fontSize="13"
          fontWeight="600"
        >
          ร่วมมือกันประหยัดวันละ 2 ชม.
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 640 420"
      className={className}
      role="img"
      aria-label="อินโฟกราฟิกขั้นตอนการกรองน้ำดื่มสะอาดโทนสีฟ้า-ขาว"
    >
      <rect width="640" height="420" fill="#FFFFFF" />
      <rect x="0" y="0" width="640" height="92" fill="#0C4A6E" />
      <text x="40" y="42" fill="#BAE6FD" fontFamily="Prompt, sans-serif" fontSize="13" fontWeight="500">
        อินโฟกราฟิกวิทยาศาสตร์พื้นฐาน
      </text>
      <text x="40" y="72" fill="#FFFFFF" fontFamily="Prompt, sans-serif" fontSize="24" fontWeight="700">
        4 ขั้นตอนการผลิตน้ำดื่มสะอาดในสถานศึกษา
      </text>

      {/* Connector Line */}
      <line x1="115" y1="184" x2="525" y2="184" stroke="#BAE6FD" strokeWidth="4" strokeDasharray="6 6" />

      {/* Step Nodes */}
      {[
        { x: 100, num: '01', title: 'กรองหยาบ', sub: 'ดักตะกอนใหญ่', clarity: 35 },
        { x: 247, num: '02', title: 'คาร์บอน', sub: 'ดูดซับกลิ่นสี', clarity: 62 },
        { x: 394, num: '03', title: 'เรซิน', sub: 'ลดความกระด้าง', clarity: 84 },
        { x: 540, num: '04', title: 'ฆ่าเชื้อ UV', sub: 'พร้อมดื่ม 99%', clarity: 99 },
      ].map((step) => (
        <g key={step.num}>
          <circle cx={step.x} cy="184" r="34" fill="#EFF6FF" stroke="#0284C7" strokeWidth="2.5" />
          <text
            x={step.x}
            y="191"
            textAnchor="middle"
            fill="#0C4A6E"
            fontFamily="IBM Plex Mono, monospace"
            fontSize="18"
            fontWeight="600"
          >
            {step.num}
          </text>
          <text
            x={step.x}
            y="246"
            textAnchor="middle"
            fill="#0F172A"
            fontFamily="Prompt, sans-serif"
            fontSize="15"
            fontWeight="600"
          >
            {step.title}
          </text>
          <text
            x={step.x}
            y="268"
            textAnchor="middle"
            fill="#64748B"
            fontFamily="Sarabun, sans-serif"
            fontSize="12"
          >
            {step.sub}
          </text>
        </g>
      ))}

      {/* Bottom Water Clarity Chart */}
      <line x1="40" y1="302" x2="600" y2="302" stroke="#E2E8F0" strokeWidth="1" />
      <text x="40" y="328" fill="#0F172A" fontFamily="Prompt, sans-serif" fontSize="14" fontWeight="600">
        ค่าความสะอาดเปรียบเทียบหลังผ่านแต่ละขั้นตอน (%)
      </text>
      {[
        { x: 70, w: 60, h: 24, label: '35%', fill: '#93C5FD' },
        { x: 217, w: 60, h: 42, label: '62%', fill: '#38BDF8' },
        { x: 364, w: 60, h: 56, label: '84%', fill: '#0284C7' },
        { x: 510, w: 60, h: 66, label: '99%', fill: '#0C4A6E' },
      ].map((bar) => (
        <g key={bar.label}>
          <rect
            x={bar.x}
            y={402 - bar.h}
            width={bar.w}
            height={bar.h}
            rx="6"
            fill={bar.fill}
          />
          <text
            x={bar.x + bar.w / 2}
            y={394 - bar.h}
            textAnchor="middle"
            fill="#334155"
            fontFamily="IBM Plex Mono, monospace"
            fontSize="11"
            fontWeight="600"
          >
            {bar.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
