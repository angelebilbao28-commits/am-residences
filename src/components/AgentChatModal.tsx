import { useEffect, useRef, useState } from "react";
import { Phone, Send, X } from "lucide-react";
import { supabase, type AgentRecord, type PropertyRecord } from "../lib/supabase";
import { formatPHP } from "../lib/format";

interface ChatMessage {
  id: string;
  sender: "agent" | "user";
  text: string;
  time: string;
}

interface AgentChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  agent: AgentRecord | null;
  property: PropertyRecord | null;
  userId?: string | null;
  userName?: string | null;
  userEmail?: string | null;
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString("en-PH", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AgentChatModal({
  isOpen,
  onClose,
  agent,
  property,
  userId,
  userName,
  userEmail,
}: AgentChatModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen || !agent) return;
    const greeting = property
      ? `Hello! I am ${agent.name}. I can answer any questions about ${property.name} (${formatPHP(
          property.price
        )}). How may I assist you today?`
      : `Hello! I am ${agent.name}, ${agent.title} at AM Residences. How may I assist you today?`;

    setMessages([
      {
        id: "init-1",
        sender: "agent",
        text: greeting,
        time: nowTimeLabel(),
      },
    ]);
    setInput("");
  }, [isOpen, agent?.agent_id, property?.property_id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!isOpen || !agent) return null;

  const buildAgentReply = (question: string): string => {
    const q = question.toLowerCase();
    if (q.includes("price") || q.includes("discount") || q.includes("cost")) {
      return property
        ? `${property.name} has a Total Contract Price of ${formatPHP(
            property.price
          )} with a Reservation Fee of ${formatPHP(
            property.reservation_fee
          )} (deductible from your down payment). Spot Cash and flexible Bank / Pag-IBIG financing terms are available.`
        : "Our residential properties start at PHP 3,200,000.00 with a standard PHP 50,000.00 reservation fee. Let me know which property you have in mind!";
    }
    if (q.includes("occupancy") || q.includes("ready") || q.includes("available")) {
      return property
        ? `${property.name} is currently marked "${property.status}". You may schedule an on-site viewing or submit an online reservation directly from the property page.`
        : "Available properties can be reserved online or scheduled for a private site tour.";
    }
    if (q.includes("viewing") || q.includes("visit") || q.includes("schedule")) {
      return `I would be glad to arrange a private viewing for you. You can pick your preferred date using the "Schedule a Property Viewing" button, or call me directly at ${agent.phone}.`;
    }
    if (q.includes("financing") || q.includes("loan") || q.includes("pag-ibig") || q.includes("bank")) {
      return "We support Cash Payment, Bank Financing (10%–50% down payment, 5–30 year terms), and Pag-IBIG Financing where eligible. Our team assists with bank pre-qualification once your reservation is submitted.";
    }
    return `Thank you for your message! I have noted your inquiry${
      property ? ` regarding ${property.name}` : ""
    }. You can also reach me directly at ${agent.phone} or ${agent.email}.`;
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
      time: nowTimeLabel(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    // Persist inquiry in Supabase (non-blocking for chat UX)
    supabase
      .from("agent_inquiries")
      .insert({
        user_id: userId ?? null,
        agent_id: agent.agent_id,
        property_id: property?.property_id ?? null,
        sender_name: userName || "AM Residences Visitor",
        sender_email: userEmail || "visitor@amresidences.com",
        message: trimmed,
      })
      .then(() => {});

    setTimeout(() => {
      const replyMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        sender: "agent",
        text: buildAgentReply(trimmed),
        time: nowTimeLabel(),
      };
      setMessages((prev) => [...prev, replyMsg]);
    }, 450);
  };

  const quickPrompts = [
    "What is the best price?",
    "Is it ready for occupancy?",
    "Can I schedule a viewing?",
    "What are the financing options?",
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D2427]/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Chat with ${agent.name}`}
    >
      <div className="w-full max-w-md rounded-3xl bg-white border border-[#E6B8C2] shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-scale-in">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E6B8C2]/60 bg-[#FFF0F5]/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative shrink-0">
              {agent.avatar ? (
                <img
                  src={agent.avatar}
                  alt={agent.name}
                  className="w-11 h-11 rounded-full object-cover border border-[#E6B8C2]"
                />
              ) : (
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center text-white font-semibold text-xs"
                  style={{ backgroundColor: agent.color || "#D87093" }}
                >
                  {agent.initials}
                </div>
              )}
              <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-lg font-semibold text-[#2D2427] truncate">
                {agent.name}
              </h3>
              <p className="text-[11px] text-[#8a7a7a] truncate">
                {agent.title}
                {property ? ` · ${property.name}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={`tel:${agent.phone}`}
              title={`Call ${agent.name}`}
              aria-label={`Call ${agent.name}`}
              className="w-9 h-9 rounded-full bg-[#FFF0F5] border border-[#E6B8C2] flex items-center justify-center text-[#880E4F] hover:bg-[#D87093] hover:text-white transition-colors"
            >
              <Phone className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat"
              className="w-9 h-9 rounded-full bg-[#FFF0F5] border border-[#E6B8C2] flex items-center justify-center text-[#880E4F] hover:bg-[#D87093] hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-white">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex items-start gap-2.5 ${
                m.sender === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {m.sender === "agent" && agent.avatar && (
                <img
                  src={agent.avatar}
                  alt={agent.name}
                  className="w-7 h-7 rounded-full object-cover border border-[#E6B8C2] shrink-0 mt-0.5"
                />
              )}
              <div
                className={`max-w-[80%] ${
                  m.sender === "user" ? "text-right" : "text-left"
                }`}
              >
                <div
                  className={`rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                    m.sender === "user"
                      ? "bg-[#880E4F] text-white rounded-br-sm"
                      : "bg-[#FFF0F5] text-[#2D2427] border border-[#E6B8C2]/70 rounded-tl-sm"
                  }`}
                >
                  {m.text}
                </div>
                <p className="text-[10px] text-[#8a7a7a] mt-1 px-1">{m.time}</p>
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {/* Quick Prompts */}
        <div className="px-4 py-2.5 border-t border-[#E6B8C2]/40 bg-[#FFF0F5]/40 flex gap-2 overflow-x-auto">
          {quickPrompts.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => sendMessage(qp)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-white border border-[#E6B8C2] text-[11px] font-medium text-[#880E4F] hover:bg-[#FFF0F5] transition-colors"
            >
              {qp}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-3.5 border-t border-[#E6B8C2]/60 bg-white flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a message..."
            className="input-field flex-1 rounded-full py-2.5 px-4 text-xs"
          />
          <button
            type="submit"
            aria-label="Send message"
            className="w-10 h-10 rounded-full bg-[#D87093] hover:bg-[#880E4F] text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
