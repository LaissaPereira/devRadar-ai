"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { createHttpApi, createMockApi, type RadarApi } from "./api";

const RadarApiContext = createContext<RadarApi | null>(null);

export function RadarApiProvider({ children }: { children: ReactNode }) {
  const [api] = useState<RadarApi>(() =>
    process.env.NEXT_PUBLIC_RADAR_MOCK === "true"
      ? createMockApi()
      : createHttpApi(""),
  );

  return (
    <RadarApiContext.Provider value={api}>{children}</RadarApiContext.Provider>
  );
}

export function useRadarApi() {
  const api = useContext(RadarApiContext);
  if (!api) {
    throw new Error("useRadarApi must be used within a RadarApiProvider.");
  }
  return api;
}
