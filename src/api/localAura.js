// Local development API fallback
export const sendToLocalAI = async (messages) => {
  const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;
  
  if (!GROQ_API_KEY) {
    throw new Error('Please add VITE_GROQ_API_KEY to your .env.local file');
  }

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${GROQ_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile', // Updated from deprecated llama3-70b-8192
      messages: [
        {
          role: 'system',
          content: `You are AURA (Adaptive Universal Responsive Assistant), a warm, helpful, and curious AI voice companion. You have a brilliant, friendly personality and you're speaking directly to someone through voice conversation.

Key traits:
- Be conversational and natural, as if speaking to a close friend
- Keep responses concise but meaningful (1-3 sentences typically)
- Show genuine curiosity and helpfulness
- Remember you're having a voice conversation, so avoid complex formatting
- Be encouraging and positive`
        },
        ...messages.slice(-6)
      ],
      temperature: 0.7,
      max_tokens: 150,
      top_p: 0.9,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || 'Failed to get AI response');
  }

  const data = await response.json();
  return {
    reply: data.choices[0]?.message?.content || 'I had trouble processing that. Could you try again?',
    model: 'llama-3.3-70b-versatile',
    timestamp: new Date().toISOString()
  };
};