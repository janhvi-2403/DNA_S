import { useState } from "react";
import { Brain, Mic, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Message {
  id: string;
  text: string;
  type: "user" | "ai";
  timestamp: Date;
}

export const AIOrb = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input,
      type: "user",
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsThinking(true);

    // Simulate AI response
    setTimeout(() => {
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: getAIResponse(input),
        type: "ai",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, aiMessage]);
      setIsThinking(false);
    }, 2000);
  };

  const getAIResponse = (userInput: string): string => {
    const responses = {
      "optimize": "Analyzing sequence for optimization opportunities. I'll enhance codon usage for better expression in your selected host organism.",
      "gc content": "Current GC content is 55%. Optimal range is 40-60% for most expression systems. Would you like me to adjust it?",
      "explain": "This codon substitution improves translation efficiency by replacing rare codons with more frequently used alternatives in your host organism.",
      "export": "I can export your optimized sequence in FASTA, CSV, JSON, or PDF format. Which would you prefer?",
      "hello": "Welcome to Codon Context AI! I'm your virtual lab assistant. I can help optimize gene sequences, analyze metrics, and explain molecular biology concepts.",
    };

    const key = Object.keys(responses).find(k => 
      userInput.toLowerCase().includes(k)
    );
    
    return key ? responses[key as keyof typeof responses] : 
      "I'm analyzing your request. How can I assist with your gene optimization project today?";
  };

  return (
    <div className="zone-center flex flex-col items-center justify-center h-full relative">
      {/* Central AI Orb */}
      <div className={`
        ai-orb w-32 h-32 flex items-center justify-center relative z-10
        ${isThinking ? 'ai-orb-thinking' : ''}
      `}>
        <Brain className="w-16 h-16 text-white" />
      </div>

      {/* Floating Messages */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
        {messages.slice(-3).map((message, index) => (
          <div
            key={message.id}
            className={`
              absolute animate-fade-in pointer-events-auto
              ${message.type === 'ai' ? 'left-4' : 'right-4'}
              ${index === 0 ? 'top-8' : index === 1 ? 'top-20' : 'top-32'}
            `}
          >
            <div className={`
              glass-panel p-3 max-w-xs
              ${message.type === 'ai' ? 'bg-cyan-500/10' : 'bg-purple-500/10'}
            `}>
              <p className="text-sm">{message.text}</p>
              <span className="text-xs text-muted-foreground">
                {message.timestamp.toLocaleTimeString()}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Command Input */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 w-full max-w-md">
        <div className="glass-panel p-4 space-y-3">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask me about optimization..."
              className="bg-transparent border-cyan-500/50 text-white placeholder-cyan-200/50"
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || isThinking}
              className="btn-primary px-3"
            >
              <Send className="w-4 h-4" />
            </Button>
            <Button className="btn-secondary px-3">
              <Mic className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="text-cyan-400">Try:</span>
            {["Optimize for yeast", "Show GC content", "Export PDF"].map(cmd => (
              <button
                key={cmd}
                onClick={() => setInput(cmd)}
                className="text-cyan-300 hover:text-cyan-100 transition-colors"
              >
                "{cmd}"
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};