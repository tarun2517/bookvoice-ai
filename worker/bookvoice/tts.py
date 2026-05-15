from __future__ import annotations

import asyncio
import platform
import shutil
import subprocess
import tempfile
import wave
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class VoiceProfile:
    voice_id: str
    provider: str
    gender: str
    aliases: tuple[str, ...]
    rate_adjustment: str = "+0%"


VOICE_PROFILES: dict[str, VoiceProfile] = {
    "en-US-JennyNeural": VoiceProfile("en-US-JennyNeural", "edge", "female", ("jenny", "zira", "aria", "susan"), "-6%"),
    "en-US-AriaNeural": VoiceProfile("en-US-AriaNeural", "edge", "female", ("aria", "jenny", "zira", "susan"), "-4%"),
    "en-GB-SoniaNeural": VoiceProfile("en-GB-SoniaNeural", "edge", "female", ("sonia", "hazel", "zira", "jenny"), "-4%"),
    "hi-IN-SwaraNeural": VoiceProfile("hi-IN-SwaraNeural", "edge", "female", ("swara", "kalpana", "zira", "jenny"), "-2%"),
    "en-US-GuyNeural": VoiceProfile("en-US-GuyNeural", "edge", "male", ("guy", "david", "mark"), "-4%"),
    "female_calm_local": VoiceProfile("female_calm_local", "local", "female", ("zira", "jenny", "aria", "susan", "hazel", "female"), "-6%"),
    "female_soft_local": VoiceProfile("female_soft_local", "local", "female", ("zira", "jenny", "aria", "susan", "hazel", "female"), "-8%"),
    "male_deep_local": VoiceProfile("male_deep_local", "local", "male", ("david", "guy", "mark", "male"), "-5%"),
}


