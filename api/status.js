export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json({
    aiConfigured: Boolean(process.env.OPENAI_API_KEY),
    searchConfigured: Boolean(process.env.TAVILY_API_KEY)
  });
}
