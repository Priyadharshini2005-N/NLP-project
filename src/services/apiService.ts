import { AnalysisResults } from "../types";

export async function fetchFullForensicAnalysis(text: string): Promise<AnalysisResults> {
  const response = await fetch('/api/analyze-full', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text })
  });
  
  if (!response.ok) throw new Error('Local forensic analysis failed');
  return response.json();
}

export async function trainModel(data: { text: string; label: string }[]): Promise<{ success: boolean; message: string }> {
  const response = await fetch('/api/train', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Training failed');
  }

  return response.json();
}
