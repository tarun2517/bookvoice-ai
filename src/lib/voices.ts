export const voiceOptions = [
  {
    id: "en-US-JennyNeural",
    label: "Jenny - calm female",
    gender: "female",
    language: "English US",
    engine: "edge"
  },
  {
    id: "en-US-AriaNeural",
    label: "Aria - audiobook female",
    gender: "female",
    language: "English US",
    engine: "edge"
  },
  {
    id: "en-GB-SoniaNeural",
    label: "Sonia - British female",
    gender: "female",
    language: "English UK",
    engine: "edge"
  },
  {
    id: "hi-IN-SwaraNeural",
    label: "Swara - Hindi female",
    gender: "female",
    language: "Hindi",
    engine: "edge"
  },
  {
    id: "en-US-GuyNeural",
    label: "Guy - deep male",
    gender: "male",
    language: "English US",
    engine: "edge"
  },
  {
    id: "female_calm_local",
    label: "Local female fallback",
    gender: "female",
    language: "Installed OS voice",
    engine: "local"
  },
  {
    id: "female_soft_local",
    label: "Local soft female fallback",
    gender: "female",
    language: "Installed OS voice",
    engine: "local"
  },
  {
    id: "male_deep_local",
    label: "Local male fallback",
    gender: "male",
    language: "Installed OS voice",
    engine: "local"
  }
] as const;

export type VoiceId = (typeof voiceOptions)[number]["id"];

export const supportedVoiceIds = voiceOptions.map((voice) => voice.id) as [VoiceId, ...VoiceId[]];

export function isSupportedVoiceId(value: string): value is VoiceId {
  return voiceOptions.some((voice) => voice.id === value);
}
