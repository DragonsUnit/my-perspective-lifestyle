/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Languages, ArrowRightLeft, Send, Loader2, Copy, Check, Volume2, Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";

const LANGUAGES = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "es", label: "Spanish", flag: "🇪🇸" },
  { code: "fr", label: "French", flag: "🇫🇷" },
  { code: "de", label: "German", flag: "🇩🇪" },
  { code: "it", label: "Italian", flag: "🇮🇹" },
  { code: "pt", label: "Portuguese", flag: "🇵🇹" },
  { code: "zh", label: "Chinese", flag: "🇨🇳" },
  { code: "ja", label: "Japanese", flag: "🇯🇵" },
  { code: "ko", label: "Korean", flag: "🇰🇷" },
  { code: "ar", label: "Arabic", flag: "🇸🇦" },
  { code: "hi", label: "Hindi", flag: "🇮🇳" },
  { code: "ru", label: "Russian", flag: "🇷🇺" },
  { code: "tr", label: "Turkish", flag: "🇹🇷" },
  { code: "nl", label: "Dutch", flag: "🇳🇱" },
  { code: "sv", label: "Swedish", flag: "🇸🇪" },
  { code: "pl", label: "Polish", flag: "🇵🇱" },
  { code: "th", label: "Thai", flag: "🇹🇭" },
  { code: "vi", label: "Vietnamese", flag: "🇻🇳" },
];

