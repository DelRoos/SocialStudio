#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Generate voice-over WAV from Gemini TTS API for Deutsch Exam TikTok episodes.

Reads a voiceover-config.yaml per episode, sends one API call per speech block,
splices them with optional silence between (for quiz countdown patterns), and
writes the final WAV directly into the episode's voiceover/ folder.

Usage:
    python tools/generate-voiceover.py <episode-slug>
    python tools/generate-voiceover.py 03-der-die-das-madchen
    python tools/generate-voiceover.py 03-der-die-das-madchen --silence 5000

Requires:
    - tools/.env with GEMINI_API_KEY=your_key_here
    - episodes/<slug>/voiceover-config.yaml

References:
    - Doc AI Studio : docs/marketing/videos/tools/ai-studio-generate-voice-cover.md
    - Gemini API TTS : https://ai.google.dev/gemini-api/docs/speech-generation
"""

import argparse
import os
import sys
import wave
from pathlib import Path

import yaml
from dotenv import load_dotenv
from google import genai
from google.genai import types

# --------------------------------------------------------------------------
# Model fallback : essaie d'abord le modele preview 3.1, fallback sur 2.5
# --------------------------------------------------------------------------
MODEL_FALLBACKS = [
    "gemini-3.1-flash-tts-preview",
]


def build_prompt(cfg: dict, block_text: str) -> str:
    """
    Assemble le prompt API en concatenant les directives (equivalent Composer AI Studio)
    puis le texte a lire. Voir doc §16 : Scene/Context/AudioProfile n'ont pas de champ
    dedie dans l'API, on les met en tete du contenu en langage naturel.
    """
    parts = []
    if cfg.get('scene'):
        parts.append(f"[SCENE]\n{cfg['scene'].strip()}")
    if cfg.get('sample_context'):
        parts.append(f"[SAMPLE CONTEXT]\n{cfg['sample_context'].strip()}")
    if cfg.get('audio_profile'):
        parts.append(f"[SPEAKER AUDIO PROFILE]\n{cfg['audio_profile'].strip()}")
    style = cfg.get('style')
    pace = cfg.get('pace')
    accent = cfg.get('accent', 'Neutral')
    if style or pace:
        parts.append(
            f"[DIRECTOR NOTE]\n"
            f"Style: {style or 'Natural'}. "
            f"Pace: {pace or 'Natural'}. "
            f"Accent: {accent}."
        )
    parts.append(f"[SPEAK EXACTLY THIS TEXT]\n{block_text.strip()}")
    return "\n\n".join(parts)


def call_tts(client: genai.Client, model: str, prompt: str, voice: str, temperature: float) -> tuple[bytes, str]:
    """
    Un appel API TTS. Retourne (raw_bytes_PCM, mime_type).
    """
    response = client.models.generate_content(
        model=model,
        contents=prompt,
        config=types.GenerateContentConfig(
            response_modalities=["AUDIO"],
            temperature=temperature,
            speech_config=types.SpeechConfig(
                voice_config=types.VoiceConfig(
                    prebuilt_voice_config=types.PrebuiltVoiceConfig(
                        voice_name=voice,
                    )
                )
            ),
        )
    )
    part = response.candidates[0].content.parts[0]
    if not part.inline_data:
        raise RuntimeError(f"API returned no audio data. Full response: {response}")
    return part.inline_data.data, part.inline_data.mime_type


def resolve_model(client: genai.Client, requested: str) -> str:
    """
    Verifie que le modele demande est disponible ; sinon fallback dans MODEL_FALLBACKS.
    """
    candidates = [requested] if requested else []
    for fb in MODEL_FALLBACKS:
        if fb not in candidates:
            candidates.append(fb)

    # On ne fait pas de check API préventif — on tente le call, si échec on tombe sur le suivant
    return candidates


def generate_block(client: genai.Client, cfg: dict, block: dict) -> bytes:
    """
    Genere une piste WAV/PCM pour un bloc de parole. Fallback modele.
    """
    prompt = build_prompt(cfg, block['text'])
    voice = cfg.get('voice', 'Kore')
    temperature = float(cfg.get('temperature', 1.0))

    for model in resolve_model(client, cfg.get('model')):
        try:
            print(f"  [Block {block['id']}] Trying model={model} voice={voice} temp={temperature}")
            pcm, mime = call_tts(client, model, prompt, voice, temperature)
            print(f"  [Block {block['id']}] OK model={model} mime={mime} bytes={len(pcm)}")
            return pcm, mime
        except Exception as e:
            msg = str(e)
            print(f"  [Block {block['id']}] FAILED model={model} : {msg[:200]}")
            # NotFound / permission → try next; anything else → raise
            if 'not found' in msg.lower() or 'unavailable' in msg.lower() or '404' in msg:
                continue
            raise

    raise RuntimeError("All model candidates failed. Check API key and model availability.")


def parse_mime_sample_rate(mime: str, default: int = 24000) -> int:
    """
    Parse le sample rate depuis le mime type Gemini (audio/L16;rate=24000).
    """
    if not mime:
        return default
    for part in mime.split(';'):
        part = part.strip().lower()
        if part.startswith('rate='):
            try:
                return int(part.split('=', 1)[1])
            except ValueError:
                return default
    return default


def splice_pcm_with_silence(pcm_blocks: list[bytes], silence_ms: int, sample_rate: int, sample_width: int = 2) -> bytes:
    """
    Concatene les blocs PCM en inserant silence_ms de silence entre chaque.
    sample_width en bytes (2 = 16-bit).
    """
    if not pcm_blocks:
        return b''
    if silence_ms <= 0 or len(pcm_blocks) < 2:
        return b''.join(pcm_blocks)
    silence_bytes = b'\x00' * (int(sample_rate * silence_ms / 1000) * sample_width)
    result = pcm_blocks[0]
    for b in pcm_blocks[1:]:
        result += silence_bytes + b
    return result


def write_wav(path: Path, pcm: bytes, sample_rate: int, channels: int = 1, sample_width: int = 2) -> None:
    """
    Ecrit un fichier WAV a partir de PCM brut.
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), 'wb') as wf:
        wf.setnchannels(channels)
        wf.setsampwidth(sample_width)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate voice-over WAV via Gemini TTS from voiceover-config.yaml"
    )
    parser.add_argument('slug', help='Episode slug, e.g. 03-der-die-das-madchen')
    parser.add_argument(
        '--silence', type=int, default=None,
        help='Override silence_between_blocks_ms from config'
    )
    parser.add_argument(
        '--dry-run', action='store_true',
        help='Print the assembled prompt(s) without calling the API'
    )
    args = parser.parse_args()

    # -------------------- Load env --------------------
    tools_dir = Path(__file__).resolve().parent
    load_dotenv(tools_dir / '.env')
    api_key = os.environ.get('GEMINI_API_KEY') or os.environ.get('GOOGLE_API_KEY')
    if not api_key:
        print("ERREUR : GEMINI_API_KEY absent. Cree tools/.env avec :")
        print("  GEMINI_API_KEY=ta_cle_ici")
        sys.exit(1)

    # -------------------- Locate episode --------------------
    videos_dir = tools_dir.parent
    ep_dir = videos_dir / 'episodes' / args.slug
    if not ep_dir.exists():
        print(f"ERREUR : episode introuvable : {ep_dir}")
        sys.exit(1)

    config_path = ep_dir / 'voiceover-config.yaml'
    if not config_path.exists():
        print(f"ERREUR : config introuvable : {config_path}")
        print("Cree ce fichier (voir tools/README.md pour un template).")
        sys.exit(1)

    with open(config_path, 'r', encoding='utf-8') as f:
        cfg = yaml.safe_load(f)

    blocks = cfg.get('blocks', [])
    if not blocks:
        print("ERREUR : la config n'a aucun bloc de parole (cle 'blocks').")
        sys.exit(1)

    # -------------------- Dry run --------------------
    if args.dry_run:
        for i, block in enumerate(blocks, 1):
            print(f"\n===== BLOCK {i} =====")
            print(build_prompt(cfg, block['text']))
        print("\n[dry-run] Aucun appel API effectue.")
        return

    # -------------------- API client --------------------
    client = genai.Client(api_key=api_key)

    # -------------------- Generate all blocks --------------------
    pcm_blocks = []
    mime_types = []
    for block in blocks:
        pcm, mime = generate_block(client, cfg, block)
        pcm_blocks.append(pcm)
        mime_types.append(mime)

    # -------------------- Splice + save --------------------
    sample_rate = parse_mime_sample_rate(mime_types[0])
    silence_ms = args.silence if args.silence is not None else int(cfg.get('silence_between_blocks_ms', 0))
    merged_pcm = splice_pcm_with_silence(pcm_blocks, silence_ms, sample_rate)

    output_wav = ep_dir / 'voiceover' / cfg['output_filename']
    write_wav(output_wav, merged_pcm, sample_rate)

    # Aussi ecrire chaque bloc individuellement pour debug / re-splicing
    for i, pcm in enumerate(pcm_blocks, 1):
        block_wav = output_wav.parent / f"{output_wav.stem}_block{i}.wav"
        write_wav(block_wav, pcm, sample_rate)

    # -------------------- Summary --------------------
    total_seconds = len(merged_pcm) / (sample_rate * 2)
    per_block = [f"block{i}={len(p)/(sample_rate*2):.2f}s" for i, p in enumerate(pcm_blocks, 1)]
    print(f"\n{'='*60}")
    print(f"OK WAV genere : {output_wav}")
    print(f"   Duree totale : {total_seconds:.2f}s")
    print(f"   Blocs        : {' / '.join(per_block)}")
    print(f"   Silence entre blocs : {silence_ms}ms")
    print(f"   Sample rate  : {sample_rate}Hz mono 16-bit")
    print(f"\nBlocs individuels sauvegardes pour re-splicing :")
    for i in range(1, len(pcm_blocks) + 1):
        print(f"   - {output_wav.parent / f'{output_wav.stem}_block{i}.wav'}")


if __name__ == '__main__':
    main()
