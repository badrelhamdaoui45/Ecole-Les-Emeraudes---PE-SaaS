import { GoogleGenAI } from "@google/genai";

const getAIClient = () => {
  // In a real app, this should be securely handled. 
  // For this demo, we assume process.env.API_KEY is available.
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("Gemini API Key is missing.");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const generateSessionContent = async (topic: string, type: 'description' | 'quiz'): Promise<string> => {
  const ai = getAIClient();
  if (!ai) return "AI Service Unavailable (Missing API Key)";

  try {
    const model = 'gemini-2.5-flash';
    let prompt = "";
    
    if (type === 'description') {
      prompt = `Create a short, engaging description for a physical education session about "${topic}". Include 3 key learning objectives. Keep it under 150 words.`;
    } else {
      prompt = `Create 3 multiple choice exam questions for a PE class session about "${topic}". Include the correct answer. Format as simple text.`;
    }

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 } 
      }
    });
    
    return response.text || "No content generated.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Failed to generate content. Please try again.";
  }
};