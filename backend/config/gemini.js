const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
const DEFAULT_FALLBACK_MODELS = ['gemini-1.5-pro', 'gemini-pro', 'gemini-2.5-flash'];

const getModelNames = () => {
  const configuredFallbacks = (process.env.GEMINI_FALLBACK_MODELS || '')
    .split(',')
    .map(model => model.trim())
    .filter(Boolean);

  return [...new Set([DEFAULT_MODEL, ...configuredFallbacks, ...DEFAULT_FALLBACK_MODELS])];
};

const isQuotaError = (error) => {
  const message = error?.message || '';
  return (
    error?.status === 429 ||
    message.includes('429') ||
    /quota|rate limit|too many requests/i.test(message)
  );
};

const isRetryableModelError = (error) => {
  const message = error?.message || '';
  return (
    (error?.status === 400 || error?.status === 404) &&
    /model|not found|not supported/i.test(message)
  );
};

const isTransientAIError = (error) => {
  const message = error?.message || '';
  return (
    [408, 429, 500, 502, 503, 504].includes(Number(error?.status)) ||
    /timeout|temporar|overload|unavailable|high demand|rate limit|quota|too many requests/i.test(message)
  );
};

const writeDebugLog = (fileName, data) => {
  try {
    fs.writeFileSync(path.join(__dirname, '..', fileName), JSON.stringify(data, null, 2));
  } catch (logError) {
    console.warn(`Unable to write ${fileName}:`, logError.message);
  }
};

// Helper to clean JSON response
const cleanJsonResponse = (text) => {
  try {
    // Remove markdown code blocks
    text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    
    const firstBrace = text.indexOf('{');
    const firstBracket = text.indexOf('[');
    let startIndex = -1;
    
    if (firstBrace !== -1 && firstBracket !== -1) {
      startIndex = Math.min(firstBrace, firstBracket);
    } else if (firstBrace !== -1) {
      startIndex = firstBrace;
    } else if (firstBracket !== -1) {
      startIndex = firstBracket;
    }
    
    if (startIndex === -1) return text.trim();
    
    const lastBrace = text.lastIndexOf('}');
    const lastBracket = text.lastIndexOf(']');
    const endIndex = Math.max(lastBrace, lastBracket);
    
    if (endIndex !== -1) {
      return text.substring(startIndex, endIndex + 1);
    }
    return text.trim();
  } catch (e) {
    return text.trim();
  }
};

// Helper to generate content from Gemini
const generateContent = async (prompt) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const missingKeyError = new Error('GEMINI_API_KEY is not defined in environment variables');
    missingKeyError.code = 'GEMINI_API_KEY_MISSING';
    throw missingKeyError;
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  let lastError = null;

  for (const modelName of getModelNames()) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      writeDebugLog('gemini_debug.log', { model: modelName, raw_text: text });
      return text;
    } catch (error) {
      lastError = error;
      writeDebugLog('gemini_error.log', {
        model: modelName,
        status: error?.status,
        message: error?.message,
        stack: error?.stack
      });

      if (!isTransientAIError(error) && !isRetryableModelError(error)) {
        break;
      }

      console.log(`Gemini model ${modelName} failed; trying fallback model if available.`);
    }
  }

  const wrappedError = new Error(`Failed to generate content from AI: ${lastError?.message || 'Unknown error'}`);
  wrappedError.cause = lastError;
  wrappedError.status = lastError?.status;
  wrappedError.code = lastError?.code;
  throw wrappedError;
};

module.exports = {
  cleanJsonResponse,
  generateContent,
  isQuotaError,
  isTransientAIError
};
