import React, { useState, useRef, useEffect } from 'react';
import { Message } from '../types';
import { Bot, User, AlertCircle, Volume2, StopCircle, Loader2 } from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer';
import { generateSpeech } from '../services/geminiService';

interface MessageBubbleProps {
  message: Message;
}

export const MessageBubble: React.FC<MessageBubbleProps> = React.memo(({ message }) => {
  const isUser = message.role === 'user';
  const isError = message.isError;
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    // Cleanup audio context on unmount
    return () => {
      if (sourceRef.current) {
        sourceRef.current.stop();
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const handlePlayTTS = async () => {
    if (isPlaying) {
      sourceRef.current?.stop();
      setIsPlaying(false);
      return;
    }

    setIsAudioLoading(true);
    try {
      // Initialize AudioContext
      if (!audioContextRef.current) {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        audioContextRef.current = new AudioContext();
      }

      // Resume context if suspended
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      const audioBufferData = await generateSpeech(message.content);
      const audioBuffer = await audioContextRef.current.decodeAudioData(audioBufferData);

      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContextRef.current.destination);

      source.onended = () => setIsPlaying(false);

      sourceRef.current = source;
      source.start();
      setIsPlaying(true);

    } catch (error) {
      console.error("TTS Error:", error);
      alert("Failed to generate speech. Please try again.");
    } finally {
      setIsAudioLoading(false);
    }
  };

  return (
    <div className={`flex w-full mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[90%] md:max-w-[80%] lg:max-w-[70%] gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        
        {/* Avatar */}
        <div className={`flex-shrink-0 w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center shadow-sm
          ${isUser ? 'bg-blue-600 text-white' : isError ? 'bg-red-100 text-red-600' : 'bg-emerald-600 text-white'}`}>
          {isUser ? <User size={20} /> : isError ? <AlertCircle size={20} /> : <Bot size={20} />}
        </div>

        {/* Bubble */}
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
          <div className={`px-4 py-3 rounded-2xl shadow-sm ${
            isUser 
              ? 'bg-blue-600 text-white rounded-tr-none' 
              : isError 
                ? 'bg-red-50 border border-red-200 text-red-800 rounded-tl-none'
                : 'bg-white border border-slate-100 text-slate-800 rounded-tl-none'
          }`}>
            {isUser ? (
              <div className="whitespace-pre-wrap text-sm md:text-base">{message.content}</div>
            ) : (
              <div className={isError ? '' : 'prose prose-sm max-w-none dark:prose-invert'}>
                {isError ? message.content : <MarkdownRenderer content={message.content} />}
              </div>
            )}
          </div>
          
          {/* Metadata & Controls */}
          <div className="flex items-center gap-2 mt-1 px-1">
            <span className="text-[10px] md:text-xs text-slate-400">
              {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>

            {/* TTS Control for Model Messages */}
            {!isUser && !isError && !message.isStreaming && (
              <button 
                onClick={handlePlayTTS}
                disabled={isAudioLoading}
                className="flex items-center gap-1 text-[10px] md:text-xs text-slate-500 hover:text-blue-600 transition-colors ml-2"
                aria-label={isPlaying ? "Stop reading" : "Read aloud"}
              >
                {isAudioLoading ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : isPlaying ? (
                  <StopCircle size={12} />
                ) : (
                  <Volume2 size={12} />
                )}
                <span className="hidden xs:inline">{isAudioLoading ? "Loading..." : isPlaying ? "Stop" : "Read"}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

MessageBubble.displayName = 'MessageBubble';