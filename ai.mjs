// Netlify Function v2: Secure server-side Gemini AI proxy for all visitors
// Set GEMINI_API_KEY in Netlify Dashboard -> Project configuration -> Environment variables

export default async (req) => {
  const url = new URL(req.url);
  const apiKey = (Netlify.env.get("GEMINI_API_KEY") || "").trim();

  // Status endpoint so the frontend knows server-side Gemini AI is active
  if (url.pathname === "/api/status") {
    return Response.json({
      serverAiAvailable: Boolean(apiKey),
      model: "gemini-2.5-flash"
    });
  }

  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  if (!apiKey) {
    return Response.json(
      { error: "GEMINI_API_KEY belum diatur di Environment Variables Netlify." },
      { status: 500 }
    );
  }

  try {
    const body = await req.json();
    const model = body.model || "gemini-2.5-flash";

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: body.contents || [],
          systemInstruction: body.systemInstruction,
          generationConfig: body.generationConfig || {}
        })
      }
    );

    const data = await geminiRes.text();
    return new Response(data, {
      status: geminiRes.status,
      headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    return Response.json(
      { error: err?.message || "Gagal menghubungi Gemini API" },
      { status: 500 }
    );
  }
};

export const config = {
  path: ["/api/status", "/api/ai"]
};