class LocalTtsEngine:
    """Offline TTS adapter. pyttsx3 uses SAPI5 on Windows and eSpeak/NSSpeech elsewhere."""

    def synthesize(self, text: str, output_stem: Path, voice_id: str, speed: float) -> tuple[Path, str]:
        profile = VOICE_PROFILES.get(voice_id)
        if profile is None:
            raise ValueError(f"Unsupported voice_id: {voice_id}")

        if profile.provider == "edge":
            try:
                return asyncio.run(self._synthesize_edge(text, output_stem, profile, speed))
            except Exception as exc:
                try:
                    return self._synthesize_local(text, output_stem, profile, speed)
                except Exception as local_exc:
                    raise RuntimeError(
                        f"Voice {profile.voice_id} failed through Edge TTS and local fallback. Edge error: {exc}. Local error: {local_exc}"
                    ) from local_exc

        return self._synthesize_local(text, output_stem, profile, speed)

    async def _synthesize_edge(self, text: str, output_stem: Path, profile: VoiceProfile, speed: float) -> tuple[Path, str]:
        import edge_tts

        mp3_path = output_stem.with_suffix(".mp3")
        mp3_path.parent.mkdir(parents=True, exist_ok=True)
        rate = self._edge_rate(profile.rate_adjustment, speed)
        communicate = edge_tts.Communicate(self._safe_text(text), profile.voice_id, rate=rate)
        await communicate.save(str(mp3_path))
        if not mp3_path.exists() or mp3_path.stat().st_size == 0:
            raise RuntimeError("Edge TTS returned an empty audio file.")
        return mp3_path, "audio/mpeg"

    def _synthesize_local(self, text: str, output_stem: Path, profile: VoiceProfile, speed: float) -> tuple[Path, str]:
        if platform.system().lower() == "windows":
            try:
                return self._synthesize_windows_sapi(text, output_stem, profile, speed)
            except Exception:
                pass
        else:
            try:
                return self._synthesize_espeak(text, output_stem, profile, speed)
            except Exception:
                pass

        wav_path = output_stem.with_suffix(".wav")
        import pyttsx3

        engine = pyttsx3.init()
        engine.setProperty("rate", int(165 * speed))
        selected = self._select_voice(engine, profile)
        if selected is None and profile.gender == "female":
            raise RuntimeError("No installed female local voice was found. Install a Windows female voice or use an Edge neural female voice.")
        engine.save_to_file(self._safe_text(text), str(wav_path))
        engine.runAndWait()

        mp3_path = output_stem.with_suffix(".mp3")
        if shutil.which("ffmpeg"):
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(wav_path), "-codec:a", "libmp3lame", "-qscale:a", "4", str(mp3_path)],
                check=False,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            if mp3_path.exists() and mp3_path.stat().st_size > 0:
                return mp3_path, "audio/mpeg"

        return wav_path, "audio/wav"

    def _synthesize_espeak(self, text: str, output_stem: Path, profile: VoiceProfile, speed: float) -> tuple[Path, str]:
        wav_path = output_stem.with_suffix(".wav")
        wav_path.parent.mkdir(parents=True, exist_ok=True)
        voice = "en-us+f3" if profile.gender == "female" else "en-us+m3"
        words_per_minute = str(max(90, min(260, int(165 * speed))))
        result = subprocess.run(
            ["espeak-ng", "-v", voice, "-s", words_per_minute, "-w", str(wav_path), self._safe_text(text)],
            check=False,
            capture_output=True,
            text=True,
        )
        if result.returncode != 0:
            raise RuntimeError((result.stderr or result.stdout or "espeak-ng failed").strip())
        if not wav_path.exists() or wav_path.stat().st_size == 0:
            raise RuntimeError("espeak-ng returned an empty audio file.")

        mp3_path = output_stem.with_suffix(".mp3")
        if shutil.which("ffmpeg"):
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(wav_path), "-codec:a", "libmp3lame", "-qscale:a", "4", str(mp3_path)],
                check=False,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            if mp3_path.exists() and mp3_path.stat().st_size > 0:
                return mp3_path, "audio/mpeg"

        return wav_path, "audio/wav"

    def _synthesize_windows_sapi(self, text: str, output_stem: Path, profile: VoiceProfile, speed: float) -> tuple[Path, str]:
        wav_path = output_stem.with_suffix(".wav")
        wav_path.parent.mkdir(parents=True, exist_ok=True)
        voice_name = self._select_windows_voice(profile)
        if voice_name is None:
            raise RuntimeError(f"No installed Windows {profile.gender} voice matched {profile.voice_id}.")

        with tempfile.NamedTemporaryFile("w", encoding="utf-8", suffix=".txt", delete=False) as text_file:
            text_file.write(self._safe_text(text))
            text_path = Path(text_file.name)

        script_path = Path(__file__).with_name("sapi_tts.ps1")
        rate = max(-10, min(10, int((speed - 1) * 10)))
        try:
            result = subprocess.run(
                [
                    "powershell",
                    "-NoProfile",
                    "-ExecutionPolicy",
                    "Bypass",
                    "-File",
                    str(script_path),
                    "-TextPath",
                    str(text_path),
                    "-OutputPath",
                    str(wav_path),
                    "-VoiceName",
                    voice_name,
                    "-Rate",
                    str(rate),
                    "-Volume",
                    "100",
                ],
                check=False,
                capture_output=True,
                text=True,
            )
        finally:
            text_path.unlink(missing_ok=True)

        if result.returncode != 0:
            raise RuntimeError((result.stderr or result.stdout or "Windows SAPI failed").strip())
        if not wav_path.exists() or wav_path.stat().st_size == 0:
            raise RuntimeError("Windows SAPI returned an empty audio file.")

        mp3_path = output_stem.with_suffix(".mp3")
        if shutil.which("ffmpeg"):
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(wav_path), "-codec:a", "libmp3lame", "-qscale:a", "4", str(mp3_path)],
                check=False,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            if mp3_path.exists() and mp3_path.stat().st_size > 0:
                return mp3_path, "audio/mpeg"

        return wav_path, "audio/wav"

    def _select_windows_voice(self, profile: VoiceProfile) -> str | None:
        command = (
            "Add-Type -AssemblyName System.Speech; "
            "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer; "
            "$s.GetInstalledVoices() | ForEach-Object { "
            "$_.VoiceInfo.Name + '|' + $_.VoiceInfo.Gender + '|' + $_.VoiceInfo.Culture.Name }"
        )
        result = subprocess.run(["powershell", "-NoProfile", "-Command", command], check=False, capture_output=True, text=True)
        if result.returncode != 0:
            return None

        voices: list[tuple[str, str, str]] = []
        for line in result.stdout.splitlines():
            parts = line.strip().split("|")
            if len(parts) == 3:
                voices.append((parts[0], parts[1].lower(), parts[2].lower()))

        for alias in profile.aliases:
            for name, gender, _culture in voices:
                if alias.lower() in name.lower() and (profile.gender in gender or alias.lower() not in ("male", "female")):
                    return name

        for name, gender, _culture in voices:
            if profile.gender in gender:
                return name

        return voices[0][0] if profile.gender == "male" and voices else None

    def _select_voice(self, engine, profile: VoiceProfile):
        voices = engine.getProperty("voices") or []
        for alias in profile.aliases:
            for voice in voices:
                haystack = f"{getattr(voice, 'id', '')} {getattr(voice, 'name', '')} {getattr(voice, 'gender', '')}".lower()
                if alias.lower() in haystack:
                    engine.setProperty("voice", voice.id)
                    return voice

        if profile.gender == "male" and voices:
            engine.setProperty("voice", voices[0].id)
            return voices[0]

        return None

    def _safe_text(self, text: str) -> str:
        clean = " ".join(text.split())
        return clean[:12000]

    def _edge_rate(self, base: str, speed: float) -> str:
        base_value = int(base.replace("%", ""))
        speed_value = int((speed - 1) * 100)
        value = max(-50, min(50, base_value + speed_value))
        return f"{value:+d}%"

    def _write_silence_placeholder(self, path: Path, seconds: int) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        sample_rate = 22050
        frames = b"\x00\x00" * sample_rate * seconds
        with wave.open(str(path), "wb") as audio:
            audio.setnchannels(1)
            audio.setsampwidth(2)
            audio.setframerate(sample_rate)
            audio.writeframes(frames)
