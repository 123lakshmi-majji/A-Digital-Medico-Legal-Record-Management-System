const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
app.use(cors());
app.use(express.json());

const MODEL_NAME = 'phi3:mini'; // proven to work
const OLLAMA_URL = 'http://localhost:11434/api/generate';

function getFallbackResponse(question) {
    return "⚠️ I'm having trouble connecting to my brain. Please check the backend logs.";
}

// Streaming endpoint
app.post('/api/chat/stream', async (req, res) => {
    const { question, history = [] } = req.body;
    if (!question) {
        return res.status(400).json({ error: 'Missing question' });
    }

    console.log(`📩 Streaming question: "${question}"`);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
        const response = await axios.post(OLLAMA_URL, {
            model: MODEL_NAME,
            prompt: question,
            stream: true,
            temperature: 0.7,
            num_ctx: 2048,
        }, {
            responseType: 'stream',
            timeout: 120000,
        });

        response.data.on('data', (chunk) => {
            try {
                const lines = chunk.toString().split('\n').filter(line => line.trim());
                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = JSON.parse(line.slice(6));
                        if (data.response) {
                            res.write(`data: ${JSON.stringify({ token: data.response })}\n\n`);
                        }
                        if (data.done) {
                            res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
                            res.end();
                        }
                    }
                }
            } catch (e) { /* ignore */ }
        });

        response.data.on('end', () => {
            res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
            res.end();
        });

        response.data.on('error', (err) => {
            console.error('Stream error:', err);
            res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
            res.end();
        });

    } catch (error) {
        console.error('❌ Stream error:', error.message);
        const fallback = getFallbackResponse(question);
        res.write(`data: ${JSON.stringify({ token: fallback, done: true })}\n\n`);
        res.end();
    }
});

// Optional non-stream endpoint (fallback)
app.post('/api/chat', async (req, res) => {
    const { question } = req.body;
    if (!question) return res.status(400).json({ error: 'Missing question' });

    try {
        const response = await axios.post(OLLAMA_URL, {
            model: MODEL_NAME,
            prompt: question,
            stream: false,
            temperature: 0.7,
            num_ctx: 2048,
        }, { timeout: 120000 });
        return res.json({ answer: response.data.response });
    } catch (error) {
        console.error('❌ Non-stream error:', error.message);
        return res.json({ answer: getFallbackResponse(question) });
    }
});

const PORT = 3001;
app.listen(PORT, () => {
    console.log(`✅ AI backend running on http://localhost:${PORT}`);
    console.log(`   Using model: ${MODEL_NAME}`);
    console.log(`   Streaming endpoint: /api/chat/stream`);
});