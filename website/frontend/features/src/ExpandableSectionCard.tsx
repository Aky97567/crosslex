import React, { useState, useRef, useEffect } from 'react';
import { ContentModule } from '@whitelotus/common-crosslex-view';
import {
  renderContentModule,
  sortModulesByDisplayOrder,
} from './ContentModules';
import { useCrosslexStorage } from './storage';
import { CtaText } from '@whitelotus/front-shared';

interface Props {
  content: ContentModule;
  closeSignal?: number;
  onClosed?: () => void;
  onOpenChange?: (isOpen: boolean) => void;
}

const ExpandableSectionCard: React.FC<Props> = ({
  content,
  closeSignal,
  onClosed,
  onOpenChange,
}) => {
  const { flipAnimation: animated } = useCrosslexStorage();
  const [activeSection, setActiveSection] = useState<number | null>(null);
  const [animatingCardIndex, setAnimatingCardIndex] = useState<number | null>(
    null,
  );
  const [clickedCardRect, setClickedCardRect] = useState<DOMRect | null>(null);
  const [showContent, setShowContent] = useState(false);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const expandedCardRef = useRef<HTMLDivElement>(null);
  const onClosedRef = useRef(onClosed);
  onClosedRef.current = onClosed;

  const handleCardClick = (index: number) => {
    if (!animated) {
      setActiveSection(index);
      setShowContent(true);
      return;
    }

    const cardElement = cardRefs.current[index];

    if (cardElement) {
      const cardRect = cardElement.getBoundingClientRect();
      setClickedCardRect(cardRect);
      setAnimatingCardIndex(index);
      setShowContent(false);

      setTimeout(() => {
        setActiveSection(index);
        setAnimatingCardIndex(null);
        // Delay showing content until after animation
        setTimeout(() => setShowContent(true), 500);
      }, 500);
    }
  };

  const handleCloseClick = () => {
    setActiveSection(null);
    setShowContent(false);
  };

  const sections = sortModulesByDisplayOrder(content.modules)
    .filter(m => m.moduleType !== 'wordIntro')
    .filter(m => !(m.moduleType === 'wordShowcase' && !m.wordShowcaseUrl))
    .filter(
      m => !(m.moduleType === 'similarWords' && m.similarWords.length === 0),
    )
    .map(module => ({
      title: module.heading.text,
      content: renderContentModule({
        module,
        needClose: true,
        onClose: handleCloseClick,
        showContent,
      }),
    }));

  useEffect(() => {
    onOpenChange?.(activeSection !== null);
  }, [activeSection, onOpenChange]);

  useEffect(() => {
    if (!closeSignal) return;
    setActiveSection(null);
    setShowContent(false);
    const id = setTimeout(() => onClosedRef.current?.(), 50);
    return () => clearTimeout(id);
  }, [closeSignal]);

  useEffect(() => {
    if (
      !animated ||
      activeSection === null ||
      !expandedCardRef.current ||
      !clickedCardRect
    )
      return;
    if (activeSection !== null && expandedCardRef.current && clickedCardRect) {
      const expandedCard = expandedCardRef.current;
      expandedCard.style.position = 'fixed';
      expandedCard.style.top = `${clickedCardRect.top}px`;
      expandedCard.style.left = `${clickedCardRect.left}px`;
      expandedCard.style.width = `${clickedCardRect.width}px`;
      expandedCard.style.height = `${clickedCardRect.height}px`;

      requestAnimationFrame(() => {
        expandedCard.style.transition = 'all 0.5s ease-in-out';
        expandedCard.style.top = '50%';
        expandedCard.style.left = '50%';
        expandedCard.style.transform = 'translate(-50%, -50%)';
        expandedCard.style.width = '100vw';
        expandedCard.style.height = '100vh';
      });
    }
  }, [activeSection, clickedCardRect]);

  return (
    <div className="relative">
      {/* Grid of small cards */}
      <div className="grid grid-cols-2 gap-30 pt-50">
        {sections.map((section, index) => (
          <div
            key={index}
            className="relative min-h-100"
            ref={el => (cardRefs.current[index] = el)}
          >
            <div
              className={`absolute inset-0 flex h-full w-full cursor-pointer items-center justify-center rounded-md border-2 border-brand bg-brand text-center shadow-lg preserve-3d ${
                animatingCardIndex === index
                  ? 'z-20 animate-flipAndExpand opacity-0'
                  : ''
              }`}
              onClick={() => handleCardClick(index)}
            >
              <CtaText className="font-semibold">{section.title}</CtaText>
            </div>
          </div>
        ))}
      </div>

      {/* Expanded card for the active section */}
      {activeSection !== null && (
        <div
          ref={expandedCardRef}
          className={`shadow-xl fixed z-30 flex items-center justify-center overflow-auto rounded-lg bg-transparent p-10 ${
            !animated ? 'inset-0' : ''
          }`}
        >
          <div className={`text-center} px-40`}>
            {sections[activeSection].content}
          </div>
        </div>
      )}
    </div>
  );
};

export { ExpandableSectionCard };
