import { fileURLToPath } from "node:url";

import {
  createManagedPointerClass,
  DynamicLibrary,
  encodeCString,
  littleEndian,
  livenessBarrier,
  type ManagedPointer,
  Pointer,
  PointerView,
} from "./ffi.ts";
import { uuidFromBytes, uuidToBytes } from "./uuid.ts";
import symbols, {
  type OpenJtalkRc,
  type VoicevoxAccelerationMode,
  type VoicevoxAudioFeature,
  type VoicevoxOnExistingVoiceModelId,
  type VoicevoxOnnxruntime,
  type VoicevoxSynthesisStream,
  type VoicevoxSynthesizer,
  type VoicevoxUserDict,
  type VoicevoxUserDictWordType,
  type VoicevoxVoiceModelFile,
} from "./voicevox_core.h.ts";

export class VoicevoxError extends Error {
  code: number;

  constructor(code: number, message?: string) {
    super(message);
    this.name = "VoicevoxError";
    this.code = code;
  }
}

export interface Onnxruntime {
  readonly recommendedVersionedFilename: string;
  readonly recommendedUnversionedFilename: string;
  load: (path?: string | URL) => undefined;
}

export type Capability = "talk" | "singing teacher" | "frame decode";

export interface Voice {
  readonly id: number;
  readonly style: string;
  readonly capabilities: readonly Capability[];
  readonly order: number | null;
}

export interface Speaker {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly voices: readonly Voice[];
  readonly order: number | null;
}

export interface SupportedDevices {
  readonly cpu: boolean;
  readonly cuda: boolean;
  readonly dml: boolean;
}

export type Consonant =
  | "b"
  | "by"
  | "ch"
  | "d"
  | "dy"
  | "f"
  | "g"
  | "gw"
  | "gy"
  | "h"
  | "hy"
  | "j"
  | "k"
  | "kw"
  | "ky"
  | "m"
  | "my"
  | "n"
  | "ny"
  | "p"
  | "py"
  | "r"
  | "ry"
  | "s"
  | "sh"
  | "t"
  | "ts"
  | "ty"
  | "v"
  | "w"
  | "y"
  | "z";
export type NonConsonant =
  | "pau"
  | `${string}sil${string}`
  | "A"
  | "E"
  | "I"
  | "N"
  | "O"
  | "U"
  | "a"
  | "cl"
  | "e"
  | "i"
  | "o"
  | "u";
export type Phoneme = Consonant | NonConsonant;

export interface LengthPhoneme<P extends Phoneme = Phoneme> {
  phoneme: P;
  length: number;
}

export interface Mora {
  text: string;
  consonant?: LengthPhoneme<Consonant> | undefined;
  vowel: LengthPhoneme<NonConsonant>;
  pitch: number;
}

export interface AccentPhrase {
  moras: Mora[];
  accent: number;
  pause?: Mora | undefined;
  interrogative?: boolean | undefined;
}

export interface Utterance {
  accentPhrases: AccentPhrase[];
  voiceId: number;
  volume: number;
  rate: number;
  pitch: number;
  intonation: number;
  paddingStart: number;
  paddingEnd: number;
  outputSampleRate: number;
  outputStereo: boolean;
}

export interface CreateUtteranceResult {
  utterance: Utterance;
  kana: string;
}

export interface FramePhoneme {
  phoneme: Phoneme;
  frameLength: number;
  marker?: string | undefined;
}

export interface Song {
  frameF0: number[];
  frameVolume: number[];
  framePhonemes: FramePhoneme[];
  volume: number;
  outputSampleRate: number;
  outputStereo: boolean;
}

export interface Note {
  lyric: string;
  key: number;
}

export interface NoteOrPause {
  note: Note | null;
  frameLength: number;
  marker?: string | undefined;
}

export interface Score {
  notes: NoteOrPause[];
}

export type DuplicatePolicy = "error" | "replace" | "ignore";

export interface LoadModelOptions {
  onDuplicate?: DuplicatePolicy | undefined;
}

export interface TtsOptions {
  enableInterrogativeUpspeak?: boolean | undefined;
}

export interface SynthesisOptions {
  enableInterrogativeUpspeak?: boolean | undefined;
}

export interface StreamingSynthesisOptions {
  start?: number | undefined;
  segmentLength?: number | undefined;
  enableInterrogativeUpspeak?: boolean | undefined;
}

export interface Synthesizer extends Disposable {
  readonly gpuEnabled: boolean;
  readonly speakers: readonly Speaker[];
  loadModel(
    model: VoiceModelFile,
    options?: LoadModelOptions,
  ): Promise<undefined>;
  loadModelSync(model: VoiceModelFile, options?: LoadModelOptions): undefined;
  unloadModel(modelId: string): undefined;
  isModelLoaded(modelId: string): boolean;
  tts(
    voiceId: number,
    text: string,
    options?: TtsOptions,
  ): Promise<Uint8Array<ArrayBuffer>>;
  ttsSync(
    voiceId: number,
    text: string,
    options?: TtsOptions,
  ): Uint8Array<ArrayBuffer>;
  ttsFromKana(
    voiceId: number,
    kana: string,
    options?: TtsOptions,
  ): Promise<Uint8Array<ArrayBuffer>>;
  ttsFromKanaSync(
    voiceId: number,
    kana: string,
    options?: TtsOptions,
  ): Uint8Array<ArrayBuffer>;
  speak(
    utterance: Utterance,
    options?: SynthesisOptions,
  ): Promise<Uint8Array<ArrayBuffer>>;
  speakSync(
    utterance: Utterance,
    options?: SynthesisOptions,
  ): Uint8Array<ArrayBuffer>;
  createAudioFeature(
    utterance: Utterance,
    options?: SynthesisOptions,
  ): Promise<AudioFeature>;
  createAudioFeatureSync(
    utterance: Utterance,
    options?: SynthesisOptions,
  ): AudioFeature;
  render(
    audioFeature: AudioFeature,
    startFrame?: number,
    endFrame?: number,
  ): Promise<Uint8Array<ArrayBuffer>>;
  renderSync(
    audioFeature: AudioFeature,
    startFrame?: number,
    endFrame?: number,
  ): Uint8Array<ArrayBuffer>;
  speakStreaming(
    utterance: Utterance,
    options?: StreamingSynthesisOptions,
  ): AsyncIteratorObject<Uint8Array<ArrayBuffer>, undefined>;
  speakStreamingSync(
    utterance: Utterance,
    options?: StreamingSynthesisOptions,
  ): IteratorObject<Uint8Array<ArrayBuffer>, undefined>;
  createUtterance(
    voiceId: number,
    text: string,
  ): Promise<CreateUtteranceResult>;
  createUtteranceSync(voiceId: number, text: string): CreateUtteranceResult;
  createUtteranceFromKana(
    voiceId: number,
    kana: string,
  ): Promise<CreateUtteranceResult>;
  createUtteranceFromKanaSync(
    voiceId: number,
    kana: string,
  ): CreateUtteranceResult;
  createAccentPhrases(voiceId: number, text: string): Promise<AccentPhrase[]>;
  createAccentPhrasesSync(voiceId: number, text: string): AccentPhrase[];
  createAccentPhrasesFromKana(
    voiceId: number,
    kana: string,
  ): Promise<AccentPhrase[]>;
  createAccentPhrasesFromKanaSync(
    voiceId: number,
    kana: string,
  ): AccentPhrase[];
  replacePhonemeLengthAndMoraPitch(
    voiceId: number,
    accentPhrases: readonly AccentPhrase[],
  ): Promise<AccentPhrase[]>;
  replacePhonemeLengthAndMoraPitchSync(
    voiceId: number,
    accentPhrases: readonly AccentPhrase[],
  ): AccentPhrase[];
  replacePhonemeLength(
    voiceId: number,
    accentPhrases: readonly AccentPhrase[],
  ): Promise<AccentPhrase[]>;
  replacePhonemeLengthSync(
    voiceId: number,
    accentPhrases: readonly AccentPhrase[],
  ): AccentPhrase[];
  replaceMoraPitch(
    voiceId: number,
    accentPhrases: readonly AccentPhrase[],
  ): Promise<AccentPhrase[]>;
  replaceMoraPitchSync(
    voiceId: number,
    accentPhrases: readonly AccentPhrase[],
  ): AccentPhrase[];
  createSong(voiceId: number, score: Score): Promise<Song>;
  createSongSync(voiceId: number, score: Score): Song;
  createFrameF0(
    voiceId: number,
    score: Score,
    song: Pick<Song, "framePhonemes">,
  ): Promise<number[]>;
  createFrameF0Sync(
    voiceId: number,
    score: Score,
    song: Pick<Song, "framePhonemes">,
  ): number[];
  createFrameVolume(
    voiceId: number,
    score: Score,
    song: Pick<Song, "frameF0" | "framePhonemes">,
  ): Promise<number[]>;
  createFrameVolumeSync(
    voiceId: number,
    score: Score,
    song: Pick<Song, "frameF0" | "framePhonemes">,
  ): number[];
  sing(voiceId: number, song: Song): Promise<Uint8Array<ArrayBuffer>>;
  singSync(voiceId: number, song: Song): Uint8Array<ArrayBuffer>;
  dispose(): undefined;
}

export type AccelerationMode = "auto" | "cpu" | "gpu";

export interface SynthesizerOptions {
  accelerationMode?: AccelerationMode | undefined;
  numThreads?: number | undefined;
}

export interface SynthesizerConstructor {
  new (): never;
  readonly supportedDevices: SupportedDevices;
  create(openJtalk: OpenJtalk, options?: SynthesizerOptions): Synthesizer;
  createUtteranceFromAccentPhrases(
    voiceId: number,
    accentPhrases: readonly AccentPhrase[],
  ): CreateUtteranceResult;
  readonly prototype: Synthesizer;
}

