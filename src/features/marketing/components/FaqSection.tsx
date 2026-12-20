import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';
import { ScrollReveal } from './ScrollReveal';
import { landingFaqs } from '../data/landingMockData';

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="hoi-dap" className="max-w-3xl mx-auto px-4 sm:px-6 scroll-mt-24">
      <ScrollReveal className="space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-ink-primary leading-[1.2] text-balance">
            Các câu hỏi thường gặp
          </h2>
        </div>

        <div className="space-y-3">
          {landingFaqs.map((faq, index) => {
            const isOpen = openIndex === index;
            const answerId = `faq-answer-${index}`;
            return (
              <div
                key={faq.question}
                className="rounded-2xl border border-border-subtle bg-surface/65 overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={answerId}
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                >
                  <span className="text-sm sm:text-base font-bold text-ink-primary">{faq.question}</span>
                  <ChevronDown
                    className={cn(
                      'w-4 h-4 text-ink-secondary shrink-0 transition-transform duration-200',
                      isOpen && 'rotate-180 text-ink-primary'
                    )}
                    aria-hidden="true"
                  />
                </button>

                {isOpen && (
                  <div id={answerId} className="px-5 pb-4 text-sm text-ink-secondary leading-relaxed max-w-prose">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </ScrollReveal>
    </section>
  );
}
