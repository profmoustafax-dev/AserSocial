import React from 'react';
import type {WhiteboardVisualId} from '../../types/curriculum';

const FONT = 'Cairo, sans-serif';

interface DiagramProps {
  visualId: Exclude<
    WhiteboardVisualId,
    'G01_NA_MAP' | 'G02_SA_MAP' | 'G03_AU_MAP' | 'R01_WORLD_MAP_QUICK'
  >;
}

function Box({
  x,
  y,
  w,
  h,
  title,
  line2,
  line3,
  stroke = '#38BDF8',
  fill = '#1E293B',
  titleColor = '#F8FAFC',
  line2Color = '#CBD5E1',
  compact = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  line2?: string;
  line3?: string;
  stroke?: string;
  fill?: string;
  titleColor?: string;
  line2Color?: string;
  compact?: boolean;
}) {
  const cx = x + w / 2;
  const titleSize = compact ? 9.6 : 10.4;
  const subSize = compact ? 8.3 : 9;
  const titleY = line3 ? y + 17 : line2 ? y + h / 2 - 4 : y + h / 2 + 4;
  const line2Y = line3 ? y + 32 : y + h / 2 + 12;
  const line3Y = y + 45;

  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={fill} stroke={stroke} strokeWidth={1.3} />
      <text
        x={cx}
        y={titleY}
        textAnchor="middle"
        fill={titleColor}
        fontSize={titleSize}
        fontWeight={700}
        fontFamily={FONT}
      >
        {title}
      </text>
      {line2 && (
        <text
          x={cx}
          y={line2Y}
          textAnchor="middle"
          fill={line2Color}
          fontSize={subSize}
          fontFamily={FONT}
        >
          {line2}
        </text>
      )}
      {line3 && (
        <text
          x={cx}
          y={line3Y}
          textAnchor="middle"
          fill={line2Color}
          fontSize={subSize}
          fontFamily={FONT}
        >
          {line3}
        </text>
      )}
    </g>
  );
}

function TrapFooter({text}: {text: string}) {
  return (
    <g>
      <rect x={12} y={214} width={336} height={26} rx={6} fill="#450A0A" stroke="#EF4444" strokeWidth={1.2} />
      <text x={180} y={231} textAnchor="middle" fill="#FECACA" fontSize={9.4} fontWeight={700} fontFamily={FONT}>
        {text}
      </text>
    </g>
  );
}