export interface VoiceModelFile extends Disposable {
  readonly id: string;
  readonly speakers: readonly Speaker[];
  readonly sampleRate: number;
  dispose(): undefined;
}

export interface VoiceModelFileConstructor {
  new (): never;
  open(path: string | URL): Promise<VoiceModelFile>;
  openSync(path: string | URL): VoiceModelFile;
  readonly prototype: VoiceModelFile;
}

export interface AudioFeature extends Disposable {
  readonly frames: number;
  dispose(): undefined;
}

export interface AudioFeatureConstructor {
  new (): never;
  readonly framesPerSecond: number;
  readonly prototype: AudioFeature;
}

export interface OpenJtalk extends Disposable {
  useUserDict(userDict: UserDict): Promise<undefined>;
  useUserDictSync(userDict: UserDict): undefined;
  analyze(text: string): AccentPhrase[];
  dispose(): undefined;
}

export interface OpenJtalkConstructor {
  new (): never;
  create(dictDir: string | URL): Promise<OpenJtalk>;
  createSync(dictDir: string | URL): OpenJtalk;
  readonly prototype: OpenJtalk;
}

export type PartOfSpeech =
  | "proper noun"
  | "common noun"
  | "verb"
  | "adjective"
  | "suffix";

export interface Word {
  text: string;
  pronunciation: string;
  accentType: number;
  partOfSpeech?: PartOfSpeech | undefined;
  priority?: number | undefined;
}

export interface UserDict extends Disposable {
  addWord(word: Word): string;
  updateWord(id: string, word: Word): undefined;
  deleteWord(id: string): undefined;
  importFrom(other: UserDict): undefined;
  save(path: string | URL): Promise<undefined>;
  saveSync(path: string | URL): undefined;
  load(path: string | URL): Promise<undefined>;
  loadSync(path: string | URL): undefined;
  toJSON(): unknown;
  dispose(): undefined;
}

export interface UserDictConstructor {
  new (): never;
  create(): UserDict;
  readonly prototype: UserDict;
}

export interface VoicevoxCoreExports {
  readonly VERSION: string;
  readonly Onnxruntime: Onnxruntime | undefined;
  readonly Synthesizer: SynthesizerConstructor;
  readonly VoiceModelFile: VoiceModelFileConstructor;
  readonly AudioFeature: AudioFeatureConstructor;
  readonly OpenJtalk: OpenJtalkConstructor;
  readonly UserDict: UserDictConstructor;
}

export interface VoicevoxCoreLibrary extends AsyncDisposable {
  exports: VoicevoxCoreExports;
  unload: () => Promise<undefined>;
}

const illegalConstructorKey = Symbol();

function illegalConstructor(key: unknown): undefined {
  if (key !== illegalConstructorKey) {
    throw new TypeError("Illegal constructor");
  }
}

function isSome<T>(value: T): value is NonNullable<T> {
  return value !== null && value !== undefined;
}

function asPath(pathOrURL: string | URL): string {
  return typeof pathOrURL === "string" ? pathOrURL : fileURLToPath(pathOrURL);
}

function encodePath(pathOrURL: string | URL): Uint8Array<ArrayBuffer> {
  return encodeCString(asPath(pathOrURL));
}

function asDataView(view: ArrayBufferView<ArrayBuffer>): DataView<ArrayBuffer> {
  return new DataView(view.buffer, view.byteOffset, view.byteLength);
}

class Latch {
  #promise = Promise.resolve();
  #resolve = () => {};
  #count = 0;

  wait(): Promise<undefined> {
    return this.#promise as Promise<undefined>;
  }

  countDown(): undefined {
    if (--this.#count === 0) {
      this.#resolve();
    }
  }

  countUp(): undefined {
    if (this.#count++ === 0) {
      this.#promise = new Promise((resolve) => this.#resolve = resolve);
    }
  }
}

const syncLenCell = new BigUint64Array(1);
const syncPtrCell = new BigUint64Array(1);
const syncLenBuf = new Uint8Array(syncLenCell.buffer);
const syncPtrBuf = new Uint8Array(syncPtrCell.buffer);
const syncIdBuf = new Uint8Array(16);

interface SupportedDevicesJson {
  cpu: boolean;
  cuda: boolean;
  dml: boolean;
}

type StyleTypeJson =
  | "talk"
  | "singing_teacher"
  | "frame_decode"
  | "sing"
  | "streaming_talk";

interface StyleJson {
  id: number;
  name: string;
  type: StyleTypeJson;
  order: number | null;
}

interface SpeakerJson {
  name: string;
  styles: StyleJson[];
  version: string;
  speaker_uuid: string;
  order: number | null;
}

interface MoraJson {
  text: string;
  consonant?: Consonant | null | undefined;
  consonant_length?: number | null | undefined;
  vowel: NonConsonant;
  vowel_length: number;
  pitch: number;
}

interface AccentPhraseJson {
  moras: MoraJson[];
  accent: number;
  pause_mora?: MoraJson | null | undefined;
  is_interrogative?: boolean | undefined;
}

interface AudioQueryJson {
  accent_phrases: AccentPhraseJson[];
  speedScale: number;
  pitchScale: number;
  intonationScale: number;
  volumeScale: number;
  prePhonemeLength: number;
  postPhonemeLength: number;
  outputSamplingRate: number;
  outputStereo: boolean;
  kana?: string;
}

interface NoteJson {
  id?: string | null | undefined;
  key?: number | null | undefined;
  lyric: string;
  frame_length: number;
}

interface ScoreJson {
  notes: NoteJson[];
}

interface FramePhonemeJson {
  phoneme: Phoneme;
  frame_length: number;
  note_id?: string | null | undefined;
}

interface FrameAudioQueryJson {
  f0: number[];
  volume: number[];
  phonemes: FramePhonemeJson[];
  volumeScale: number;
  outputSamplingRate: number;
  outputStereo: boolean;
}

function supportedDevicesFromJson(
  json: SupportedDevicesJson,
): SupportedDevices {
  return Object.freeze({
    cpu: json.cpu,
    cuda: json.cuda,
    dml: json.dml,
  });
}

function capabilitiesFromJson(json: StyleTypeJson): readonly Capability[] {
  switch (json) {
    case "talk":
    case "streaming_talk":
      return Object.freeze(["talk"]);
    case "singing_teacher":
      return Object.freeze(["singing teacher"]);
    case "frame_decode":
      return Object.freeze(["frame decode"]);
    case "sing":
      return Object.freeze(["singing teacher", "frame decode"]);
  }
}

function voiceFromJson(json: StyleJson): Voice {
  return Object.freeze({
    id: json.id,
    style: json.name,
    capabilities: capabilitiesFromJson(json.type),
    order: json.order,
  });
}

function speakerFromJson(json: SpeakerJson): Speaker {
  return Object.freeze({
    id: json.speaker_uuid,
    name: json.name,
    version: json.version,
    voices: Object.freeze(json.styles.map(voiceFromJson)),
    order: json.order,
  });
}

function moraToJson(value: Mora): MoraJson {
  return {
    text: value.text,
    consonant: value.consonant?.phoneme,
    consonant_length: value.consonant?.length,
    vowel: value.vowel.phoneme,
    vowel_length: value.vowel.length,
    pitch: value.pitch,
  };
}

function moraFromJson(json: MoraJson): Mora {
  return {
    text: json.text,
    consonant: isSome(json.consonant) && isSome(json.consonant_length)
      ? { phoneme: json.consonant, length: json.consonant_length }
      : undefined,
    vowel: { phoneme: json.vowel, length: json.vowel_length },
    pitch: json.pitch,
  };
}

function accentPhraseToJson(value: AccentPhrase): AccentPhraseJson {
  return {
    moras: value.moras.map(moraToJson),
    accent: value.accent,
    pause_mora: isSome(value.pause) ? moraToJson(value.pause) : undefined,
    is_interrogative: value.interrogative,
  };
}

function accentPhraseFromJson(json: AccentPhraseJson): AccentPhrase {
  return {
    moras: json.moras.map(moraFromJson),
    accent: json.accent,
    pause: isSome(json.pause_mora) ? moraFromJson(json.pause_mora) : undefined,
    interrogative: json.is_interrogative,
  };
}

function utteranceToJson(value: Utterance): AudioQueryJson {
  return {
    accent_phrases: value.accentPhrases.map(accentPhraseToJson),
    speedScale: value.rate,
    pitchScale: value.pitch,
    intonationScale: value.intonation,
    volumeScale: value.volume,
    prePhonemeLength: value.paddingStart,
    postPhonemeLength: value.paddingEnd,
    outputSamplingRate: value.outputSampleRate,
    outputStereo: value.outputStereo,
  };
}

function utteranceFromJson(voiceId: number, json: AudioQueryJson): Utterance {
  return {
    accentPhrases: json.accent_phrases.map(accentPhraseFromJson),
    voiceId,
    volume: json.volumeScale,
    rate: json.speedScale,
    pitch: json.pitchScale,
    intonation: json.intonationScale,
    paddingStart: json.prePhonemeLength,
    paddingEnd: json.postPhonemeLength,
    outputSampleRate: json.outputSamplingRate,
    outputStereo: json.outputStereo,
  };
}

function createUtteranceResultFromJson(
  voiceId: number,
  json: AudioQueryJson,
): CreateUtteranceResult {
  return {
    utterance: utteranceFromJson(voiceId, json),
    kana: json.kana!,
  };
}

function noteToJson(value: NoteOrPause): NoteJson {
  return {
    id: value.marker,
    key: value.note?.key,
    lyric: value.note?.lyric ?? "",
    frame_length: value.frameLength,
  };
}

