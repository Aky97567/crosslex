import React, { useState } from 'react';
import { Heading } from '@whitelotus/common-crosslex-view';
import { BodyText, Card, CtaText } from '@whitelotus/front-shared';

type Option = {
  text: string;
  isCorrect: boolean;
};

export type ContextBlankQuestionData = {
  sentences: string[];
  fills: string[];
  options: Option[];
  contextSentenceIndices?: number[];
};

type Props = {
  heading: Heading;
  contextBlankQuestion: ContextBlankQuestionData;
  needClose?: boolean;
  onClose?: () => void;
  showContent?: boolean;
  onAnswer?: (correct: boolean) => void;
};

const ContextBlankQuestion: React.FC<Props> = ({
  heading,
  contextBlankQuestion,
  needClose,
  onClose,
  showContent = true,
  onAnswer,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [optionStates, setOptionStates] = useState(
    contextBlankQuestion.options.map(() => ({
      isClicked: false,
      isCorrect: false,
    })),
  );

  const isAnswered = optionStates.some(s => s.isClicked);

  const handleOptionClick = (index: number) => {
    if (isAnswered) return;
    setSelectedIndex(index);
    setOptionStates(prev =>
      prev.map((state, i) =>
        i === index
          ? {
              isClicked: true,
              isCorrect: contextBlankQuestion.options[index].isCorrect,
            }
          : state,
      ),
    );
    onAnswer?.(contextBlankQuestion.options[index].isCorrect);
  };

  const { sentences, fills, options, contextSentenceIndices } =
    contextBlankQuestion;
  const selectedOptionText =
    selectedIndex !== null ? options[selectedIndex].text : null;
  // A sentence can carry more than one active blank (e.g. a reflexive
  // verb's pronoun and verb, each their own {{...}} span) — split the
  // selected option's words so each blank previews its own word instead of
  // every blank in the sentence repeating the full selected text. For the
  // ordinary single-blank case this is just [wholeText], so behaviour is
  // unchanged.
  const selectedOptionWords = selectedOptionText?.split(' ') ?? [];

  const blankClassName = `inline-block border-b-2 min-w-60 mx-5 text-center font-bold ${
    isAnswered
      ? 'border-color1 text-color1'
      : selectedIndex !== null
        ? 'border-color3 text-color3'
        : 'border-brand text-brand'
  }`;

  const blankOffsets: number[] = [];
  let count = 0;
  for (const sent of sentences) {
    blankOffsets.push(count);
    count += (sent.match(/___/g) ?? []).length;
  }

  return (
    <Card
      heading={heading}
      needClose={needClose}
      onClose={onClose}
      showContent={showContent}
    >
      {sentences.map((sent, si) => {
        const hasBlank = sent.includes('___');
        if (!isAnswered && !hasBlank) return null;
        const isContextSentence = contextSentenceIndices?.includes(si) ?? false;
        const parts = sent.split('___');
        const offset = blankOffsets[si];
        const contextBlankClass = `inline-block border-b-2 min-w-60 mx-5 text-center font-bold ${
          isAnswered ? 'border-color1 text-color1' : 'border-brand text-brand'
        }`;
        return (
          <BodyText key={si}>
            {parts.map((part, i) => (
              <React.Fragment key={i}>
                {part}
                {i < parts.length - 1 && (
                  <span
                    className={
                      isContextSentence ? contextBlankClass : blankClassName
                    }
                  >
                    {isAnswered
                      ? (fills[offset + i] ?? '')
                      : isContextSentence
                        ? '___'
                        : (selectedOptionWords[i] ??
                          selectedOptionText ??
                          '      ')}
                  </span>
                )}
              </React.Fragment>
            ))}
          </BodyText>
        );
      })}
      <div className="mt-20">
        {options.map((option, index) => (
          <div
            key={index}
            className={`mb-10 rounded-lg border-2 border-color7 px-40 py-10 transition-colors duration-300 ${
              isAnswered ? 'cursor-default' : 'cursor-pointer'
            } ${
              optionStates[index].isClicked
                ? optionStates[index].isCorrect
                  ? 'animate-bounce border-color1 bg-color2 text-white'
                  : 'animate-vibrate border-color3 bg-color4 text-white'
                : isAnswered
                  ? option.isCorrect
                    ? 'border-color1 bg-color2 text-white'
                    : 'opacity-40'
                  : 'bg-gradient-brand hover:bg-brand-2 hover:bg-none'
            }`}
            onClick={() => handleOptionClick(index)}
          >
            <CtaText>{option.text}</CtaText>
          </div>
        ))}
      </div>
    </Card>
  );
};

export { ContextBlankQuestion };
