const aiAgentService = require('../services/aiAgentService');

/**
 * Controller to handle AI Assistant chat queries
 */
exports.reply = async (req, res, next) => {
  try {
    const rawMessage = req.body.message;
    if (!rawMessage || typeof rawMessage !== 'string' || !rawMessage.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a non-empty message for the assistant.'
      });
    }

    const message = rawMessage.trim();
    if (message.length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Message exceeds maximum allowed length of 2,000 characters.'
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.trim() === '' || apiKey.includes('your_gemini_api_key')) {
      return res.status(503).json({
        success: false,
        message: 'Gemini AI assistant is not configured. Please set a valid GEMINI_API_KEY in backend/.env.'
      });
    }

    const history = Array.isArray(req.body.history) ? req.body.history : [];
    const io = req.app?.get?.('io');
    const user = req.user || null;

    // 50-second execution timeout guard for multi-turn function calling
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => {
        const timeoutErr = new Error('Request to Gemini AI timed out after 50 seconds.');
        timeoutErr.statusCode = 504;
        reject(timeoutErr);
      }, 50000);
    });

    const chatPromise = aiAgentService.chat({
      message,
      history,
      user,
      io
    });

    const response = await Promise.race([chatPromise, timeoutPromise]);

    return res.json({
      success: true,
      message: response.message,
      model: response.model,
      toolCalls: response.toolCalls || []
    });
  } catch (err) {
    console.error('[AssistantController Error]', err.message);

    const isQuotaOrRateLimit = err.message && (err.message.includes('429') || err.message.includes('RESOURCE_EXHAUSTED') || err.message.includes('quota'));
    const isTimeout = err.statusCode === 504 || (err.message && err.message.includes('timed out'));
    const isServiceUnavailable = err.message && (err.message.includes('503') || err.message.includes('UNAVAILABLE'));

    if (isQuotaOrRateLimit) {
      return res.status(429).json({
        success: false,
        message: 'The AI assistant is receiving unusually high traffic or API quota is reached. Please wait a moment and try again.'
      });
    }

    if (isTimeout) {
      return res.status(504).json({
        success: false,
        message: 'The AI assistant took too long to respond. Please try asking again shortly.'
      });
    }

    if (isServiceUnavailable) {
      return res.status(503).json({
        success: false,
        message: 'Gemini AI service is temporarily experiencing high demand. Please try again in a few moments.'
      });
    }

    return res.status(500).json({
      success: false,
      message: err.message || 'An error occurred while communicating with the AI Assistant.'
    });
  }
};

/**
 * Health / configuration status check for AI Assistant
 */
exports.getStatus = (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const isConfigured = Boolean(apiKey && apiKey.trim() !== '' && !apiKey.includes('your_gemini_api_key'));
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash';

  return res.json({
    success: true,
    configured: isConfigured,
    model,
    capabilities: [
      'Blood Information & Compatibility Assistant',
      'Smart Blood Request Assistant',
      'Donor Search Assistant (Privacy-Safe)',
      'Emergency Guidance & Medical Disclaimer',
      'Multilingual Conversation (English, Hindi, Hinglish)',
      'Backend Function Calling Tools'
    ]
  });
};