function scoreToJson(value: Score): ScoreJson {
  return {
    notes: value.notes.map(noteToJson),
  };
}

function framePhonemeToJson(value: FramePhoneme): FramePhonemeJson {
  return {
    phoneme: value.phoneme,
    frame_length: value.frameLength,
  };
}

function framePhonemeFromJson(json: FramePhonemeJson): FramePhoneme {
  return {
    phoneme: json.phoneme,
    frameLength: json.frame_length,
    marker: json.note_id ?? undefined,
  };
}

function songToJson(value: Song): FrameAudioQueryJson {
  return {
    f0: value.frameF0,
    volume: value.frameVolume,
    phonemes: value.framePhonemes.map(framePhonemeToJson),
    volumeScale: value.volume,
    outputSamplingRate: value.outputSampleRate,
    outputStereo: value.outputStereo,
  };
}

function songFromJson(json: FrameAudioQueryJson): Song {
  return {
    frameF0: json.f0,
    frameVolume: json.volume,
    framePhonemes: json.phonemes.map(framePhonemeFromJson),
    volume: json.volumeScale,
    outputSampleRate: json.outputSamplingRate,
    outputStereo: json.outputStereo,
  };
}

const accelerationModeToInt = Object.freeze<
  Record<AccelerationMode, VoicevoxAccelerationMode>
>({
  // @ts-expect-error Remove prototype
  __proto__: null,
  "auto": 0,
  "cpu": 1,
  "gpu": 2,
});
const duplicatePolicyToInt = Object.freeze<
  Record<DuplicatePolicy, VoicevoxOnExistingVoiceModelId>
>({
  // @ts-expect-error Remove prototype
  __proto__: null,
  "error": 0,
  "replace": 1,
  "ignore": 2,
});
const partOfSpeechToInt = Object.freeze<
  Record<PartOfSpeech, VoicevoxUserDictWordType>
>({
  // @ts-expect-error Remove prototype
  __proto__: null,
  "proper noun": 0,
  "common noun": 1,
  "verb": 2,
  "adjective": 3,
  "suffix": 4,
});

function synthesizerOptionsToStruct(
  struct: Uint8Array<ArrayBuffer>,
  value: SynthesizerOptions,
): undefined {
  const view = asDataView(struct);
  const { accelerationMode } = value;
  if (accelerationMode !== undefined) {
    view.setInt32(0, accelerationModeToInt[accelerationMode], littleEndian);
  }
  const { numThreads } = value;
  if (numThreads !== undefined) {
    view.setUint16(4, numThreads, littleEndian);
  }
}

function loadModelOptionsToStruct(
  struct: Uint8Array<ArrayBuffer>,
  value: LoadModelOptions,
): undefined {
  const view = asDataView(struct);
  const { onDuplicate } = value;
  if (onDuplicate !== undefined) {
    view.setInt32(0, duplicatePolicyToInt[onDuplicate], littleEndian);
  }
}

function ttsOptionsToStruct(
  struct: Uint8Array<ArrayBuffer>,
  value: TtsOptions,
): undefined {
  const view = asDataView(struct);
  const { enableInterrogativeUpspeak } = value;
  if (enableInterrogativeUpspeak !== undefined) {
    view.setUint8(0, enableInterrogativeUpspeak ? 1 : 0);
  }
}

function synthesisOptionsToStruct(
  struct: Uint8Array<ArrayBuffer>,
  value: SynthesisOptions,
): undefined {
  const view = asDataView(struct);
  const { enableInterrogativeUpspeak } = value;
  if (enableInterrogativeUpspeak !== undefined) {
    view.setUint8(0, enableInterrogativeUpspeak ? 1 : 0);
  }
}

function renderOptionsToStruct(
  struct: Uint8Array<ArrayBuffer>,
  startFrame: number | undefined,
  endFrame: number | undefined,
): undefined {
  const view = asDataView(struct);
  if (startFrame !== undefined) {
    view.setBigUint64(8, BigInt(startFrame), littleEndian);
  }
  if (endFrame !== undefined) {
    view.setBigUint64(16, BigInt(endFrame), littleEndian);
  }
}

function streamingSynthesisOptionsToStruct(
  struct: Uint8Array<ArrayBuffer>,
  value: StreamingSynthesisOptions,
): undefined {
  const view = asDataView(struct);
  const { start } = value;
  if (start !== undefined) {
    view.setFloat64(0, start, littleEndian);
  }
  const { segmentLength } = value;
  if (segmentLength !== undefined) {
    view.setFloat64(8, segmentLength, littleEndian);
  }
  const { enableInterrogativeUpspeak } = value;
  if (enableInterrogativeUpspeak !== undefined) {
    view.setUint8(16, enableInterrogativeUpspeak ? 1 : 0);
  }
}

function wordOptionsToStruct(
  struct: Uint8Array<ArrayBuffer>,
  value: Word,
): undefined {
  const view = asDataView(struct);
  const { partOfSpeech } = value;
  if (partOfSpeech !== undefined) {
    view.setInt32(24, partOfSpeechToInt[partOfSpeech], littleEndian);
  }
  const { priority } = value;
  if (priority !== undefined) {
    view.setUint8(28, priority);
  }
}

type SynthesizerHandle = ManagedPointer<VoicevoxSynthesizer>;
type VoiceModelFileHandle = ManagedPointer<VoicevoxVoiceModelFile>;
type AudioFeatureHandle = ManagedPointer<VoicevoxAudioFeature>;
type OpenJtalkRcHandle = ManagedPointer<OpenJtalkRc>;
type UserDictHandle = ManagedPointer<VoicevoxUserDict>;

