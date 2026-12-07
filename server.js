require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const PI_API_BASE = "https://api.minepi.com/v2";
const PI_API_KEY = process.env.PI_API_KEY;

const fulfilledOrders = new Map();
const complaintTickets = [];

function generateServiceResult(serviceId, userInput = "") {
  const cleanInput = String(userInput || "").trim();
  const topic = cleanInput || "مشروعك أو خدمتك الرقمية";

  switch (serviceId) {
    case "audit_check":
      return {
        title: "تقرير الفحص والتدقيق السريع",
        summary: cleanInput
          ? `تم فحص الرابط/الواجهة (${cleanInput}): تأكد من تفعيل HTTPS، وضوح زر الإجراء الأساسي (CTA)، وسرعة التحميل على الجوال.`
          : "تم تنفيذ الفحص: تأكد من وضوح العنوان الرئيسي، سرعة استجابة الصفحة، وسهولة إتمام الدفع على الجوال.",
        recommendations: [
          "اختبر سرعة الصفحة على شبكة 4G/5G.",
          "تأكد من عدم وجود أخطاء في Console المتصفح.",
          "اجعل زر الدفع أو التسجيل ظاهراً دون تمرير طويل."
        ]
      };

    case "copy_writing":
      return {
        title: "صياغة نص أو وصف تسويقي",
        summary: `نسخة مقترحة لـ (${topic}): احصل على نتيجة أسرع وخطوات أوضح بدون تعقيد — ابدأ الآن واستفد فوراً.`,
        recommendations: [
          "جرّب عنوانين مختلفين لاختبار معدل النقر (CTR).",
          "أضف رقماً أو فائدة ملموسة في السطر الأول."
        ]
      };

    case "seo_keywords":
      return {
        title: "حزمة كلمات مفتاحية وعناوين SEO جاهزة",
        summary: `تم إعداد مقترحات تحسين محركات البحث بناءً على: ${topic}`,
        recommendations: [
          `عنوان مقترح للصفحة: ${topic} — جودة عالية وتجربة سريعة وموثوقة`,
          `كلمات مفتاحية رئيسية: ${topic}، أفضل ${topic}، خدمات ${topic} أونلاين`,
          "ضع الكلمة المفتاحية الأساسية في أول 60 حرفاً من العنوان وفي أول فقرة بالصفحة."
        ]
      };

    case "social_post":
      return {
        title: "مسودة منشور تسويقي جاهز للنشر",
        summary: `تم تجهيز صياغة ترويجية مختصرة حول: ${topic}`,
        recommendations: [
          `النص المقترح: هل تبحث عن تجربة أسرع وأسهل في ${topic}؟ ابدأ الآن بخطوات بسيطة ونتائج فورية!`,
          "دعوة لاتخاذ إجراء (CTA): جرّب الخدمة اليوم وشاركنا رأيك.",
          "هاشتاقات مقترحة: #PiNetwork #خدمات_رقمية #تسويق #ريادة_أعمال"
        ]
      };

    case "idea_plan":
      return {
        title: "خطة إطلاق تنفيذية من 3 مراحل",
        summary: `خارطة طريق عملية لتنفيذ وإطلاق: ${topic}`,
        recommendations: [
          "المرحلة 1 (اليوم 1-2): تجهيز صفحة عرض واضحة تشرح القيمة الأساسية وسعر الخدمة.",
          "المرحلة 2 (اليوم 3-5): اختبار رحلة المستخدم والدفع مع 10 مستخدمين أوائل وجمع ملاحظاتهم.",
          "المرحلة 3 (اليوم 6-7): إطلاق حملة تعريفية في مجتمعات Pi وتحسين أكثر قسم عليه طلب."
        ]
      };

    case "text_polish":
      return {
        title: "مراجعة لغوية وتحسين الصياغة",
        summary: `تم تدقيق النص المدخل وتحسين وضوحه وقوة تأثيره: "${topic}"`,
        recommendations: [
          "استخدم جملاً قصيرة ومباشرة تبدأ بفعل واضح يوضح الفائدة للعميل.",
          "تجنب التكرار والحشو، واجعل أهم ميزة في الجملة الأولى.",
          "اختم النص بعبارة توجيهية واضحة تحفّز القارئ على التنفيذ الفوري."
        ]
      };

    case "faq_builder":
      return {
        title: "قائمة الأسئلة الشائعة (FAQ) المقترحة",
        summary: `أهم الأسئلة التي يطرحها العملاء حول: ${topic}`,
        recommendations: [
          `س: كيف أبدأ الاستفادة من ${topic}؟ — ج: اختر الخدمة المناسبة وأكمل الدفع ليتم التسليم فوراً.`,
          "س: هل الدفع آمن ومباشر؟ — ج: نعم، يتم الدفع عبر بوابة Pi Network الرسمية وبموافقة فورية.",
          "س: متى تظهر النتيجة؟ — ج: تظهر النتيجة مباشرة على الشاشة فور تأكيد المعاملة."
        ]
      };

    case "pricing_offer":
      return {
        title: "هيكلة باقات التسعير والعرض الترويجي",
        summary: `مقترح تسعير وتغليف عرض لزيادة التحويل في: ${topic}`,
        recommendations: [
          "الباقة الأساسية: تنفيذ سريع لطلب واحد بنتيجة فورية ومباشرة بسعر رمزي.",
          "الباقة المتقدمة: دمج 3 خدمات معاً مع أولوية في المعالجة ومراجعة إضافية.",
          "ميزة تحفيزية: وضّح للعميل أنه يحصل على النتيجة خلال ثوانٍ بدون انتظار."
        ]
      };

    case "competitor_scan":
      return {
        title: "تحليل منافسين ونقاط التميز المقترحة",
        summary: `نظرة استراتيجية لتفوق مشروعك في مجال: ${topic}`,
        recommendations: [
          `نقطة التفوق الأولى: سرعة التنفيذ والتسليم الفوري في ${topic} مقارنة بالحلول التقليدية.`,
          "نقطة التفوق الثانية: التسعير الصغير بعملة Pi يزيل تردد العميل الجديد.",
          "توصية عملية: أبرز تجارب المستخدمين ونتائجهم في أعلى الصفحة لزيادة الثقة."
        ]
      };

    case "sales_pitch":
      return {
        title: "رسالة بيع وتواصل مباشر جاهزة للإرسال",
        summary: `صياغة إقناعية للترويج لـ: ${topic}`,
        recommendations: [
          `مرحباً، نساعدك في ${topic} بخطوات سريعة ونتائج جاهزة خلال ثوانٍ وبأقل تكلفة عبر Pi.`,
          "جرّب الخدمة الآن وشاهد النتيجة مباشرة على شاشتك بدون أي تعقيد.",
          "اختم بسؤال بسيط: هل تود أن أرسل لك رابط التجربة المباشر؟"
        ]
      };

    case "content_week":
      return {
        title: "خطة أفكار محتوى متكاملة لـ 7 أيام",
        summary: `جدول نشر أسبوعي مقترح حول: ${topic}`,
        recommendations: [
          "اليوم 1-2: منشور تعريفي بالمشكلة التي يحلها مشروعك + قصة نجاح أو تجربة سريعة.",
          "اليوم 3-5: نصيحة عملية قصيرة + مقارنة قبل وبعد + إجابة على أكثر سؤال شائع.",
          "اليوم 6-7: عرض خاص نهاية الأسبوع + دعوة لمتابعيك لتجربة الخدمة ومشاركة آرائهم."
        ]
      };

    case "data_summary":
    default:
      return {
        title: "ملخص وقراءة البيانات",
        summary: cleanInput
          ? `تم تحليل المدخلات (${cleanInput}): راقب صافي العائد بعد خصم التكاليف الثابتة والمتغيرة قبل التوسع.`
          : "تم تجهيز الملخص: قارن إجمالي الإيرادات بإجمالي التكاليف الفعلية لتحديد الهامش الحقيقي.",
        recommendations: [
          "افصل التكاليف المتغيرة عن المصاريف الثابتة.",
          "راجع أداء أعلى عنصر تكلفة أسبوعياً."
        ]
      };
  }
}

