export interface AnalysisResults {
  module1: {
    wordCount: number;
    sentenceCount: number;
    charCount: number;
    isValidScript: boolean;
  };
  module2: {
    stems: { word: string; stem: string }[];
    lemmas: { word: string; lemma: string }[];
    bigrams: { label: string; value: number }[];
  };
  module3: {
    nounPhrases: string[];
    synonyms: { word: string; suggestions: string[] }[];
  };
  module4: {
    entities: { text: string; type: string }[];
    wordSenses: { word: string; sense: string }[];
  };
  module5: {
    cohesionScore: number;
    thematicConsistency: number;
    logicFlow: number;
    paragraphUnity: number;
  };
  module6: {
    aiProbability: number; // 0 to 100
    humanProbability: number; // 0 to 100
    verdict: 'AI' | 'Human';
    sentiment: {
      score: number;
      label: string;
      emoji: string;
    };
    sentenceHeatmap: { text: string; score: number }[]; // 0 (Human) to 1 (AI)
  };
}
