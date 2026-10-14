"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { Mic, MicOff, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface VoiceTypingButtonProps {
  onTranscript: (text: string) => void;
  className?: string;
  lang?: string;
  disabled?: boolean;
}

/**
 * Voice Typing button component using Web Speech API.
 * Allows teachers to dictate text via microphone on mobile devices.
 * Falls back gracefully when Speech Recognition is not available.
 */
export default function VoiceTypingButton({
  onTranscript,
  className,
  lang = "id-ID",
  disabled = false,
}: VoiceTypingButtonProps) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Check if Web Speech API is available
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    setIsSupported(!!SpeechRecognition);
  }, []);

  const startListening = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = lang;
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      if (transcript) {
        onTranscript(transcript);
      }
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [lang, onTranscript]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  if (!isSupported) return null;

  return (
    <button
      type="button"
      onClick={toggleListening}
      disabled={disabled}
      title={isListening ? "Berhenti merekam" : "Voice Typing"}
      className={cn(
        "inline-flex items-center justify-center rounded-xl p-2.5 transition-all duration-200",
        isListening
          ? "bg-red-100 text-red-600 shadow-sm shadow-red-200 animate-pulse ring-2 ring-red-300"
          : "bg-indigo-50 text-indigo-600 hover:bg-indigo-100 hover:shadow-sm hover:shadow-indigo-200",
        disabled && "opacity-50 cursor-not-allowed",
        className
      )}
    >
      {isListening ? (
        <MicOff size={18} />
      ) : (
        <Mic size={18} />
      )}
    </button>
  );
}
