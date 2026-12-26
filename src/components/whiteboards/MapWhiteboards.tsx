import React from 'react';

export type MapVisualId =
  | 'G01_NA_MAP'
  | 'G02_SA_MAP'
  | 'G03_AU_MAP'
  | 'R01_WORLD_MAP_QUICK'
  | 'MIRROR_11_WORLD'
  | 'MIRROR_12_AMERICAS'
  | 'MIRROR_13_AMERICAS';

export interface MapWhiteboardProps {
  visualId: MapVisualId;
  activePin?: number | null;
  pinStatuses?: Record<number, 'answered' | 'correct' | 'wrong'>;
  onPinClick?: (pinNumber: number) => void;
  hideLabelsForExam?: boolean;
}

const FONT = 'Cairo, sans-serif';

interface PinDotProps {
  x: number;
  y: number;
  num: number;
  active?: boolean;
  status?: 'answered' | 'correct' | 'wrong';
  onClick?: (n: number) => void;
}

function PinDot({x, y, num, active, status, onClick}: PinDotProps) {
  const fill =
    status === 'correct'
      ? '#10B981'
      : status === 'wrong'
        ? '#F59E0B'
        : active
          ? '#38BDF8'
          : status === 'answered'
            ? '#0284C7'
            : '#EF4444';
  const stroke = active ? '#FFFFFF' : '#0F172A';

  return (
    <g
      onClick={() => onClick?.(num)}
      style={{cursor: onClick ? 'pointer' : 'default'}}
      role={onClick ? 'button' : undefined}
      aria-label={`رقم ${num}`}
    >
      {active && <circle cx={x} cy={y} r={15} fill="none" stroke="#38BDF8" strokeWidth={2} opacity={0.8} />}
      <circle cx={x} cy={y} r={11} fill={fill} stroke={stroke} strokeWidth={2} />
      <text
        x={x}
        y={y + 4}
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize={11}
        fontWeight={700}
        fontFamily="IBM Plex Mono, monospace"
      >
        {num}
      </text>
    </g>
  );
}

function CompassRose({x = 28, y = 32}: {x?: number; y?: number}) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <circle cx={0} cy={0} r={14} fill="#0F172A" stroke="#334155" strokeWidth={1} />
      <path d="M0,-9 L3,2 L0,0 L-3,2 Z" fill="#38BDF8" />
      <text x={0} y={-11} textAnchor="middle" fill="#94A3B8" fontSize={8} fontWeight={700} fontFamily={FONT}>
        ش
      </text>
    </g>
  );
}