const TRANSLATE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-translator`;

interface HistoryEntry {
  id: string;
  source: string;
  result: string;
  from: string;
  to: string;
  timestamp: Date;
}

export default function Translator() {
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [sourceLang, setSourceLang] = useState("auto");
  const [targetLang, setTargetLang] = useState("es");
  const [isTranslating, setIsTranslating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  const startListening = useCallback(() => {
    const SpeechRecognitionCtor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      toast({ title: "Not supported", description: "Speech recognition is not supported in this browser.", variant: "destructive" });
      return;
    }
    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = sourceLang === "auto" ? "en-US" : sourceLang;
    let finalTranscript = sourceText;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      setSourceText(finalTranscript + interim);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }, [sourceLang, sourceText]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  const speakText = useCallback((text: string, lang: string) => {
    if (!text || isSpeaking) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    speechSynthesis.speak(utterance);
  }, [isSpeaking]);

  const swapLanguages = () => {
    if (sourceLang === "auto") return;
    const temp = sourceLang;
    setSourceLang(targetLang);
    setTargetLang(temp);
    setSourceText(translatedText);
    setTranslatedText(sourceText);
  };

  const translate = async () => {
    if (!sourceText.trim()) return;
    setIsTranslating(true);
    setTranslatedText("");

    const targetLabel = LANGUAGES.find(l => l.code === targetLang)?.label || targetLang;
    const sourceLabel = sourceLang === "auto" ? undefined : LANGUAGES.find(l => l.code === sourceLang)?.label;

    try {
      const resp = await fetch(TRANSLATE_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          text: sourceText,
          targetLanguage: targetLabel,
          sourceLanguage: sourceLabel,
        }),
      });

      if (!resp.ok || !resp.body) {
        const err = await resp.json().catch(() => ({ error: "Translation failed" }));
        throw new Error(err.error || "Translation failed");
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let result = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let idx: number;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") break;
          try {
            const parsed = JSON.parse(json);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              result += content;
              setTranslatedText(result);
            }
          } catch { /* partial */ }
        }
      }

      if (result) {
        setHistory(prev => [{
          id: crypto.randomUUID(),
          source: sourceText,
          result,
          from: sourceLang === "auto" ? "Auto" : sourceLabel || sourceLang,
          to: targetLabel,
          timestamp: new Date(),
        }, ...prev.slice(0, 9)]);
      }
    } catch (e: any) {
      toast({ title: "Translation error", description: e.message, variant: "destructive" });
    } finally {
      setIsTranslating(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Copied to clipboard" });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      translate();
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5">
            <Languages className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-display font-bold">AI Translator</h1>
            <p className="text-sm text-muted-foreground">Translate text instantly with AI-powered accuracy</p>
          </div>
        </div>
      </motion.div>

      {/* Language Selectors */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex items-center gap-3"
      >
        <Select value={sourceLang} onValueChange={setSourceLang}>
          <SelectTrigger className="flex-1 h-12 rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">🌐 Auto Detect</SelectItem>
            {LANGUAGES.map(l => (
              <SelectItem key={l.code} value={l.code}>{l.flag} {l.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          variant="outline"
          size="icon"
          className="shrink-0 rounded-full h-10 w-10 hover:rotate-180 transition-transform duration-300"
          onClick={swapLanguages}
          disabled={sourceLang === "auto"}
        >
          <ArrowRightLeft className="w-4 h-4" />
        </Button>

        <Select value={targetLang} onValueChange={setTargetLang}>
          <SelectTrigger className="flex-1 h-12 rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGES.map(l => (
              <SelectItem key={l.code} value={l.code}>{l.flag} {l.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </motion.div>

      {/* Translation Panels */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {/* Source */}
        <Card className="overflow-hidden border-2 focus-within:border-primary/50 transition-colors">
          <CardContent className="p-0">
            <Textarea
              ref={textareaRef}
              value={sourceText}
              onChange={e => setSourceText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Enter text to translate..."
              className="min-h-[200px] border-0 resize-none focus-visible:ring-0 text-base p-4"
            />
            <div className="flex items-center justify-between px-4 py-2 border-t bg-muted/30">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{sourceText.length} chars</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={isListening ? stopListening : startListening}
                  className={`rounded-lg gap-1.5 ${isListening ? "text-destructive" : ""}`}
                >
                  {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  {isListening ? "Stop" : "Mic"}
                </Button>
                {sourceText && (
                  <Button variant="ghost" size="sm" onClick={() => speakText(sourceText, sourceLang === "auto" ? "en" : sourceLang)} className="rounded-lg gap-1.5">
                    <Volume2 className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
              <Button
                onClick={translate}
                disabled={!sourceText.trim() || isTranslating}
                size="sm"
                className="rounded-lg gap-2"
              >
                {isTranslating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {isTranslating ? "Translating..." : "Translate"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Result */}
        <Card className="overflow-hidden bg-muted/20">
          <CardContent className="p-0">
            <div className="min-h-[200px] p-4">
              <AnimatePresence mode="wait">
                {isTranslating && !translatedText ? (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-2 text-muted-foreground"
                  >
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm">Translating...</span>
                  </motion.div>
                ) : translatedText ? (
                  <motion.p
                    key="result"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-base whitespace-pre-wrap"
                  >
                    {translatedText}
                  </motion.p>
                ) : (
                  <motion.p key="empty" className="text-muted-foreground text-sm">
                    Translation will appear here...
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
            <div className="flex items-center justify-end gap-2 px-4 py-2 border-t bg-muted/30">
              {translatedText && (
                <>
                  <Button variant="ghost" size="sm" onClick={() => speakText(translatedText, targetLang)} className="gap-1.5 rounded-lg">
                    <Volume2 className="w-3.5 h-3.5" />
                    {isSpeaking ? "Speaking..." : "Listen"}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={copyToClipboard} className="gap-1.5 rounded-lg">
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Shortcut hint */}
      <p className="text-xs text-center text-muted-foreground">
        Press <kbd className="px-1.5 py-0.5 rounded bg-muted border text-[10px] font-mono">⌘ Enter</kbd> to translate
      </p>

      {/* History */}
      <AnimatePresence>
        {history.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground">Recent Translations</h3>
            <div className="space-y-2">
              {history.map((entry, i) => (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => {
                      setSourceText(entry.source);
                      setTranslatedText(entry.result);
                    }}
                  >
                    <CardContent className="p-3 flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate">{entry.source}</p>
                        <p className="text-xs text-muted-foreground truncate">{entry.result}</p>
                      </div>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {entry.from} → {entry.to}
                      </span>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