/** @tags allow-ffi */
export function load(path: string | URL): VoicevoxCoreLibrary {
  const lib = DynamicLibrary.open(path, symbols);
  const {
    voicevox_get_onnxruntime_lib_recommended_versioned_filename,
    voicevox_get_onnxruntime_lib_recommended_unversioned_filename,
    voicevox_make_default_load_onnxruntime_options,
    voicevox_onnxruntime_load_once,
    voicevox_onnxruntime_init_once,
    voicevox_open_jtalk_rc_new,
    voicevox_open_jtalk_rc_new_async,
    voicevox_open_jtalk_rc_use_user_dict,
    voicevox_open_jtalk_rc_use_user_dict_async,
    voicevox_open_jtalk_rc_analyze,
    voicevox_open_jtalk_rc_delete,
    voicevox_make_default_initialize_options,
    voicevox_get_version,
    voicevox_get_frame_rate,
    voicevox_audio_query_create_from_accent_phrases,
    voicevox_voice_model_file_open,
    voicevox_voice_model_file_open_async,
    voicevox_voice_model_file_id,
    voicevox_voice_model_file_create_metas_json,
    voicevox_voice_model_file_sampling_rate,
    voicevox_voice_model_file_delete,
    voicevox_synthesizer_new,
    voicevox_synthesizer_delete,
    voicevox_make_default_load_voice_model_options,
    voicevox_synthesizer_load_voice_model,
    voicevox_synthesizer_load_voice_model_async,
    voicevox_synthesizer_unload_voice_model,
    voicevox_synthesizer_is_gpu_mode,
    voicevox_synthesizer_is_loaded_voice_model,
    voicevox_synthesizer_create_metas_json,
    voicevox_onnxruntime_create_supported_devices_json,
    voicevox_synthesizer_create_audio_query_from_kana,
    voicevox_synthesizer_create_audio_query_from_kana_async,
    voicevox_synthesizer_create_audio_query,
    voicevox_synthesizer_create_audio_query_async,
    voicevox_synthesizer_create_accent_phrases_from_kana,
    voicevox_synthesizer_create_accent_phrases_from_kana_async,
    voicevox_synthesizer_create_accent_phrases,
    voicevox_synthesizer_create_accent_phrases_async,
    voicevox_synthesizer_replace_mora_data,
    voicevox_synthesizer_replace_mora_data_async,
    voicevox_synthesizer_replace_phoneme_length,
    voicevox_synthesizer_replace_phoneme_length_async,
    voicevox_synthesizer_replace_mora_pitch,
    voicevox_synthesizer_replace_mora_pitch_async,
    voicevox_make_default_synthesis_options,
    voicevox_synthesizer_synthesis,
    voicevox_synthesizer_synthesis_async,
    voicevox_synthesizer_create_audio_feature,
    voicevox_synthesizer_create_audio_feature_async,
    voicevox_audio_feature_len,
    voicevox_audio_feature_slice_new,
    voicevox_synthesizer_render,
    voicevox_synthesizer_render_async,
    voicevox_audio_feature_delete,
    voicevox_make_default_streaming_synthesis_options,
    voicevox_synthesizer_streaming_synthesis,
    voicevox_synthesizer_streaming_synthesis_async,
    voicevox_synthesis_stream_next,
    voicevox_synthesis_stream_next_async,
    voicevox_synthesis_stream_delete,
    voicevox_make_default_tts_options,
    voicevox_synthesizer_tts_from_kana,
    voicevox_synthesizer_tts_from_kana_async,
    voicevox_synthesizer_tts,
    voicevox_synthesizer_tts_async,
    voicevox_synthesizer_create_sing_frame_audio_query,
    voicevox_synthesizer_create_sing_frame_audio_query_async,
    voicevox_synthesizer_create_sing_frame_f0,
    voicevox_synthesizer_create_sing_frame_f0_async,
    voicevox_synthesizer_create_sing_frame_volume,
    voicevox_synthesizer_create_sing_frame_volume_async,
    voicevox_synthesizer_frame_synthesis,
    voicevox_synthesizer_frame_synthesis_async,
    voicevox_string_free,
    voicevox_bytes_free,
    voicevox_error_result_to_message,
    voicevox_user_dict_word_make,
    voicevox_user_dict_new,
    voicevox_user_dict_load,
    voicevox_user_dict_load_async,
    voicevox_user_dict_add_word,
    voicevox_user_dict_update_word,
    voicevox_user_dict_remove_word,
    voicevox_user_dict_to_json,
    voicevox_user_dict_import,
    voicevox_user_dict_save,
    voicevox_user_dict_save_async,
    voicevox_user_dict_delete,
  } = lib.symbols;
  let unloading = false;
  const throwIfUnloading = () => {
    if (unloading) {
      throw new ReferenceError("Library is unloaded");
    }
  };
  const asyncOps = new Latch();
  const unwrap = (code: number, context: string) => {
    if (code === 0) {
      return;
    }
    const error = new VoicevoxError(
      code,
      `${context}: (${code}) ${
        PointerView.getCString(voicevox_error_result_to_message(code)!)
      }`,
    );
    Error.captureStackTrace?.(error, unwrap);
    throw error;
  };
  let cachedOnnxruntime: Pointer<VoicevoxOnnxruntime> | undefined;
  const getOnnxruntime = (path?: string) => {
    if (cachedOnnxruntime === undefined) {
      throwIfUnloading();
      if (voicevox_onnxruntime_init_once) {
        unwrap(
          voicevox_onnxruntime_init_once(syncPtrBuf),
          "voicevox_onnxruntime_init_once",
        );
      } else {
        const optionsStruct = voicevox_make_default_load_onnxruntime_options!();
        let pathBuf: Uint8Array<ArrayBuffer> | undefined;
        if (path !== undefined) {
          pathBuf = encodeCString(path);
          const view = asDataView(optionsStruct);
          const ptr = Pointer.value(Pointer.of(pathBuf));
          view.setBigUint64(0, ptr, littleEndian);
        }
        unwrap(
          voicevox_onnxruntime_load_once!(optionsStruct, syncPtrBuf),
          "voicevox_onnxruntime_load_once",
        );
        if (pathBuf) {
          livenessBarrier(pathBuf);
        }
      }
      cachedOnnxruntime = Pointer.create(syncPtrCell[0]);
    }
    return cachedOnnxruntime;
  };
  const SynthesizerHandle = createManagedPointerClass<
    VoicevoxSynthesizer
  >((ptr) => {
    throwIfUnloading();
    voicevox_synthesizer_delete(ptr);
  });
  const SynthesisStreamHandle = createManagedPointerClass<
    VoicevoxSynthesisStream
  >((ptr) => {
    throwIfUnloading();
    voicevox_synthesis_stream_delete(ptr);
  });
  const VoiceModelFileHandle = createManagedPointerClass<
    VoicevoxVoiceModelFile
  >((ptr) => {
    throwIfUnloading();
    voicevox_voice_model_file_delete(ptr);
  });
  const AudioFeatureHandle = createManagedPointerClass<
    VoicevoxAudioFeature
  >((ptr) => {
    throwIfUnloading();
    voicevox_audio_feature_delete(ptr);
  });
  const OpenJtalkRcHandle = createManagedPointerClass<
    OpenJtalkRc
  >((ptr) => {
    throwIfUnloading();
    voicevox_open_jtalk_rc_delete(ptr);
  });
  const UserDictHandle = createManagedPointerClass<
    VoicevoxUserDict
  >((ptr) => {
    throwIfUnloading();
    voicevox_user_dict_delete(ptr);
  });
  let cachedRecommendedVersionedFilename: string | undefined;
  let cachedRecommendedUnversionedFilename: string | undefined;
  const Onnxruntime = voicevox_onnxruntime_init_once ? undefined : {
    get recommendedVersionedFilename() {
      if (cachedRecommendedVersionedFilename === undefined) {
        throwIfUnloading();
        cachedRecommendedVersionedFilename = PointerView.getCString(
          voicevox_get_onnxruntime_lib_recommended_versioned_filename!()!,
        );
      }
      return cachedRecommendedVersionedFilename;
    },
    get recommendedUnversionedFilename() {
      if (cachedRecommendedUnversionedFilename === undefined) {
        throwIfUnloading();
        cachedRecommendedUnversionedFilename = PointerView.getCString(
          voicevox_get_onnxruntime_lib_recommended_unversioned_filename!()!,
        );
      }
      return cachedRecommendedUnversionedFilename;
    },
    load(path?: string | URL) {
      getOnnxruntime(path === undefined ? undefined : asPath(path));
    },
  } satisfies Onnxruntime;
  let cachedSupportedDevices: SupportedDevices | undefined;
  let synthesizerGetHandle: (o: Synthesizer) => SynthesizerHandle;

  class SynthesizerImpl implements Synthesizer {
    #cachedGpuEnabled: boolean | undefined;
    #cachedSpeakers: readonly Speaker[] | undefined;

    static get supportedDevices(): SupportedDevices {
      if (cachedSupportedDevices === undefined) {
        throwIfUnloading();
        unwrap(
          voicevox_onnxruntime_create_supported_devices_json(
            getOnnxruntime(),
            syncPtrBuf,
          ),
          "voicevox_onnxruntime_create_supported_devices_json",
        );
        const ptr = Pointer.create(syncPtrCell[0])!;
        let json: string;
        try {
          json = PointerView.getCString(ptr);
        } finally {
          voicevox_string_free(ptr);
        }
        cachedSupportedDevices = supportedDevicesFromJson(
          JSON.parse(json) as SupportedDevicesJson,
        );
      }
      return cachedSupportedDevices;
    }

    static create(
      openJtalk: OpenJtalk,
      options?: SynthesizerOptions,
    ): Synthesizer {
      throwIfUnloading();
      const openJtalkHandle = openJtalkGetHandle(openJtalk);
      const optionsStruct = voicevox_make_default_initialize_options();
      if (options !== undefined) {
        synthesizerOptionsToStruct(optionsStruct, options);
      }
      unwrap(
        voicevox_synthesizer_new(
          getOnnxruntime(),
          openJtalkHandle.raw,
          optionsStruct,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_new",
      );
      return new SynthesizerImpl(
        illegalConstructorKey,
        new SynthesizerHandle(Pointer.create(syncPtrCell[0])),
      );
    }

    static createUtteranceFromAccentPhrases(
      voiceId: number,
      accentPhrases: readonly AccentPhrase[],
    ): CreateUtteranceResult {
      throwIfUnloading();
      const jsonBuf = encodeCString(
        JSON.stringify(accentPhrases.map(accentPhraseToJson)),
      );
      unwrap(
        voicevox_audio_query_create_from_accent_phrases(jsonBuf, syncPtrBuf),
        "voicevox_audio_query_create_from_accent_phrases",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return createUtteranceResultFromJson(
        voiceId,
        JSON.parse(json) as AudioQueryJson,
      );
    }

    get gpuEnabled(): boolean {
      if (this.#cachedGpuEnabled === undefined) {
        throwIfUnloading();
        this.#cachedGpuEnabled = voicevox_synthesizer_is_gpu_mode(
          synthesizerGetHandle(this).raw,
        );
      }
      return this.#cachedGpuEnabled;
    }

    get speakers(): readonly Speaker[] {
      if (this.#cachedSpeakers === undefined) {
        throwIfUnloading();
        const ptr = voicevox_synthesizer_create_metas_json(
          synthesizerGetHandle(this).raw,
        )!;
        let json: string;
        try {
          json = PointerView.getCString(ptr);
        } finally {
          voicevox_string_free(ptr);
        }
        this.#cachedSpeakers = Object.freeze(
          (JSON.parse(json) as SpeakerJson[]).map(speakerFromJson),
        );
      }
      return this.#cachedSpeakers;
    }

    async loadModel(
      model: VoiceModelFile,
      options?: LoadModelOptions,
    ): Promise<undefined> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const modelHandle = voiceModelFileGetHandle(model);
      const optionsStruct = voicevox_make_default_load_voice_model_options();
      if (options !== undefined) {
        loadModelOptionsToStruct(optionsStruct, options);
      }
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_load_voice_model_async(
            thisHandle.raw,
            modelHandle.raw,
            optionsStruct,
          ),
          "voicevox_synthesizer_load_voice_model",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(modelHandle);
      this.#cachedSpeakers = undefined;
    }

    loadModelSync(
      model: VoiceModelFile,
      options?: LoadModelOptions,
    ): undefined {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const modelHandle = voiceModelFileGetHandle(model);
      const optionsStruct = voicevox_make_default_load_voice_model_options();
      if (options !== undefined) {
        loadModelOptionsToStruct(optionsStruct, options);
      }
      unwrap(
        voicevox_synthesizer_load_voice_model(
          thisHandle.raw,
          modelHandle.raw,
          optionsStruct,
        ),
        "voicevox_synthesizer_load_voice_model",
      );
      this.#cachedSpeakers = undefined;
    }

    unloadModel(modelId: string): undefined {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const modelIdBuf = uuidToBytes(modelId);
      unwrap(
        voicevox_synthesizer_unload_voice_model(thisHandle.raw, modelIdBuf),
        "voicevox_synthesizer_unload_voice_model",
      );
      this.#cachedSpeakers = undefined;
    }

    isModelLoaded(modelId: string): boolean {
      throwIfUnloading();
      return voicevox_synthesizer_is_loaded_voice_model(
        synthesizerGetHandle(this).raw,
        uuidToBytes(modelId),
      );
    }

    async tts(
      voiceId: number,
      text: string,
      options?: TtsOptions,
    ): Promise<Uint8Array<ArrayBuffer>> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const textBuf = encodeCString(text);
      const optionsStruct = voicevox_make_default_tts_options();
      if (options !== undefined) {
        ttsOptionsToStruct(optionsStruct, options);
      }
      const ptrCell = new BigUint64Array(1);
      const lenCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_tts_async(
            thisHandle.raw,
            textBuf,
            voiceId,
            optionsStruct,
            lenCell,
            ptrCell,
          ),
          "voicevox_synthesizer_tts",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(textBuf);
      const ptr = Pointer.create(ptrCell[0])!;
      const len = Number(lenCell[0]);
      let buf: Uint8Array<ArrayBuffer>;
      try {
        buf = new Uint8Array(len);
        PointerView.copyInto(ptr, buf);
      } finally {
        voicevox_bytes_free(ptr);
      }
      return buf;
    }

    ttsSync(
      voiceId: number,
      text: string,
      options?: TtsOptions,
    ): Uint8Array<ArrayBuffer> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const textBuf = encodeCString(text);
      const optionsStruct = voicevox_make_default_tts_options();
      if (options !== undefined) {
        ttsOptionsToStruct(optionsStruct, options);
      }
      unwrap(
        voicevox_synthesizer_tts(
          thisHandle.raw,
          textBuf,
          voiceId,
          optionsStruct,
          syncLenBuf,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_tts",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      const len = Number(syncLenCell[0]);
      let buf: Uint8Array<ArrayBuffer>;
      try {
        buf = new Uint8Array(len);
        PointerView.copyInto(ptr, buf);
      } finally {
        voicevox_bytes_free(ptr);
      }
      return buf;
    }

    async ttsFromKana(
      voiceId: number,
      kana: string,
      options?: TtsOptions,
    ): Promise<Uint8Array<ArrayBuffer>> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const kanaBuf = encodeCString(kana);
      const optionsStruct = voicevox_make_default_tts_options();
      if (options !== undefined) {
        ttsOptionsToStruct(optionsStruct, options);
      }
      const ptrCell = new BigUint64Array(1);
      const lenCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_tts_from_kana_async(
            thisHandle.raw,
            kanaBuf,
            voiceId,
            optionsStruct,
            lenCell,
            ptrCell,
          ),
          "voicevox_synthesizer_tts_from_kana",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(kanaBuf);
      const ptr = Pointer.create(ptrCell[0])!;
      const len = Number(lenCell[0]);
      let buf: Uint8Array<ArrayBuffer>;
      try {
        buf = new Uint8Array(len);
        PointerView.copyInto(ptr, buf);
      } finally {
        voicevox_bytes_free(ptr);
      }
      return buf;
    }

    ttsFromKanaSync(
      voiceId: number,
      kana: string,
      options?: TtsOptions,
    ): Uint8Array<ArrayBuffer> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const kanaBuf = encodeCString(kana);
      const optionsStruct = voicevox_make_default_tts_options();
      if (options !== undefined) {
        ttsOptionsToStruct(optionsStruct, options);
      }
      unwrap(
        voicevox_synthesizer_tts_from_kana(
          thisHandle.raw,
          kanaBuf,
          voiceId,
          optionsStruct,
          syncLenBuf,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_tts_from_kana",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      const len = Number(syncLenCell[0]);
      let buf: Uint8Array<ArrayBuffer>;
      try {
        buf = new Uint8Array(len);
        PointerView.copyInto(ptr, buf);
      } finally {
        voicevox_bytes_free(ptr);
      }
      return buf;
    }

    async speak(
      utterance: Utterance,
      options?: SynthesisOptions,
    ): Promise<Uint8Array<ArrayBuffer>> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const jsonBuf = encodeCString(JSON.stringify(utteranceToJson(utterance)));
      const voiceId = utterance.voiceId;
      const optionsStruct = voicevox_make_default_synthesis_options();
      if (options !== undefined) {
        synthesisOptionsToStruct(optionsStruct, options);
      }
      const ptrCell = new BigUint64Array(1);
      const lenCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_synthesis_async(
            thisHandle.raw,
            jsonBuf,
            voiceId,
            optionsStruct,
            lenCell,
            ptrCell,
          ),
          "voicevox_synthesizer_synthesis",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(jsonBuf);
      const ptr = Pointer.create(ptrCell[0])!;
      const len = Number(lenCell[0]);
      let buf: Uint8Array<ArrayBuffer>;
      try {
        buf = new Uint8Array(len);
        PointerView.copyInto(ptr, buf);
      } finally {
        voicevox_bytes_free(ptr);
      }
      return buf;
    }

    speakSync(
      utterance: Utterance,
      options?: SynthesisOptions,
    ): Uint8Array<ArrayBuffer> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const jsonBuf = encodeCString(JSON.stringify(utteranceToJson(utterance)));
      const voiceId = utterance.voiceId;
      const optionsStruct = voicevox_make_default_synthesis_options();
      if (options !== undefined) {
        synthesisOptionsToStruct(optionsStruct, options);
      }
      unwrap(
        voicevox_synthesizer_synthesis(
          thisHandle.raw,
          jsonBuf,
          voiceId,
          optionsStruct,
          syncLenBuf,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_synthesis",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      const len = Number(syncLenCell[0]);
      let buf: Uint8Array<ArrayBuffer>;
      try {
        buf = new Uint8Array(len);
        PointerView.copyInto(ptr, buf);
      } finally {
        voicevox_bytes_free(ptr);
      }
      return buf;
    }

    async createAudioFeature(
      utterance: Utterance,
      options?: SynthesisOptions,
    ): Promise<AudioFeature> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const jsonBuf = encodeCString(JSON.stringify(utteranceToJson(utterance)));
      const voiceId = utterance.voiceId;
      const optionsStruct = voicevox_make_default_synthesis_options();
      if (options !== undefined) {
        synthesisOptionsToStruct(optionsStruct, options);
      }
      const ptrCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_create_audio_feature_async(
            thisHandle.raw,
            jsonBuf,
            voiceId,
            optionsStruct,
            ptrCell,
          ),
          "voicevox_synthesizer_create_audio_feature",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(jsonBuf);
      return new AudioFeatureImpl(
        illegalConstructorKey,
        new AudioFeatureHandle(Pointer.create(ptrCell[0])),
      );
    }

    createAudioFeatureSync(
      utterance: Utterance,
      options?: SynthesisOptions,
    ): AudioFeature {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const jsonBuf = encodeCString(JSON.stringify(utteranceToJson(utterance)));
      const voiceId = utterance.voiceId;
      const optionsStruct = voicevox_make_default_synthesis_options();
      if (options !== undefined) {
        synthesisOptionsToStruct(optionsStruct, options);
      }
      unwrap(
        voicevox_synthesizer_create_audio_feature(
          thisHandle.raw,
          jsonBuf,
          voiceId,
          optionsStruct,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_create_audio_feature",
      );
      return new AudioFeatureImpl(
        illegalConstructorKey,
        new AudioFeatureHandle(Pointer.create(syncPtrCell[0])),
      );
    }

    async render(
      audioFeature: AudioFeature,
      startFrame?: number,
      endFrame?: number,
    ): Promise<Uint8Array<ArrayBuffer>> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const audioFeatureHandle = audioFeatureGetHandle(audioFeature);
      const audioFeatureSliceStruct = voicevox_audio_feature_slice_new(
        audioFeatureHandle.raw,
        false,
        false,
      );
      renderOptionsToStruct(audioFeatureSliceStruct, startFrame, endFrame);
      const ptrCell = new BigUint64Array(1);
      const lenCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_render_async(
            thisHandle.raw,
            audioFeatureSliceStruct,
            lenCell,
            ptrCell,
          ),
          "voicevox_synthesizer_render",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(audioFeatureHandle);
      const ptr = Pointer.create(ptrCell[0])!;
      const len = Number(lenCell[0]);
      let buf: Uint8Array<ArrayBuffer>;
      try {
        buf = new Uint8Array(len);
        PointerView.copyInto(ptr, buf);
      } finally {
        voicevox_bytes_free(ptr);
      }
      return buf;
    }

    renderSync(
      audioFeature: AudioFeature,
      startFrame?: number,
      endFrame?: number,
    ): Uint8Array<ArrayBuffer> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const audioFeatureHandle = audioFeatureGetHandle(audioFeature);
      const audioFeatureSliceStruct = voicevox_audio_feature_slice_new(
        audioFeatureHandle.raw,
        false,
        false,
      );
      renderOptionsToStruct(audioFeatureSliceStruct, startFrame, endFrame);
      unwrap(
        voicevox_synthesizer_render(
          thisHandle.raw,
          audioFeatureSliceStruct,
          syncLenBuf,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_render",
      );
      livenessBarrier(audioFeatureHandle);
      const ptr = Pointer.create(syncPtrCell[0])!;
      const len = Number(syncLenCell[0]);
      let buf: Uint8Array<ArrayBuffer>;
      try {
        buf = new Uint8Array(len);
        PointerView.copyInto(ptr, buf);
      } finally {
        voicevox_bytes_free(ptr);
      }
      return buf;
    }

    async *speakStreaming(
      utterance: Utterance,
      options?: StreamingSynthesisOptions,
    ): AsyncIteratorObject<Uint8Array<ArrayBuffer>, undefined> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const jsonBuf = encodeCString(JSON.stringify(utteranceToJson(utterance)));
      const voiceId = utterance.voiceId;
      const optionsStruct = voicevox_make_default_streaming_synthesis_options();
      if (options !== undefined) {
        streamingSynthesisOptionsToStruct(optionsStruct, options);
      }
      const ptrCell = new BigUint64Array(1);
      const lenCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_streaming_synthesis_async(
            thisHandle.raw,
            jsonBuf,
            voiceId,
            optionsStruct,
            ptrCell,
          ),
          "voicevox_synthesizer_streaming_synthesis",
        );
        asyncOps.countUp();
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(jsonBuf);
      const streamHandle = new SynthesisStreamHandle(
        Pointer.create(ptrCell[0]),
      );
      const streamPtr = streamHandle.raw;
      try {
        for (;;) {
          try {
            unwrap(
              await voicevox_synthesis_stream_next_async(
                streamPtr,
                lenCell,
                ptrCell,
              ),
              "voicevox_synthesis_stream_next",
            );
          } finally {
            asyncOps.countDown();
          }
          livenessBarrier(streamHandle);
          const ptr = Pointer.create(ptrCell[0]);
          if (!ptr) {
            break;
          }
          const len = Number(lenCell[0]);
          let buf: Uint8Array<ArrayBuffer>;
          try {
            buf = new Uint8Array(len);
            PointerView.copyInto(ptr, buf);
          } finally {
            voicevox_bytes_free(ptr);
          }
          yield buf;
          throwIfUnloading();
          asyncOps.countUp();
        }
      } finally {
        streamHandle.drop();
      }
    }

    *speakStreamingSync(
      utterance: Utterance,
      options?: StreamingSynthesisOptions,
    ): IteratorObject<Uint8Array<ArrayBuffer>, undefined> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const jsonBuf = encodeCString(JSON.stringify(utteranceToJson(utterance)));
      const voiceId = utterance.voiceId;
      const optionsStruct = voicevox_make_default_streaming_synthesis_options();
      if (options !== undefined) {
        streamingSynthesisOptionsToStruct(optionsStruct, options);
      }
      unwrap(
        voicevox_synthesizer_streaming_synthesis(
          thisHandle.raw,
          jsonBuf,
          voiceId,
          optionsStruct,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_streaming_synthesis",
      );
      const streamHandle = new SynthesisStreamHandle(
        Pointer.create(syncPtrCell[0]),
      );
      const streamPtr = streamHandle.raw;
      try {
        for (;;) {
          unwrap(
            voicevox_synthesis_stream_next(streamPtr, syncLenBuf, syncPtrBuf),
            "voicevox_synthesis_stream_next",
          );
          const ptr = Pointer.create(syncPtrCell[0]);
          if (!ptr) {
            break;
          }
          const len = Number(syncLenCell[0]);
          let buf: Uint8Array<ArrayBuffer>;
          try {
            buf = new Uint8Array(len);
            PointerView.copyInto(ptr, buf);
          } finally {
            voicevox_bytes_free(ptr);
          }
          yield buf;
          throwIfUnloading();
        }
      } finally {
        streamHandle.drop();
      }
    }

    async createUtterance(
      voiceId: number,
      text: string,
    ): Promise<CreateUtteranceResult> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const textBuf = encodeCString(text);
      const ptrCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_create_audio_query_async(
            thisHandle.raw,
            textBuf,
            voiceId,
            ptrCell,
          ),
          "voicevox_synthesizer_create_audio_query",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(textBuf);
      const ptr = Pointer.create(ptrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return createUtteranceResultFromJson(
        voiceId,
        JSON.parse(json) as AudioQueryJson,
      );
    }

    createUtteranceSync(voiceId: number, text: string): CreateUtteranceResult {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const textBuf = encodeCString(text);
      unwrap(
        voicevox_synthesizer_create_audio_query(
          thisHandle.raw,
          textBuf,
          voiceId,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_create_audio_query",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return createUtteranceResultFromJson(
        voiceId,
        JSON.parse(json) as AudioQueryJson,
      );
    }

    async createUtteranceFromKana(
      voiceId: number,
      kana: string,
    ): Promise<CreateUtteranceResult> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const kanaBuf = encodeCString(kana);
      const ptrCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_create_audio_query_from_kana_async(
            thisHandle.raw,
            kanaBuf,
            voiceId,
            ptrCell,
          ),
          "voicevox_synthesizer_create_audio_query_from_kana",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(kanaBuf);
      const ptr = Pointer.create(ptrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return createUtteranceResultFromJson(
        voiceId,
        JSON.parse(json) as AudioQueryJson,
      );
    }

    createUtteranceFromKanaSync(
      voiceId: number,
      kana: string,
    ): CreateUtteranceResult {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const kanaBuf = encodeCString(kana);
      unwrap(
        voicevox_synthesizer_create_audio_query_from_kana(
          thisHandle.raw,
          kanaBuf,
          voiceId,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_create_audio_query_from_kana",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return createUtteranceResultFromJson(
        voiceId,
        JSON.parse(json) as AudioQueryJson,
      );
    }

    async createAccentPhrases(
      voiceId: number,
      text: string,
    ): Promise<AccentPhrase[]> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const textBuf = encodeCString(text);
      const ptrCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_create_accent_phrases_async(
            thisHandle.raw,
            textBuf,
            voiceId,
            ptrCell,
          ),
          "voicevox_synthesizer_create_accent_phrases",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(textBuf);
      const ptr = Pointer.create(ptrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return (JSON.parse(json) as AccentPhraseJson[]).map(accentPhraseFromJson);
    }

    createAccentPhrasesSync(voiceId: number, text: string): AccentPhrase[] {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const textBuf = encodeCString(text);
      unwrap(
        voicevox_synthesizer_create_accent_phrases(
          thisHandle.raw,
          textBuf,
          voiceId,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_create_accent_phrases",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return (JSON.parse(json) as AccentPhraseJson[]).map(accentPhraseFromJson);
    }

    async createAccentPhrasesFromKana(
      voiceId: number,
      kana: string,
    ): Promise<AccentPhrase[]> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const kanaBuf = encodeCString(kana);
      const ptrCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_create_accent_phrases_from_kana_async(
            thisHandle.raw,
            kanaBuf,
            voiceId,
            ptrCell,
          ),
          "voicevox_synthesizer_create_accent_phrases_from_kana",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(kanaBuf);
      const ptr = Pointer.create(ptrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return (JSON.parse(json) as AccentPhraseJson[]).map(accentPhraseFromJson);
    }

    createAccentPhrasesFromKanaSync(
      voiceId: number,
      kana: string,
    ): AccentPhrase[] {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const kanaBuf = encodeCString(kana);
      unwrap(
        voicevox_synthesizer_create_accent_phrases_from_kana(
          thisHandle.raw,
          kanaBuf,
          voiceId,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_create_accent_phrases_from_kana",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return (JSON.parse(json) as AccentPhraseJson[]).map(accentPhraseFromJson);
    }

    async replacePhonemeLengthAndMoraPitch(
      voiceId: number,
      accentPhrases: readonly AccentPhrase[],
    ): Promise<AccentPhrase[]> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const jsonBuf = encodeCString(
        JSON.stringify(accentPhrases.map(accentPhraseToJson)),
      );
      const ptrCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_replace_mora_data_async(
            thisHandle.raw,
            jsonBuf,
            voiceId,
            ptrCell,
          ),
          "voicevox_synthesizer_replace_mora_data",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(jsonBuf);
      const ptr = Pointer.create(ptrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return (JSON.parse(json) as AccentPhraseJson[]).map(accentPhraseFromJson);
    }

    replacePhonemeLengthAndMoraPitchSync(
      voiceId: number,
      accentPhrases: readonly AccentPhrase[],
    ): AccentPhrase[] {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const jsonBuf = encodeCString(
        JSON.stringify(accentPhrases.map(accentPhraseToJson)),
      );
      unwrap(
        voicevox_synthesizer_replace_mora_data(
          thisHandle.raw,
          jsonBuf,
          voiceId,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_replace_mora_data",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return (JSON.parse(json) as AccentPhraseJson[]).map(accentPhraseFromJson);
    }

    async replacePhonemeLength(
      voiceId: number,
      accentPhrases: readonly AccentPhrase[],
    ): Promise<AccentPhrase[]> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const jsonBuf = encodeCString(
        JSON.stringify(accentPhrases.map(accentPhraseToJson)),
      );
      const ptrCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_replace_phoneme_length_async(
            thisHandle.raw,
            jsonBuf,
            voiceId,
            ptrCell,
          ),
          "voicevox_synthesizer_replace_phoneme_length",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(jsonBuf);
      const ptr = Pointer.create(ptrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return (JSON.parse(json) as AccentPhraseJson[]).map(accentPhraseFromJson);
    }

    replacePhonemeLengthSync(
      voiceId: number,
      accentPhrases: readonly AccentPhrase[],
    ): AccentPhrase[] {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const jsonBuf = encodeCString(
        JSON.stringify(accentPhrases.map(accentPhraseToJson)),
      );
      unwrap(
        voicevox_synthesizer_replace_phoneme_length(
          thisHandle.raw,
          jsonBuf,
          voiceId,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_replace_phoneme_length",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return (JSON.parse(json) as AccentPhraseJson[]).map(accentPhraseFromJson);
    }

    async replaceMoraPitch(
      voiceId: number,
      accentPhrases: readonly AccentPhrase[],
    ): Promise<AccentPhrase[]> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const jsonBuf = encodeCString(
        JSON.stringify(accentPhrases.map(accentPhraseToJson)),
      );
      const ptrCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_replace_mora_pitch_async(
            thisHandle.raw,
            jsonBuf,
            voiceId,
            ptrCell,
          ),
          "voicevox_synthesizer_replace_mora_pitch",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(jsonBuf);
      const ptr = Pointer.create(ptrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return (JSON.parse(json) as AccentPhraseJson[]).map(accentPhraseFromJson);
    }

    replaceMoraPitchSync(
      voiceId: number,
      accentPhrases: readonly AccentPhrase[],
    ): AccentPhrase[] {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const jsonBuf = encodeCString(
        JSON.stringify(accentPhrases.map(accentPhraseToJson)),
      );
      unwrap(
        voicevox_synthesizer_replace_mora_pitch(
          thisHandle.raw,
          jsonBuf,
          voiceId,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_replace_mora_pitch",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return (JSON.parse(json) as AccentPhraseJson[]).map(accentPhraseFromJson);
    }

    async createSong(voiceId: number, score: Score): Promise<Song> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const jsonBuf = encodeCString(JSON.stringify(scoreToJson(score)));
      const ptrCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_create_sing_frame_audio_query_async(
            thisHandle.raw,
            jsonBuf,
            voiceId,
            ptrCell,
          ),
          "voicevox_synthesizer_create_sing_frame_audio_query",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(jsonBuf);
      const ptr = Pointer.create(ptrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return songFromJson(JSON.parse(json) as FrameAudioQueryJson);
    }

    createSongSync(voiceId: number, score: Score): Song {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const jsonBuf = encodeCString(JSON.stringify(scoreToJson(score)));
      unwrap(
        voicevox_synthesizer_create_sing_frame_audio_query(
          thisHandle.raw,
          jsonBuf,
          voiceId,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_create_sing_frame_audio_query",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return songFromJson(JSON.parse(json) as FrameAudioQueryJson);
    }

    async createFrameF0(
      voiceId: number,
      score: Score,
      song: Pick<Song, "framePhonemes">,
    ): Promise<number[]> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const scoreJsonBuf = encodeCString(JSON.stringify(scoreToJson(score)));
      const songJsonBuf = encodeCString(JSON.stringify({
        f0: [],
        volume: [],
        phonemes: song.framePhonemes.map(framePhonemeToJson),
        volumeScale: 1,
        outputSamplingRate: 24000,
        outputStereo: false,
      }));
      const ptrCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_create_sing_frame_f0_async(
            thisHandle.raw,
            scoreJsonBuf,
            songJsonBuf,
            voiceId,
            ptrCell,
          ),
          "voicevox_synthesizer_create_sing_frame_f0",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(scoreJsonBuf);
      livenessBarrier(songJsonBuf);
      const ptr = Pointer.create(ptrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return JSON.parse(json) as number[];
    }

    createFrameF0Sync(
      voiceId: number,
      score: Score,
      song: Pick<Song, "framePhonemes">,
    ): number[] {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const scoreJsonBuf = encodeCString(JSON.stringify(scoreToJson(score)));
      const frameAudioQueryJsonBuf = encodeCString(JSON.stringify({
        f0: [],
        volume: [],
        phonemes: song.framePhonemes.map(framePhonemeToJson),
        volumeScale: 1,
        outputSamplingRate: 24000,
        outputStereo: false,
      }));
      unwrap(
        voicevox_synthesizer_create_sing_frame_f0(
          thisHandle.raw,
          scoreJsonBuf,
          frameAudioQueryJsonBuf,
          voiceId,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_create_sing_frame_f0",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return JSON.parse(json) as number[];
    }

    async createFrameVolume(
      voiceId: number,
      score: Score,
      song: Pick<Song, "frameF0" | "framePhonemes">,
    ): Promise<number[]> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const scoreJsonBuf = encodeCString(JSON.stringify(scoreToJson(score)));
      const songJsonBuf = encodeCString(JSON.stringify({
        f0: song.frameF0,
        volume: [],
        phonemes: song.framePhonemes.map(framePhonemeToJson),
        volumeScale: 1,
        outputSamplingRate: 24000,
        outputStereo: false,
      }));
      const ptrCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_create_sing_frame_volume_async(
            thisHandle.raw,
            scoreJsonBuf,
            songJsonBuf,
            voiceId,
            ptrCell,
          ),
          "voicevox_synthesizer_create_sing_frame_volume",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(scoreJsonBuf);
      livenessBarrier(songJsonBuf);
      const ptr = Pointer.create(ptrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return JSON.parse(json) as number[];
    }

    createFrameVolumeSync(
      voiceId: number,
      score: Score,
      song: Pick<Song, "frameF0" | "framePhonemes">,
    ): number[] {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const scoreJsonBuf = encodeCString(JSON.stringify(scoreToJson(score)));
      const frameAudioQueryJsonBuf = encodeCString(JSON.stringify({
        f0: song.frameF0,
        volume: [],
        phonemes: song.framePhonemes.map(framePhonemeToJson),
        volumeScale: 1,
        outputSamplingRate: 24000,
        outputStereo: false,
      }));
      unwrap(
        voicevox_synthesizer_create_sing_frame_volume(
          thisHandle.raw,
          scoreJsonBuf,
          frameAudioQueryJsonBuf,
          voiceId,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_create_sing_frame_volume",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return JSON.parse(json) as number[];
    }

    async sing(voiceId: number, song: Song): Promise<Uint8Array<ArrayBuffer>> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const jsonBuf = encodeCString(JSON.stringify(songToJson(song)));
      const ptrCell = new BigUint64Array(1);
      const lenCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_synthesizer_frame_synthesis_async(
            thisHandle.raw,
            jsonBuf,
            voiceId,
            lenCell,
            ptrCell,
          ),
          "voicevox_synthesizer_frame_synthesis",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(jsonBuf);
      const ptr = Pointer.create(ptrCell[0])!;
      const len = Number(lenCell[0]);
      let buf: Uint8Array<ArrayBuffer>;
      try {
        buf = new Uint8Array(len);
        PointerView.copyInto(ptr, buf);
      } finally {
        voicevox_bytes_free(ptr);
      }
      return buf;
    }

    singSync(voiceId: number, song: Song): Uint8Array<ArrayBuffer> {
      throwIfUnloading();
      const thisHandle = synthesizerGetHandle(this);
      const jsonBuf = encodeCString(JSON.stringify(songToJson(song)));
      unwrap(
        voicevox_synthesizer_frame_synthesis(
          thisHandle.raw,
          jsonBuf,
          voiceId,
          syncLenBuf,
          syncPtrBuf,
        ),
        "voicevox_synthesizer_frame_synthesis",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      const len = Number(syncLenCell[0]);
      let buf: Uint8Array<ArrayBuffer>;
      try {
        buf = new Uint8Array(len);
        PointerView.copyInto(ptr, buf);
      } finally {
        voicevox_bytes_free(ptr);
      }
      return buf;
    }

    readonly #handle: SynthesizerHandle;

    constructor(key: unknown = undefined, handle: SynthesizerHandle) {
      illegalConstructor(key);
      this.#handle = handle;
    }

    dispose(): undefined {
      this.#handle.drop();
      this.#cachedGpuEnabled = undefined;
      this.#cachedSpeakers = undefined;
    }

    declare [Symbol.dispose]: () => undefined;

    static {
      Object.defineProperty(this.prototype, Symbol.dispose, {
        value: this.prototype.dispose,
        writable: true,
        configurable: true,
      });
      synthesizerGetHandle = (o) => (o as SynthesizerImpl).#handle;
    }
  }

  let voiceModelFileGetHandle: (o: VoiceModelFile) => VoiceModelFileHandle;

  class VoiceModelFileImpl implements VoiceModelFile {
    readonly #id: string;
    #cachedSpeakers: readonly Speaker[] | undefined;
    #cachedSampleRate: number | undefined;

    static async open(path: string | URL): Promise<VoiceModelFile> {
      throwIfUnloading();
      const pathBuf = encodePath(path);
      const ptrCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_voice_model_file_open_async(pathBuf, ptrCell),
          "voicevox_voice_model_file_open",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(pathBuf);
      return new VoiceModelFileImpl(
        illegalConstructorKey,
        new VoiceModelFileHandle(Pointer.create(ptrCell[0])),
      );
    }

    static openSync(path: string | URL): VoiceModelFile {
      throwIfUnloading();
      const pathBuf = encodePath(path);
      unwrap(
        voicevox_voice_model_file_open(pathBuf, syncPtrBuf),
        "voicevox_voice_model_file_open",
      );
      return new VoiceModelFileImpl(
        illegalConstructorKey,
        new VoiceModelFileHandle(Pointer.create(syncPtrCell[0])),
      );
    }

    get id(): string {
      return this.#id;
    }

    get speakers(): readonly Speaker[] {
      if (this.#cachedSpeakers === undefined) {
        throwIfUnloading();
        const ptr = voicevox_voice_model_file_create_metas_json(
          voiceModelFileGetHandle(this).raw,
        )!;
        let json: string;
        try {
          json = PointerView.getCString(ptr);
        } finally {
          voicevox_string_free(ptr);
        }
        this.#cachedSpeakers = Object.freeze(
          (JSON.parse(json) as SpeakerJson[]).map(speakerFromJson),
        );
      }
      return this.#cachedSpeakers;
    }

    get sampleRate(): number {
      if (this.#cachedSampleRate === undefined) {
        throwIfUnloading();
        this.#cachedSampleRate = voicevox_voice_model_file_sampling_rate(
          voiceModelFileGetHandle(this).raw,
        );
      }
      return this.#cachedSampleRate;
    }

    readonly #handle: VoiceModelFileHandle;

    constructor(key: unknown = undefined, handle: VoiceModelFileHandle) {
      illegalConstructor(key);
      this.#handle = handle;
      voicevox_voice_model_file_id(handle.raw, syncIdBuf);
      this.#id = uuidFromBytes(syncIdBuf);
    }

    dispose(): undefined {
      this.#handle.drop();
      this.#cachedSpeakers = undefined;
      this.#cachedSampleRate = undefined;
    }

    declare [Symbol.dispose]: () => undefined;

    static {
      Object.defineProperty(this.prototype, Symbol.dispose, {
        value: this.prototype.dispose,
        writable: true,
        configurable: true,
      });
      voiceModelFileGetHandle = (o) => (o as VoiceModelFileImpl).#handle;
    }
  }

  let cachedFramesPerSecond: number | undefined;
  let audioFeatureGetHandle: (o: AudioFeature) => AudioFeatureHandle;

  class AudioFeatureImpl implements AudioFeature {
    readonly #frames: number;

    static get framesPerSecond(): number {
      if (cachedFramesPerSecond === undefined) {
        throwIfUnloading();
        cachedFramesPerSecond = voicevox_get_frame_rate();
      }
      return cachedFramesPerSecond;
    }

    get frames(): number {
      return this.#frames;
    }

    readonly #handle: AudioFeatureHandle;

    constructor(key: unknown = undefined, handle: AudioFeatureHandle) {
      illegalConstructor(key);
      this.#handle = handle;
      this.#frames = Number(voicevox_audio_feature_len(handle.raw));
    }

    dispose(): undefined {
      this.#handle.drop();
    }

    declare [Symbol.dispose]: () => undefined;

    static {
      Object.defineProperty(this.prototype, Symbol.dispose, {
        value: this.prototype.dispose,
        writable: true,
        configurable: true,
      });
      audioFeatureGetHandle = (o) => (o as AudioFeatureImpl).#handle;
    }
  }

  let openJtalkGetHandle: (o: OpenJtalk) => OpenJtalkRcHandle;

  class OpenJtalkImpl implements OpenJtalk {
    static async create(dictDir: string | URL): Promise<OpenJtalk> {
      throwIfUnloading();
      const dictDirBuf = encodePath(dictDir);
      const ptrCell = new BigUint64Array(1);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_open_jtalk_rc_new_async(dictDirBuf, ptrCell),
          "voicevox_open_jtalk_rc_new",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(dictDirBuf);
      return new OpenJtalkImpl(
        illegalConstructorKey,
        new OpenJtalkRcHandle(Pointer.create(ptrCell[0])),
      );
    }

    static createSync(dictDir: string | URL): OpenJtalk {
      throwIfUnloading();
      const dictDirBuf = encodePath(dictDir);
      unwrap(
        voicevox_open_jtalk_rc_new(dictDirBuf, syncPtrBuf),
        "voicevox_open_jtalk_rc_new",
      );
      return new OpenJtalkImpl(
        illegalConstructorKey,
        new OpenJtalkRcHandle(Pointer.create(syncPtrCell[0])),
      );
    }

    async useUserDict(userDict: UserDict): Promise<undefined> {
      throwIfUnloading();
      const thisHandle = openJtalkGetHandle(this);
      const userDictHandle = userDictGetHandle(userDict);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_open_jtalk_rc_use_user_dict_async(
            thisHandle.raw,
            userDictHandle.raw,
          ),
          "voicevox_open_jtalk_rc_use_user_dict",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(userDictHandle);
    }

    useUserDictSync(userDict: UserDict): undefined {
      throwIfUnloading();
      const thisHandle = openJtalkGetHandle(this);
      const userDictHandle = userDictGetHandle(userDict);
      unwrap(
        voicevox_open_jtalk_rc_use_user_dict(
          thisHandle.raw,
          userDictHandle.raw,
        ),
        "voicevox_open_jtalk_rc_use_user_dict",
      );
    }

    analyze(text: string): AccentPhrase[] {
      throwIfUnloading();
      const thisHandle = openJtalkGetHandle(this);
      const textBuf = encodeCString(text);
      unwrap(
        voicevox_open_jtalk_rc_analyze(thisHandle.raw, textBuf, syncPtrBuf),
        "voicevox_open_jtalk_rc_analyze",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return (JSON.parse(json) as AccentPhraseJson[]).map(accentPhraseFromJson);
    }

    readonly #handle: OpenJtalkRcHandle;

    constructor(key: unknown = undefined, handle: OpenJtalkRcHandle) {
      illegalConstructor(key);
      this.#handle = handle;
    }

    dispose(): undefined {
      this.#handle.drop();
    }

    declare [Symbol.dispose]: () => undefined;

    static {
      Object.defineProperty(this.prototype, Symbol.dispose, {
        value: this.prototype.dispose,
        writable: true,
        configurable: true,
      });
      openJtalkGetHandle = (o) => (o as OpenJtalkImpl).#handle;
    }
  }

  let userDictGetHandle: (o: UserDict) => UserDictHandle;

  class UserDictImpl implements UserDict {
    static create(): UserDict {
      throwIfUnloading();
      return new UserDictImpl(
        illegalConstructorKey,
        new UserDictHandle(voicevox_user_dict_new()),
      );
    }

    addWord(word: Word): string {
      throwIfUnloading();
      const thisHandle = userDictGetHandle(this);
      const textBuf = encodeCString(word.text);
      const pronunciationBuf = encodeCString(word.pronunciation);
      const wordStruct = voicevox_user_dict_word_make(
        textBuf,
        pronunciationBuf,
        BigInt(word.accentType),
      );
      wordOptionsToStruct(wordStruct, word);
      const id = new Uint8Array(16);
      unwrap(
        voicevox_user_dict_add_word(thisHandle.raw, wordStruct, id),
        "voicevox_user_dict_add_word",
      );
      livenessBarrier(textBuf);
      livenessBarrier(pronunciationBuf);
      return uuidFromBytes(id);
    }

    updateWord(id: string, word: Word): undefined {
      throwIfUnloading();
      const thisHandle = userDictGetHandle(this);
      const idBuf = uuidToBytes(id);
      const textBuf = encodeCString(word.text);
      const pronunciationBuf = encodeCString(word.pronunciation);
      const wordStruct = voicevox_user_dict_word_make(
        textBuf,
        pronunciationBuf,
        BigInt(word.accentType),
      );
      wordOptionsToStruct(wordStruct, word);
      unwrap(
        voicevox_user_dict_update_word(thisHandle.raw, idBuf, wordStruct),
        "voicevox_user_dict_update_word",
      );
      livenessBarrier(textBuf);
      livenessBarrier(pronunciationBuf);
    }

    deleteWord(id: string): undefined {
      throwIfUnloading();
      const thisHandle = userDictGetHandle(this);
      const idBuf = uuidToBytes(id);
      unwrap(
        voicevox_user_dict_remove_word(thisHandle.raw, idBuf),
        "voicevox_user_dict_remove_word",
      );
    }

    importFrom(other: UserDict): undefined {
      throwIfUnloading();
      const thisHandle = userDictGetHandle(this);
      const otherHandle = userDictGetHandle(other);
      unwrap(
        voicevox_user_dict_import(thisHandle.raw, otherHandle.raw),
        "voicevox_user_dict_import",
      );
    }

    async save(path: string | URL): Promise<undefined> {
      throwIfUnloading();
      const thisHandle = userDictGetHandle(this);
      const pathBuf = encodePath(path);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_user_dict_save_async(thisHandle.raw, pathBuf),
          "voicevox_user_dict_save",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(pathBuf);
    }

    saveSync(path: string | URL): undefined {
      throwIfUnloading();
      const thisHandle = userDictGetHandle(this);
      const pathBuf = encodePath(path);
      unwrap(
        voicevox_user_dict_save(thisHandle.raw, pathBuf),
        "voicevox_user_dict_save",
      );
    }

    async load(path: string | URL): Promise<undefined> {
      throwIfUnloading();
      const thisHandle = userDictGetHandle(this);
      const pathBuf = encodePath(path);
      asyncOps.countUp();
      try {
        unwrap(
          await voicevox_user_dict_load_async(thisHandle.raw, pathBuf),
          "voicevox_user_dict_load",
        );
      } finally {
        asyncOps.countDown();
      }
      livenessBarrier(thisHandle);
      livenessBarrier(pathBuf);
    }

    loadSync(path: string | URL): undefined {
      throwIfUnloading();
      const thisHandle = userDictGetHandle(this);
      const pathBuf = encodePath(path);
      unwrap(
        voicevox_user_dict_load(thisHandle.raw, pathBuf),
        "voicevox_user_dict_load",
      );
    }

    toJSON(): unknown {
      throwIfUnloading();
      const thisHandle = userDictGetHandle(this);
      unwrap(
        voicevox_user_dict_to_json(thisHandle.raw, syncPtrBuf),
        "voicevox_user_dict_to_json",
      );
      const ptr = Pointer.create(syncPtrCell[0])!;
      let json: string;
      try {
        json = PointerView.getCString(ptr);
      } finally {
        voicevox_string_free(ptr);
      }
      return JSON.parse(json);
    }

    readonly #handle: UserDictHandle;

    constructor(key: unknown = undefined, handle: UserDictHandle) {
      illegalConstructor(key);
      this.#handle = handle;
    }

    dispose(): undefined {
      this.#handle.drop();
    }

    declare [Symbol.dispose]: () => undefined;

    static {
      Object.defineProperty(this.prototype, Symbol.dispose, {
        value: this.prototype.dispose,
        writable: true,
        configurable: true,
      });
      userDictGetHandle = (o) => (o as UserDictImpl).#handle;
    }
  }

  const exports = Object.freeze<VoicevoxCoreExports>({
    VERSION: PointerView.getCString(voicevox_get_version()!),
    Onnxruntime,
    Synthesizer: SynthesizerImpl as SynthesizerConstructor,
    VoiceModelFile: VoiceModelFileImpl as VoiceModelFileConstructor,
    AudioFeature: AudioFeatureImpl as AudioFeatureConstructor,
    OpenJtalk: OpenJtalkImpl as OpenJtalkConstructor,
    UserDict: UserDictImpl as UserDictConstructor,
  });
  const unload = async (): Promise<undefined> => {
    unloading = true;
    cachedOnnxruntime = undefined;
    cachedRecommendedVersionedFilename = undefined;
    cachedRecommendedUnversionedFilename = undefined;
    cachedSupportedDevices = undefined;
    cachedFramesPerSecond = undefined;
    await asyncOps.wait();
    lib.close();
  };
  return { exports, unload, [Symbol.asyncDispose]: unload };
}
