import React, { useState, useRef, useEffect } from 'react';
import { Message } from './types';
import { createChatSession, sendMessageStream } from './services/geminiService';
import { MessageBubble } from './components/MessageBubble';
import { ChatInput } from './components/ChatInput';
import { Bot, Menu, Trash2, X, Loader2, Phone, MapPin, Briefcase, Mail, Calendar } from 'lucide-react';
import { Chat } from "@google/genai";

const SERVICE_SUGGESTIONS = [
  { label: "Identity Cards", query: "What services do you offer for Aadhar, Pan, and Voter cards?" },
  { label: "Bill Payments", query: "I need to pay bills or recharge my mobile/DTH." },
  { label: "Vehicle Services", query: "Tell me about car insurance and road tax services." },
  { label: "Land Records", query: "How can I get land records or online Porcha?" },
  { label: "Certificates", query: "Can you help with Birth, Death, or Caste certificates?" },
  { label: "Money Transfer", query: "Do you offer money transfer services?" },
];

const BOOKING_OPTIONS = [
  { label: "Rail Tickets", query: "I want to book a train ticket. What details do you need?" },
  { label: "Flight Tickets", query: "I want to book a flight. Please help me with the process." },
  { label: "Bus Tickets", query: "How can I book a bus ticket through Bolpur Online?" },
  { label: "Vellore Appointment", query: "I need to book an appointment for Vellore CMC. What is the procedure?" },
  { label: "Apollo Appointment", query: "I want to book an appointment at Apollo Hospital. Can you help?" },
];

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      content: "Welcome to Bolpur Online! \n\nI can assist you with Aadhar, Pan, Voter cards, Ticket booking, Bill payments, and many other online services. How can I help you today?",
      timestamp: new Date(),
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Persist the chat session across renders
  const chatSessionRef = useRef<Chat | null>(null);
  // Ref for auto-scrolling
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize chat on mount
  useEffect(() => {
    if (!chatSessionRef.current) {
      try {
        chatSessionRef.current = createChatSession();
      } catch (e) {
        console.error("Failed to initialize chat session", e);
      }
    }
  }, []);

  // Scroll to bottom on new messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSendMessage = async (content: string) => {
    if (!chatSessionRef.current) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date(),
    };

    // Add user message to UI
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    // Create a placeholder for the model response
    const modelMessageId = (Date.now() + 1).toString();
    const modelMessagePlaceholder: Message = {
      id: modelMessageId,
      role: 'model',
      content: '',
      timestamp: new Date(),
      isStreaming: true,
    };

    setMessages((prev) => [...prev, modelMessagePlaceholder]);

    try {
      const stream = sendMessageStream(chatSessionRef.current, content);
      let fullResponse = '';

      for await (const chunk of stream) {
        fullResponse += chunk;
        
        // Update the specific model message with accumulated content
        setMessages((prev) => 
          prev.map((msg) => 
            msg.id === modelMessageId 
              ? { ...msg, content: fullResponse } 
              : msg
          )
        );
      }

      // Finalize message
      setMessages((prev) => 
        prev.map((msg) => 
          msg.id === modelMessageId 
            ? { ...msg, isStreaming: false } 
            : msg
        )
      );

    } catch (error) {
      console.error("Chat error:", error);
      setMessages((prev) => 
        prev.map((msg) => 
          msg.id === modelMessageId 
            ? { 
                ...msg, 
                content: "I'm sorry, I encountered an error connecting to the service. Please try again later.",
                isError: true,
                isStreaming: false
              } 
            : msg
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleServiceClick = (query: string) => {
    handleSendMessage(query);
    setIsSidebarOpen(false);
  };

  const handleResetChat = () => {
    chatSessionRef.current = createChatSession();
    setMessages([{
      id: Date.now().toString(),
      role: 'model',
      content: "Chat reset. How can I help you with Bolpur Online services?",
      timestamp: new Date(),
    }]);
    setIsSidebarOpen(false);
  };

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans overflow-hidden">
      
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed md:relative inset-y-0 left-0 z-50
        w-72 bg-slate-900 text-slate-200 flex flex-col
        transform transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        shadow-xl md:shadow-none
      `}>
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-transparent rounded-lg flex items-center justify-center overflow-visible flex-shrink-0">
              <img 
                src="/logo.png" 
                onError={(e) => e.currentTarget.src = "https://placehold.co/150x150/FFFF00/FF0000?text=BOLPUR+ONLINE&font=roboto"}
                alt="Bolpur Online Logo" 
                className="w-full h-full object-contain drop-shadow-md"
              />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight text-white leading-tight">Bolpur Online</h1>
              <span className="text-xs text-emerald-400 font-medium"> by SK NOSIB</span>
            </div>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="md:hidden text-slate-400 hover:text-white">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 p-4 overflow-y-auto space-y-4 custom-scrollbar">
          
          {/* Status */}
          <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 shadow-sm">
            <div className="flex items-center justify-between">
               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">BOAi Assist</span>
               <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-medium bg-emerald-400/10 px-2 py-0.5 rounded-full border border-emerald-400/20">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span>
                Online
              </div>
            </div>
            <p className="text-[10px] text-slate-500 mt-2">Powered by BOLPUR ONLINE</p>
          </div>

          {/* Contact Info */}
          <div className="bg-slate-800/30 rounded-xl p-4 border border-slate-700/30 shadow-sm">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-700/30">
               <MapPin size={14} className="text-slate-400" />
               <h3 className="text-slate-300 font-semibold text-xs uppercase tracking-wide">Contact Info</h3>
            </div>
            <div className="space-y-3 pt-1">
               <div className="flex items-start gap-3">
                  <Phone size={14} className="mt-0.5 text-blue-400 shrink-0" />
                  <div className="flex flex-col gap-0.5 text-xs text-slate-400">
                    <a href="tel:9093789421" className="hover:text-white transition-colors">9093789421</a>
                    <a href="tel:7797520832" className="hover:text-white transition-colors">7797520832</a>
                    <a href="tel:8918729485" className="hover:text-white transition-colors">8918729485</a>
                  </div>
               </div>
               <div className="flex items-start gap-3">
                  <MapPin size={14} className="mt-0.5 text-red-400 shrink-0" />
                  <p className="text-xs text-slate-400 leading-relaxed">
                    FB-26, Netaji Market, 1st Floor, Opposite SDO Office, Bolpur, Birbhum, 731204
                  </p>
               </div>
               <div className="flex items-start gap-3">
                  <Mail size={14} className="mt-0.5 text-emerald-400 shrink-0" />
                  <a href="mailto:bolpuronline@gmail.com" className="text-xs text-slate-400 hover:text-white transition-colors truncate w-full">
                    bolpuronline@gmail.com
                  </a>
               </div>
            </div>
          </div>

          {/* Our Services */}
          <div className="bg-blue-900/10 rounded-xl p-4 border border-blue-500/20 shadow-sm">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-blue-500/20">
               <Briefcase size={14} className="text-blue-400" />
               <h3 className="text-blue-400 font-semibold text-xs uppercase tracking-wide">Our Services</h3>
            </div>
            <div className="flex flex-col gap-1">
              {SERVICE_SUGGESTIONS.map((service) => (
                 <button 
                   key={service.label}
                   onClick={() => handleServiceClick(service.query)}
                   className="text-left text-xs text-slate-400 hover:text-white hover:bg-blue-900/20 px-2 py-2 rounded-md transition-all duration-200 flex items-center gap-2 group"
                 >
                    <div className="w-1 h-1 rounded-full bg-blue-500 group-hover:bg-emerald-400 transition-colors"></div>
                    {service.label}
                 </button>
              ))}
            </div>
          </div>

          {/* Bookings */}
          <div className="bg-emerald-900/10 rounded-xl p-4 border border-emerald-500/20 shadow-sm">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-emerald-500/20">
               <Calendar size={14} className="text-emerald-400" />
               <h3 className="text-emerald-400 font-semibold text-xs uppercase tracking-wide">Bookings</h3>
            </div>
            <div className="flex flex-col gap-1">
              {BOOKING_OPTIONS.map((option) => (
                 <button 
                   key={option.label}
                   onClick={() => handleServiceClick(option.query)}
                   className="text-left text-xs text-slate-400 hover:text-white hover:bg-emerald-900/20 px-2 py-2 rounded-md transition-all duration-200 flex items-center gap-2 group"
                 >
                    <div className="w-1 h-1 rounded-full bg-emerald-500 group-hover:bg-blue-400 transition-colors"></div>
                    {option.label}
                 </button>
              ))}
            </div>
          </div>

        </div>

        <div className="p-4 border-t border-slate-800">
          <button 
            onClick={handleResetChat}
            className="w-full flex items-center justify-center gap-2 p-3 rounded-lg bg-slate-800 hover:bg-red-900/30 text-slate-300 hover:text-red-400 transition-colors text-sm font-medium"
          >
            <Trash2 size={16} />
            Clear Conversation
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative w-full h-full max-w-full">
        {/* Header */}
        <header className="bg-white/80 backdrop-blur-sm border-b border-slate-200 p-4 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              <Menu size={24} />
            </button>
            
            <div className="w-8 h-8 bg-white rounded-md flex items-center justify-center shadow-sm overflow-hidden border border-slate-200 hidden sm:flex">
              <img 
                src="/logo.png" 
                onError={(e) => e.currentTarget.src = "https://placehold.co/100x100/FFFF00/FF0000?text=BO"}
                alt="Logo" 
                className="w-full h-full object-contain"
              />
            </div>

            <div className="flex flex-col">
              <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                BOLPUR ONLINE
                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold uppercase tracking-wide">Beta</span>
              </h2>
              <p className="text-xs text-slate-500 hidden sm:block">Ask about our services, timings, or status</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
             <a href="#" className="text-slate-400 hover:text-blue-600 transition-colors">
                <Bot size={24} />
             </a>
          </div>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 scroll-smooth">
          <div className="max-w-4xl mx-auto min-h-full flex flex-col justify-start">
             {messages.map((msg) => (
               <MessageBubble key={msg.id} message={msg} />
             ))}
             
             {/* Typing Indicator */}
             {isLoading && messages[messages.length - 1]?.role === 'user' && (
                <div className="flex w-full justify-start mb-6 animate-fade-in">
                  <div className="flex items-center gap-3">
                     <div className="flex-shrink-0 w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center shadow-sm bg-emerald-600 text-white">
                        <Bot size={20} />
                     </div>
                     <div className="bg-white border border-slate-100 text-slate-800 rounded-2xl rounded-tl-none px-4 py-3 shadow-sm">
                       <div className="flex space-x-1.5 items-center h-6">
                          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                          <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                       </div>
                     </div>
                  </div>
                </div>
             )}
             <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <ChatInput onSend={handleSendMessage} isLoading={isLoading} />
      </main>
    </div>
  );
};

export default App;