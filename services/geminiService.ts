import { GoogleGenAI, GenerateContentResponse, Type, FunctionDeclaration, Content } from "@google/genai";

// Function Declaration for Anomaly Detection
export const anomalyDetectionTool: FunctionDeclaration = {
  name: 'trigger_anomaly_email',
  description: 'Identifies a significant sales anomaly for a merchant and prepares an email notification. This should be triggered when purchase quantity increases or decreases dramatically.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      merchantName: {
        type: Type.STRING,
        description: 'The name of the merchant exhibiting the anomaly.',
      },
      previousQuantity: {
        type: Type.NUMBER,
        description: 'The merchant\'s typical or previous purchase quantity for a product.',
      },
      currentQuantity: {
        type: Type.NUMBER,
        description: 'The merchant\'s new, anomalous purchase quantity for the same product.',
      },
      changeDescription: {
        type: Type.STRING,
        description: 'A brief description of the change (e.g., "significant increase", "sharp decrease").',
      },
      details: {
          type: Type.STRING,
          description: 'A concise summary of the anomaly and its context, suitable for an email body.'
      },
      recipientEmail: {
        type: Type.STRING,
        description: "The recipient's email address for the notification. You must use the email address provided in the system context.",
      },
    },
    required: ['merchantName', 'previousQuantity', 'currentQuantity', 'changeDescription', 'details', 'recipientEmail'],
  },
};

// Main Service Class
class GeminiChatService {
    private ai: GoogleGenAI;
    
    constructor() {
        if (!process.env.API_KEY) {
            throw new Error("API_KEY environment variable not set.");
        }
        this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    }

    public async send(
        systemInstruction: string,
        contents: Content[]
    ): Promise<GenerateContentResponse> {
        const response = await this.ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents,
            config: {
                systemInstruction,
                tools: [{ functionDeclarations: [anomalyDetectionTool] }],
            },
        });
        return response;
    }
}

export const geminiService = new GeminiChatService();