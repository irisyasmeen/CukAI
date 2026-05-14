import { GoogleGenAI, Type } from "@google/genai";

let genAI: GoogleGenAI | null = null;

function getAI() {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY || import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("GEMINI_API_KEY is not set. AI features will be disabled.");
    }
    genAI = new GoogleGenAI({ apiKey: apiKey || "MISSING" });
  }
  return genAI;
}

export interface HSCodeSuggestion {
  code: string;
  description: string;
  reason: string;
  dutyRate: number;
  sstRate: number;
  requirements?: string[];
}

export interface CustomsRisk {
  type: "warning" | "error" | "info";
  message: string;
  prevention: string;
}

export const CustomsAIService = {
  async suggestHSCode(query: string): Promise<HSCodeSuggestion[]> {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Perform a Malaysian HS code search for the following query: "${query}". 
      The query might be a product name, a keyword, a partial HS code, or a full 10-digit HS code.
      Return a JSON array of top suggestions. For each suggestion, provide:
      - code: 10-digit HS code
      - description: Precise and detailed classification description as per Malaysian Customs Tariff
      - reason: Explain why this specific classification is recommended
      - dutyRate: Current Import duty rate (%)
      - sstRate: Sales Tax (SST) rate (%)
      - requirements: Array of specific permit requirements (e.g., "SIRIM permit required", "MAQIS inspection", "MCMC Approval")
      - tradeAgreements: Array of trade agreements this code qualifies for (e.g., "ACFTA", "RCEP", "CPTPP", "ATIGA")`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              code: { type: Type.STRING },
              description: { type: Type.STRING },
              reason: { type: Type.STRING },
              dutyRate: { type: Type.NUMBER },
              sstRate: { type: Type.NUMBER },
              requirements: { 
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              tradeAgreements: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ["code", "description", "reason", "dutyRate", "sstRate"],
          },
        },
      },
    });

    try {
      return JSON.parse(response.text || "[]");
    } catch (e) {
      console.error("Failed to parse HS code suggestions", e);
      return [];
    }
  },

  async explainCalculation(calcData: any, language: "en" | "bm" = "en") {
    const ai = getAI();
    const prompt = `Explain the import tax calculation for ${calcData.productName} (HS Code: ${calcData.hsCode}) from ${calcData.countryOrigin}. CIF Value: MYR ${calcData.cifValue}. Import Duty: MYR ${calcData.importDutyAmount}. SST: MYR ${calcData.sstAmount}. Total: MYR ${calcData.totalLandedCost}. Explain in ${language === "en" ? "English" : "Bahasa Melayu"} in a friendly, conversational "Explain Like Human" mode.`;
    
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });

    return response.text || "";
  },

  async checkCompliance(calcData: any): Promise<CustomsRisk[]> {
     const ai = getAI();
     const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Check customs compliance for importing ${calcData.productName} (HS: ${calcData.hsCode}) to Malaysia from ${calcData.countryOrigin}. Identify required permits (SIRIM, MAQIS, MCMC, etc.) or restrictions.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              type: { type: Type.STRING, enum: ["warning", "error", "info"] },
              message: { type: Type.STRING },
              prevention: { type: Type.STRING },
            },
            required: ["type", "message", "prevention"],
          },
        },
      },
    });

    try {
      return JSON.parse(response.text || "[]");
    } catch (e) {
      return [];
    }
  },

  async scanInvoice(base64Image: string) {
     const ai = getAI();
     const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        { text: "Extract invoice details from this image for Malaysian customs declaration. We need: Product Name, Unit Price, Quantity, Currency, Total Value, Seller Country." },
        { inlineData: { mimeType: "image/jpeg", data: base64Image } }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            productName: { type: Type.STRING },
            unitPrice: { type: Type.NUMBER },
            quantity: { type: Type.NUMBER },
            currency: { type: Type.STRING },
            totalValue: { type: Type.NUMBER },
            originCountry: { type: Type.STRING },
          },
        },
      },
    });

    try {
      return JSON.parse(response.text || "null");
    } catch (e) {
      return null;
    }
  },

  async validateExemption(exemptionNumber: string, hsCode: string) {
     const ai = getAI();
     const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Validate Malaysian tax exemption certificate #${exemptionNumber} for HS Code ${hsCode}. Determine if it's a valid LMW, Sales Tax Exemption (Schedule C), or MIDA exemption. Return a JSON object with:
      - isValid: boolean
      - type: string (e.g., 'MIDA', 'LMW', 'SST-C')
      - dutyReduction: number (percentage to reduce)
      - sstReduction: number (percentage to reduce)
      - message: string (explanation)`,
       config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isValid: { type: Type.BOOLEAN },
            type: { type: Type.STRING },
            dutyReduction: { type: Type.NUMBER },
            sstReduction: { type: Type.NUMBER },
            message: { type: Type.STRING },
          },
          required: ["isValid", "type", "dutyReduction", "sstReduction", "message"]
        },
      },
    });

    try {
      return JSON.parse(response.text || "null");
    } catch (e) {
      return { isValid: false, message: "Verification failed" };
    }
  }
};
