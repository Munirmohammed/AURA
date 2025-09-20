# AURA - Voice AI Assistant

**AURA (Adaptive Universal Responsive Assistant)** is a production-ready, browser-based AI voice conversation system built entirely with free services. It features real-time voice recognition, AI-powered responses, and natural text-to-speech capabilities.

## Features

- **🎤 Voice Input**: Web Speech API (Chrome/Edge/Safari)
- **🔊 Voice Output**: Browser-native SpeechSynthesis API  
- **🧠 AI Brain**: Groq API with Llama 3.3 70B (14,400 RPM free tier)
- **🌙 Theme Support**: Dark/light mode with system preference detection
- **💾 Local Storage**: Conversation history and settings persistence
- **📱 Responsive Design**: Optimized for mobile and desktop
- **♿ Accessibility**: ARIA labels, keyboard navigation, reduced motion support
- **⚡ Performance**: <120kb bundle, optimized for speed

## Technology Stack

- **Frontend**: React 18 + Vite
- **AI**: Groq API (Llama 3.3 70B)
- **Voice**: Web Speech API + SpeechSynthesis API
- **Deployment**: Vercel Edge Functions
- **Storage**: Browser localStorage

## Quick Start

### Prerequisites
- Node.js 18+
- Groq API key ([Get free key](https://console.groq.com/keys))

### Local Development

1. **Clone and install dependencies**
```bash
git clone https://github.com/Munirmohammed/AURA.git
cd AURA
npm install
```

2. **Setup environment variables**
```bash
# Create .env.local
echo "GROQ_API_KEY=your_groq_api_key" > .env.local
echo "VITE_GROQ_API_KEY=your_groq_api_key" >> .env.local
```

3. **Start development server**
```bash
npm run dev
```

### Deploy to Vercel

1. **Deploy project**
```bash
npm install -g vercel
vercel
```

2. **Add environment variable**
```bash
vercel env add GROQ_API_KEY production
# Enter your Groq API key when prompted
vercel --prod
```

## Usage

1. Open the application in Chrome, Edge, or Safari
2. Grant microphone permissions when prompted
3. Click the microphone button to start voice conversation
4. Adjust settings via the gear icon (voice speed, pitch, theme)
5. Export conversation transcripts or clear chat history as needed

## Browser Support

| Browser | Voice Input | Voice Output | Status |
|---------|-------------|--------------|--------|
| Chrome 25+ | ✅ | ✅ | Full support |
| Edge 79+ | ✅ | ✅ | Full support |
| Safari 14.1+ | ✅ | ✅ | Full support |
| Firefox | ❌ | ✅ | Text-only mode |

## API Configuration

### Environment Variables
- `GROQ_API_KEY`: Server-side Groq API key
- `VITE_GROQ_API_KEY`: Client-side Groq API key for local development

### Model Information
- **Model**: `llama-3.3-70b-versatile`
- **Context**: Last 6 messages for conversation continuity
- **Response Length**: Optimized for voice (150 tokens max)

## Project Structure

```
AURA/
├── api/
│   └── aura.js              # Vercel Edge Function
├── src/
│   ├── components/
│   │   ├── VoiceChatApp.jsx # Main component
│   │   └── VoiceChatApp.css # Styles
│   ├── utils/
│   │   └── audioFeedback.js # Audio utilities
│   ├── api/
│   │   └── localAura.js     # Local development API
│   └── main.jsx             # React entry point
├── public/
├── package.json
├── vite.config.js
└── vercel.json
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Privacy

- No data collection or tracking
- Conversations stored locally only
- API calls made only to Groq for AI responses
- Open source and auditable

---

**Built with modern web technologies for seamless voice AI interaction.**