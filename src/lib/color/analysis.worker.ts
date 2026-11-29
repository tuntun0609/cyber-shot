import { analyzePixels } from "./analysis";
import type { AnalysisRequest, AnalysisResponse } from "./types";

self.onmessage = (event: MessageEvent<AnalysisRequest>) => {
  const { pixels, settings, region } = event.data;
  let response: AnalysisResponse;
  try {
    response = {
      success: true,
      result: {
        full: analyzePixels(pixels, settings),
        region: region ? analyzePixels(pixels, settings, region) : null,
      },
    };
  } catch (error) {
    response = {
      success: false,
      error: error instanceof Error ? error.message : "分析失败，请重试。",
    };
  }
  self.postMessage(response);
};
