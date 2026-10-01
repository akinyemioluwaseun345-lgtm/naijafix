import { NextResponse } from "next/server";
import { Type } from "@google/genai";
import { z } from "zod";

import { gemini } from "@/lib/gemini";
import type { NaijaFixAnalysisResponse } from "@/lib/naijafix-types";

const inputSchema = z.object({
  category: z.string().trim().min(1, "Category is required."),
  message: z.string().trim().min(1, "Message is required."),
});

const analysisSchema = z.object({
  problem: z.string(),
  summary: z.string(),
  missingInformation: z.array(z.string()),
  nextQuestion: z.string().nullable(),
  recommendedActions: z.array(z.string()),
  evidence: z.array(z.string()),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();

    const parsedInput = inputSchema.safeParse(body);

    if (!parsedInput.success) {
      return NextResponse.json(
        {
          error: "Invalid request.",
          details: parsedInput.error.issues,
        },
        { status: 400 }
      );
    }

    const { category, message } = parsedInput.data;

    const prompt = `
You are NaijaFix, an AI-powered problem-resolution assistant.

The user is in Nigeria and is describing a problem involving a
consumer transaction, payment, purchase, delivery, service, or another
everyday issue.

Selected category:
${category}

User's message:
${message}

Your job is to:
1. Understand and restate the user's problem clearly.
2. Give a concise plain-language summary.
3. Identify information that is still missing.
4. Ask the single most useful next question.
5. Recommend practical next steps.
6. Identify evidence the user should gather.

Important safety rules:
- Do not claim to be a lawyer, bank, police authority, regulator, or
  other official body.
- Do not guarantee that money or property will be recovered.
- Do not invent specific laws, policies, deadlines, phone numbers,
  escalation procedures, or official requirements.
- Do not present uncertain information as fact.
- Give general practical guidance based only on the information
  provided.
- If important information is missing, say so.
- If no further question is needed, return null for nextQuestion.
`;

    const response = await gemini.models.generateContent({
      // The lowest/lightest active model
      model: "gemini-3.5-flash-lite", 
      contents: prompt,
    
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            problem: {
              type: Type.STRING,
              description:
                "A clear restatement of the user's problem.",
            },
            summary: {
              type: Type.STRING,
              description:
                "A concise plain-language summary of the situation.",
            },
            missingInformation: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
              },
              description:
                "Information still needed to move the case forward.",
            },
            nextQuestion: {
              type: Type.STRING,
              nullable: true,
              description:
                "The single most useful follow-up question, or null if no more information is needed.",
            },
            recommendedActions: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
              },
              description:
                "Practical actions the user can take now.",
            },
            evidence: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
              },
              description:
                "Documents, screenshots, records, or proof the user should gather.",
            },
          },
          required: [
            "problem",
            "summary",
            "missingInformation",
            "nextQuestion",
            "recommendedActions",
            "evidence",
          ],
        },
      },
    });

    const text = response.text?.trim();

    if (!text) {
      return NextResponse.json(
        { error: "Gemini returned an empty response." },
        { status: 500 }
      );
    }

    let parsedModelResponse: unknown;

    try {
      parsedModelResponse = JSON.parse(text);
    } catch {
      return NextResponse.json(
        { error: "Gemini returned invalid JSON." },
        { status: 500 }
      );
    }

    const validatedResponse =
      analysisSchema.safeParse(parsedModelResponse);

    if (!validatedResponse.success) {
      return NextResponse.json(
        {
          error: "Gemini returned an unexpected response format.",
          details: validatedResponse.error.issues,
        },
        { status: 500 }
      );
    }

    const result: NaijaFixAnalysisResponse =
      validatedResponse.data;

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("NaijaFix AI analysis error:", error);

    return NextResponse.json(
      {
        error: "Unable to analyze the case right now.",
      },
      { status: 500 }
    );
  }
}