// src/services/rulesDocumentService.ts
import { Platform } from 'react-native';

export interface PdfDocumentSource {
  uri: string;
  cache?: boolean;
}

/**
 * Resolves the source for the Expert Rules & Regulations PDF.
 * Currently points to the locally bundled asset (`expert_rules.pdf`).
 * Designed so a remote URL (e.g., Firebase Storage) with local caching
 * can be plugged in later without modifying ExpertRulesPage.
 */
export function getRulesPdfSource(remoteUrl?: string): PdfDocumentSource {
  if (remoteUrl) {
    return {
      uri: remoteUrl,
      cache: true,
    };
  }

  return Platform.select<PdfDocumentSource>({
    android: { uri: 'bundle-assets://custom/expert_rules.pdf', cache: false },
    ios: { uri: 'bundle-assets://expert_rules.pdf', cache: false },
    default: { uri: 'bundle-assets://custom/expert_rules.pdf', cache: false },
  });
}
