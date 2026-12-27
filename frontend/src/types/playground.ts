export type GenerateRequest = {
  prompt: string;
  model: string;
  maxTokens: number;
};

export type GenerateResponse = {
  model: string;
  response: string;
  provider: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  estimatedCost: number;
};