export const DiagramWhiteboards: React.FC<DiagramProps> = ({visualId}) => {
  switch (visualId) {
    case 'G04_FORESTS_BANDS':
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="نظم الغابات في العالم الجديد">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            نظم الغابات الأربع — الموقع والقيمة الاقتصادية
          </text>
          <Box x={186} y={36} w={162} h={48} title="١. المدارية المطيرة (الأمازون)" line2="رئة العالم · أكسجين + مطاط" stroke="#10B981" titleColor="#A7F3D0" />
          <Box x={12} y={36} w={162} h={48} title="٢. الصنوبرية (شمال أمريكا)" line2="أخشاب البناء · تنعدم بأستراليا" stroke="#38BDF8" titleColor="#E0F2FE" />
          <Box x={186} y={96} w={162} h={48} title="٣. النفضية (٢٥٪ بأمريكا ش)" line2="شرق أمريكا ش + جنوب شرق أستراليا" stroke="#F59E0B" titleColor="#FDE68A" />
          <Box x={12} y={96} w={162} h={48} title="٤. البحر المتوسط والمانجروف" line2="مانجروف: مصب الأمازون + ش أستراليا" stroke="#38BDF8" titleColor="#E0F2FE" />
          <Box x={12} y={156} w={336} h={46} title="أخطار تهدد الغابات وحلولها" line2="حرائق + زحف عمراني وزراعي ◄ قوانين + إطفاء سريع + تشجير" stroke="#10B981" />
          <TrapFooter text="فخ الامتحان: الأمازون = رئة العالم (أكسجين + امتصاص CO₂) والمطاط" />
        </svg>
      );

    case 'G05_GRASSLANDS_WATER':
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="الحشائش والصحاري والنظم المائية">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            الحشائش والصحاري والتيارات البحرية
          </text>
          <Box x={186} y={36} w={162} h={52} compact title="السافانا (حارة)" line2="هضبة البرازيل + ش أستراليا" line3="يعيش بها النمر الأمريكي" stroke="#F59E0B" titleColor="#FDE68A" />
          <Box x={12} y={36} w={162} h={52} title="الإستبس vs البراري (معتدلة)" line2="كلاهما مراعٍ · البراري أطول وأكثف" stroke="#10B981" titleColor="#A7F3D0" />
          <Box x={186} y={100} w={162} h={50} title="التندرا (شمال أمريكا ش)" line2="ثور المسك — أغلى صوف طبيعي" stroke="#38BDF8" titleColor="#E0F2FE" />
          <Box x={12} y={100} w={162} h={50} title="الصحاري الباردة (جرينلاند)" line2="برودة قارسة تمنع نمو النباتات" stroke="#94A3B8" />
          <Box x={12} y={160} w={336} h={44} title="التيارات البحرية والشعاب المرجانية" line2="التيارات تشكل مناخ السواحل · الشعاب المرجانية في المناطق المدارية" stroke="#38BDF8" />
          <TrapFooter text="فخ: الإستبس والبراري بالسهول الوسطى — الفرق أن البراري أطول وأكثف!" />
        </svg>
      );

    case 'G06_CLIMATE_FLOW':
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="مخطط التغير المناخي والاحتباس الحراري">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            سلسلة التغير المناخي — السبب ◄ الأثر ◄ الحل
          </text>
          <Box x={12} y={34} w={336} h={46} title="١. الأسباب (بشرية + طبيعية)" line2="غازات دفيئة (CO₂ + ميثان) + مدن خرسانية وأسفلت تمتص الحرارة" stroke="#F59E0B" titleColor="#FDE68A" />
          <path d="M180,82 L180,96" stroke="#38BDF8" strokeWidth={2.5} />
          <Box x={186} y={98} w={162} h={48} title="٢أ. الأمن الغذائي" line2="انخفاض المحاصيل + آفات + تراجع حيواني" stroke="#EF4444" titleColor="#FECACA" />
          <Box x={12} y={98} w={162} h={48} title="٢ب. الاجتماعي والبحري" line2="أمراض (ملاريا) + نزوح + هجرة الأسماك" stroke="#EF4444" titleColor="#FECACA" />
          <path d="M180,148 L180,160" stroke="#10B981" strokeWidth={2.5} />
          <Box x={12} y={162} w={336} h={44} title="٣. المواجهة الدولية والفردية" line2="COP27 شرم الشيخ (خفض الميثان) · أجهزة موفرة + ألواح شمسية" stroke="#10B981" titleColor="#A7F3D0" />
          <TrapFooter text="انتبه: النشاط البركاني أقل عامل طبيعي · اختفاء الدفيئة يخفض الحرارة تحت الصفر!" />
        </svg>
      );

    case 'G07_MAYA_INCA':
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="مقارنة حضارتي المايا والإنكا">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            حضارات العالم الجديد — المايا vs الإنكا
          </text>
          {/* Maya Column */}
          <rect x={186} y={36} width={162} height={166} rx={8} fill="#1E293B" stroke="#38BDF8" strokeWidth={1.3} />
          <text x={267} y={56} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            حضارة المايا
          </text>
          <text x={267} y={78} textAnchor="middle" fill="#E2E8F0" fontSize={9.6} fontFamily={FONT}>
            الموقع: أمريكا الوسطى (جنوب ش)
          </text>
          <text x={267} y={102} textAnchor="middle" fill="#FDE68A" fontSize={9.4} fontWeight={700} fontFamily={FONT}>
            الكتابة التصويرية (تشبه الهيروغليفية)
          </text>
          <text x={267} y={126} textAnchor="middle" fill="#A7F3D0" fontSize={9.6} fontFamily={FONT}>
            العلوم: الفلك وتقويم دقيق
          </text>
          <text x={267} y={150} textAnchor="middle" fill="#CBD5E1" fontSize={9.6} fontFamily={FONT}>
            الدين: تعدد الآلهة (المطر والشمس)
          </text>
          <text x={267} y={176} textAnchor="middle" fill="#94A3B8" fontSize={9.2} fontFamily={FONT}>
            كل إله له دور محدد في حياتهم
          </text>

          {/* Inca Column */}
          <rect x={12} y={36} width={162} height={166} rx={8} fill="#1E293B" stroke="#10B981" strokeWidth={1.3} />
          <text x={93} y={56} textAnchor="middle" fill="#10B981" fontSize={12} fontWeight={700} fontFamily={FONT}>
            حضارة الإنكا
          </text>
          <text x={93} y={78} textAnchor="middle" fill="#E2E8F0" fontSize={9.6} fontFamily={FONT}>
            الموقع: غرب أمريكا ج (الأنديز)
          </text>
          <text x={93} y={102} textAnchor="middle" fill="#FDE68A" fontSize={9.4} fontWeight={700} fontFamily={FONT}>
            اللغة: الكيتشوا · حكم مركزي قوي
          </text>
          <text x={93} y={126} textAnchor="middle" fill="#A7F3D0" fontSize={9.6} fontFamily={FONT}>
            تطويع الجبال: مدرجات + قنوات
          </text>
          <text x={93} y={150} textAnchor="middle" fill="#CBD5E1" fontSize={9.6} fontFamily={FONT}>
            جسور معلقة من ألياف النباتات
          </text>
          <text x={93} y={176} textAnchor="middle" fill="#FDE68A" fontSize={9.2} fontFamily={FONT}>
            معدن متوافر بكثرة: الذهب
          </text>

          <TrapFooter text="فخ: الكتابة التصويرية = المايا · الكيتشوا والمدرجات والذهب = الإنكا" />
        </svg>
      );

    case 'G08_DISCOVERIES_FLOW':
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="حركة الكشوف الجغرافية">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            الكشوف الجغرافية (القرن ١٥م) — الرواد والنتائج
          </text>
          <Box x={12} y={34} w={336} h={42} title="السبب + فضل العلماء المسلمين" line2="تجنب طريق الحرير والرسوم · أحمد بن ماجد + البوصلة والأسطرلاب" stroke="#38BDF8" />
          <Box x={242} y={86} w={106} h={54} compact title="كولومبوس" line2="اعتقد بكروية الأرض" line3="فأبحر غرباً نحو آسيا" stroke="#F59E0B" />
          <Box x={127} y={86} w={106} h={54} compact title="فسبوتشي" line2="أثبت أن الأمريكتين" line3="عالم جديد مستقل" stroke="#10B981" />
          <Box x={12} y={86} w={106} h={54} compact title="فرديناند ماجلان" line2="مضيق ماجلان والفلبين" line3="أثبت كروية الأرض عملياً" stroke="#38BDF8" />
          <Box x={12} y={150} w={336} h={54} title="النتائج الاقتصادية والإنسانية" line2="تحول التجارة للأطلنطي + الذهب · تجارة الرقيق دمرت إفريقيا" stroke="#F59E0B" />
          <TrapFooter text="فخ: أول رحلات أستراليا (ق ١٧) = الهولنديون · الساحل الشرقي ١٧٧٠ = جيمس كوك" />
        </svg>
      );

    case 'H01_1801_1811_TIMELINE':
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="خط زمني 1801 إلى 1811">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            صعود محمد علي وانفراده بالحكم (١٨٠١ – ١٨١١م)
          </text>
          {/* Timeline Spine */}
          <line x1={26} y1={116} x2={334} y2={116} stroke="#38BDF8" strokeWidth={2.5} />
          {/* Nodes Right to Left (Arabic Chronological) */}
          <Box x={242} y={36} w={106} h={60} compact title="١٨٠٢–١٨٠٣م" line2="صلح أميان وانسحاب" line3="القوات الإنجليزية" stroke="#38BDF8" />
          <circle cx={295} cy={116} r={6} fill="#38BDF8" />

          <Box x={127} y={36} w={106} h={60} compact title="١٨٠٥–١٨٠٦م" line2="بيت القاضي + إلغاء" line3="فرمان سالونيك" stroke="#10B981" titleColor="#A7F3D0" />
          <circle cx={180} cy={116} r={6} fill="#10B981" />

          <Box x={12} y={36} w={106} h={60} compact title="١٨٠٧م فريزر" line2="دعم الألفي · هزيمة" line3="رشيد والحماد" stroke="#F59E0B" titleColor="#FDE68A" />
          <circle cx={65} cy={116} r={6} fill="#F59E0B" />

          <Box x={186} y={138} w={162} h={60} title="١٨٠٩م الزعامة الشعبية" line2="عزل عمر مكرم ونفيه إلى دمياط" stroke="#F59E0B" />
          <Box x={12} y={138} w={162} h={60} title="١٨١١م مذبحة القلعة" line2="التخلص من المماليك والانفراد بالحكم" stroke="#EF4444" titleColor="#FECACA" />

          <TrapFooter text="فخ: بقاء الإنجليز ١٨٠١ لتأمين طريق الهند · عمر مكرم نُفي لدمياط ١٨٠٩م" />
        </svg>
      );

    case 'H02_MONOPOLY_FLOW':
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="الاحتكار والاقتصاد في عهد محمد علي">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            الاحتكار وبناء الاقتصاد — عهد محمد علي
          </text>
          <Box x={12} y={34} w={336} h={42} title="نظام الاحتكار (إلغاء الالتزام)" line2="الدولة المالك الوحيد للإنتاج والتجارة — تحدد المحاصيل وسعرها" stroke="#38BDF8" />
          <Box x={186} y={88} w={162} h={56} title="الزراعة والري" line2="المحمودية + القناطر الخيرية (ري دائم)" stroke="#10B981" titleColor="#A7F3D0" />
          <Box x={12} y={88} w={162} h={56} title="الصناعة لخدمة الجيش" line2="مصانع غزل ونسيج وأسلحة + خبراء" stroke="#F59E0B" titleColor="#FDE68A" />
          <Box x={12} y={156} w={336} h={46} title="الآثار على الفلاح والتجار" line2="أرهق الفلاح (شعر أنه أجير في أرضه) + هروب بعض التجار" stroke="#EF4444" titleColor="#FECACA" />
          <TrapFooter text="قاعدة: القناطر الخيرية = ضبط المياه والري الدائم بالدلتا · الاحتكار ≠ الالتزام" />
        </svg>
      );

    case 'H03_STATE_BUILDING':
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="بناء الدولة الحديثة في عهد محمد علي">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            أركان الدولة الحديثة — محمد علي
          </text>
          <Box x={186} y={36} w={162} h={74} title="الإدارة والسيطرة" line2="تقسيم مصر إلى ٧ مديريات (سيطرة كاملة)" stroke="#38BDF8" />
          <Box x={12} y={36} w={162} h={74} title="مجلس المشورة" line2="رأيه استشاري فقط · القرار لمحمد علي" stroke="#F59E0B" titleColor="#FDE68A" />
          <Box x={186} y={122} w={162} h={78} title="المطبعة الأميرية ببولاق" line2="طبع الكتب والمنشورات الحكومية" stroke="#10B981" titleColor="#A7F3D0" />
          <Box x={12} y={122} w={162} h={78} title="الإصلاح العسكري" line2="جيش نظامي مصري + مدارس متخصصة" stroke="#38BDF8" />
          <TrapFooter text="فخ: مجلس المشورة لمحمد علي (استشاري) ≠ مجلس شورى القوانين للاحتلال!" />
        </svg>
      );

    case 'H04_WARS_LONDON_1840':
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="حروب محمد علي ومعاهدة لندن 1840">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            حروب محمد علي ومعاهدة لندن ١٨٤٠م
          </text>
          <Box x={186} y={36} w={162} h={58} title="حروب بأمر السلطان" line2="الجزيرة (الوهابية) + بلاد المورة" stroke="#10B981" titleColor="#A7F3D0" />
          <Box x={12} y={36} w={162} h={58} title="حروب الشام ١٨٣١م" line2="خلاف مع عبد الله باشا والي عكا" stroke="#F59E0B" titleColor="#FDE68A" />
          <Box x={12} y={104} w={336} h={46} title="معاهدة لندن ١٨٤٠م (تدخل أوروبا)" line2="مصر وراثياً + عكا مدى حياته · رفض أولاً بتشجيع فرنسا" stroke="#38BDF8" />
          <Box x={12} y={160} w={336} h={44} title="النتائج على المشروع الاستقلالي" line2="تقليص الجيش + إغلاق المدارس والمصانع + تدهور الصناعة" stroke="#EF4444" titleColor="#FECACA" />
          <TrapFooter text="فخ: سبب الشام الظاهري = والي عكا · الشبه بين الوهابية والمورة = بأمر السلطان" />
        </svg>
      );

    case 'H05_ABBAS_SAID':
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="عباس الأول ومحمد سعيد باشا">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            عباس حلمي الأول ومحمد سعيد باشا
          </text>
          <Box x={186} y={36} w={162} h={64} title="إيجابيات سعيد باشا" line2="اللائحة السعيدية + جيش عام واحد" stroke="#10B981" titleColor="#A7F3D0" />
          <Box x={12} y={36} w={162} h={64} title="التجارة في عهد سعيد" line2="شركة للنيل + بواخر الأحمر والمتوسط" stroke="#38BDF8" />
          <Box x={186} y={112} w={162} h={86} title="كوارث عهد سعيد" line2="إلغاء ديوان المدارس + قرض ١٨٦٢" stroke="#EF4444" titleColor="#FECACA" />
          <Box x={12} y={112} w={162} h={86} title="امتياز السويس الثاني ١٨٥٦م" line2="منحه لديليسبس ◄ أعباء فادحة" stroke="#F59E0B" titleColor="#FDE68A" />
          <TrapFooter text="الشبه بين عباس ١ وسعيد: جمود وتدهور التعليم في عهدهما!" />
        </svg>
      );

    case 'H06_ISMAIL_DEBT_FLOW':
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="الخديوي إسماعيل والأزمة المالية">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            الخديوي إسماعيل — النهضة ثم الديون والعزل ١٨٧٩م
          </text>
          <Box x={12} y={34} w={336} h={42} compact title="النهضة: زراعة + صناعة + تجارة + عمران" line2="الإبراهيمية والإسماعيلية · مصانع السكر · ميناءا الإسكندرية والسويس · الأوبرا" stroke="#10B981" titleColor="#A7F3D0" />
          <Box x={242} y={86} w={106} h={54} compact title="بعثة كييف ١٨٧٥م" line2="إصلاح مالي" line3="صور التدخل الأجنبي" stroke="#F59E0B" />
          <Box x={127} y={86} w={106} h={54} compact title="صندوق الدين" line2="مندوبون دائنون" line3="موافقة قبل القرض" stroke="#F59E0B" />
          <Box x={12} y={86} w={106} h={54} compact title="التحقيق ١٨٧٨م" line2="تنازل إسماعيل عن" line3="السلطة المطلقة" stroke="#EF4444" titleColor="#FECACA" />
          <Box x={12} y={148} w={336} h={54} title="اللائحة الوطنية (أبريل ١٨٧٩م) ◄ عزل إسماعيل" line2="وزارة شريف باشا (بلا أجانب) ◄ غضب إنجلترا وفرنسا ◄ تولية توفيق" stroke="#38BDF8" />
          <TrapFooter text="فخ: بيع أسهم السويس بسبب الديون · مدفوعات لقب خديوي زادت الأزمة" />
        </svg>
      );

    case 'H07_ORABI_OCCUPATION':
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="الثورة العرابية والاحتلال البريطاني 1882">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            الثورة العرابية والاحتلال البريطاني (١٨٨١ – ١٨٨٢م)
          </text>
          <Box x={242} y={36} w={106} h={54} compact title="قصر النيل ٢/١٨٨١" line2="عزل عثمان رفقي" line3="تعيين البارودي" stroke="#10B981" />
          <Box x={127} y={36} w={106} h={54} compact title="عابدين ٩/١٨٨١" line2="عزل رياض باشا" line3="وزارة شريف باشا" stroke="#10B981" />
          <Box x={12} y={36} w={106} h={54} compact title="البارودي ٢/١٨٨٢" line2="حق المجلس في" line3="مناقشة الميزانية" stroke="#38BDF8" />
          <Box x={186} y={98} w={162} h={48} title="المذكرة الثانية ٥/١٨٨٢" line2="استقالة البارودي وإبعاد عرابي" stroke="#F59E0B" />
          <Box x={12} y={98} w={162} h={48} title="التل الكبير ٩/١٨٨٢" line2="خيانة ديليسبس ◄ النفي لسيلان" stroke="#EF4444" titleColor="#FECACA" />
          <Box x={12} y={156} w={336} h={46} title="سياسة الاحتلال البريطاني في مصر" line2="تقليص الجيش + شورى القوانين + القطن + إلغاء مجانية التعليم" stroke="#38BDF8" />
          <TrapFooter text="فخ: قصر النيل = عزل عثمان رفقي · عابدين = عزل رياض وتعيين شريف" />
        </svg>
      );

    case 'H08_KAMEL_FARID':
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="مصطفى كامل ومحمد فريد">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            الحركة الوطنية — مصطفى كامل ومحمد فريد
          </text>
          {/* Mustafa Kamel */}
          <rect x={186} y={36} width={162} height={164} rx={8} fill="#1E293B" stroke="#38BDF8" strokeWidth={1.3} />
          <text x={267} y={56} textAnchor="middle" fill="#38BDF8" fontSize={11.5} fontWeight={700} fontFamily={FONT}>
            مصطفى كامل
          </text>
          <text x={267} y={78} textAnchor="middle" fill="#E2E8F0" fontSize={10} fontFamily={FONT}>
            جريدة اللواء (١٩٠٠م)
          </text>
          <text x={267} y={102} textAnchor="middle" fill="#FDE68A" fontSize={10} fontFamily={FONT}>
            الاتفاق الودي (١٩٠٤م): تخلي فرنسا
          </text>
          <text x={267} y={126} textAnchor="middle" fill="#FECACA" fontSize={10} fontFamily={FONT}>
            حادثة دنشواي (١٩٠٦م): فضح الاحتلال
          </text>
          <text x={267} y={150} textAnchor="middle" fill="#A7F3D0" fontSize={10} fontFamily={FONT}>
            الحزب الوطني (١٩٠٧م)
          </text>
          <text x={267} y={174} textAnchor="middle" fill="#A7F3D0" fontSize={10} fontWeight={700} fontFamily={FONT}>
            دعا للجامعة المصرية (١٩٠٨م)
          </text>

          {/* Mohamed Farid */}
          <rect x={12} y={36} width={162} height={164} rx={8} fill="#1E293B" stroke="#10B981" strokeWidth={1.3} />
          <text x={93} y={56} textAnchor="middle" fill="#10B981" fontSize={11.5} fontWeight={700} fontFamily={FONT}>
            محمد فريد (١٩٠٨م)
          </text>
          <text x={93} y={78} textAnchor="middle" fill="#E2E8F0" fontSize={10} fontFamily={FONT}>
            مدارس ليلية للعمال والفقراء مجاناً
          </text>
          <text x={93} y={102} textAnchor="middle" fill="#A7F3D0" fontSize={10} fontFamily={FONT}>
            تأسيس النقابات العمالية
          </text>
          <text x={93} y={128} textAnchor="middle" fill="#FDE68A" fontSize={10} fontWeight={700} fontFamily={FONT}>
            أجبر الحكومة على رفض مد
          </text>
          <text x={93} y={144} textAnchor="middle" fill="#FDE68A" fontSize={10} fontWeight={700} fontFamily={FONT}>
            امتياز قناة السويس ٤٠ عاماً
          </text>
          <text x={93} y={174} textAnchor="middle" fill="#CBD5E1" fontSize={10} fontFamily={FONT}>
            توفي في ألمانيا عام ١٩١٩م
          </text>

          <TrapFooter text="الشبه بينهما: كلاهما اهتم بالتعليم (الجامعة ١٩٠٨ vs المدارس الليلية)" />
        </svg>
      );

    case 'R02_ECOSYSTEMS_MATRIX':
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="مصفوفة النظم البيئية">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            أداة الإنقاذ R02 — فك تشابك الغابات والحشائش
          </text>
          <Box x={186} y={36} w={162} h={50} title="الأمازون (مدارية مطيرة)" line2="رئة العالم · مطاط · أكسجين" stroke="#10B981" />
          <Box x={12} y={36} w={162} h={50} title="الصنوبرية (باردة)" line2="أخشاب بناء · تنعدم بأستراليا" stroke="#38BDF8" />
          <Box x={186} y={96} w={162} h={50} title="السافانا (حارة)" line2="هضبة البرازيل + ش أستراليا" stroke="#F59E0B" />
          <Box x={12} y={96} w={162} h={50} title="التندرا (قطبية)" line2="ش أمريكا ش · ثور المسك (أغلى صوف)" stroke="#38BDF8" />
          <Box x={12} y={156} w={336} h={46} title="البراري vs الإستبس (معتدلة بالسهول الوسطى)" line2="الشبه: مراعٍ طبيعية · الاختلاف: البراري أطول وأكثف وأشجارها أكثر" stroke="#10B981" />
          <TrapFooter text="المانجروف = مصب الأمازون + ش أستراليا · الصحاري الباردة = جرينلاند" />
        </svg>
      );

    case 'R03_MASTER_TIMELINE':
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="الخط الزمني الشامل للقرن 19">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            أداة الإنقاذ R03 — الخيط الزمني الذهبي (١٨٠١ – ١٩٠٨م)
          </text>
          <Box x={242} y={36} w={106} h={54} compact title="١٨٠٥–١٨١١" line2="تولية محمد علي" line3="◄ مذبحة القلعة" stroke="#38BDF8" />
          <Box x={127} y={36} w={106} h={54} compact title="١٨٣١–١٨٤٠" line2="حروب الشام" line3="◄ معاهدة لندن" stroke="#38BDF8" />
          <Box x={12} y={36} w={106} h={54} compact title="١٨٥٦–١٨٦٢" line2="سعيد: السويس" line3="+ أول قرض" stroke="#F59E0B" />
          <Box x={242} y={100} w={106} h={54} compact title="١٨٧٥–١٨٧٩" line2="كيف ◄ اللائحة" line3="وعزل إسماعيل" stroke="#F59E0B" />
          <Box x={127} y={100} w={106} h={54} compact title="١٨٨١–١٨٨٢" line2="قصر النيل وعابدين" line3="◄ التل الكبير" stroke="#EF4444" />
          <Box x={12} y={100} w={106} h={54} compact title="١٨٩٩–١٩٠٨" line2="السودان والودي" line3="دنشواي والجامعة" stroke="#10B981" />
          <Box x={12} y={162} w={336} h={40} title="السر الذهبي لسؤال الترتيب" line2="اربط كل حاكم بعهده: محمد علي ← سعيد ← إسماعيل ← توفيق ← عباس حلمي ٢" stroke="#38BDF8" />
          <TrapFooter text="١٨٨١: قصر النيل (فبراير) قبل عابدين (سبتمبر) · ١٨٨٢: البارودي قبل التل الكبير" />
        </svg>
      );

    case 'R04_TREATIES_TRAPS':
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="فك تشابك المعاهدات واللوائح">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            أداة الإنقاذ R04 — جدول المعاهدات واللوائح المضمون
          </text>
          <Box x={186} y={36} w={162} h={48} title="اللائحة السعيدية (سعيد)" line2="حق الفلاح في توريث الأرض والتصرف" stroke="#10B981" />
          <Box x={12} y={36} w={162} h={48} title="اللائحة الوطنية ١٨٧٩م" line2="وزارة وطنية + مجلس نيابي ◄ عزل إسماعيل" stroke="#F59E0B" />
          <Box x={186} y={96} w={162} h={48} title="صلح أميان ١٨٠٢م" line2="انسحاب الإنجليز ١٨٠٣م وعودة العثمانيين" stroke="#38BDF8" />
          <Box x={12} y={96} w={162} h={48} title="معاهدة لندن ١٨٤٠م" line2="إنهاء مشروع محمد علي + مصر وراثياً وعكا" stroke="#EF4444" />
          <Box x={186} y={156} w={162} h={46} title="الحكم الثنائي ١٨٩٩م" line2="إدارة مشتركة للسودان (نفوذ بريطاني)" stroke="#38BDF8" />
          <Box x={12} y={156} w={162} h={46} title="الاتفاق الودي ١٩٠٤م" line2="تخلي فرنسا عن مصر مقابل المغرب" stroke="#F59E0B" />
          <TrapFooter text="المذكرة الثانية (مايو ١٨٨٢) طالبت بـ: استقالة البارودي وإبعاد عرابي!" />
        </svg>
      );

    case 'R05_ESSAY_FORMULA':
    default:
      return (
        <svg viewBox="0 0 360 250" className="w-full h-auto block select-none" role="img" aria-label="قالب صياغة الأسئلة المقالية">
          <rect width={360} height={250} fill="#0B1220" rx={10} />
          <text x={180} y={22} textAnchor="middle" fill="#38BDF8" fontSize={12} fontWeight={700} fontFamily={FONT}>
            أداة الإنقاذ R05 — كيف تقفّل ٧٠٪ من الورقة (المقالي)
          </text>
          <Box x={186} y={36} w={162} h={48} title="بم تفسر؟ (السبب)" line2="ابدأ بـ «بسبب...» أو «لأن...» + مفتاحين" stroke="#38BDF8" />
          <Box x={12} y={36} w={162} h={48} title="ما النتائج؟ (الأثر)" line2="ابدأ بـ «أدى إلى...» أو «ترتب على ذلك...»" stroke="#10B981" />
          <Box x={186} y={96} w={162} h={48} title="ماذا يحدث إذا؟ (اعكس)" line2="انفِ النتيجة الأصلية: «لما... / لن...»" stroke="#F59E0B" />
          <Box x={12} y={96} w={162} h={48} title="دلل تاريخياً (٢ دليل)" line2="اذكر فعلين ملموسين من نص كتاب الوزارة" stroke="#10B981" />
          <Box x={12} y={156} w={336} h={46} title="الدرس المستفاد / عبّر عن رأيك" line2="موقف واضح («أؤيد / أرفض») + سبب تاريخي من الحدث" stroke="#38BDF8" />
          <TrapFooter text="قاعدة ذهبية: لا تترك أي مقالي فارغاً — فكرتان قصيرتان = الدرجة كاملة!" />
        </svg>
      );
  }
};
