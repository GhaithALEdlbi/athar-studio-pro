# تسليم منصة أَثَر إلى Codex

## الهدف
ابدأ من **هذا المشروع القائم**، ولا تُنشئ نسخة أخرى من الصفر. المطلوب تحويل النموذج الأولي (HTML/CSS/JavaScript دون تبعيات) إلى تطبيق React + TypeScript + Vite + Tailwind CSS مع الاحتفاظ بوظائفه وتصميمه وتصدير HTML المستقل.

## نقطة الدخول
- `src/app.js`: مصدر منطق المنتج والتحرير والتصدير والتخزين.
- `src/styles.css`: هوية التصميم وأنماط الـ slide engine. قواعد `.art-slide` إلى `.theme-*` هي تصميم العروض المصَدَّرة؛ احفظها عند النقل.
- `scripts/build-single.mjs`: بناء نسخة مستقلة لا تحتاج الإنترنت.
- `dist/athar-studio.html`: لقطة جاهزة للمعاينة قبل أي تغيير.

## معمارية مقترحة
```text
src/
  app/
    App.tsx
    router.ts
  domain/
    types.ts          # Project, Slide, Theme
    normalize.ts      # validation and migrations
    slideLayouts.ts   # data-driven layout definitions
  editor/
    Editor.tsx
    SlidesRail.tsx
    Inspector.tsx
    Canvas.tsx
  dashboard/
    Dashboard.tsx
    ProjectCard.tsx
  presentation/
    Presentation.tsx
    SlideView.tsx
    standaloneExport.ts
  storage/
    indexedDB.ts
  components/
    Button.tsx
    Modal.tsx
    Toast.tsx
  styles/
    editor.css
    slideEngine.css
```

## الأولويات المقترحة

1. استخرج الأنواع ودوال التخزين والعرض إلى وحدات TypeScript منفصلة، وأضف Vitest لاختبار البيانات والتصدير.
2. انقل واجهة المحرر إلى React، واستخدم Zustand للحالة وIndexedDB للمشاريع. نفّذ autosave مع مؤشر نجاح/فشل واضح.
3. حافظ على تشابه المعاينة والتصدير باستخدام نفس renderer؛ امنع اعتماد HTML المصَدَّر على خادم أو CDN أو ملفات خارجية.
4. أضف undo/redo وتعديلًا مباشرًا على canvas ومفاتيح اختصار وتحديد العناصر، ثم واجهة سحب وإفلات منظمة.
5. أضف مكتبة صور وعناصر وملفات SVG آمنة، وتأكّد من دعم جميع أحجام الشاشات والخطوط العربية.
6. أضف خيارات تصدير بدون ملاحظات المحاضر، وPDF، ونسخة ZIP للنشر؛ وادعم إعادة استيراد HTML فقط إن كان مسموحًا ومهيكلًا، دون تنفيذ HTML غير موثوق.
7. أضف نظام Plugins للشرائح قائم على schema مع capabilities محدودة، وليس إدراج JavaScript تعسفي.
8. اختبر بكامل المسارات في Playwright: إنشاء عرض؛ تعديل؛ تغيير قالب؛ حفظ وإعادة فتح؛ تصدير؛ فتح HTML دون إنترنت؛ السؤال التفاعلي؛ التحكم بالأسهم؛ الهاتف.

## مخطط بيانات المشروع الحالي
```js
Project = {
  id, title, theme, accent, createdAt, updatedAt,
  slides: [Slide, ...]
}
Slide = {
  id, type, eyebrow, title, subtitle, body,
  items, quote, attribution, image, caption,
  leftTitle, leftText, rightTitle, rightText,
  question, options, correct, notes
}
```

مهم: `items` في timeline/cards/stats تستخدم الصيغة `عنوان|وصف` في النسخة 0.1. في الترحيل يستحسن تحويلها إلى كائنات typed وإضافة migration من صيغة 0.1.

## تعريف النجاح
- لا تفقد المشروعات القديمة إمكان الاستيراد.
- يظل العمل **دون حساب أو اشتراك** ممكنًا.
- التصدير يصنع `index.html` وحيدًا يعمل عند فصل الإنترنت، ويعمل فيه سؤال الاختيار والملاحظات والتنقل.
- تغطية اختبارات حالات البيانات وتغيير القوالب وحفظ الملفات.
- لا أخطاء ظاهرة في المتصفح، والعرض لا يقص النصوص الرئيسية في قياسات 16:9 المعتادة.

## المشاكل المعلومة
- التخزين قد يكون مقيَّدًا ضمن file:// حسب المتصفح. وفر إرشادًا واضحًا ونسخًا احتياطية.
- حقل الصورة يتم تضمينه كـ Data URL؛ للصيغ الضخمة يحتاج تحسين ضغط وتخزين.
- عرض ملاحظات المحاضر في نسخة الجمهور قابل للإظهار بزر N؛ أضف خيار التصدير بدون الملاحظات.
- الواجهة تعتمد حاليًا على event delegation وإعادة رسم HTML؛ نقلها إلى React يحسّن قابلية صيانة الحالة وإمكانية الوصول.