export const MapWhiteboards: React.FC<MapWhiteboardProps> = ({
  visualId,
  activePin,
  pinStatuses,
  onPinClick,
  hideLabelsForExam = false,
}) => {
  if (visualId === 'G01_NA_MAP') {
    return (
      <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="خريطة قارة أمريكا الشمالية">
        <rect x={0} y={0} width={360} height={250} fill="#0B1220" rx={10} />
        {/* Ocean Grid */}
        <line x1={0} y1={75} x2={360} y2={75} stroke="#1E293B" strokeDasharray="4 4" />
        <line x1={0} y1={175} x2={360} y2={175} stroke="#1E293B" strokeDasharray="4 4" />
        <CompassRose x={332} y={32} />

        {/* North America Silhouette */}
        <path
          d="M72,34 L128,22 L195,28 L238,44 L256,64 L234,82 L248,96 L232,126 L210,152 L194,170 L176,184 L164,205 L146,214 L132,196 L112,172 L96,136 L78,94 L62,56 Z"
          fill="#1E293B"
          stroke="#475569"
          strokeWidth={1.6}
        />
        {/* Tundra northern band */}
        <path d="M84,34 L195,28 L235,44 L218,56 L104,54 Z" fill="#38BDF8" fillOpacity={0.18} />
        {/* Rocky Mountains (West) */}
        <path d="M98,64 L112,110 L122,152" fill="none" stroke="#F59E0B" strokeWidth={4} strokeLinecap="round" />
        {/* Appalachian Mountains (East) */}
        <path d="M214,104 L198,140" fill="none" stroke="#10B981" strokeWidth={3.5} strokeLinecap="round" />
        {/* Mississippi River */}
        <path d="M162,92 C164,122 158,144 166,170" fill="none" stroke="#38BDF8" strokeWidth={2.6} />
        {/* Lake Superior */}
        <ellipse cx={178} cy={90} rx={11} ry={5} fill="#38BDF8" stroke="#E0F2FE" strokeWidth={1} />
        {/* Labrador Plateau */}
        <ellipse cx={226} cy={70} rx={14} ry={9} fill="#F59E0B" fillOpacity={0.28} stroke="#F59E0B" strokeWidth={1} />

        {!hideLabelsForExam && (
          <>
            {/* Oceans Labels */}
            <text x={42} y={136} textAnchor="middle" fill="#7DD3FC" fontSize={10.5} fontFamily={FONT} fontWeight={600}>
              المحيط الهادي
            </text>
            <text x={305} y={136} textAnchor="middle" fill="#7DD3FC" fontSize={10.5} fontFamily={FONT} fontWeight={600}>
              المحيط الأطلنطي
            </text>

            <rect x={12} y={12} width={118} height={24} rx={6} fill="#1E293B" stroke="#38BDF8" strokeWidth={1} />
            <text x={71} y={28} textAnchor="middle" fill="#E0F2FE" fontSize={10} fontFamily={FONT} fontWeight={700}>
              شمال: التندرا والصنوبرية
            </text>

            <rect x={8} y={168} width={114} height={36} rx={6} fill="#1E293B" stroke="#F59E0B" strokeWidth={1} />
            <text x={65} y={183} textAnchor="middle" fill="#FDE68A" fontSize={10} fontFamily={FONT} fontWeight={700}>
              غرب: جبال روكي
            </text>
            <text x={65} y={197} textAnchor="middle" fill="#CBD5E1" fontSize={9} fontFamily={FONT}>
              ساحل غربي ضيق
            </text>

            <rect x={236} y={166} width={116} height={36} rx={6} fill="#1E293B" stroke="#10B981" strokeWidth={1} />
            <text x={294} y={181} textAnchor="middle" fill="#A7F3D0" fontSize={10} fontFamily={FONT} fontWeight={700}>
              شرق: الأبلاش ولبرادور
            </text>
            <text x={294} y={195} textAnchor="middle" fill="#CBD5E1" fontSize={9} fontFamily={FONT}>
              ساحل متسع وموانئ
            </text>

            <rect x={16} y={216} width={328} height={24} rx={6} fill="#450A0A" stroke="#EF4444" strokeWidth={1} />
            <text x={180} y={232} textAnchor="middle" fill="#FECACA" fontSize={10} fontFamily={FONT} fontWeight={700}>
              انتبه: سوبيريور ١٠٪ مياه عذبة · لبرادور = طاقة كهرومائية
            </text>
          </>
        )}

        {/* Interactive Pins (1: Rocky, 2: Mississippi, 3: Appalachian) */}
        <PinDot x={110} y={108} num={1} active={activePin === 1} status={pinStatuses?.[1]} onClick={onPinClick} />
        <PinDot x={162} y={136} num={2} active={activePin === 2} status={pinStatuses?.[2]} onClick={onPinClick} />
        <PinDot x={207} y={120} num={3} active={activePin === 3} status={pinStatuses?.[3]} onClick={onPinClick} />
      </svg>
    );
  }

  if (visualId === 'G02_SA_MAP') {
    return (
      <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="خريطة قارة أمريكا الجنوبية">
        <rect x={0} y={0} width={360} height={250} fill="#0B1220" rx={10} />
        {/* Equator */}
        <line x1={0} y1={72} x2={360} y2={72} stroke="#F59E0B" strokeDasharray="5 4" strokeOpacity={0.5} />
        <CompassRose x={332} y={28} />

        {/* Panama Canal Marker */}
        <circle cx={142} cy={30} r={5} fill="#38BDF8" />
        <line x1={124} y1={30} x2={156} y2={30} stroke="#38BDF8" strokeWidth={2} />

        {/* South America Silhouette */}
        <path
          d="M144,36 L186,38 L224,62 L248,88 L244,116 L220,148 L194,182 L176,216 L160,214 L152,174 L144,126 L134,84 Z"
          fill="#1E293B"
          stroke="#475569"
          strokeWidth={1.6}
        />
        {/* Andes Mountains along West Coast */}
        <path d="M142,50 L146,110 L154,166 L162,208" fill="none" stroke="#F59E0B" strokeWidth={4.5} strokeLinecap="round" />
        {/* Amazon River & Basin */}
        <path d="M150,76 C178,74 202,76 226,74" fill="none" stroke="#38BDF8" strokeWidth={3} />
        <ellipse cx={188} cy={76} rx={26} ry={12} fill="#10B981" fillOpacity={0.22} />
        {/* Brazil Plateau */}
        <ellipse cx={216} cy={112} rx={22} ry={16} fill="#F59E0B" fillOpacity={0.22} stroke="#F59E0B" strokeWidth={1.2} />
        {/* Lake Titicaca */}
        <circle cx={154} cy={126} r={4.5} fill="#38BDF8" stroke="#FFFFFF" strokeWidth={1} />
        {/* Falkland Islands */}
        <circle cx={206} cy={204} r={4} fill="#94A3B8" />

        {!hideLabelsForExam && (
          <>
            <text x={324} y={66} textAnchor="middle" fill="#FCD34D" fontSize={9} fontFamily={FONT}>
              الاستواء
            </text>
            <text x={56} y={118} textAnchor="middle" fill="#7DD3FC" fontSize={10.5} fontFamily={FONT} fontWeight={600}>
              المحيط الهادي
            </text>
            <text x={304} y={138} textAnchor="middle" fill="#7DD3FC" fontSize={10.5} fontFamily={FONT} fontWeight={600}>
              المحيط الأطلنطي
            </text>

            <rect x={8} y={16} width={116} height={30} rx={6} fill="#1E293B" stroke="#38BDF8" strokeWidth={1} />
            <text x={66} y={29} textAnchor="middle" fill="#E0F2FE" fontSize={10} fontFamily={FONT} fontWeight={700}>
              قناة بنما (ربط المحيطين)
            </text>
            <text x={66} y={42} textAnchor="middle" fill="#94A3B8" fontSize={8.5} fontFamily={FONT}>
              اختصرت آلاف الكيلومترات
            </text>

            <rect x={8} y={142} width={118} height={42} rx={6} fill="#1E293B" stroke="#F59E0B" strokeWidth={1} />
            <text x={67} y={158} textAnchor="middle" fill="#FDE68A" fontSize={10} fontFamily={FONT} fontWeight={700}>
              الأنديز (نحاس + قصدير)
            </text>
            <text x={67} y={174} textAnchor="middle" fill="#CBD5E1" fontSize={9} fontFamily={FONT}>
              تيتيكاكا أعلى بحيرة ملاحة
            </text>

            <rect x={242} y={162} width={110} height={38} rx={6} fill="#1E293B" stroke="#10B981" strokeWidth={1} />
            <text x={297} y={177} textAnchor="middle" fill="#A7F3D0" fontSize={10} fontFamily={FONT} fontWeight={700}>
              هضبة البرازيل
            </text>
            <text x={297} y={192} textAnchor="middle" fill="#CBD5E1" fontSize={9} fontFamily={FONT}>
              معادن + سافانا + فوكلاند
            </text>

            <rect x={16} y={220} width={328} height={22} rx={6} fill="#450A0A" stroke="#EF4444" strokeWidth={1} />
            <text x={180} y={235} textAnchor="middle" fill="#FECACA" fontSize={10} fontFamily={FONT} fontWeight={700}>
              فخ: الأنديز غرب أمريكا الجنوبية ≠ روكي غرب أمريكا الشمالية
            </text>
          </>
        )}

        {/* Interactive Pins (1: Andes, 2: Amazon, 3: Brazil Plateau) */}
        <PinDot x={146} y={108} num={1} active={activePin === 1} status={pinStatuses?.[1]} onClick={onPinClick} />
        <PinDot x={194} y={76} num={2} active={activePin === 2} status={pinStatuses?.[2]} onClick={onPinClick} />
        <PinDot x={218} y={114} num={3} active={activePin === 3} status={pinStatuses?.[3]} onClick={onPinClick} />
      </svg>
    );
  }

  if (visualId === 'G03_AU_MAP') {
    return (
      <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="خريطة قارة أستراليا">
        <rect x={0} y={0} width={360} height={250} fill="#0B1220" rx={10} />
        <CompassRose x={332} y={28} />

        {/* Arafura Sea water highlight (purely visual, no text) */}
        <ellipse cx={188} cy={38} rx={42} ry={12} fill="#0EA5E9" fillOpacity={0.14} stroke="#38BDF8" strokeOpacity={0.3} strokeDasharray="3 3" />

        {/* Australia Silhouette */}
        <path
          d="M114,72 L156,60 L176,54 L194,68 L216,54 L244,84 L258,124 L244,162 L212,174 L178,162 L144,162 L106,154 L94,116 Z"
          fill="#1E293B"
          stroke="#475569"
          strokeWidth={1.6}
        />
        {/* Tasmania */}
        <path d="M218,186 L234,186 L228,200 L220,198 Z" fill="#1E293B" stroke="#38BDF8" strokeWidth={1.4} />

        {/* Northern Savanna */}
        <path d="M126,72 L224,68 L234,86 L120,86 Z" fill="#10B981" fillOpacity={0.22} />
        {/* Great Dividing Range (East) */}
        <path d="M238,84 L248,126 L236,162" fill="none" stroke="#F59E0B" strokeWidth={4.2} strokeLinecap="round" />
        {/* Darling & Murray Rivers (SE Australia) */}
        <path d="M232,124 C216,138 206,148 198,162" fill="none" stroke="#38BDF8" strokeWidth={2.8} strokeLinecap="round" />
        {/* Great Barrier Reef */}
        <path d="M254,74 L268,112" fill="none" stroke="#38BDF8" strokeWidth={2.5} strokeDasharray="3 3" />

        {!hideLabelsForExam && (
          <>
            {/* Arafura Sea Label (hidden in exam mode to prevent Pin 2 answer leak) */}
            <text x={188} y={17} textAnchor="middle" fill="#7DD3FC" fontSize={10} fontFamily={FONT} fontWeight={700}>
              بحر أرافورا (شمال)
            </text>

            <text x={44} y={128} textAnchor="middle" fill="#7DD3FC" fontSize={10} fontFamily={FONT} fontWeight={600}>
              المحيط الهندي
            </text>
            <text x={312} y={128} textAnchor="middle" fill="#7DD3FC" fontSize={10} fontFamily={FONT} fontWeight={600}>
              المحيط الهادي
            </text>

            <rect x={10} y={168} width={126} height={36} rx={6} fill="#1E293B" stroke="#38BDF8" strokeWidth={1} />
            <text x={73} y={183} textAnchor="middle" fill="#E0F2FE" fontSize={10} fontFamily={FONT} fontWeight={700}>
              دارلنج: موسمي متذبذب
            </text>
            <text x={73} y={197} textAnchor="middle" fill="#CBD5E1" fontSize={9} fontFamily={FONT}>
              سهول فيضية محدودة
            </text>

            <rect x={246} y={168} width={106} height={36} rx={6} fill="#1E293B" stroke="#F59E0B" strokeWidth={1} />
            <text x={299} y={183} textAnchor="middle" fill="#FDE68A" fontSize={10} fontFamily={FONT} fontWeight={700}>
              الحاجز الكبير (شرق)
            </text>
            <text x={299} y={197} textAnchor="middle" fill="#CBD5E1" fontSize={9} fontFamily={FONT}>
              جزيرة تسمانيا (جنوب)
            </text>

            <rect x={16} y={218} width={328} height={22} rx={6} fill="#450A0A" stroke="#EF4444" strokeWidth={1} />
            <text x={180} y={233} textAnchor="middle" fill="#FECACA" fontSize={10} fontFamily={FONT} fontWeight={700}>
              احتياطي ضخم: اليورانيوم والحديد · غابات صنوبرية تكاد تنعدم
            </text>
          </>
        )}

        {/* Interactive Pins (1: Great Dividing Range East, 2: Arafura Sea North, 3: Darling River SE) */}
        <PinDot x={247} y={122} num={1} active={activePin === 1} status={pinStatuses?.[1]} onClick={onPinClick} />
        <PinDot x={188} y={37} num={2} active={activePin === 2} status={pinStatuses?.[2]} onClick={onPinClick} />
        <PinDot x={213} y={143} num={3} active={activePin === 3} status={pinStatuses?.[3]} onClick={onPinClick} />
      </svg>
    );
  }

  if (visualId === 'R01_WORLD_MAP_QUICK') {
    return (
      <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="خريطة مقارنة قارات العالم الجديد">
        <rect x={0} y={0} width={360} height={250} fill="#0B1220" rx={10} />
        <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontFamily={FONT} fontWeight={700}>
          أداة الإنقاذ R01 — خريطة العالم الجديد في ٣٠ ثانية
        </text>
        {/* 3 cards side by side */}
        <rect x={12} y={36} width={106} height={154} rx={8} fill="#1E293B" stroke="#38BDF8" strokeWidth={1.2} />
        <text x={65} y={56} textAnchor="middle" fill="#38BDF8" fontSize={11} fontFamily={FONT} fontWeight={700}>
          أمريكا الشمالية
        </text>
        <text x={65} y={78} textAnchor="middle" fill="#FDE68A" fontSize={10} fontFamily={FONT}>
          غرب: روكي (ضيق)
        </text>
        <text x={65} y={98} textAnchor="middle" fill="#A7F3D0" fontSize={10} fontFamily={FONT}>
          شرق: الأبلاش
        </text>
        <text x={65} y={118} textAnchor="middle" fill="#CBD5E1" fontSize={10} fontFamily={FONT}>
          هضبة: لبرادور
        </text>
        <text x={65} y={138} textAnchor="middle" fill="#CBD5E1" fontSize={10} fontFamily={FONT}>
          نهر: المسيسيبي
        </text>
        <text x={65} y={158} textAnchor="middle" fill="#7DD3FC" fontSize={10} fontFamily={FONT}>
          بحيرة: سوبيريور
        </text>
        <text x={65} y={178} textAnchor="middle" fill="#94A3B8" fontSize={9.5} fontFamily={FONT}>
          شمال: تندرا/صنوبرية
        </text>

        <rect x={127} y={36} width={106} height={154} rx={8} fill="#1E293B" stroke="#10B981" strokeWidth={1.2} />
        <text x={180} y={56} textAnchor="middle" fill="#10B981" fontSize={11} fontFamily={FONT} fontWeight={700}>
          أمريكا الجنوبية
        </text>
        <text x={180} y={78} textAnchor="middle" fill="#FDE68A" fontSize={10} fontFamily={FONT}>
          غرب: الأنديز (ضيق)
        </text>
        <text x={180} y={98} textAnchor="middle" fill="#A7F3D0" fontSize={10} fontFamily={FONT}>
          شرق: هضبة البرازيل
        </text>
        <text x={180} y={118} textAnchor="middle" fill="#CBD5E1" fontSize={10} fontFamily={FONT}>
          نهر: الأمازون
        </text>
        <text x={180} y={138} textAnchor="middle" fill="#CBD5E1" fontSize={10} fontFamily={FONT}>
          بحيرة: تيتيكاكا
        </text>
        <text x={180} y={158} textAnchor="middle" fill="#7DD3FC" fontSize={10} fontFamily={FONT}>
          جزر: فوكلاند
        </text>
        <text x={180} y={178} textAnchor="middle" fill="#94A3B8" fontSize={9.5} fontFamily={FONT}>
          حضارة: الإنكا (غرب)
        </text>

        <rect x={242} y={36} width={106} height={154} rx={8} fill="#1E293B" stroke="#F59E0B" strokeWidth={1.2} />
        <text x={295} y={56} textAnchor="middle" fill="#F59E0B" fontSize={11} fontFamily={FONT} fontWeight={700}>
          أستراليا
        </text>
        <text x={295} y={78} textAnchor="middle" fill="#FDE68A" fontSize={10} fontFamily={FONT}>
          شرق: الحاجز الكبير
        </text>
        <text x={295} y={98} textAnchor="middle" fill="#A7F3D0" fontSize={10} fontFamily={FONT}>
          شمال: بحر أرافورا
        </text>
        <text x={295} y={118} textAnchor="middle" fill="#CBD5E1" fontSize={10} fontFamily={FONT}>
          نهر: دارلنج (موسمي)
        </text>
        <text x={295} y={138} textAnchor="middle" fill="#CBD5E1" fontSize={10} fontFamily={FONT}>
          جنوب: تسمانيا
        </text>
        <text x={295} y={158} textAnchor="middle" fill="#7DD3FC" fontSize={10} fontFamily={FONT}>
          معادن: يورانيوم/حديد
        </text>
        <text x={295} y={178} textAnchor="middle" fill="#94A3B8" fontSize={9.5} fontFamily={FONT}>
          شمال: سافانا/مانجروف
        </text>

        <rect x={12} y={204} width={336} height={34} rx={7} fill="#450A0A" stroke="#EF4444" strokeWidth={1.2} />
        <text x={180} y={220} textAnchor="middle" fill="#FECACA" fontSize={10} fontFamily={FONT} fontWeight={700}>
          قاعدة المحيطين للأمريكتين: شرقاً الأطلنطي (متسع) · غرباً الهادي (ضيق)
        </text>
        <text x={180} y={233} textAnchor="middle" fill="#FCA5A5" fontSize={9} fontFamily={FONT}>
          أستراليا: شرقاً الهادي · غرباً وجنوباً الهندي
        </text>
      </svg>
    );
  }

  // Sealed Mirror 11 — World Map (Pins 1..6 matching PDF p.34)
  if (visualId === 'MIRROR_11_WORLD') {
    return (
      <svg viewBox="0 0 360 230" className="w-full h-auto block select-none" role="img" aria-label="خريطة العالم الصماء — النموذج الحادي عشر">
        <rect x={0} y={0} width={360} height={230} fill="#0B1220" rx={10} />
        <CompassRose x={28} y={116} />
        {/* North America */}
        <path d="M36,36 L98,26 L124,46 L112,84 L86,102 L68,96 L52,70 Z" fill="#1E293B" stroke="#64748B" strokeWidth={1.2} />
        {/* South America */}
        <path d="M92,110 L120,116 L134,142 L114,186 L100,186 L92,146 Z" fill="#1E293B" stroke="#64748B" strokeWidth={1.2} />
        {/* Europe & Africa */}
        <path d="M162,38 L206,36 L208,64 L172,72 Z" fill="#1E293B" stroke="#64748B" strokeWidth={1.2} />
        <path d="M164,80 L212,82 L222,114 L204,162 L182,162 L166,118 Z" fill="#1E293B" stroke="#64748B" strokeWidth={1.2} />
        {/* Asia */}
        <path d="M210,32 L308,34 L322,68 L294,104 L250,104 L218,74 Z" fill="#1E293B" stroke="#64748B" strokeWidth={1.2} />
        {/* Australia */}
        <path d="M276,136 L316,134 L326,162 L292,170 L274,154 Z" fill="#1E293B" stroke="#64748B" strokeWidth={1.2} />
        {/* Antarctica */}
        <path d="M28,208 L334,208 L320,220 L40,220 Z" fill="#1E293B" stroke="#475569" strokeWidth={1} />

        {/* Brazil Plateau subtle highlight (Pin 6) & SW Australia Mediterranean forest zone (Pin 4) */}
        <ellipse cx={120} cy={140} rx={10} ry={8} fill="#F59E0B" fillOpacity={0.25} />
        <circle cx={280} cy={160} r={4.5} fill="#10B981" fillOpacity={0.55} />
        {/* Arrow for Pin 4 pointing to SW Australia */}
        <line x1={256} y1={174} x2={278} y2={162} stroke="#EF4444" strokeWidth={1.8} />

        {/* Pins verbatim from Model 11 p.34 */}
        <PinDot x={274} y={64} num={1} active={activePin === 1} status={pinStatuses?.[1]} onClick={onPinClick} />
        <PinDot x={242} y={132} num={2} active={activePin === 2} status={pinStatuses?.[2]} onClick={onPinClick} />
        <PinDot x={144} y={102} num={3} active={activePin === 3} status={pinStatuses?.[3]} onClick={onPinClick} />
        <PinDot x={252} y={176} num={4} active={activePin === 4} status={pinStatuses?.[4]} onClick={onPinClick} />
        <PinDot x={94} y={60} num={5} active={activePin === 5} status={pinStatuses?.[5]} onClick={onPinClick} />
        <PinDot x={122} y={138} num={6} active={activePin === 6} status={pinStatuses?.[6]} onClick={onPinClick} />
      </svg>
    );
  }

  // Sealed Mirror 12 — Americas Map (1: Labrador, 2: Coniferous N Canada, 3: Andes)
  if (visualId === 'MIRROR_12_AMERICAS') {
    return (
      <svg viewBox="0 0 360 245" className="w-full h-auto block select-none" role="img" aria-label="خريطة الأمريكتين الصماء — النموذج الثاني عشر">
        <rect x={0} y={0} width={360} height={245} fill="#0B1220" rx={10} />
        <CompassRose x={328} y={28} />
        {/* North America */}
        <path
          d="M74,26 L158,18 L216,32 L236,58 L208,82 L182,102 L156,118 L138,104 L112,86 L84,58 Z"
          fill="#1E293B"
          stroke="#64748B"
          strokeWidth={1.5}
        />
        {/* South America */}
        <path
          d="M168,126 L208,130 L242,154 L232,186 L208,218 L192,232 L180,214 L172,170 Z"
          fill="#1E293B"
          stroke="#64748B"
          strokeWidth={1.5}
        />
        {/* Andes strip */}
        <path d="M174,142 L180,186 L188,224" fill="none" stroke="#F59E0B" strokeWidth={4} strokeLinecap="round" />

        <PinDot x={212} y={60} num={1} active={activePin === 1} status={pinStatuses?.[1]} onClick={onPinClick} />
        <PinDot x={142} y={48} num={2} active={activePin === 2} status={pinStatuses?.[2]} onClick={onPinClick} />
        <PinDot x={178} y={176} num={3} active={activePin === 3} status={pinStatuses?.[3]} onClick={onPinClick} />
      </svg>
    );
  }

  // Sealed Mirror 13 — Americas Map (1: Maya Central America, 2: Brazil Plateau, 3: Lake Superior)
  return (
    <svg viewBox="0 0 360 245" className="w-full h-auto block select-none" role="img" aria-label="خريطة الأمريكتين الصماء — النموذج الثالث عشر">
      <rect x={0} y={0} width={360} height={245} fill="#0B1220" rx={10} />
      <CompassRose x={328} y={28} />
      {/* North America */}
      <path
        d="M74,26 L158,18 L216,32 L236,58 L208,82 L182,102 L156,118 L138,104 L112,86 L84,58 Z"
        fill="#1E293B"
        stroke="#64748B"
        strokeWidth={1.5}
      />
      {/* Great Lakes highlight */}
      <ellipse cx={180} cy={70} rx={10} ry={5} fill="#38BDF8" />
      {/* Maya Central America highlight */}
      <circle cx={154} cy={112} r={8} fill="#F59E0B" fillOpacity={0.45} />
      {/* South America */}
      <path
        d="M168,126 L208,130 L242,154 L232,186 L208,218 L192,232 L180,214 L172,170 Z"
        fill="#1E293B"
        stroke="#64748B"
        strokeWidth={1.5}
      />
      {/* Brazil Plateau highlight */}
      <ellipse cx={220} cy={162} rx={18} ry={14} fill="#10B981" fillOpacity={0.35} />

      {/* Pointer lines matching Model 13 PDF p.42 */}
      <line x1={108} y1={132} x2={150} y2={114} stroke="#38BDF8" strokeWidth={1.6} />
      <line x1={244} y1={62} x2={190} y2={70} stroke="#38BDF8" strokeWidth={1.6} />
      <line x1={264} y1={182} x2={232} y2={166} stroke="#38BDF8" strokeWidth={1.6} />

      <PinDot x={100} y={134} num={1} active={activePin === 1} status={pinStatuses?.[1]} onClick={onPinClick} />
      <PinDot x={270} y={184} num={2} active={activePin === 2} status={pinStatuses?.[2]} onClick={onPinClick} />
      <PinDot x={252} y={62} num={3} active={activePin === 3} status={pinStatuses?.[3]} onClick={onPinClick} />
    </svg>
  );
};
