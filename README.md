---
title: Skrew 3D
emoji: 🌙
colorFrom: blue
colorTo: red
sdk: docker
app_port: 3000
pinned: false
---

# 🌙 سكرو — أونلاين وأوفلاين (3D)

لعبة **سكرو** ثلاثية الأبعاد كاملة (WebGL) بأجواء واقعية قابلة للاختيار (**قهوة بلدي مصري** / **كافيه عصري** / **غرفة صاحبي**) مع صوتيات حقيقية، قائمة مشروبات، ونظام 5 جولات.

## ✨ الميزات الجديدة (تحديث اليوم)
- ✅ **تأكيد السكرو** — Modal تحذير قبل إعلان السكرو (تجنب الضغط بالخطأ)
- ✅ **زر السكرو يلمع** — نبض أحمر عند توفره دورك
- ✅ **نسخ باللمس** — كود الغرفة ورابط الدعوة ينسخون باللمس + اهتزاز في الموبايل
- ✅ **تنبيه صوتي** — تك تك تك عند آخر 3 ثوانٍ من كشف الكروت
- ✅ **شريط فائز الجولة** — بانر ذهبي متحرك يعلن كسب الجولة
- ✅ **بطاقات رمضان مميزة** — شارة 🌙 ذهبية وإطار ذهبي في القوانين
- ✅ **صوت "بصرة!"** — تأثير صوتي احتفالي عند نجاح البصرة

## التشغيل محلياً
```bash
npm test        # تشغيل الاختبارات (11 اختبار - يجب أن تمر كلها)
npm start       # تشغيل السيرفر
```
ثم افتح المتصفح على `http://localhost:3000`.

للعب أونلاين من خارج الواي فاي (موبايل/صديق):
```bash
npm start -- --public
```
سينشئ رابط `localhost.run` عام تلقائياً.

## النشر السحابي 24/7 (لعب أونلاين في أي مكان وأي وقت)
تعتمد اللعبة على **WebSocket حي (`server.js`)** لإدارة الغرف والمباريات في الذاكرة فورياً، لذلك **تحتاج استضافة Node.js دائمة** (مثل **Render** أو **Koyeb** أو **Railway** أو **Fly.io**، ولا يناسبها **Vercel Serverless** لأن دوال Serverless تغلق اتصال WebSocket بعد ثوانٍ).

> ⚠️ **ملاحظة مهمة**: الرابط الحالي على Vercel (`https://skrew-game-eight.vercel.app/`) يعمل للواجهة فقط، لكن **الأونلاين لن يعمل** لأن Vercel Serverless يغلق WebSocket. للاستضافة الصحيحة استخدم Render.

### النشر المجاني بضغطة واحدة على Render (مُوصى به):
1. ادخل على [Render Dashboard](https://dashboard.render.com/) -> **New +** -> **Web Service** (أو **Blueprint**).
2. اختر هذا المستودع (`render.yaml` مُعد بالفعل).
3. اضغط **Create Web Service** وسيصبح لديك رابط دائم يعمل 24/7 للجميع.

### أوامر مفيدة:
```bash
npm test                    # تشغيل كل الاختبارات
npm start                   # تشغيل محلي على بورت 3000
npm start -- --public       # مع نفق عام للأونلاين من الموبايل
node test/engine.test.js    # تشغيل الاختبارات مباشرة
```

## هيكل المشروع
```
├── server.js              # سيرفر Node.js + WebSocket + Tunnel
├── public/
│   ├── index.html         # واجهة اللعبة (PWA)
│   ├── js/
│   │   ├── engine.js      # منطق اللعبة الكامل (64 كارت، 5 جولات، RAMADAN)
│   │   ├── app.js         # واجهة المستخدم + 3D Scene Controller
│   │   ├── scene3d.js     # WebGL 3D Venue Renderer
│   │   ├── cards.js       # 64 كارت + رسم Canvas/SVG
│   │   ├── audio.js       # نظام صوتي متعدد الأماكن
│   │   └── network.js     # PeerJS + MQTT + WebSocket Client
│   ├── css/style.css      # ستايلز RTL عربية
│   └── assets/            # كروت، أماكن، صوتيات
├── render.yaml            # إعدادات Render (Web Service)
├── Dockerfile             # للنشر على Docker/Koyeb/Railway
└── package.json           # Node 20+, لا dependencies خارجية!
```

## التقنيات
- **Node.js 20+** (لا dependencies - صفر npm packages!)
- **WebGL 2** للرسومات ثلاثية الأبعاد
- **WebSocket** للعب الأونلاين الحقيقي
- **PeerJS + MQTT** كبديل للـ P2P عند عدم توفر سيرفر
- **Service Worker + PWA** للعب أوفلاين بعد أول تحميل
- **CSS Custom Properties** للثيمات الديناميكية
