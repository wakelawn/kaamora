"use client";

import { useState } from "react";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";

const FAQS = [
  {
    q: "Which cities does KAAMORA operate in?",
    a: "KAAMORA launches with Jorhat, Assam as the initial demonstration city. The city system is configurable — more cities and localities can be enabled from the administrator dashboard as the professional network grows.",
  },
  {
    q: "How are professionals verified?",
    a: "Professionals submit identity and skill documents through a private upload flow. The KAAMORA operations team reviews each submission and records the decision. Only professionals whose verification is recorded in the system display the verified badge — the badge reflects a real review, never a marketing claim.",
  },
  {
    q: "What is Community Fix?",
    a: "Community Fix lets neighbours in the same locality combine similar needs — like cleaning eight overhead tanks — into one coordinated group booking. One professional visit serves all participants, and each household approves its own share of the group quotation. Savings depend entirely on the quotation the professional actually offers; we never promise a discount in advance.",
  },
  {
    q: "What is FixNow?",
    a: "FixNow is KAAMORA's urgent repair network for burst pipes, property-level electrical outages, pump breakdowns and lock problems. Nearby eligible professionals are notified and an available one accepts with an estimated arrival window based on real availability. FixNow is not a substitute for public emergency services (112 / 101 / 1906).",
  },
  {
    q: "How does pricing work?",
    a: "Every job moves through a quotation: the professional submits labour and material charges line-by-line, and you approve before work starts. Indicative 'from' prices on service cards are labour-only starting points for a Tier-2 city and vary with the actual problem and materials.",
  },
  {
    q: "Is the AI Fix Assistant a diagnosis?",
    a: "No. The assistant provides preliminary triage — a likely category, urgency and next step — from your description or photo. A professional confirms the real issue on site. For hazards like fires, gas leaks or live electricity, the assistant directs you to emergency services instead of giving repair guidance.",
  },
  {
    q: "How do payments work?",
    a: "This buildathon build runs in demonstration mode: payments are processed through a clearly-labelled demo flow (Razorpay test-mode interface ready for keys). Payment is confirmed only after you verify job completion. Digital invoices are generated against each booking.",
  },
  {
    q: "Can professionals share their profile outside KAAMORA?",
    a: "Yes — every professional gets a Digital Passport with a QR code that links to a public profile page showing skills, experience, completed jobs and reviews. Identity documents and private contact details are never exposed publicly.",
  },
];

export function FaqSection() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Accordion type="single" collapsible value={open ?? ""} onValueChange={setOpen} className="mx-auto max-w-3xl">
      {FAQS.map((f, i) => (
        <AccordionItem key={f.q} value={`faq-${i}`}>
          <AccordionTrigger className="text-left text-base font-semibold hover:no-underline">
            {f.q}
          </AccordionTrigger>
          <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
            {f.a}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
