import { useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, Eye, Grid3X3, Palette, Type } from 'lucide-react';
import { COMPOSITION_IMAGE_PATH } from '../data/curriculum';
import { ResilientImage } from './ResilientImage';
import { SpecimenArtwork } from './SpecimenArtwork';
import type { SandboxType } from '../types';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((val) => {
    const s = val / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (light + 0.05) / (dark + 0.05);
}

const BLUE_WHITE_SWATCHES = [
  { label: 'ขาวบริสุทธิ์', hex: '#FFFFFF' },
  { label: 'ฟ้าอ่อนพื้นหลัง', hex: '#F0F7FF' },
  { label: 'ฟ้าสกายอ่อน', hex: '#BAE6FD' },
  { label: 'ฟ้าหลัก', hex: '#0284C7' },
  { label: 'น้ำเงินโคบอลต์', hex: '#1D4ED8' },
  { label: 'กรมท่าเข้ม', hex: '#0C4A6E' },
  { label: 'สเลทเข้ม', hex: '#0F172A' },
];

export function InteractiveSandbox({ type }: { type: SandboxType }) {
  if (type === 'color') return <ColorContrastSandbox />;
  if (type === 'typography') return <TypographySandbox />;
  if (type === 'grid') return <CompositionGridSandbox />;
  if (type === 'interpretation') return <InterpretationSandbox />;
  return null;
}

function ColorContrastSandbox() {
  const [fg, setFg] = useState('#0C4A6E');
  const [bg, setBg] = useState('#FFFFFF');

  const ratio = useMemo(() => contrastRatio(fg, bg), [fg, bg]);
  const passAA = ratio >= 4.5;
  const passAAA = ratio >= 7.0;
  const passLarge = ratio >= 3.0;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6">
      <div className="flex items-center gap-2.5 mb-1">
        <Palette className="w-5 h-5 text-[#0284C7]" />
        <h3 className="font-display text-lg font-semibold text-[#0F172A]">
          ห้องทดลองคู่สีฟ้า-ขาว และตรวจสอบค่า Contrast (WCAG)
        </h3>
      </div>
      <p className="text-sm text-slate-600 mb-6">
        เลือกสีตัวอักษรและสีพื้นหลังเพื่อวัดระดับความคมชัดในการอ่านแบบเรียลไทม์
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 space-y-5">
          <div>
            <p className="text-sm font-medium text-[#0F172A] mb-2">
              สีตัวอักษร (Foreground): <span className="font-mono text-[#0284C7]">{fg}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {BLUE_WHITE_SWATCHES.map((s) => (
                <button
                  key={`fg-${s.hex}`}
                  type="button"
                  onClick={() => setFg(s.hex)}
                  title={s.label}
                  className={`w-9 h-9 rounded-lg border transition-transform ${
                    fg === s.hex
                      ? 'border-[#0284C7] ring-2 ring-[#0284C7]/30 scale-105'
                      : 'border-slate-300 hover:scale-105'
                  }`}
                  style={{ backgroundColor: s.hex }}
                  aria-label={`เลือกสีตัวอักษร ${s.label}`}
                />
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-[#0F172A] mb-2">
              สีพื้นหลัง (Background): <span className="font-mono text-[#0284C7]">{bg}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {BLUE_WHITE_SWATCHES.map((s) => (
                <button
                  key={`bg-${s.hex}`}
                  type="button"
                  onClick={() => setBg(s.hex)}
                  title={s.label}
                  className={`w-9 h-9 rounded-lg border transition-transform ${
                    bg === s.hex
                      ? 'border-[#0284C7] ring-2 ring-[#0284C7]/30 scale-105'
                      : 'border-slate-300 hover:scale-105'
                  }`}
                  style={{ backgroundColor: s.hex }}
                  aria-label={`เลือกสีพื้นหลัง ${s.label}`}
                />
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-slate-600">อัตราส่วนความคมชัด</span>
              <span className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
                {ratio.toFixed(2)}:1
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">ข้อความทั่วไป (AA ≥ 4.5:1)</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A]">
                {passAA ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#0284C7]" /> ผ่านเกณฑ์
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-slate-500" /> ควรเพิ่มความต่าง
                  </>
                )}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">หัวข้อขนาดใหญ่ (AA ≥ 3.0:1)</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A]">
                {passLarge ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#0284C7]" /> ผ่านเกณฑ์
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-slate-500" /> ไม่ผ่านเกณฑ์
                  </>
                )}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">ระดับคมชัดสูง (AAA ≥ 7.0:1)</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A]">
                {passAAA ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#0284C7]" /> ยอดเยี่ยม
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-slate-400" /> ระดับมาตรฐาน
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        <div
          className="lg:col-span-7 rounded-xl border border-slate-200 p-8 flex flex-col justify-between transition-colors min-h-[240px]"
          style={{ backgroundColor: bg, color: fg }}
        >
          <div>
            <p className="text-xs font-medium opacity-80 mb-2">
              ตัวอย่างการ์ดบทเรียนกราฟิก
            </p>
            <h4 className="font-display text-2xl font-bold mb-3 leading-snug">
              การเลือกคู่สีที่อ่านง่ายช่วยสื่อสารได้ชัดเจน
            </h4>
            <p className="text-base leading-relaxed opacity-90 max-w-xl">
              ตามหลักการออกแบบสื่อดิจิทัลสำหรับนักศึกษาอาชีวศึกษา
              ความแตกต่างของค่าความสว่างระหว่างตัวอักษรกับพื้นหลังสำคัญกว่าความสวยงามเพียงอย่างเดียว
            </p>
          </div>
          <div className="pt-6 text-xs font-mono opacity-80">
            WCAG Preview · Ratio {ratio.toFixed(2)}:1
          </div>
        </div>
      </div>
    </div>
  );
}

function TypographySandbox() {
  const [headlineSize, setHeadlineSize] = useState(30);
  const [bodySize, setBodySize] = useState(16);
  const [lineHeight, setLineHeight] = useState(1.65);
  const [usePromptHeading, setUsePromptHeading] = useState(true);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6">
      <div className="flex items-center gap-2.5 mb-1">
        <Type className="w-5 h-5 text-[#0284C7]" />
        <h3 className="font-display text-lg font-semibold text-[#0F172A]">
          ห้องทดลองจัดลำดับชั้นตัวอักษรภาษาไทย
        </h3>
      </div>
      <p className="text-sm text-slate-600 mb-6">
        ปรับขนาดหัวข้อ เนื้อหา และระยะบรรทัดเพื่อสังเกตความอ่านง่ายของสระและวรรณยุกต์ภาษาไทย
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 space-y-5">
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-medium text-[#0F172A]">ขนาดหัวข้อ (Headline)</span>
              <span className="font-mono text-[#0284C7] tabular-nums">{headlineSize}px</span>
            </div>
            <input
              type="range"
              min={20}
              max={42}
              value={headlineSize}
              onChange={(e) => setHeadlineSize(Number(e.target.value))}
              className="w-full brand-slider"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-medium text-[#0F172A]">ขนาดเนื้อหา (Body)</span>
              <span className="font-mono text-[#0284C7] tabular-nums">{bodySize}px</span>
            </div>
            <input
              type="range"
              min={13}
              max={22}
              value={bodySize}
              onChange={(e) => setBodySize(Number(e.target.value))}
              className="w-full brand-slider"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-medium text-[#0F172A]">ระยะบรรทัด (Line Height)</span>
              <span className="font-mono text-[#0284C7] tabular-nums">{lineHeight.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={1.1}
              max={2.1}
              step={0.05}
              value={lineHeight}
              onChange={(e) => setLineHeight(Number(e.target.value))}
              className="w-full brand-slider"
            />
          </div>

          <div>
            <p className="text-sm font-medium text-[#0F172A] mb-2">คู่ฟอนต์หัวข้อ</p>
            <div className="inline-flex p-1 bg-slate-100 rounded-lg gap-1">
              <button
                type="button"
                onClick={() => setUsePromptHeading(true)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  usePromptHeading
                    ? 'bg-white text-[#0C4A6E] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Prompt + Sarabun
              </button>
              <button
                type="button"
                onClick={() => setUsePromptHeading(false)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  !usePromptHeading
                    ? 'bg-white text-[#0C4A6E] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Sarabun ล้วน
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#F8FBFF] border border-slate-200 rounded-xl p-8 flex flex-col justify-center">
          <p className="text-xs text-slate-500 mb-2">
            หน่วยที่ 03 · ตัวอย่างการเรียงลำดับข้อความ
          </p>
          <h4
            className={`font-semibold text-[#0C4A6E] mb-3 ${
              usePromptHeading ? 'font-display' : 'font-sans'
            }`}
            style={{ fontSize: `${headlineSize}px`, lineHeight: 1.25 }}
          >
            การจัดวางตัวอักษรช่วยให้เข้าใจสารได้ใน 3 วินาที
          </h4>
          <p
            className="text-slate-700"
            style={{ fontSize: `${bodySize}px`, lineHeight }}
          >
            เมื่อเรากำหนดสัดส่วนระหว่างหัวข้อกับเนื้อหาอย่างชัดเจน ผู้อ่านจะแยกออกทันทีว่าประเด็นหลักอยู่ที่ใด
            และระยะบรรทัดที่เหมาะสมช่วยให้สระบน-ล่าง เช่น ปฏิบัติการ, เรียนรู้, และสื่อสาร ไม่ชนกันจนอ่านยาก
          </p>
        </div>
      </div>
    </div>
  );
}

function CompositionGridSandbox() {
  const [overlay, setOverlay] = useState<'thirds' | 'columns' | 'golden'>('thirds');

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <Grid3X3 className="w-5 h-5 text-[#0284C7]" />
            <h3 className="font-display text-lg font-semibold text-[#0F172A]">
              เครื่องมือซ้อนเส้นกริดวิเคราะห์องค์ประกอบภาพ
            </h3>
          </div>
          <p className="text-sm text-slate-600">
            สลับมุมมองเส้นกริดเพื่อสังเกตจุดตัดนำสายตาและสมดุลของพื้นที่ในชิ้นงานจริง
          </p>
        </div>

        <div className="inline-flex p-1 bg-slate-100 rounded-lg gap-1 self-start">
          {[
            { id: 'thirds', label: 'กฎสามส่วน' },
            { id: 'columns', label: 'กริด 4 คอลัมน์' },
            { id: 'golden', label: 'สัดส่วนทองคำ' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setOverlay(tab.id as 'thirds' | 'columns' | 'golden')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                overlay === tab.id
                  ? 'bg-white text-[#0C4A6E] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative aspect-[16/9] max-h-[420px] w-full rounded-xl overflow-hidden border border-slate-200">
        <ResilientImage
          src={COMPOSITION_IMAGE_PATH}
          alt="ตัวอย่างภาพถ่ายงานออกแบบและสัดส่วนกริด"
          className="w-full h-full object-cover"
        />

        {overlay === 'thirds' && (
          <svg viewBox="0 0 300 180" className="absolute inset-0 w-full h-full pointer-events-none">
            <line x1="100" y1="0" x2="100" y2="180" stroke="#0284C7" strokeWidth="1.5" strokeDasharray="4 4" />
            <line x1="200" y1="0" x2="200" y2="180" stroke="#0284C7" strokeWidth="1.5" strokeDasharray="4 4" />
            <line x1="0" y1="60" x2="300" y2="60" stroke="#0284C7" strokeWidth="1.5" strokeDasharray="4 4" />
            <line x1="0" y1="120" x2="300" y2="120" stroke="#0284C7" strokeWidth="1.5" strokeDasharray="4 4" />
            {[
              [100, 60],
              [200, 60],
              [100, 120],
              [200, 120],
            ].map(([cx, cy], idx) => (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r="6"
                fill="#FFFFFF"
                stroke="#0284C7"
                strokeWidth="2.5"
              />
            ))}
          </svg>
        )}

        {overlay === 'columns' && (
          <div className="absolute inset-0 grid grid-cols-4 gap-4 p-4 pointer-events-none">
            {[1, 2, 3, 4].map((col) => (
              <div
                key={col}
                className="h-full bg-[#0284C7]/15 border border-[#0284C7]/45 rounded-md flex items-start justify-center pt-2"
              >
                <span className="font-mono text-[11px] font-semibold text-[#0C4A6E] bg-white/90 px-2 py-0.5 rounded">
                  Col {col}
                </span>
              </div>
            ))}
          </div>
        )}

        {overlay === 'golden' && (
          <svg viewBox="0 0 323 200" className="absolute inset-0 w-full h-full pointer-events-none">
            <rect x="0" y="0" width="323" height="200" fill="none" stroke="#0284C7" strokeWidth="2" />
            <line x1="200" y1="0" x2="200" y2="200" stroke="#0284C7" strokeWidth="1.5" />
            <line x1="200" y1="123" x2="323" y2="123" stroke="#0284C7" strokeWidth="1.5" />
            <line x1="247" y1="123" x2="247" y2="200" stroke="#0284C7" strokeWidth="1.5" />
            <path
              d="M 0 200 A 200 200 0 0 1 200 0 A 123 123 0 0 1 323 123 A 76 76 0 0 1 247 200 A 47 47 0 0 1 200 153"
              fill="none"
              stroke="#0C4A6E"
              strokeWidth="2.5"
            />
          </svg>
        )}
      </div>

      <p className="mt-4 text-sm text-slate-600 leading-relaxed">
        {overlay === 'thirds' &&
          'กฎสามส่วน: จุดวงกลมทั้ง 4 จุดคือจุดตัดนำสายตาที่เหมาะสำหรับวางหัวข้อหลักหรือวัตถุเด่นของโปสเตอร์'}
        {overlay === 'columns' &&
          'กริด 4 คอลัมน์: ช่วยจัดวางการ์ดข้อความและภาพให้มีระยะห่างสม่ำเสมอทั้งบนหน้าจอคอมพิวเตอร์และแท็บเล็ต'}
        {overlay === 'golden' &&
          'สัดส่วนทองคำ (1:1.618): ใช้แบ่งพื้นที่ระหว่างส่วนเนื้อหาหลักด้านซ้าย (61.8%) กับข้อมูลเสริมด้านขวา (38.2%)'}
      </p>
    </div>
  );
}

function InterpretationSandbox() {
  const [step, setStep] = useState<'denotation' | 'flow' | 'connotation'>('denotation');

  const details = {
    denotation: {
      title: '1. สิ่งที่เห็นจริง (Denotation)',
      body: 'พื้นที่ด้านซ้ายเป็นกรอบสีกรมท่าเข้ม มีไอคอนหลอดไฟสีขาวและข้อความพาดหัวขนาดใหญ่ ส่วนด้านขวาเป็นพื้นขาวแสดงตัวเลข "30%" สีฟ้าสด พร้อมกราฟแท่งเปรียบเทียบ 2 แถบ',
    },
    flow: {
      title: '2. เส้นทางสายตา (Visual Flow)',
      body: 'สายตาเคลื่อนแบบ Z-Pattern: เริ่มจากหัวข้อ "ปิดไฟทุกครั้ง" → ข้ามไปยังตัวเลข "30%" ที่ใหญ่ที่สุด → ไล่ลงมากราฟแท่งเปรียบเทียบ → จบที่แถบสรุปด้านขวาล่าง',
    },
    connotation: {
      title: '3. ความหมายและการสื่อสาร (Connotation)',
      body: 'โทนสีฟ้า-ขาวสื่อถึงความรับผิดชอบ ความสะอาด และพลังงานอย่างมีระบบ ช่วยกระตุ้นให้นักศึกษาเข้าใจเป้าหมายการประหยัดไฟ 30% ได้อย่างรวดเร็วและน่าเชื่อถือ',
    },
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <Eye className="w-5 h-5 text-[#0284C7]" />
            <h3 className="font-display text-lg font-semibold text-[#0F172A]">
              ตัวอย่างการวิเคราะห์ภาพกราฟิก 3 ระดับ
            </h3>
          </div>
          <p className="text-sm text-slate-600">
            คลิกสลับแต่ละขั้นตอนเพื่อดูเส้นทางสายตาและแนวทางการบรรยายภาพที่ถูกต้อง
          </p>
        </div>

        <div className="inline-flex p-1 bg-slate-100 rounded-lg gap-1 self-start">
          {[
            { id: 'denotation', label: '1. สิ่งที่เห็น' },
            { id: 'flow', label: '2. เส้นทางสายตา' },
            { id: 'connotation', label: '3. ความหมาย' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStep(tab.id as 'denotation' | 'flow' | 'connotation')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                step === tab.id
                  ? 'bg-white text-[#0C4A6E] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 relative rounded-xl overflow-hidden border border-slate-200">
          <SpecimenArtwork type="poster-energy" className="w-full h-auto block" />
          {step === 'flow' && (
            <svg viewBox="0 0 640 420" className="absolute inset-0 w-full h-full pointer-events-none">
              <defs>
                <marker id="flowArrow" markerWidth="10" markerHeight="10" refX="7" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L8,3 z" fill="#0284C7" />
                </marker>
              </defs>
              <path
                d="M165 130 L470 155 L205 248 L480 365"
                fill="none"
                stroke="#0284C7"
                strokeWidth="4"
                strokeDasharray="10 6"
                markerEnd="url(#flowArrow)"
              />
              {[
                { x: 165, y: 130, n: '1' },
                { x: 470, y: 155, n: '2' },
                { x: 205, y: 248, n: '3' },
                { x: 480, y: 365, n: '4' },
              ].map((pt) => (
                <g key={pt.n}>
                  <circle cx={pt.x} cy={pt.y} r="16" fill="#0284C7" stroke="#FFFFFF" strokeWidth="3" />
                  <text
                    x={pt.x}
                    y={pt.y + 5}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontFamily="IBM Plex Mono, monospace"
                    fontSize="13"
                    fontWeight="600"
                  >
                    {pt.n}
                  </text>
                </g>
              ))}
            </svg>
          )}
        </div>

        <div className="lg:col-span-5 bg-[#F8FBFF] border border-slate-200 rounded-xl p-6">
          <p className="text-xs font-medium text-[#0284C7] mb-2">
            แนวทางการบรรยายระดับที่ {step === 'denotation' ? '1' : step === 'flow' ? '2' : '3'}
          </p>
          <h4 className="font-display text-xl font-semibold text-[#0F172A] mb-3">
            {details[step].title}
          </h4>
          <p className="text-sm text-slate-700 leading-relaxed">
            {details[step].body}
          </p>
        </div>
      </div>
    </div>
  );
}
