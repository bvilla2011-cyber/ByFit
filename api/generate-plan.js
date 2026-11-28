/**
 * Vercel-style serverless handler. Keep the AI credential server-side.
 * Required environment variable: BYFIT_AI_API_KEY.
 * Optional: BYFIT_AI_BASE_URL (OpenAI-compatible /chat/completions endpoint),
 * BYFIT_AI_MODEL (defaults to gpt-4.1-mini).
 */
module.exports = async function generatePlan(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const apiKey = process.env.BYFIT_AI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "AI planner is not configured" });

  const { profile, exercises } = req.body || {};
  if (!profile || !Array.isArray(exercises) || exercises.length < 5) {
    return res.status(400).json({ error: "A profile and exercise catalog are required" });
  }

  const days = Array.isArray(profile.days) ? profile.days.filter(d => Number.isInteger(d) && d >= 0 && d <= 6) : [];
  const minutes = Math.max(15, Math.min(60, Number(profile.minutes) || 30));
  if (!days.length) return res.status(400).json({ error: "Choose at least one training day" });

  const equipment = String(profile.equipment || "Sin material");
  const allowedEquipment = value => {
    if (equipment === "Gimnasio completo") return true;
    if (equipment === "Mancuernas") return value === "Sin material" || /Mancuerna|Mancuernas|Banco/.test(value);
    if (equipment === "Bandas elásticas") return value === "Sin material" || value.includes("Banda");
    return value === "Sin material";
  };
  const catalog = exercises.slice(0, 100).map(e => ({
    id: Number(e.id), name: String(e.name || "").slice(0, 80),
    group: String(e.group || "").slice(0, 50),
    equipment: String(e.equipment || "").slice(0, 60),
    muscles: String(e.muscles || "").slice(0, 100),
    how: String(e.how || "").slice(0, 300), motion: String(e.motion || "").slice(0, 24)
  })).filter(e => Number.isInteger(e.id) && e.name && allowedEquipment(e.equipment));

  try {
    const endpoint = process.env.BYFIT_AI_BASE_URL || "https://api.openai.com/v1/chat/completions";
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Authorization": "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.BYFIT_AI_MODEL || "gpt-4.1-mini",
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "Eres un planificador de ejercicio general prudente para principiantes. Devuelve solo JSON válido con {sessions:[{day:number,title:string,items:[exerciseId,...]}]}. Usa únicamente IDs del catálogo. Incluye exactamente una sesión por cada día solicitado, 3 a 6 ejercicios por sesión, apropiados al equipo y al tiempo. Mantén sesiones sencillas y equilibradas, alterna grupos cuando sea posible. Si ageBand es youth_or_unknown, prioriza movimientos con peso corporal o resistencia muy ligera, técnica, diversión y sesiones sencillas; evita cargas máximas, agotamiento, estética corporal y metas de composición corporal. Si ageBand es adult, usa igualmente progresión gradual. No hagas diagnósticos, promesas de resultados ni prescripciones médicas. No calcules el plan a partir del peso." },
          { role: "user", content: JSON.stringify({
            goal: String(profile.goal || "Crear el hábito").slice(0, 80),
            experience: String(profile.level || "Estoy empezando").slice(0, 80),
            availableEquipment: equipment.slice(0, 80),
            ageBand: Number(profile.age) >= 18 ? "adult" : "youth_or_unknown",
            trainingDays: days, sessionMinutes: minutes, exerciseCatalog: catalog
          }) }
        ]
      })
    });
    if (!response.ok) return res.status(502).json({ error: "AI provider returned an error" });
    const payload = await response.json();
    const raw = payload.choices?.[0]?.message?.content;
    if (!raw) return res.status(502).json({ error: "AI provider returned no plan" });
    const parsed = JSON.parse(raw);
    const byId = new Map(catalog.map(e => [e.id, e]));
    const sessions = Array.isArray(parsed.sessions) ? parsed.sessions : [];
    const safeSessions = days.map((day, i) => {
      const source = sessions.find(s => Number(s.day) === day) || sessions[i] || {};
      const ids = Array.isArray(source.items) ? source.items.map(Number) : [];
      const items = [...new Set(ids)].map(id => byId.get(id)).filter(Boolean).slice(0, 6);
      if (items.length < 3) throw new Error("Plan has too few valid exercises");
      return {
        day,
        title: String(source.title || ("Full body " + String.fromCharCode(65 + i))).slice(0, 40),
        items
      };
    });
    return res.status(200).json({ sessions: safeSessions });
  } catch (_) {
    return res.status(502).json({ error: "Could not create a valid plan" });
  }
};