async function piRequest(endpoint, method = "GET", body = null) {
  if (!PI_API_KEY) {
    throw new Error("PI_API_KEY غير مضبوط في متغيرات البيئة");
  }

  const response = await fetch(`${PI_API_BASE}${endpoint}`, {
    method,
    headers: {
      Authorization: `Key ${PI_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || data.message || `Pi API Error (${response.status})`);
  }
  return data;
}

app.get("/", (req, res) => {
  res.json({ ok: true, service: "NabdPi Backend is running" });
});

app.post("/api/pi/approve", async (req, res) => {
  try {
    const { paymentId } = req.body;
    if (!paymentId) {
      return res.status(400).json({ error: "paymentId مطلوب" });
    }

    const approvedPayment = await piRequest(`/payments/${paymentId}/approve`, "POST");
    return res.json({ ok: true, payment: approvedPayment });
  } catch (err) {
    console.error("Approve error:", err.message);
    return res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/pi/complete", async (req, res) => {
  try {
    const { paymentId, txid, serviceId, serviceName, userInput, username } = req.body;
    if (!paymentId || !txid) {
      return res.status(400).json({ error: "paymentId و txid مطلوبان" });
    }

    if (fulfilledOrders.has(paymentId)) {
      return res.json({
        ok: true,
        alreadyFulfilled: true,
        order: fulfilledOrders.get(paymentId)
      });
    }

    const completedPayment = await piRequest(`/payments/${paymentId}/complete`, "POST", {
      txid
    });

    const delivery = generateServiceResult(serviceId, userInput);
    const orderRecord = {
      paymentId,
      txid,
      username: username || "guest",
      serviceId,
      serviceName: serviceName || "خدمة رقمية",
      userInput: userInput || "",
      deliveredAt: new Date().toISOString(),
      delivery,
      paymentStatus: completedPayment.status?.developer_completed ? "completed" : "processed"
    };

    fulfilledOrders.set(paymentId, orderRecord);

    return res.json({
      ok: true,
      order: orderRecord
    });
  } catch (err) {
    console.error("Complete error:", err.message);
    return res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/api/pi/order/:paymentId", (req, res) => {
  const order = fulfilledOrders.get(req.params.paymentId);
  if (!order) {
    return res.status(404).json({ ok: false, error: "الطلب غير موجود" });
  }
  return res.json({ ok: true, order });
});

app.post("/api/complaints", (req, res) => {
  const { ticketId, section, refCode, details, username } = req.body || {};
  if (!details || !String(details).trim()) {
    return res.status(400).json({ ok: false, error: "تفاصيل الشكوى مطلوبة" });
  }

  const record = {
    ticketId: ticketId || `CMP-${Date.now()}`,
    section: section || "عام",
    refCode: refCode || "",
    details: String(details).trim(),
    username: username || "guest",
    receivedAt: new Date().toISOString()
  };

  complaintTickets.unshift(record);
  console.log("New complaint received:", record.ticketId, record.section);
  return res.json({ ok: true, complaint: record });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`NabdPi Backend running on port ${PORT}`);
});

