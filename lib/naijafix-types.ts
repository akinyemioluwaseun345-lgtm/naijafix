export interface NaijaFixAnalysisResponse {
  problem: string;
  summary: string;
  missingInformation: string[];
  nextQuestion: string | null;
  recommendedActions: string[];
  evidence: string[];
}