import type {
  ComparisonElement,
  ChartElement,
  ElementBase,
  ElementKind,
  MapElement,
  Project,
  PyramidElement,
  QuizElement,
  QuoteElement,
  ShapeElement,
  Slide,
  SlideElement,
  StatsElement,
  TableElement,
  TextElement,
  Theme,
  TimelineElement,
} from './types';

export const uid = (prefix = 'id') =>
  `${prefix}-${typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;

export const THEMES: Theme[] = [
  {id:'athar-heritage',name:'هيبة أَثَر',description:'بترولي عميق وذهبي تراثي مستوحى من درس عمر',background:'#06151d',surface:'#0f2730',text:'#f6f1e7',muted:'#a5b9b9',accent:'#e5bf7d',accent2:'#9bc5b7',headingFont:'Noto Naskh Arabic, Noto Sans Arabic, Tahoma, serif',bodyFont:'Noto Sans Arabic, Tahoma, Arial, sans-serif',radius:22},
  {id:'midnight',name:'منتصف الليل',description:'داكن، أنيق، ومناسب للعروض التنفيذية',background:'#0b1020',surface:'#171f36',text:'#f7f8ff',muted:'#a8b2cb',accent:'#8b7cff',accent2:'#3dd9c5',headingFont:'Tahoma, Arial, sans-serif',bodyFont:'Tahoma, Arial, sans-serif',radius:28},
  {id:'paper',name:'ورق دافئ',description:'هادئ ومريح للدروس والمحتوى الطويل',background:'#f7f1e7',surface:'#fffaf3',text:'#2c2925',muted:'#716a61',accent:'#b65334',accent2:'#d7a24e',headingFont:'Georgia, Tahoma, serif',bodyFont:'Tahoma, Arial, sans-serif',radius:18},
  {id:'emerald',name:'زمرد تنفيذي',description:'هوية رصينة بلمسة عربية فاخرة',background:'#082b28',surface:'#10443f',text:'#f1fff9',muted:'#a8d1c8',accent:'#e9c46a',accent2:'#38b89f',headingFont:'Tahoma, Arial, sans-serif',bodyFont:'Tahoma, Arial, sans-serif',radius:24},
  {id:'editorial',name:'تحريري',description:'تباين قوي ومظهر مجلات حديثة',background:'#f5f5f2',surface:'#ffffff',text:'#151515',muted:'#6b6b68',accent:'#ef3d32',accent2:'#185adb',headingFont:'Arial Black, Tahoma, sans-serif',bodyFont:'Arial, Tahoma, sans-serif',radius:8},
  {id:'ocean',name:'محيط',description:'درجات زرقاء هادئة للعلوم والتقنية',background:'#e9f5ff',surface:'#ffffff',text:'#12324c',muted:'#617f95',accent:'#1479c9',accent2:'#18a999',headingFont:'Tahoma, Arial, sans-serif',bodyFont:'Tahoma, Arial, sans-serif',radius:26},
  {id:'plum',name:'برقوق',description:'درجات بنفسجية دافئة للقصص والإبداع',background:'#27172e',surface:'#3d2345',text:'#fff7fd',muted:'#d0b4d2',accent:'#ff8fab',accent2:'#d8b4fe',headingFont:'Georgia, Tahoma, serif',bodyFont:'Tahoma, Arial, sans-serif',radius:32},
  {id:'sand',name:'رمل الصحراء',description:'طابع تراثي حديث ودافئ',background:'#e8d8bd',surface:'#f5ecdd',text:'#382d23',muted:'#796957',accent:'#9c5c32',accent2:'#4f7d6a',headingFont:'Georgia, Tahoma, serif',bodyFont:'Tahoma, Arial, sans-serif',radius:16},
  {id:'mono',name:'أبيض وأسود',description:'Minimal نظيف للمحتوى شديد الوضوح',background:'#ffffff',surface:'#f3f3f3',text:'#111111',muted:'#686868',accent:'#111111',accent2:'#888888',headingFont:'Arial Black, Tahoma, sans-serif',bodyFont:'Arial, Tahoma, sans-serif',radius:4},
  {id:'sunrise',name:'شروق',description:'حيوي وإيجابي للعروض الشبابية',background:'#fff1df',surface:'#ffffff',text:'#3d2749',muted:'#7b647e',accent:'#ff6b5d',accent2:'#7c5cff',headingFont:'Tahoma, Arial, sans-serif',bodyFont:'Tahoma, Arial, sans-serif',radius:30},
  {id:'cyber',name:'سايبر',description:'تقني مستقبلي مع ألوان نيون',background:'#06070b',surface:'#111522',text:'#eaffff',muted:'#8da3b8',accent:'#00e5ff',accent2:'#b8ff5a',headingFont:'Courier New, Tahoma, monospace',bodyFont:'Tahoma, Arial, sans-serif',radius:10},
];

export const getTheme = (project: Pick<Project, 'themeId' | 'customTheme'>): Theme =>
  project.customTheme ?? THEMES.find((theme) => theme.id === project.themeId) ?? THEMES[0];

const base = <K extends ElementKind>(kind: K, name: string, x: number, y: number, width: number, height: number): ElementBase & {kind:K} => ({
  id: uid(kind), kind, name, x, y, width, height, rotation: 0, opacity: 1, locked: false, hidden: false,
});

export const textElement = (theme: Theme, overrides: Partial<TextElement> = {}): TextElement => ({
  ...base('text', 'نص', 180, 160, 900, 180),
  text: 'اكتب فكرتك هنا', color: theme.text, fontSize: 64, fontWeight: 800, fontFamily: theme.headingFont,
  align: 'right', lineHeight: 1.25, letterSpacing: 0, background: 'transparent', padding: 8, borderRadius: 0,
  ...overrides,
});

export const shapeElement = (theme: Theme, shape: ShapeElement['shape'] = 'rectangle', overrides: Partial<ShapeElement> = {}): ShapeElement => ({
  ...base('shape', 'شكل هندسي', 280, 220, 360, 240),
  shape, fill: theme.accent, stroke: 'transparent', strokeWidth: 0, borderRadius: theme.radius,
  ...overrides,
});

export const timelineElement = (theme: Theme, overrides: Partial<TimelineElement> = {}): TimelineElement => ({
  ...base('timeline', 'خط زمني', 120, 180, 1360, 500), title: 'رحلة المشروع', orientation: 'horizontal',
  color: theme.accent, textColor: theme.text,
  items: [
    {id:uid('step'),title:'الفكرة',detail:'نحدد الهدف والرسالة',color:theme.accent},
    {id:uid('step'),title:'التصميم',detail:'نبني التجربة البصرية',color:theme.accent2},
    {id:uid('step'),title:'التنفيذ',detail:'نحوّل الفكرة إلى واقع',color:'#ff9f43'},
    {id:uid('step'),title:'الأثر',detail:'نقيس النتيجة ونحسّنها',color:'#ef5da8'},
  ], ...overrides,
});

export const comparisonElement = (theme: Theme, overrides: Partial<ComparisonElement> = {}): ComparisonElement => ({
  ...base('comparison', 'مقارنة', 120, 130, 1360, 620), title:'مقارنة واضحة', textColor: theme.text,
  columns: [
    {title:'الخيار الأول',subtitle:'مرن وسريع',color:theme.accent,items:['سهولة البدء','تكلفة أقل','تنفيذ أسرع']},
    {title:'الخيار الثاني',subtitle:'قوي وقابل للتوسع',color:theme.accent2,items:['تحكم أكبر','خيارات متقدمة','مرونة مستقبلية']},
  ], ...overrides,
});

export const pyramidElement = (theme: Theme, overrides: Partial<PyramidElement> = {}): PyramidElement => ({
  ...base('pyramid', 'هرم', 320, 90, 960, 720), title:'هرم الأولويات', textColor: theme.text,
  levels: [
    {id:uid('level'),label:'الرؤية',detail:'الغاية العليا',color:theme.accent},
    {id:uid('level'),label:'الاستراتيجية',detail:'كيف نصل؟',color:theme.accent2},
    {id:uid('level'),label:'التنفيذ',detail:'خطوات يومية قابلة للقياس',color:'#ff9f43'},
    {id:uid('level'),label:'الأساس',detail:'الفريق والبيانات والأدوات',color:'#5c6ac4'},
  ], ...overrides,
});

export const statsElement = (theme: Theme, overrides: Partial<StatsElement> = {}): StatsElement => ({
  ...base('stats', 'إحصائيات', 120, 180, 1360, 460), title:'الأثر بالأرقام', textColor:theme.text,
  items:[
    {id:uid('stat'),value:'92%',label:'رضا المشاركين',color:theme.accent},
    {id:uid('stat'),value:'4×',label:'سرعة الإنجاز',color:theme.accent2},
    {id:uid('stat'),value:'18',label:'فكرة مطبقة',color:'#ff9f43'},
  ], ...overrides,
});

export const quoteElement = (theme: Theme, overrides: Partial<QuoteElement> = {}): QuoteElement => ({
  ...base('quote', 'اقتباس', 200, 190, 1200, 480), quote:'الأفكار العظيمة تبدأ بسؤال جيد، وتكبر بتجربة شجاعة.',
  attribution:'رسالة العرض', color:theme.text, accent:theme.accent, fontSize:58, ...overrides,
});

export const quizElement = (theme:Theme,overrides:Partial<QuizElement>={}):QuizElement=>({
  ...base('quiz','سؤال تفاعلي',220,120,1160,660),mode:'single',question:'ما الخيار الذي يعبّر عن الإجابة الصحيحة؟',
  options:[{id:uid('option'),text:'الخيار الأول'},{id:uid('option'),text:'الخيار الثاني'},{id:uid('option'),text:'الخيار الثالث'},{id:uid('option'),text:'الخيار الرابع'}],
  correctIndex:1,correctIndices:[1],answerText:'الإجابة',explanation:'أحسنت! هذه الإجابة هي الأدق بناءً على الفكرة التي شرحناها.',accent:theme.accent,textColor:theme.text,
  ...overrides,
});

export const tableElement = (theme:Theme,overrides:Partial<TableElement>={}):TableElement=>({
  ...base('table','جدول',120,180,1360,460),
  cells:[['المحور','الوصف','الملاحظة'],['الفكرة الأولى','اكتب هنا','أضف ملاحظة'],['الفكرة الثانية','اكتب هنا','أضف ملاحظة']],
  header:true,textColor:theme.text,headerColor:theme.accent,cellColor:theme.surface,borderColor:theme.muted,fontSize:30,
  ...overrides,
});

export const chartElement=(theme:Theme,overrides:Partial<ChartElement>={}):ChartElement=>({
  ...base('chart','مخطط بيانات',120,155,1360,590),title:'البيانات بوضوح',chartType:'bar',textColor:theme.text,
  items:[{id:uid('data'),label:'الأول',value:42,color:theme.accent},{id:uid('data'),label:'الثاني',value:68,color:theme.accent2},{id:uid('data'),label:'الثالث',value:87,color:'#ff9f43'}],...overrides,
});

export const mapElement=(theme:Theme,overrides:Partial<MapElement>={}):MapElement=>({
  ...base('map','خريطة مفاهيم',100,135,1400,630),title:'الفكرة الرئيسة',mapType:'mindmap',textColor:theme.text,
  nodes:[{id:uid('node'),parentId:null,label:'المحور الأول',color:theme.accent},{id:uid('node'),parentId:null,label:'المحور الثاني',color:theme.accent2},{id:uid('node'),parentId:null,label:'المحور الثالث',color:'#ff9f43'}],...overrides,
});

export const blankSlide = (theme: Theme, name = 'شريحة جديدة'): Slide => ({
  id: uid('slide'), name, background: theme.background, backgroundImage: '', elements: [], notes: '', transition: 'fade',
});

export const createProject = (title = 'عرض جديد', theme = THEMES[0]): Project => {
  const slide = blankSlide(theme, 'الغلاف');
  slide.elements = [
    shapeElement(theme, 'circle', {name:'زخرفة',x:1180,y:-130,width:560,height:560,opacity:.22,locked:true}),
    textElement(theme,{name:'عنوان العرض',text:title,x:150,y:240,width:1050,height:210,fontSize:82}),
    textElement(theme,{name:'وصف العرض',text:'حوّل فكرتك إلى تجربة بصرية لا تُنسى',x:155,y:480,width:900,height:90,fontSize:30,fontWeight:400,color:theme.muted,fontFamily:theme.bodyFont}),
    shapeElement(theme,'line',{name:'خط تمييز',x:155,y:610,width:280,height:8,fill:theme.accent,stroke:theme.accent,borderRadius:8}),
  ];
  return {version:2,id:uid('project'),title,themeId:theme.id,createdAt:Date.now(),updatedAt:Date.now(),slides:[slide],customTemplates:[]};
};

export const cloneSlide = (slide: Slide): Slide => ({
  ...structuredClone(slide), id:uid('slide'), name:`${slide.name} — نسخة`, elements:slide.elements.map((element)=>({...element,id:uid(element.kind)})),
});

