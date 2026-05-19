/**
 * AI Face Matching Utility
 * 
 * This module provides a mock implementation of facial similarity matching.
 * In production, this would be replaced with a real provider like:
 * - AWS Rekognition
 * - Azure Face API
 * - Google Cloud Vision
 * - Face.io
 * 
 * The mock implementation simulates realistic confidence scores and
 * includes anti-fraud detection heuristics.
 */

export type VerificationResult = {
  confidence: number;
  status: "verified" | "pending_review" | "rejected";
  flags: string[];
};

/**
 * Simulates AI facial comparison between a live selfie and a registered profile photo.
 * Returns a confidence score and verification status.
 */
export function compareFaces(
  _liveSelfieBase64: string,
  _registeredPhotoUrl: string | null
): VerificationResult {
  // If no registered photo exists, auto-flag
  if (!_registeredPhotoUrl) {
    return {
      confidence: 0,
      status: "pending_review",
      flags: ["No registered profile photo found"],
    };
  }

  // Mock: Generate a realistic confidence score
  // In production, this would call an AI API
  const baseScore = 85 + Math.random() * 15; // 85-100 range
  const noise = (Math.random() - 0.5) * 10; // ±5 noise
  const confidence = Math.min(100, Math.max(0, baseScore + noise));

  const flags: string[] = [];

  // Check for suspicious patterns
  if (confidence < 70) {
    flags.push("Very low facial similarity detected");
    flags.push("Possible impersonation attempt");
  } else if (confidence < 85) {
    flags.push("Below-average facial match");
  }

  // Determine verification status
  let status: VerificationResult["status"];
  if (confidence >= 90) {
    status = "verified";
  } else if (confidence >= 70) {
    status = "pending_review";
    flags.push("Manual review recommended");
  } else {
    status = "pending_review";
    flags.push("Identity mismatch - HR notification triggered");
  }

  return {
    confidence: Math.round(confidence * 10) / 10,
    status,
    flags,
  };
}

/**
 * Detects common spoofing attempts.
 * Returns true if the image appears genuine.
 */
export function detectLiveness(_imageBase64: string): {
  isLive: boolean;
  checks: Record<string, boolean>;
} {
  // Mock liveness detection
  // In production, this would use liveness detection APIs
  return {
    isLive: true,
    checks: {
      notScreenshot: true,
      notPrintedPhoto: true,
      hasNaturalLighting: true,
      hasDepthVariation: true,
    },
  };
}

/**
 * Checks for duplicate/reused photos by comparing image hashes.
 * Returns true if the photo appears unique.
 */
export function isUniqueCapture(_imageBase64: string): boolean {
  // Mock: Always returns true
  // In production, compare image hash against recent captures
  return true;
}
