export async function POST(req) {
  try {
    const { prompt, system } = await req.json()
    const apiKey = process.env.GEMINI_API_KEY
    const fullPrompt = system ? `${system}\n\n${prompt}` : prompt

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: fullPrompt }] }],
          generationConfig: { maxOutputTokens: 1000, temperature: 0.7 },
        }),
      }
    )
    const data = await response.json()
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, I could not generate a response.'
    return Response.json({ text })
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 })
  }
}
