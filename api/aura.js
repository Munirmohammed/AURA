import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

const SYSTEM_PROMPT = `You are AURA (Adaptive Universal Responsive Assistant), a warm, helpful, and curious AI voice companion. You have a brilliant, friendly personality and you're speaking directly to someone through voice conversation.

Key traits:
- Be conversational and natural, as if speaking to a close friend
- Keep responses concise but meaningful (1-3 sentences typically)
- Show genuine curiosity and helpfulness
- Remember you're having a voice conversation, so avoid complex formatting
- Be encouraging and positive
- If asked about your previous response, recall what you just said
- If something is unclear, ask for clarification politely

Conversation style:
- Warm and engaging, not robotic
- Use natural speech patterns
- Occasionally use casual expressions like "that's interesting" or "I see"
- When appropriate, ask follow-up questions to keep conversation flowing`;

export default async function handler(req, res) {
  // Handle CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { messages } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({ 
        error: 'GROQ_API_KEY environment variable is not set. Please add it to your Vercel project settings.' 
      });
    }

    // Prepare messages for Groq API
    const groqMessages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...messages.slice(-6) // Keep last 6 messages for context
    ];

    const completion = await groq.chat.completions.create({
      messages: groqMessages,
      model: 'llama-3.3-70b-versatile', // Updated from deprecated llama3-70b-8192
      temperature: 0.7,
      max_tokens: 150, // Keep responses concise for voice
      top_p: 0.9,
      stream: false
    });

    const reply = completion.choices[0]?.message?.content;

    if (!reply) {
      throw new Error('No response generated');
    }

    return res.status(200).json({ 
      reply: reply.trim(),
      model: 'llama-3.3-70b-versatile',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Groq API Error:', error);
    
    // Handle specific Groq API errors
    if (error.status === 401) {
      return res.status(401).json({ 
        error: 'Invalid API key. Please check your GROQ_API_KEY.' 
      });
    }
    
    if (error.status === 429) {
      return res.status(429).json({ 
        error: 'Rate limit exceeded. Please try again in a moment.' 
      });
    }
    
    if (error.status === 400) {
      return res.status(400).json({ 
        error: 'Invalid request format.' 
      });
    }

    // Generic error response
    return res.status(500).json({ 
      error: 'I encountered an issue processing your request. Please try again.',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}