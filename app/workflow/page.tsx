
"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  ArrowLeft,
  Send,
  ShieldAlert,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import type { NaijaFixAnalysisResponse } from "@/lib/naijafix-types";

type Message = {
  role: "user" | "assistant";
  content: string;
};

const ASSISTANT_FALLBACK =
  "Thank you. I have all the details I need. We can now proceed to your case report.";

async function requestJson<T>(url: string, options: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(url, options);
  } catch (error) {
    console.error("Chat request failed:", error);
    throw new Error(
      "Unable to reach the chat service. Check your connection and try again."
    );
  }

  const text = await response.text();
  let data: { error?: unknown } = {};

  if (text) {
    try {
      const parsed: unknown = JSON.parse(text);

      data =
        typeof parsed === "object" && parsed !== null
          ? (parsed as { error?: unknown })
          : {};
    } catch (error) {
      console.error("Chat response was not valid JSON:", error);
    }
  }

  if (!response.ok) {
    const message = typeof data.error === "string"
      ? data.error
      : `Chat request failed (${response.status} ${response.statusText}).`;
      
    throw new Error(message);
  }

  return data as T;
}

function WorkflowPageContent() {
  const searchParams = useSearchParams();
  const category = searchParams.get("category") || "problem";

  const categoryNames: Record<string, string> = {
    payment: "payment",
    purchase: "purchase",
    delivery: "delivery",
    service: "service",
    other: "problem",
  };

  const categoryName = categoryNames[category] || "problem";

  const initialGreeting = `Let's understand what happened with your ${categoryName}. Tell me what happened in your own words. You don't need to know exactly what the problem is — I'll help you figure that out.`;

  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: initialGreeting,
    },
  ]);

  const [inputValue, setInputValue] = useState("");
  const [quickReplies, setQuickReplies] = useState<string[]>([]);
  const [showResolutionPlan, setShowResolutionPlan] = useState(false);
  const [showComplaint, setShowComplaint] = useState(false);
  
  // Stores the latest structured data from Gemini
  const [latestAnalysis, setLatestAnalysis] =
    useState<NaijaFixAnalysisResponse | null>(null);

  const [caseId, setCaseId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const caseIdRef = useRef<string | null>(null);

  async function createCase(initialDescription: string): Promise<string> {
    if (caseIdRef.current) {
      return caseIdRef.current;
    }

    const data = await requestJson<{ id?: string }>("/api/cases", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        category,
        title: `${categoryName.charAt(0).toUpperCase() + categoryName.slice(1)} Issue`,
        description: initialDescription,
      }),
    });

    if (!data?.id) {
      throw new Error("Case was created but no case ID was returned.");
    }

    caseIdRef.current = data.id;
    setCaseId(data.id);

    return data.id;
  }

  async function persistMessage(
    activeCaseId: string,
    role: "user" | "assistant",
    content: string
  ) {
    // Persist chat roles using the API-supported "user" and "assistant" values
    return requestJson(
      `/api/cases/${activeCaseId}/messages`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          role,
          content,
        }),
      }
    );
  }

  async function addAssistantMessage(
    activeCaseId: string,
    content: string
  ) {
    // Final safety check so an empty assistant message can never reach
    // the chat state or database.
    const assistantReply = content.trim() || ASSISTANT_FALLBACK;

    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        content: assistantReply,
      },
    ]);

    await persistMessage(
      activeCaseId,
      "assistant",
      assistantReply
    );
  }

  // Common function to fetch analysis from Gemini
  async function fetchAIAnalysis(messageText: string) {
    return requestJson<NaijaFixAnalysisResponse>("/api/ai/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        category,
        message: messageText,
      }),
    });
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();

    const userMessage = inputValue.trim();

    if (!userMessage || isSaving) return;

    setError(null);
    setInputValue("");
    setIsSaving(true);

    try {
      const activeCaseId = await createCase(userMessage);

      await persistMessage(activeCaseId, "user", userMessage);

      setMessages((prev) => [
        ...prev,
        {
          role: "user",
          content: userMessage,
        },
      ]);

      // Call Gemini
      const result = await fetchAIAnalysis(userMessage);

      // Keep the full structured Gemini response hidden from the chat UI.
      setLatestAnalysis(result);

      // ONLY nextQuestion is shown in the assistant chat bubble.
      const assistantReply =
        result.nextQuestion || ASSISTANT_FALLBACK;

      await addAssistantMessage(
        activeCaseId,
        assistantReply
      );

      // Generate dynamic quick replies
      const replies: string[] = [];

      if (result.nextQuestion?.trim()) {
        replies.push("Yes", "No", "I'm not sure");
      }

      replies.push(
        "Show my resolution plan",
        "Tell me what evidence I need"
      );

      setQuickReplies(replies);
    } catch (err) {
      setInputValue(userMessage);
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleQuickReply(reply: string) {
    if (isSaving) return;

    setError(null);
    setIsSaving(true);
    setQuickReplies([]);

    try {
      const activeCaseId = caseIdRef.current;

      if (!activeCaseId) {
        throw new Error(
          "Your case hasn't been created yet. Please describe your problem first."
        );
      }

      await persistMessage(activeCaseId, "user", reply);

      setMessages((prev) => [
        ...prev,
        {
          role: "user",
          content: reply,
        },
      ]);

      // Call Gemini with the follow-up answer
      const result = await fetchAIAnalysis(reply);

      // Keep the full structured Gemini response hidden from the chat UI.
      setLatestAnalysis(result);

      // ONLY nextQuestion is shown in the assistant chat bubble.
      const assistantReply =
        result.nextQuestion || ASSISTANT_FALLBACK;

      await addAssistantMessage(
        activeCaseId,
        assistantReply
      );

      const replies: string[] = [];

      if (result.nextQuestion?.trim()) {
        replies.push("Yes", "No", "I'm not sure");
      }

      replies.push(
        "Show my resolution plan",
        "Tell me what evidence I need"
      );

      setQuickReplies(replies);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleResolutionAction(action: string) {
    if (isSaving) return;

    const activeCaseId = caseIdRef.current;

    if (!activeCaseId) {
      setError(
        "No active case was found. Please describe your problem first."
      );
      return;
    }

    setQuickReplies([]);

    if (action === "Show my resolution plan") {
      setShowResolutionPlan(true);
      return;
    }

    if (action === "Tell me what evidence I need") {
      // Pull evidence dynamically from the hidden structured Gemini response
      const evidenceList = latestAnalysis?.evidence?.length 
        ? latestAnalysis.evidence.join(", ") 
        : "relevant receipts, reference numbers, and dates";
        
      const evidenceMessage = `For this issue, you should gather the following evidence: ${evidenceList}.`;

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: evidenceMessage,
        },
      ]);

      try {
        setIsSaving(true);

        await persistMessage(
          activeCaseId,
          "assistant",
          evidenceMessage
        );
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to save the evidence guidance."
        );
      } finally {
        setIsSaving(false);
      }
    }
  }

  function handleGenerateComplaint() {
    setShowComplaint(true);
  }

  async function handleCopyComplaint() {
    const problemText =
      latestAnalysis?.problem || `${categoryName} issue`;

    const summaryText =
      latestAnalysis?.summary ||
      "I encountered an unresolved issue requiring your investigation.";

    const complaint = `Subject: Complaint Regarding ${problemText}

Dear Support Team,

I am writing to formally report an issue regarding my recent ${categoryName}.

Summary: ${summaryText}

Please investigate this matter and advise me on the appropriate resolution steps.

Thank you.`;

    try {
      await navigator.clipboard.writeText(complaint);
    } catch {
      setError("Unable to copy the complaint.");
    }
  }

  return (
    <main className="min-h-screen bg-[#09090b] text-zinc-50 flex flex-col items-center p-6 selection:bg-blue-500/30">
      {/* Header */}
      <header className="w-full max-w-3xl flex justify-between items-center mb-8 mt-4">
        <Link
          href="/"
          className="text-zinc-400 hover:text-zinc-50 flex items-center transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Link>

        <div className="flex items-center gap-2 text-sm font-medium text-zinc-300 bg-zinc-900/50 px-4 py-2 rounded-full border border-zinc-800">
          <ShieldAlert className="w-4 h-4 text-blue-500" />
          Secure Session
        </div>
      </header>

      {/* Main Interface */}
      <Card className="w-full max-w-3xl flex-1 max-h-[75vh] flex flex-col bg-zinc-900/40 border-zinc-800 backdrop-blur-xl overflow-hidden shadow-2xl">
        {showResolutionPlan ? (
          <div className="p-6 md:p-8 overflow-y-auto flex-1">
            <div className="mb-8">
              <p className="text-xs font-semibold tracking-widest text-blue-500 uppercase mb-2">
                Initial Assessment
              </p>

              <h1 className="text-3xl font-bold text-zinc-100 mb-3 capitalize">
                {latestAnalysis?.problem || `${categoryName} Issue`}
              </h1>

              <p className="text-zinc-400 leading-relaxed">
                {latestAnalysis?.summary ||
                  "Review your personalized resolution plan below."}
              </p>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/50 p-5">
                <h2 className="font-semibold text-zinc-100 mb-2">
                  What you should do
                </h2>

                <ol className="space-y-3 text-sm text-zinc-400">
                  {latestAnalysis?.recommendedActions?.map(
                    (action, idx) => (
                      <li key={idx}>
                        <span className="text-blue-500 font-semibold">
                          0{idx + 1}.
                        </span>{" "}
                        {action}
                      </li>
                    )
                  ) || (
                    <li>
                      <span className="text-blue-500 font-semibold">
                        01.
                      </span>{" "}
                      Verify the status.
                    </li>
                  )}
                </ol>
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/50 p-5">
                <h2 className="font-semibold text-zinc-100 mb-2">
                  Evidence to keep
                </h2>

                <ul className="space-y-2 text-sm text-zinc-400">
                  {latestAnalysis?.evidence?.map((item, idx) => (
                    <li key={idx}>✓ {item}</li>
                  )) || (
                    <li>
                      ✓ Relevant receipts and reference numbers
                    </li>
                  )}
                </ul>
              </div>
            </div>

            {showComplaint && (
              <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950/70 p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs font-semibold tracking-widest text-blue-500 uppercase mb-1">
                      Draft Complaint
                    </p>

                    <h2 className="text-lg font-semibold text-zinc-100 capitalize">
                      {latestAnalysis?.problem ||
                        `${categoryName} Issue`}
                    </h2>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="border-zinc-700 bg-transparent text-zinc-300 hover:text-white"
                    onClick={handleCopyComplaint}
                  >
                    Copy
                  </Button>
                </div>

                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 text-sm text-zinc-300 leading-7 whitespace-pre-line">
                  {`Subject: Complaint Regarding ${
                    latestAnalysis?.problem ||
                    `${categoryName} issue`
                  }

Dear Support Team,

I am writing to formally report an issue regarding my recent ${categoryName}.

Summary: ${
                    latestAnalysis?.summary ||
                    "I encountered an unresolved issue requiring your investigation."
                  }

Please investigate this matter and advise me on the appropriate resolution steps.

Thank you.`}
                </div>
              </div>
            )}

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Button
                className="bg-blue-600 hover:bg-blue-700"
                onClick={handleGenerateComplaint}
                disabled={isSaving}
              >
                Generate Complaint
              </Button>

              <Button
                variant="outline"
                className="border-zinc-700 bg-transparent text-zinc-300 hover:text-white"
                onClick={() => setShowResolutionPlan(false)}
                disabled={isSaving}
              >
                Back to conversation
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`flex ${
                    msg.role === "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-5 py-4 whitespace-pre-wrap ${
                      msg.role === "user"
                        ? "bg-blue-600 text-white rounded-br-sm"
                        : "bg-zinc-800/80 text-zinc-200 rounded-bl-sm border border-zinc-700/50"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}

              {quickReplies.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {quickReplies.map((reply) => (
                    <Button
                      key={reply}
                      variant="outline"
                      disabled={isSaving}
                      onClick={() => {
                        if (
                          reply === "Show my resolution plan" ||
                          reply === "Tell me what evidence I need"
                        ) {
                          handleResolutionAction(reply);
                        } else {
                          handleQuickReply(reply);
                        }
                      }}
                      className="border-zinc-700 bg-zinc-900/60 text-zinc-200 hover:bg-blue-600 hover:text-white hover:border-blue-600"
                    >
                      {reply}
                    </Button>
                  ))}
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                  {error}
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-zinc-800/50 bg-zinc-950/50">
              <form
                onSubmit={handleSend}
                className="flex gap-3 relative"
              >
                <Input
                  value={inputValue}
                  onChange={(e) =>
                    setInputValue(e.target.value)
                  }
                  placeholder="Type your explanation here..."
                  disabled={isSaving}
                  className="flex-1 bg-zinc-900 border-zinc-700 text-zinc-100 h-14 px-5 rounded-full focus-visible:ring-blue-500 focus-visible:ring-offset-0 placeholder:text-zinc-500 text-base"
                />

                <Button
                  type="submit"
                  size="icon"
                  disabled={isSaving}
                  className="h-14 w-14 rounded-full bg-blue-600 hover:bg-blue-700 transition-colors shrink-0"
                >
                  {isSaving ? (
                    <Loader2 className="w-5 h-5 text-white animate-spin" />
                  ) : (
                    <Send className="w-5 h-5 text-white" />
                  )}
                </Button>
              </form>
            </div>
          </>
        )}
      </Card>
    </main>
  );
}

export default function WorkflowPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#09090b] text-zinc-50 flex items-center justify-center">
          Loading your workflow...
        </main>
      }
    >
      <WorkflowPageContent />
    </Suspense>
  );
}