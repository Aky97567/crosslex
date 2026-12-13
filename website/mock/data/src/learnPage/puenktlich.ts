import { LearnPageContent } from '@whitelotus/common-crosslex-view';

export const puenktlich: LearnPageContent = {
  content: {
    moduleType: 'content',
    modules: [
      {
        moduleType: 'wordIntro',
        heading: { text: 'Word Introduction' },
        word: 'pünktlich',
        article: null,
        translation: 'punctual, on time',
        partOfSpeech: 'adjective',
        themes: ['daily_life'],
        level: ['A1'],
      },
      {
        moduleType: 'wordMeaning',
        heading: { text: 'Meaning' },
        meaning:
          'Arriving or happening exactly at the agreed time; not late. Punctuality is considered very important in German culture.',
      },
      {
        moduleType: 'meaningGuessQuestion',
        heading: { text: 'Guess the Meaning' },
        meaningBestGuessQuestion: {
          question: "What is the best guess for the meaning of 'pünktlich'?",
          options: [
            { text: 'early', isCorrect: false },
            { text: 'on time, punctual', isCorrect: true },
            { text: 'busy', isCorrect: false },
          ],
        },
      },
      {
        moduleType: 'wordContext',
        heading: { text: 'Context' },
        paragraphWithUsage: [
          'Der Zug ist {{pünktlich}}.',
          'Bitte komm {{pünktlich}}!',
          'Ich bin immer {{pünktlich}}.',
        ],
      },
      {
        moduleType: 'comparison',
        heading: { text: 'Comparison' },
        positivPredicativ: 'Der Zug ist {{pünktlich}}.',
        positivAttributiv: 'Das ist ein {{pünktlicher}} Zug.',
        komparativPredicativ: 'Der Zug ist heute {{pünktlicher}} als gestern.',
        komparativAttributiv: 'Das ist der {{pünktlichere}} Zug.',
        superlativPredicativ:
          'Sie kommt {{am pünktlichsten}} von allen Kollegen.',
        superlativAttributiv:
          'Das ist die {{pünktlichste}} Mitarbeiterin im Büro.',
      },
      {
        moduleType: 'etymology',
        heading: { text: 'Etymology' },
        etymology:
          "From Latin 'punctum' (point) via 'Punkt' (point, dot). Pünktlich = to the point in time — exactly on the dot.",
      },
      {
        moduleType: 'similarWords',
        heading: { text: 'Similar Words' },
        similarWords: [
          {
            word: 'rechtzeitig',
            article: null,
            translation: 'in time, timely',
            similarityScore: 5,
            level: ['A2'],
            cefrRelevant: true,
          },
          {
            word: 'zeitig',
            article: null,
            translation: 'timely, in good time',
            similarityScore: 4,
            level: ['A2'],
            cefrRelevant: true,
          },
          {
            word: 'termingerecht',
            article: null,
            translation: 'on schedule, on time',
            similarityScore: 3,
            level: ['A2'],
            cefrRelevant: true,
          },
        ],
      },
      {
        moduleType: 'mnemonics',
        heading: { text: 'Mnemonics' },
        mnemonics: [
          {
            id: 1,
            content:
              "'Pünktlich' contains 'Punkt' (dot). To be pünktlich is to arrive exactly on the dot.",
          },
          {
            id: 2,
            content:
              "Think of 'punctual' — same Latin root as pünktlich. The German word just adds an umlaut and a different suffix.",
          },
        ],
      },
      {
        moduleType: 'wordShowcase',
        heading: { text: 'Word Showcase' },
      },
    ],
  },
};
