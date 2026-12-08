import type {
  SimulatorManifest,
  UkSimulatorExport,
} from "@/lib/simulator/types";

export const MANIFEST_PATH = "/data/uk-simulator/manifest.json";

export async function loadSimulatorManifest(
  fetcher: typeof fetch = fetch,
): Promise<SimulatorManifest> {
  const response = await fetcher(MANIFEST_PATH, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Unable to load simulator manifest (${response.status}).`);
  }
  return (await response.json()) as SimulatorManifest;
}

export async function loadSimulatorExport(
  path: string,
  fetcher: typeof fetch = fetch,
): Promise<UkSimulatorExport> {
  const response = await fetcher(path, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Unable to load simulator export (${response.status}).`);
  }
  return (await response.json()) as UkSimulatorExport;
}
