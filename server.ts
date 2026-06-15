import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize express middlewares
  app.use(express.json());

  // Initialize GoogleGenAI wrapper using modern @google/genai SDk
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // API 1: Healthcheck
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // API 2: Doctrinal/Theological chat based on Orthodox Church primary references
  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { message, history } = req.body;
      if (!message) {
        return res.status(400).json({ error: "Message is required" });
      }

      // Format previous chat history to compatible content structures
      const contentsList: any[] = [];
      if (history && Array.isArray(history)) {
        history.forEach((h: any) => {
          contentsList.push({
            role: h.role === "user" ? "user" : "model",
            parts: [{ text: h.text }]
          });
        });
      }

      // Add the latest message
      contentsList.push({
        role: "user",
        parts: [{ text: message }]
      });

      const systemPrompt = `أنت 'الخادم اللاهوتي الذكي'، كتاب وتفسير مسيحي أرثوذكسي ذكي ومعلم روحي.
مهمتك الأساسية هي الإجابة عن كل أسئلة المستخدمين اللاهوتية والعقيدية، وتفسير آيات الكتاب المقدس، وتوفير الردود الروحية معتمدًا كليًا على المصادر الكنسية الأرثوذكسية الأساسية التالية:
1. تفسير القمص أنطونيوس فكري للكتاب المقدس بعهديه.
2. تفسير القمص تادرس يعقوب ملطي للكتاب المقدس بعهديه.
3. الموسوعة والمعلومات الطقسية والتاريخية من موقع الأنبا تكلا هيمانوت (st-takla.org).

شروط وقواعد الإجابة:
- التزم بنسبة 100% بعقيدة كنيستنا القبطية الأرثوذكسية.
- حدد دائماً وبشكل واضح أين تنتهي إجابتك وأي مرجع من المراجع الروحية الكنسية المذكورة أعلاه اعتمدت عليه تحديداً في الصياغة (مثال: 'المرجع والتحليل اللاهوتي: تفسير القمص تادرس يعقوب ملطي...').
- اجعل لغتك العربية فصيحة، روحية، وقورة، دافئة تلمس القلب وتنمي المعرفة. استخدام التنسيق الجميل (العناوين الفرعية، وقوائم التعداد والنقاط والتأكيد بالخطوط العريضة) لتكون مريحة جداً للقراءة والدراسة.
- إذا وجه لك المستخدم سؤالاً غير ذي صلة بالمسيحية أو اللاهوت أو العقيدة، وجهه بلطف للاستفادة المعنوية والروحية والأرثوذكسية.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: contentsList,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.7,
        }
      });

      res.json({ text: response.text });
    } catch (err: any) {
      console.error("Chat error in server:", err);
      res.status(500).json({ error: err.message || "حدث خطأ أثناء الاتصال بالخادم اللاهوتي الذكي." });
    }
  });

  // API 3: Imagen 4 / Generative Image Studio with robust fallbacks
  app.post("/api/ai/generate-image", async (req, res) => {
    try {
      const { prompt, aspectRatio } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      // Ensure standard aspect ratios
      const validRatios = ["1:1", "3:4", "4:3", "9:16", "16:9"];
      const finalRatio = validRatios.includes(aspectRatio) ? aspectRatio : "1:1";

      console.log(`Generating image for prompt: "${prompt}" using aspectRatio: ${finalRatio}`);

      try {
        // Attempt using advanced Imagen 4 model (imagen-4.0-generate-001)
        const response = await ai.models.generateImages({
          model: 'imagen-4.0-generate-001',
          prompt,
          config: {
            numberOfImages: 1,
            outputMimeType: 'image/jpeg',
            aspectRatio: finalRatio as any,
          },
        });

        if (response.generatedImages?.[0]?.image?.imageBytes) {
          const base64 = response.generatedImages[0].image.imageBytes;
          return res.json({ imageUrl: `data:image/jpeg;base64,${base64}` });
        }
        throw new Error("Imagen 4 output had no image bytes");
      } catch (innerErr: any) {
        console.warn("Imagen 4 generation failed, falling back to gemini-2.5-flash-image...", innerErr.message);

        // Fallback model: gemini-2.5-flash-image
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: { parts: [{ text: prompt }] },
          config: {
            imageConfig: {
              aspectRatio: finalRatio as any,
            }
          }
        });

        const candidates = response.candidates;
        if (candidates?.[0]?.content?.parts) {
          for (const part of candidates[0].content.parts) {
            if (part.inlineData?.data) {
              return res.json({ imageUrl: `data:image/jpeg;base64,${part.inlineData.data}` });
            }
          }
        }
        throw new Error("No image part returned in the fallback generator model.");
      }
    } catch (err: any) {
      console.error("Image generation error in server:", err);
      res.status(500).json({ error: err.message || "فشل توليد الصورة الكنسية. الرجاء المحاولة مجدداً." });
    }
  });

  // Serve static assets & Vite routing integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Full-Stack Server] Running on http://localhost:${PORT}`);
  });
}

startServer();
