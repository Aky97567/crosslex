import React, { useState } from 'react';
import { Article, Heading } from '@whitelotus/common-crosslex-view';
import { BodyText, Card, CtaText } from '@whitelotus/front-shared';

type Option = {
  text: string;
  isCorrect: boolean;
};

export type WordDefinitionQuestionData = {
  word: string;
  article?: Article;
  options: Option[];
};

type Props = {
  heading: Heading;
  wordDefinitionQuestion: WordDefinitionQuestionData;
  needClose?: boolean;
  onClose?: () => void;
  showContent?: boolean;
  onAnswer?: (correct: boolean) => void;
};

const WordDefinitionQuestion: React.FC<Props> = ({
  heading,
  wordDefinitionQuestion,
  needClose,
  onClose,
  showContent = true,
  onAnswer,
}) => {
  const [optionStates, setOptionStates] = useState(
    wordDefinitionQuestion.options.map(() => ({
      isClicked: false,
      isCorrect: false,
    })),
  );

  const isAnswered = optionStates.some(s => s.isClicked);

  const handleOptionClick = (index: number) => {
    if (isAnswered) return;
    setOptionStates(prev =>
      prev.map((state, i) =>
        i === index
          ? {
              isClicked: true,
              isCorrect: wordDefinitionQuestion.options[index].isCorrect,
            }
          : state,
      ),
    );
    onAnswer?.(wordDefinitionQuestion.options[index].isCorrect);
  };

  const { word, article } = wordDefinitionQuestion;
  const displayWord = article ? `${article} ${word}` : word;

  return (
    <Card
      heading={heading}
      needClose={needClose}
      onClose={onClose}
      showContent={showContent}
    >
      <div className="mb-30 flex justify-center">
        <BodyText as="span" className="text-lg font-bold text-brand md:text-xl">
          {displayWord}
        </BodyText>
      </div>
      <div>
        {wordDefinitionQuestion.options.map((option, index) => (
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

export { WordDefinitionQuestion };
