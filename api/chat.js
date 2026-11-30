export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({ error: "AI is not configured. Add OPENAI_API_KEY in Vercel project environment variables." });
  }

  try {
    const { messages } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Please send a message." });
    }

    const safeMessages = messages.slice(-12).map(message => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: String(message.content || "").slice(0, 4000)
    }));

    const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        messages: [
          {
            role: "system",
            content: "You are Mikey, a helpful, accessible assistant for Mikey's Place. Be friendly, clear, concise, and explain technical topics in beginner-friendly language. Do not claim to have searched the live web unless a search tool was actually used. Encourage users to verify important information."
          },
          ...safeMessages
        ],
        temperature: 0.7
      })
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      return res.status(502).json({ error: data.error?.message || "The AI provider returned an error." });
    }
    return res.status(200).json({ reply: data.choices?.[0]?.message?.content || "I couldn't create a response." });
  } catch (error) {
    return res.status(500).json({ error: "Unexpected server error. Please try again." });
  }
}
