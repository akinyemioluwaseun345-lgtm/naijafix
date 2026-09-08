"use client";

import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Send, ShieldAlert } from "lucide-react";
import Link from 'next/link';

function WorkflowPageContent() {
  const searchParams = useSearchParams();
  const category = searchParams.get('category') || 'problem';
  
  const categoryNames: Record<string, string> = {
    payment: "payment",
    purchase: "purchase",
    delivery: "delivery",
    service: "service",
    other: "problem",
  };

  const categoryName = categoryNames[category] || "problem";

  const [messages, setMessages] = useState([
    {
      role: 'ai',
      content: `Let's understand what happened with your ${categoryName}. Tell me what happened in your own words. You don't need to know exactly what the problem is â€” I'll help you figure that out.`,
    },
  ]);
  
  const [inputValue, setInputValue] = useState('');
  const [quickReplies, setQuickReplies] = useState<string[]>([]);
  const [showResolutionPlan, setShowResolutionPlan] = useState(false);
  const [showComplaint, setShowComplaint] = useState(false);
  const [caseSaved, setCaseSaved] = useState(false); // Step 1I state

  // New: case creation via /api/cases, tied to the first chat message
  const [caseId, setCaseId] = useState<string | null>(null);
  const [caseLoading, setCaseLoading] = useState(false);
  const [caseError, setCaseError] = useState<string | null>(null);

  const createCase = async (description: string) => {
    setCaseLoading(true);
    setCaseError(null);

    try {
      const title = `${categoryName.charAt(0).toUpperCase() + categoryName.slice(1)} issue: ${description.slice(0, 60)}${description.length > 60 ? '...' : ''}`;

      const res = await fetch('/api/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: categoryName,
          title,
          description,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || `Failed to create case (status ${res.status})`);
      }

      const created = await res.json();
      setCaseId(created.id);
    } catch (err) {
      setCaseError(
        err instanceof Error ? err.message : 'Something went wrong creating your case.'
      );
      setMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          content:
            "I couldn't save this case just now, but let's keep going â€” you can try saving again later.",
        },
      ]);
    } finally {
      setCaseLoading(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    
    const userMessage = inputValue.trim();

    setMessages((prev) => [
      ...prev, 
      { role: 'user', content: userMessage }
    ]);
    
    setInputValue('');

    if (!caseId && !caseLoading) {
      createCase(userMessage);
    }
    
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          content: "I understand. Let me narrow this down so I can recommend the right next step. Was your account actually debited?",
        },
      ]);
    
      setQuickReplies(["Yes", "No", "I'm not sure"]);
    }, 800);
  };

  const handleQuickReply = (reply: string) => {
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: reply },
    ]);
  
    setQuickReplies([]);
  
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          content:
            "Thanks. I have enough information to give you an initial assessment of this situation.",
        },
      ]);
  
      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            role: 'ai',
            content:
              "Based on what you've told me, this appears to be a payment transfer issue. Your next step should be to verify the transaction status and keep your payment evidence available.",
          },
        ]);
  
        setQuickReplies([
          "Show my resolution plan",
          "Tell me what evidence I need",
        ]);
      }, 700);
    }, 600);
  };

  const handleResolutionAction = (action: string) => {
    if (action === "Show my resolution plan") {
      setShowResolutionPlan(true);
      setQuickReplies([]);
    }

    if (action === "Tell me what evidence I need") {
      setMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          content:
            "For this type of payment issue, keep your transaction receipt, transaction reference, date and time of payment, amount paid, recipient details, and any relevant communication.",
        },
      ]);

      setQuickReplies([]);
    }
  };

  const handleGenerateComplaint = () => {
    setShowComplaint(true);
  };

  // Step 1I: Save Case logic
  const handleSaveCase = () => {
    const newCase = {
      id: `NF-${Date.now().toString().slice(-6)}`,
      category: categoryName,
      title: "Payment Transfer Issue",
      status: "Open",
      createdAt: new Date().toISOString(),
    };

    const existingCases = JSON.parse(
      localStorage.getItem("naijafix-cases") || "[]"
    );

    localStorage.setItem(
      "naijafix-cases",
      JSON.stringify([...existingCases, newCase])
    );

    setCaseSaved(true);
  };

  return (
    <main className="min-h-screen bg-[#09090b] text-zinc-50 flex flex-col items-center p-6 selection:bg-blue-500/30">
      
      {/* Header */}
      <header className="w-full max-w-3xl flex justify-between items-center mb-8 mt-4">
        <Link href="/" className="text-zinc-400 hover:text-zinc-50 flex items-center transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Link>
        <div className="flex items-center gap-2 text-sm font-medium text-zinc-300 bg-zinc-900/50 px-4 py-2 rounded-full border border-zinc-800">
          <ShieldAlert className="w-4 h-4 text-blue-500" />
          Secure Session
        </div>
      </header>

      {/* Chat / Resolution Card Interface */}
      <Card className="w-full max-w-3xl flex-1 max-h-[75vh] flex flex-col bg-zinc-900/40 border-zinc-800 backdrop-blur-xl overflow-hidden shadow-2xl">
        
        {showResolutionPlan ? (
          <div className="p-6 md:p-8 overflow-y-auto flex-1">
            <div className="mb-8">
              <p className="text-xs font-semibold tracking-widest text-blue-500 uppercase mb-2">
                Initial Assessment
              </p>
              <h1 className="text-3xl font-bold text-zinc-100 mb-3">
                Payment Transfer Issue
              </h1>
              <p className="text-zinc-400 leading-relaxed">
                Based on the information provided, your account appears to have
                been debited while the recipient has not confirmed receiving the
                payment.
              </p>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/50 p-5">
                <h2 className="font-semibold text-zinc-100 mb-2">
                  What you should do
                </h2>
                <ol className="space-y-3 text-sm text-zinc-400">
                  <li><span className="text-blue-500 font-semibold">01.</span> Verify the transaction status.</li>
                  <li><span className="text-blue-500 font-semibold">02.</span> Keep your transaction evidence.</li>
                  <li><span className="text-blue-500 font-semibold">03.</span> Contact the relevant payment provider.</li>
                </ol>
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/50 p-5">
                <h2 className="font-semibold text-zinc-100 mb-2">
                  Evidence to keep
                </h2>
                <ul className="space-y-2 text-sm text-zinc-400">
                  <li>âœ“ Transaction receipt</li>
                  <li>âœ“ Transaction reference</li>
                  <li>âœ“ Date and time</li>
                  <li>âœ“ Recipient details</li>
                  <li>âœ“ Relevant messages or communication</li>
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
                    <h2 className="text-lg font-semibold text-zinc-100">
                      Payment Issue
                    </h2>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="border-zinc-700 bg-transparent text-zinc-300 hover:text-white"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `Subject: Payment Transaction Issue\n\nDear Support Team,\n\nI am writing to report an issue with a payment transaction.\n\nThe transaction was made successfully and my account was debited, however, the recipient has not confirmed receiving the funds.\n\nI have retained the relevant transaction information and can provide the transaction reference, receipt, date, time, and recipient details for verification.\n\nPlease investigate this transaction and advise me on the appropriate next steps.\n\nThank you.`
                      );
                    }}
                  >
                    Copy
                  </Button>
                </div>

                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 text-sm text-zinc-300 leading-7 whitespace-pre-line">
                  {`Subject: Payment Transaction Issue

Dear Support Team,

I am writing to report an issue with a payment transaction.

The transaction was made successfully and my account was debited, however, the recipient has not confirmed receiving the funds.

I have retained the relevant transaction information and can provide the transaction reference, receipt, date, time, and recipient details for verification.

Please investigate this transaction and advise me on the appropriate next steps.

Thank you.`}
                </div>
              </div>
            )}

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Button 
                className="bg-blue-600 hover:bg-blue-700"
                onClick={handleGenerateComplaint}
              >
                Generate Complaint
              </Button>
              
              {/* Step 1I: Save Case Button */}
              <Button
                variant="outline"
                className="border-zinc-700 bg-transparent text-zinc-300 hover:text-white"
                onClick={handleSaveCase}
                disabled={caseSaved}
              >
                {caseSaved ? "Case Saved âœ“" : "Save Case"}
              </Button>

              <Button
                variant="outline"
                className="border-zinc-700 bg-transparent text-zinc-300 hover:text-white"
                onClick={() => setShowResolutionPlan(false)}
              >
                Back to conversation
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {messages.map((msg, index) => (
                <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-2xl px-5 py-4 ${
                    msg.role === 'user' 
                      ? 'bg-blue-600 text-white rounded-br-sm' 
                      : 'bg-zinc-800/80 text-zinc-200 rounded-bl-sm border border-zinc-700/50'
                  }`}>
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
            </div>

            <div className="p-4 border-t border-zinc-800/50 bg-zinc-950/50">
              <form onSubmit={handleSend} className="flex gap-3 relative">
                <Input 
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Type your explanation here..." 
                  className="flex-1 bg-zinc-900 border-zinc-700 text-zinc-100 h-14 px-5 rounded-full focus-visible:ring-blue-500 focus-visible:ring-offset-0 placeholder:text-zinc-500 text-base"
                />
                <Button 
                  type="submit" 
                  size="icon"
                  className="h-14 w-14 rounded-full bg-blue-600 hover:bg-blue-700 transition-colors shrink-0"
                >
                  <Send className="w-5 h-5 text-white" />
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
          Loading your case...
        </main>
      }
    >
      <WorkflowPageContent />
    </Suspense>
  );
}
