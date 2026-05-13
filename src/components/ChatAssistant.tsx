import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { MessageSquare, X, Send, Bot, User, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { GoogleGenAI } from "@google/genai";
import ReactMarkdown from "react-markdown";

const aiInstance = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export function ChatAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content: "Hello! I'm your Malaysia Customs AI Assistant. How can I help you today? You can ask me about HS codes, SST rates, or import procedures.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await aiInstance.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `You are a professional Malaysian Customs Assistant. Answer this query clearly and accurately: ${input}`,
      });
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: response.text || "I'm sorry, I couldn't process that request.",
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error(error);
      setMessages((prev) => [...prev, { id: "err", role: "assistant", content: "Sorry, I encountered an error. Please try again." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-8 right-8 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 40, filter: "blur(20px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.9, y: 40, filter: "blur(20px)" }}
            className="mb-6 w-[320px] md:w-[360px]"
          >
            <Card className="border-white/10 shadow-2xl bg-white/5 backdrop-blur-3xl overflow-hidden rounded-[2rem] border-2">
              <CardHeader className="flex flex-row items-center justify-between border-b border-white/5 p-4 bg-white/5">
                <CardTitle className="flex items-center gap-2 text-lg font-black text-white tracking-tight">
                  <div className="w-8 h-8 rounded-lg bg-teal-500/20 flex items-center justify-center">
                    <Bot className="h-5 w-5 text-teal-400" />
                  </div>
                  Customs AI
                </CardTitle>
                <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white hover:bg-white/5 rounded-full">
                  <X className="h-5 w-5" />
                </Button>
              </CardHeader>
              <CardContent className="p-0 bg-white/2">
                <ScrollArea className="h-[380px] p-4">
                  <div className="space-y-6">
                    {messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[88%] rounded-2xl p-4 text-[13px] leading-relaxed shadow-lg ${
                            m.role === "user"
                              ? "bg-gradient-to-br from-teal-500 to-blue-600 text-white rounded-tr-none"
                              : "bg-white/10 text-white font-medium border border-white/5 rounded-tl-none backdrop-blur-md"
                          }`}
                        >
                          <div className="markdown-body prose prose-sm prose-invert max-w-none">
                            <ReactMarkdown>{m.content}</ReactMarkdown>
                          </div>
                        </div>
                      </div>
                    ))}
                    {loading && (
                      <div className="flex justify-start">
                        <div className="bg-white/10 border border-white/5 backdrop-blur-md rounded-2xl rounded-tl-none p-4 animate-pulse flex items-center gap-3">
                           <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce" />
                           <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce delay-100" />
                           <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce delay-200" />
                           <span className="text-[10px] font-bold text-teal-500 uppercase tracking-widest ml-1">AI Thinking</span>
                        </div>
                      </div>
                    )}
                  </div>
                </ScrollArea>
                <div className="border-t border-white/5 p-4 bg-white/5">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSend();
                    }}
                    className="flex gap-3"
                  >
                    <Input
                      placeholder="Ask about HS codes, Duty rates..."
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      className="h-12 bg-white/5 border-white/10 text-white focus:ring-teal-400/50 rounded-xl px-4"
                    />
                    <Button type="submit" size="icon" className="h-12 w-12 bg-teal-500 hover:bg-teal-400 text-white rounded-xl shadow-lg shadow-teal-500/20">
                      <Send className="h-5 w-5" />
                    </Button>
                  </form>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <Button
        size="lg"
        onClick={() => setIsOpen(!isOpen)}
        className={`h-16 w-16 rounded-2xl shadow-2xl transition-all border-2 border-white/10 backdrop-blur-xl flex items-center justify-center group ${
          isOpen 
            ? "bg-white/10 text-white hover:bg-white/20 rotate-180" 
            : "bg-gradient-to-br from-teal-500 to-blue-600 text-white hover:scale-110 active:scale-95"
        }`}
      >
        {isOpen ? <X className="h-8 w-8" /> : (
          <div className="relative">
             <MessageSquare className="h-8 w-8" />
             <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-slate-900 group-hover:animate-ping" />
          </div>
        )}
      </Button>
    </div>
  );
}
