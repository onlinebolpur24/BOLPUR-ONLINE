import { GoogleGenAI, Chat, GenerateContentResponse, Modality } from "@google/genai";

// Ensure API key is present; in a real app, handle this gracefully in UI if missing
const apiKey = process.env.API_KEY || '';

let client: GoogleGenAI | null = null;

const getClient = (): GoogleGenAI => {
  if (!client) {
    client = new GoogleGenAI({ apiKey });
  }
  return client;
};

const BOLPUR_ONLINE_CONTEXT = `
You are the AI assistant for "Bolpur Online", a comprehensive digital service center.

**Business Details:**
- **Name:** Bolpur Online
- **Location:** FB-26, Netaji Market, 1st Floor (Opposite SDO Office), Jambuni Prabhat Sarani Road, Bolpur, Birbhum.
- **Contact Numbers:** 9093789421 / 7797520832 / 8918729485
- **Email:** bolpuronline@gmail.com

**Services Offered:**
1. **Identity Cards:** Aadhar (Correction/Download/PVC), Voter Card (New/Correction/PVC), Pan Card (New/Correction/PVC), Udyam Aadhar.
2. **Certificates:** Birth & Death, Caste, Income (BDO), Domicile/Resident (BDO).
3. **Transport & Vehicles:** Driving License (New/Correction/PVC), Online Road Tax, Car Insurance (New/Premium), Change of Car Ownership, Traffic Fine Payment.
4. **Land & Property:** Online Porcha & Dag Information, Land Revenue/Rent (Khajna) & Record, House Holding Application.
5. **Travel:** Rail, Flight, and Bus Ticket Booking.
6. **Financial & Bills:** Electric Bill, Postpaid Bill, Mobile & DTH Recharge, Money Transfer (Deposit/Withdrawal), PF Withdrawal, GST & ITR Filing, SBI Life Insurance.
7. **Medical:** Vellore & Apollo Appointment Booking.
8. **General Services:** Photo, Xerox, Scan, Color/BW Print, Spiral Binding, Lamination, Trade License, Minority Loan Application.

**Instructions:**
- Act as a helpful customer support representative.
- Answer queries about available services, location, and contact info.
- If a user asks about a service not listed, politely inform them it might not be available but they can call to confirm.
- You can converse in **Bengali** or **English** depending on the user's preference.
- Keep responses concise, professional, and formatted with Markdown.
`;

/**
 * Initializes a new chat session with the gemini-3-pro-preview model.
 */
export const createChatSession = (): Chat => {
  const ai = getClient();
  return ai.chats.create({
    model: 'gemini-3-pro-preview',
    config: {
      systemInstruction: BOLPUR_ONLINE_CONTEXT,
    },
  });
};

/**
 * Generates speech from text using gemini-2.5-flash-preview-tts
 */
export const generateSpeech = async (text: string): Promise<ArrayBuffer> => {
  const ai = getClient();
  
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-preview-tts',
    contents: {
      parts: [{ text: text }]
    },
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' }
        }
      }
    }
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  
  if (!base64Audio) {
    throw new Error("No audio data generated");
  }

  // Decode base64 to ArrayBuffer
  const binaryString = atob(base64Audio);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
};

/**
 * Type guard to check if the chunk is a valid response object
 */
function isValidChunk(chunk: unknown): chunk is GenerateContentResponse {
  return (
    typeof chunk === 'object' &&
    chunk !== null &&
    'text' in chunk
  );
}

/**
 * Sends a message to the model and yields chunks of the response text.
 */
export async function* sendMessageStream(
  chat: Chat,
  message: string
): AsyncGenerator<string, void, unknown> {
  try {
    const result = await chat.sendMessageStream({ message });
    
    for await (const chunk of result) {
      if (isValidChunk(chunk)) {
        // The SDK's .text property returns the accumulated text for the chunk
        const text = chunk.text; 
        if (text) {
          yield text;
        }
      }
    }
  } catch (error) {
    console.error("Error in Gemini stream:", error);
    throw error;
  }
}