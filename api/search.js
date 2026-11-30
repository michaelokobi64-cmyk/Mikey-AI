export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!process.env.TAVILY_API_KEY) {
    return res.status(503).json({ error: "Web search is not configured. Add TAVILY_API_KEY in Vercel project environment variables." });
  }

  try {
    const query = String(req.body?.query || "").trim().slice(0, 300);
    if (!query) return res.status(400).json({ error: "Enter a search query." });

    const upstream = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: process.env.TAVILY_API_KEY,
        query,
        search_depth: "basic",
        max_results: 6,
        include_answer: false
      })
    });

    const data = await upstream.json();
    if (!upstream.ok) return res.status(502).json({ error: "The search provider returned an error." });

    return res.status(200).json({
      results: (data.results || []).map(item => ({
        title: item.title,
        url: item.url,
        content: item.content
      }))
    });
  } catch (error) {
    return res.status(500).json({ error: "Search failed. Please try again." });
  }
}
