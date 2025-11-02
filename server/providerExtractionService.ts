import { invokeLLM } from "./_core/llm";

/**
 * Provider extraction service - uses AI to detect healthcare providers mentioned in documents
 */

export interface ExtractedProvider {
  providerName: string;
  providerType: "hospital" | "insurance" | "employer" | "attorney" | "other";
  specialty?: string;
  npiNumber?: string;
  contactInfo?: string;
  confidence: number;
}

/**
 * Extract healthcare providers from document text using AI
 * @param documentText - OCR-extracted text from the document
 * @param documentFileName - Name of the document for context
 * @returns Array of extracted providers with confidence scores
 */
export async function extractProvidersFromText(
  documentText: string,
  documentFileName: string
): Promise<ExtractedProvider[]> {
  try {
    // Truncate text if too long (keep first 8000 characters for context)
    const textToAnalyze = documentText.length > 8000 
      ? documentText.substring(0, 8000) + "..." 
      : documentText;

    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: `You are a medical document analyzer specializing in extracting healthcare provider information from legal case documents.

Your task is to identify ALL healthcare providers, physicians, facilities, and related entities mentioned in the document.

Extract the following types of providers:
1. **Hospitals/Medical Centers** - Hospital names, medical centers, clinics, imaging centers
2. **Physicians/Doctors** - Individual doctor names with specialties (Dr. John Smith, Orthopedic Surgery)
3. **Insurance Companies** - Health insurance, auto insurance, workers' comp carriers
4. **Employers** - Companies where the plaintiff worked (if mentioned in medical context)
5. **Attorneys** - Opposing counsel or other attorneys mentioned
6. **Other** - Physical therapy centers, chiropractors, pharmacies, labs, etc.

For each provider found, extract:
- **providerName**: Full name (e.g., "Dr. Michael Chen", "Cleveland Clinic Main Campus", "State Farm Insurance")
- **providerType**: One of: hospital, insurance, employer, attorney, other
- **specialty**: Medical specialty if applicable (e.g., "Orthopedic Surgery", "Physical Therapy", "Neurology")
- **npiNumber**: 10-digit National Provider Identifier if found
- **contactInfo**: Address, phone number, or other contact details if found
- **confidence**: Your confidence score from 0.0 to 1.0 (1.0 = very certain, 0.5 = moderate, 0.3 = low)

Guidelines:
- Look for letterheads, signatures, referral information, treatment notes
- Extract both the facility name AND individual physicians
- For physicians, always try to determine their specialty
- Be conservative with confidence scores - only use 0.9+ for very clear mentions
- Skip generic terms like "doctor", "hospital" without specific names
- Return empty array if no providers found

Return ONLY valid JSON array, no markdown formatting.`,
        },
        {
          role: "user",
          content: `Document: ${documentFileName}\n\nText:\n${textToAnalyze}`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "provider_extraction",
          strict: true,
          schema: {
            type: "object",
            properties: {
              providers: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    providerName: {
                      type: "string",
                      description: "Full name of the provider",
                    },
                    providerType: {
                      type: "string",
                      enum: ["hospital", "insurance", "employer", "attorney", "other"],
                      description: "Type of provider",
                    },
                    specialty: {
                      type: "string",
                      description: "Medical specialty if applicable",
                    },
                    npiNumber: {
                      type: "string",
                      description: "10-digit National Provider Identifier",
                    },
                    contactInfo: {
                      type: "string",
                      description: "Contact information (address, phone, etc.)",
                    },
                    confidence: {
                      type: "number",
                      description: "Confidence score from 0.0 to 1.0",
                    },
                  },
                  required: ["providerName", "providerType", "confidence"],
                  additionalProperties: false,
                },
              },
            },
            required: ["providers"],
            additionalProperties: false,
          },
        },
      },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      console.log("[Provider Extraction] No response from AI");
      return [];
    }

    const result = JSON.parse(content);
    const providers = result.providers || [];

    console.log(`[Provider Extraction] Found ${providers.length} providers in ${documentFileName}`);
    
    // Filter out low-confidence results (below 0.3)
    const filteredProviders = providers.filter((p: ExtractedProvider) => p.confidence >= 0.3);
    
    console.log(`[Provider Extraction] ${filteredProviders.length} providers after confidence filtering`);

    return filteredProviders;

  } catch (error) {
    console.error("[Provider Extraction] Error extracting providers:", error);
    return [];
  }
}

/**
 * Deduplicate providers by name (case-insensitive)
 * Keeps the provider with the highest confidence score
 */
export function deduplicateProviders(providers: ExtractedProvider[]): ExtractedProvider[] {
  const providerMap = new Map<string, ExtractedProvider>();

  for (const provider of providers) {
    const normalizedName = provider.providerName.toLowerCase().trim();
    
    const existing = providerMap.get(normalizedName);
    if (!existing || provider.confidence > existing.confidence) {
      providerMap.set(normalizedName, provider);
    }
  }

  return Array.from(providerMap.values());
}
