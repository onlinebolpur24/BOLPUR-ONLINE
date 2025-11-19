import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Sparkles, Mic, MicOff } from 'lucide-react';

interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading: boolean;
}

// Extend Window interface for Web Speech API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSend, isLoading }) => {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  const adjustHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  };

  useEffect(() => {
    adjustHeight();
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    if (input.trim() && !isLoading) {
      onSend(input);
      setInput('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      alert("Your browser does not support voice input. Please try Chrome or Safari.");
      return;
    }

    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = false;
    recognitionRef.current.interimResults = true;
    recognitionRef.current.lang = 'en-US'; // Default to English, but browsers often auto-detect

    recognitionRef.current.onstart = () => {
      setIsListening(true);
    };

    recognitionRef.current.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current.onresult = (event: any) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      // Append to existing input or replace? Here we replace/append intelligently
      // For simplicity in this UX, we'll just set the value to what's being spoken 
      // if it's a new burst, or append if needed. 
      // Current approach: simplistic replacement/append logic isn't needed if we just update state.
      // Note: Since we want to allow editing, we usually append if input has text.
      
      setInput((prev) => {
         // If we are processing interim results, we might want a better logic, 
         // but for now, let's just use the final result or the current interim stream.
         // To avoid duplication issues with React state in `onresult`, 
         // we typically just use the final transcript for the session.
         return transcript; 
      });
    };

    recognitionRef.current.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      setIsListening(false);
    };

    recognitionRef.current.start();
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  return (
    <div className="bg-white/80 backdrop-blur-md border-t border-slate-200 px-4 py-4 md:px-6 lg:px-8">
      <div className={`max-w-4xl mx-auto relative flex items-end gap-2 bg-slate-50 border rounded-3xl shadow-sm focus-within:ring-2 focus-within:ring-blue-500/20 transition-all duration-200 p-2 ${isListening ? 'border-red-400 ring-2 ring-red-500/20' : 'border-slate-200 focus-within:border-blue-400'}`}>
        
        <div className="pl-3 pb-3 text-slate-400">
            <Sparkles size={20} />
        </div>

        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isListening ? "Listening..." : "Ask Bolpur AI anything..."}
          className="flex-1 max-h-48 bg-transparent border-none focus:ring-0 resize-none py-3 px-2 text-slate-700 placeholder:text-slate-400 text-sm md:text-base leading-relaxed"
          rows={1}
          disabled={isLoading}
        />

        <div className="flex items-center gap-1 pr-1 pb-1">
            {/* Microphone Button */}
            <button
              onClick={toggleListening}
              disabled={isLoading}
              className={`p-2.5 rounded-full flex-shrink-0 transition-all duration-200 ${
                isListening
                  ? 'bg-red-500 text-white animate-pulse shadow-red-200 shadow-md'
                  : 'text-slate-400 hover:text-slate-600 hover:bg-slate-200'
              }`}
              title="Voice Input"
            >
              {isListening ? <MicOff size={20} /> : <Mic size={20} />}
            </button>

            {/* Send Button */}
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className={`p-2.5 rounded-full flex-shrink-0 transition-all duration-200 ${
                input.trim() && !isLoading
                  ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-md hover:shadow-lg transform hover:-translate-y-0.5'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              {isLoading ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
            </button>
        </div>
      </div>
      <div className="text-center mt-2">
        <p className="text-[10px] text-slate-400">
            Gemini 3 Pro Preview can make mistakes. Consider checking important information.
        </p>
      </div>
    </div>
  );
};