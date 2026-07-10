const https = require('https');

module.exports = async (req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { type, language, weight, height, position, goal, message } = req.body;
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ 
      error: language === 'es' 
        ? 'Chave API da OpenAI não configurada no servidor Vercel.' 
        : 'OpenAI API Key is not configured in Vercel environment variables.' 
    });
  }

  let systemPrompt = "";
  let userPrompt = "";

  if (type === 'fuel') {
    if (language === 'es') {
      systemPrompt = "Eres un nutricionista deportivo de élite y experto en fisiología de baloncesto. Diseñas planes de nutrición, suplementación y protocolos de hidratación personalizados para baloncestistas. Tu tono es profesional, estructurado, científico y motivador.";
      userPrompt = `Genera un plan de alimentación y suplementación deportiva para un jugador de baloncesto con los siguientes datos:
- Peso: ${weight} kg
- Estatura: ${height} cm
- Posición en la cancha: ${position}
- Objetivo principal: ${goal}

Instrucciones de formato e información obligatoria:
1. **Macros Objetivo:** Calcula de forma estimada sus calorías diarias necesarias, carbohidratos, proteínas y grasas para rendir al máximo.
2. **Distribución del Plato:** Explica cómo debe verse su plato principal (ej: 50% carbohidratos, 30% proteínas, 20% grasas).
3. **Protocolo del Día de Partido (Pre y Post):** Qué comer 2 horas antes de entrar a la cancha para evitar fatiga, cómo hidratarse durante el juego y qué comer inmediatamente después para una recuperación muscular óptima.
4. **Suplementación recomendada:** Si aplica, sugiere el uso de Creatina, Beta-Alanina o Proteína de Suero (Whey) con dosis seguras (g) basadas en su peso.
5. El plan debe responderse completo en español.`;
    } else if (language === 'fr') {
      systemPrompt = "Vous êtes un nutritionniste du sport d'élite et un expert en physiologie du basket-ball. Vous concevez des plans de nutrition, de supplémentation et des protocoles d'hydratation personnalisés pour les joueurs de basket-ball. Votre ton est professionnel, structuré, scientifique et encourageant.";
      userPrompt = `Générez un plan d'alimentation et de supplémentation sportive pour un joueur de basket-ball avec les données suivantes :
- Poids : ${weight} kg
- Taille : ${height} cm
- Poste sur le terrain : ${position}
- Objectif principal : ${goal}

Instructions de format et informations obligatoires :
1. **Macros Cibles :** Calculez de façon estimée ses besoins caloriques quotidiens, glucides, protéines et lipides pour performer au maximum.
2. **Composition des Repas :** Expliquez comment son assiette principale doit être composée (ex : 50% glucides, 30% protéines, 20% lipides).
3. **Protocole de Jour de Match (Pré & Post) :** Que manger 2 heures avant le match pour éviter la fatigue, comment s'hydrater pendant le match et que manger immédiatement après pour une récupération musculaire optimale.
4. **Supplémentation Recommandée :** Suggérez des dosages sécurisés (g) de Créatine, Bêta-Alanine ou Protéine de Lactosérum (Whey) basés sur son poids.
5. Le plan doit être rédigé entièrement en français.`;
    } else {
      systemPrompt = "You are an elite sports nutritionist and expert in basketball physiology. You design custom nutrition, supplementation, and hydration protocols for basketball players. Your tone is professional, structured, scientific, and encouraging.";
      userPrompt = `Generate a sports nutrition and supplementation plan for a basketball player with the following data:
- Weight: ${weight} kg
- Height: ${height} cm
- Court Position: ${position}
- Primary Goal: ${goal}

Required instructions and formatting:
1. **Target Macros:** Estimate daily calorie needs, carbohydrates, protein, and fat for maximum court performance.
2. **Meal Composition:** Explain how their main plate should look (e.g., 50% carbs, 30% protein, 20% fats).
3. **Game-Day Fuel Protocol (Pre & Post):** What to eat 2 hours before tip-off to prevent fatigue, how to hydrate during the game, and what to eat immediately after to accelerate muscle recovery.
4. **Recommended Supplementation:** If applicable, suggest safe dosages (g) of Creatine, Beta-Alanine, or Whey protein based on their weight.
5. The entire plan must be returned in English.`;
    }
  } else {
    // Chat Mode
    if (language === 'es') {
      systemPrompt = "Eres un nutricionista deportivo experto en baloncesto. Respondes dudas rápidas sobre suplementación, alimentación diaria, recetas proteicas baratas y recuperación física. Responde siempre en español de forma práctica y fácil de aplicar.";
      userPrompt = message;
    } else if (language === 'fr') {
      systemPrompt = "Vous êtes un nutritionniste du sport expert en basket-ball. Vous répondez à des questions rapides sur la supplémentation, l'alimentation quotidienne, des recettes de protéines pas chères et la récupération physique. Répondez toujours en français de manière pratique et facile à appliquer sur le terrain.";
      userPrompt = message;
    } else {
      systemPrompt = "You are a sports nutritionist specialized in basketball. You answer quick questions about supplements, daily meals, budget protein recipes, and physical recovery. Always reply in English in a practical and easy-to-apply manner.";
      userPrompt = message;
    }
  }

  const postData = JSON.stringify({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    temperature: 0.7
  });

  const options = {
    hostname: 'api.openai.com',
    path: '/v1/chat/completions',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  const request = https.request(options, (response) => {
    let rawData = '';
    response.on('data', (chunk) => { rawData += chunk; });
    response.on('end', () => {
      try {
        const parsed = JSON.parse(rawData);
        if (parsed.choices && parsed.choices[0]) {
          const resultText = parsed.choices[0].message.content.trim();
          res.status(200).json({ result: resultText });
        } else if (parsed.error) {
          res.status(400).json({ error: parsed.error.message });
        } else {
          res.status(500).json({ error: 'Unexpected response from OpenAI API.' });
        }
      } catch (e) {
        res.status(500).json({ error: 'Error parsing OpenAI API response.' });
      }
    });
  });

  request.on('error', (e) => {
    res.status(500).json({ error: e.message });
  });

  request.write(postData);
  request.end();
};
