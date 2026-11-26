"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles, Mic, MicOff, ImagePlus, X, AlertTriangle, PhoneCall, Loader2,
  ClipboardList, BookOpenCheck, UserSearch,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

type AssistantResult = {
  category: string;
  categorySlug?: string;
  possible_issue: string;
  urgency: "low" | "medium" | "high" | "emergency";
  recommended_action: string;
  professional_type: string;
  requires_inspection: boolean;
  estimated_price_range?: string;
  safety_notice?: string;
  emergency_hotline: boolean;
};

type Exchange = { question: string; image?: string; result: AssistantResult; source: "ai" | "rules" };

const URGENCY_STYLES: Record<AssistantResult["urgency"], string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-lime-tint text-olive-forest",
  high: "bg-amber-100 text-amber-900",
  emergency: "bg-destructive text-destructive-foreground",
};

const SPEECH_LANGS = [
  { code: "en-IN", label: "English" },
  { code: "hi-IN", label: "हिन्दी" },
  { code: "bn-IN", label: "বাংলা" },
  { code: "as-IN", label: "অসমীয়া" },
];

/** Downscale image client-side to keep uploads small on slow connections. */
async function fileToDataUrl(file: File, maxDim = 1024): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

export function AiAssistantWidget({ compact = false }: { compact?: boolean }) {
  const [message, setMessage] = useState("");
  const [image, setImage] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<Exchange[]>([]);
  const [sessionKey, setSessionKey] = useState<string>("");
  const [listening, setListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [speechLang, setSpeechLang] = useState("en-IN");
  const recognitionRef = useRef<{ start: () => void; stop: () => void } | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const SR = (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
    setSpeechSupported(Boolean(SR));
  }, []);

  const startListening = useCallback(() => {
    const SR = (window as unknown as { webkitSpeechRecognition?: new (config: object) => never; SpeechRecognition?: new (config: object) => never }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: new (config: object) => never }).webkitSpeechRecognition;
    if (!SR) return;
    type Rec = { lang: string; interimResults: boolean; start: () => void; stop: () => void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };
    const recognition = new (SR as unknown as new (opts?: object) => Rec)() as Rec;
    recognition.lang = speechLang;
    recognition.interimResults = false;
    recognition.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript;
      if (transcript) setMessage((m) => (m ? `${m} ${transcript}` : transcript));
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setError("Voice input could not start — please type instead.");
    }
  }, [speechLang]);

  function stopListening() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  async function ask(question: string, imageDataUrl?: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question, imageDataUrl, sessionKey: sessionKey || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "The assistant could not process that. Try rephrasing.");
        return;
      }
      setSessionKey(data.sessionKey);
      const exchange: Exchange = {
        question,
        image: imageDataUrl,
        result: data.result,
        source: data.result.source === "ai" ? "ai" : "rules",
      };
      setHistory((h) => [exchange, ...h]);
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    } catch {
      setError("Network problem — please try again.");
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = message.trim();
    if (q.length < 4) {
      setError("Describe the problem in a few more words.");
      return;
    }
    ask(q, image);
    setMessage("");
    setImage(undefined);
  }

  async function onPickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please attach an image (JPG/PNG/WebP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Photo too large — please use one under 5 MB.");
      return;
    }
    setImage(await fileToDataUrl(file));
    setError(null);
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-olive-line bg-olive-deep text-cream shadow-xl">
      {/* header strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-olive-line bg-olive-hover/60 px-5 py-4">
        <p className="flex items-center gap-2.5 text-sm font-semibold">
          <Sparkles className="h-4 w-4 text-lime-brand" />
          AI Fix Assistant
          <span className="rounded-full bg-olive-forest px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-soft-lime">
            Preliminary guidance
          </span>
        </p>
        {speechSupported && (
          <div className="flex items-center gap-2">
            <select
              aria-label="Voice input language"
              value={speechLang}
              onChange={(e) => setSpeechLang(e.target.value)}
              className="rounded-md border border-olive-line bg-olive-deep px-2 py-1 text-xs text-cream/80"
            >
              {SPEECH_LANGS.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="p-5">
        <form onSubmit={onSubmit} className="space-y-3">
          <Textarea
            rows={compact ? 2 : 3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder='Describe the problem — e.g. "My water pump is running but no water is coming into the tank."'
            aria-label="Describe the problem"
            className="resize-none border-olive-line bg-olive-hover/50 text-cream placeholder:text-cream/40 focus-visible:ring-lime-brand"
          />
          {image && (
            <div className="relative inline-block">
              <Image src={image} alt="Attached problem photo" width={72} height={72} className="rounded-lg border border-olive-line object-cover" unoptimized />
              <button
                type="button"
                onClick={() => setImage(undefined)}
                aria-label="Remove photo"
                className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-destructive-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <label
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-olive-line px-3 py-2 text-xs font-medium text-cream/80 transition-colors hover:bg-olive-hover",
                image && "border-lime-brand text-lime-soft"
              )}
            >
              <ImagePlus className="h-4 w-4" /> Photo
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onPickPhoto} />
            </label>
            {speechSupported ? (
              listening ? (
                <Button type="button" size="sm" variant="destructive" onClick={stopListening} className="h-9 text-xs">
                  <MicOff className="mr-1.5 h-3.5 w-3.5" /> Stop listening
                </Button>
              ) : (
                <Button type="button" size="sm" variant="outline" onClick={startListening} className="h-9 border-olive-line bg-transparent text-xs text-cream/80 hover:bg-olive-hover hover:text-cream">
                  <Mic className="mr-1.5 h-3.5 w-3.5 text-lime-brand" /> Speak
                </Button>
              )
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-olive-line px-3 py-2 text-xs text-cream/40">
                <Mic className="h-3.5 w-3.5" /> Voice unavailable — type instead
              </span>
            )}
            <Button type="submit" disabled={loading} className="ml-auto">
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
              {loading ? "Analysing…" : "Get assessment"}
            </Button>
          </div>
        </form>

        {error && (
          <Alert variant="destructive" className="mt-4 bg-destructive/10 text-cream">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Results */}
        <div ref={resultsRef} className="scroll-thin mt-5 max-h-[560px] space-y-4 overflow-y-auto pr-1">
          <AnimatePresence initial={false}>
            {history.map((ex, idx) => (
              <motion.article
                key={`${idx}-${ex.result.possible_issue}`}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-olive-line bg-olive-hover/40 p-4"
              >
                <p className="text-xs text-cream/60">
                  <span className="text-cream/80">You:</span> “{ex.question.length > 120 ? `${ex.question.slice(0, 120)}…` : ex.question}”
                  {ex.image && " · with photo"}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge className={cn("border-0 font-semibold", URGENCY_STYLES[ex.result.urgency])}>
                    {ex.result.urgency === "emergency" ? "EMERGENCY" : `${ex.result.urgency.toUpperCase()} URGENCY`}
                  </Badge>
                  <Badge variant="outline" className="border-olive-line text-cream/80">{ex.result.category}</Badge>
                  {ex.result.estimated_price_range && (
                    <Badge variant="outline" className="border-olive-line text-cream/80">{ex.result.estimated_price_range}</Badge>
                  )}
                  <span className="ml-auto text-[10px] uppercase tracking-wider text-cream/40">
                    {ex.source === "ai" ? "AI assessment" : "Rule-based assessment"}
                  </span>
                </div>
                <h4 className="mt-3 text-sm font-semibold text-soft-lime">{ex.result.possible_issue}</h4>
                <p className="mt-1.5 flex items-start gap-2 text-sm leading-relaxed text-cream/85">
                  <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-lime-brand" />
                  {ex.result.recommended_action}
                </p>
                <p className="mt-1.5 flex items-start gap-2 text-sm text-cream/70">
                  <UserSearch className="mt-0.5 h-4 w-4 shrink-0 text-lime-brand" />
                  Recommended: {ex.result.professional_type}
                </p>
                {ex.result.safety_notice && (
                  <p className="mt-3 flex items-start gap-2 rounded-lg bg-destructive/15 p-2.5 text-xs leading-relaxed text-cream">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime-soft" />
                    {ex.result.safety_notice}
                  </p>
                )}
                {ex.result.emergency_hotline ? (
                  <div className="mt-3 flex items-center gap-2 rounded-lg bg-destructive p-3 text-sm font-semibold text-destructive-foreground">
                    <PhoneCall className="h-4 w-4" /> Call emergency services now: 112 · Fire 101 · Gas leak 1906
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href={ex.result.categorySlug ? `/services?category=${ex.result.categorySlug}` : "/services"}>
                      <Button size="sm" className="h-8 text-xs">
                        <BookOpenCheck className="mr-1.5 h-3.5 w-3.5" /> Book this service
                      </Button>
                    </Link>
                    <Link href={`/services?professionalType=${encodeURIComponent(ex.result.professional_type)}`}>
                      <Button size="sm" variant="outline" className="h-8 border-olive-line bg-transparent text-xs text-cream/80 hover:bg-olive-hover hover:text-cream">
                        See available professionals
                      </Button>
                    </Link>
                  </div>
                )}
                <p className="mt-3 border-t border-olive-line pt-2.5 text-[10px] leading-relaxed text-cream/40">
                  Preliminary guidance only — a professional confirms the actual issue on site. Not a substitute for emergency services.
                </p>
              </motion.article>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
