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

## التشغيل محلياً
```bash
npm test
npm start
```
ثم افتح المتصفح على `http://localhost:3000`.

## النشر السحابي 24/7 (لعب أونلاين في أي مكان وأي وقت)
تعتمد اللعبة على **WebSocket حي (`server.js`)** لإدارة الغرف والمباريات في الذاكرة فورياً، لذلك **تحتاج استضافة Node.js دائمة** (مثل **Render** أو **Koyeb** أو **Railway** أو **Fly.io**، ولا يناسبها **Vercel Serverless** لأن دوال Serverless تغلق اتصال WebSocket بعد ثوانٍ).

### النشر المجاني بضغطة واحدة على Render:
1. ادخل على [Render Dashboard](https://dashboard.render.com/) -> **New +** -> **Web Service** (أو **Blueprint**).
2. اختر هذا المستودع (`render.yaml` مُعد بالفعل).
3. اضغط **Create Web Service** وسيصبح لديك رابط دائم يعمل 24/7 للجميع.
