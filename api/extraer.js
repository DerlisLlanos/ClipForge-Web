export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  const { contenido } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'Falta configurar GEMINI_API_KEY en Vercel' });
  }

  if (!contenido) {
    return res.status(400).json({ error: 'No enviaste ningún enlace o texto' });
  }

  const prompt = `Eres un editor experto en viralidad para TikTok, Reels y YouTube Shorts.
Analiza el siguiente contenido o enlace de video/stream y extrae los 3 mejores momentos para convertir en clips virales.
Responde UNICAMENTE con un JSON valido (sin texto extra ni bloques markdown) con esta estructura exacta:
{
  "clips": [
    {
      "titulo": "Titulo gancho viral corto",
      "tiempo": "00:45s",
      "rango": "12:10 - 12:55",
      "score": 96,
      "razon": "Por que este momento retiene a la audiencia"
    }
  ]
}

Contenido a analizar: ${contenido}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || 'Error devuelto por la API de Gemini'
      });
    }

    const textoRespuesta = data.candidates?.[0]?.content?.parts?.[0]?.text;
    const resultadoJSON = JSON.parse(textoRespuesta);

    return res.status(200).json(resultadoJSON);
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Error al procesar con Gemini' });
  }
}
