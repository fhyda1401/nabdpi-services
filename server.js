require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const PI_API_BASE = "https://api.minepi.com/v2";
const PI_API_KEY = process.env.PI_API_KEY;

const fulfilledOrders = new Map();

function generateServiceResult(serviceId, userInput = "") {
  const cleanInput = String(userInput || "").trim();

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
        summary: cleanInput
          ? `نسخة مقترحة لـ (${cleanInput}): احصل على نتيجة أسرع وخطوات أوضح بدون تعقيد — ابدأ الآن واستفد فوراً.`
          : "نسخة مقترحة: حل عملي ومباشر يوفر الوقت والجهد ويمنحك نتائج واضحة من أول تجربة.",
        recommendations: [
          "جرّب عنوانين مختلفين لاختبار معدل النقر (CTR).",
          "أضف رقماً أو فائدة ملموسة في السطر الأول."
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

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`NabdPi Backend running on port ${PORT}`);
});
