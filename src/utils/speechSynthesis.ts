// Natural Neural AI Male-Only Voice Engine for Mudeeri
// Prioritizes Studio Neural TTS (OpenAI / ElevenLabs if key configured, plus natural Neural OS voices without pitch distortion).
// Strictly excludes ALL female voices.

export type MaleVoiceProfileId = 'hamed' | 'hamdan' | 'fahed' | 'moaz' | 'shakir' | 'taim';

export interface MaleVoiceProfile {
  id: MaleVoiceProfileId;
  nameAr: string;
  nameEn: string;
  titleAr: string;
  titleEn: string;
  pitch: number; // Natural range (0.97 - 1.03) — never distort below 0.95!
  rate: number;
  openaiVoice: 'onyx' | 'echo' | 'ash' | 'verse' | 'fable' | 'ballad';
  elevenLabsVoiceId: string;
  preferredKeywords: RegExp;
}

export const MALE_VOICE_PROFILES: MaleVoiceProfile[] = [
  {
    id: 'hamed',
    nameAr: 'حامد — سعودي رسمي فخم',
    nameEn: 'Hamed — Saudi Executive',
    titleAr: 'صوت عربي سعودي عصبي فائق الطبيعية والوقار',
    titleEn: 'Natural Saudi Arabic executive baritone',
    pitch: 1.0,
    rate: 0.98,
    openaiVoice: 'onyx',
    elevenLabsVoiceId: 'pNInz6obpgDQGcFmaJgB', // Adam (Male)
    preferredKeywords: /hamed|naayf|saudi|onyx|andrew|daniel/i,
  },
  {
    id: 'hamdan',
    nameAr: 'حمدان — خليجي دافئ وواضح',
    nameEn: 'Hamdan — Gulf Warm',
    titleAr: 'نبرة خليجية دافئة وودودة لإدارة الأعمال',
    titleEn: 'Warm, articulate Gulf executive voice',
    pitch: 1.01,
    rate: 1.0,
    openaiVoice: 'echo',
    elevenLabsVoiceId: 'TxGEqnHWrfWFTfGW9XjX', // Josh (Male)
    preferredKeywords: /hamdan|abdullah|ali|echo|guy|brian/i,
  },
  {
    id: 'fahed',
    nameAr: 'فهد — حيوي وسريع الإنجاز',
    nameEn: 'Fahed — Dynamic Brief',
    titleAr: 'أداء عصري نشيط ومباشر لاختصار الوقت',
    titleEn: 'Energetic modern male voice',
    pitch: 1.02,
    rate: 1.06,
    openaiVoice: 'ash',
    elevenLabsVoiceId: 'ErXwobaYiN019PkySvjV', // Antoni (Male)
    preferredKeywords: /fahed|faisal|omar|ash|ryan|eric/i,
  },
  {
    id: 'moaz',
    nameAr: 'معاذ — هادئ ومتزن',
    nameEn: 'Moaz — Calm Advisor',
    titleAr: 'نبرة هادئة ومريحة للتخطيط والتركيز العميق',
    titleEn: 'Calm, steady strategic narrator',
    pitch: 0.98,
    rate: 0.94,
    openaiVoice: 'ballad',
    elevenLabsVoiceId: 'N2lVS1w4EtoT3dr4eOWO', // Callum (Male)
    preferredKeywords: /moaz|sulaiman|jamal|ballad|william|george/i,
  },
  {
    id: 'shakir',
    nameAr: 'شاكر — إذاعي جهوري',
    nameEn: 'Shakir — Studio Narrator',
    titleAr: 'صوت إذاعي رخيم واضح في القراءة والشرح',
    titleEn: 'Deep broadcast-quality male narrator',
    pitch: 0.97,
    rate: 0.97,
    openaiVoice: 'verse',
    elevenLabsVoiceId: 'IKne3meq5aSn9XLyUdCD', // Charlie (Male)
    preferredKeywords: /shakir|maged|majed|tariq|verse|christopher/i,
  },
  {
    id: 'taim',
    nameAr: 'تيم — متوازن ثنائي اللغة',
    nameEn: 'Taim — Multilingual Pro',
    titleAr: 'صوت احترافي مرن بالعربية والإنجليزية',
    titleEn: 'Balanced bilingual male voice',
    pitch: 1.0,
    rate: 1.02,
    openaiVoice: 'fable',
    elevenLabsVoiceId: 'onwK4e9ZLuTAKqWW03F9', // Daniel (Male)
    preferredKeywords: /taim|bassel|laith|david|mark|thomas/i,
  },
];

const VOICE_PROFILE_STORAGE_KEY = 'mudeeri_male_voice_profile';
const TTS_KEYS_STORAGE_KEY = 'mudeeri_neural_tts_keys_v1';

export interface NeuralTtsKeys {
  openaiApiKey?: string;
  elevenlabsApiKey?: string;
}

export function getNeuralTtsKeys(): NeuralTtsKeys {
  try {
    const raw = localStorage.getItem(TTS_KEYS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as NeuralTtsKeys) : {};
  } catch {
    return {};
  }
}

export function saveNeuralTtsKeys(keys: NeuralTtsKeys): void {
  try {
    localStorage.setItem(TTS_KEYS_STORAGE_KEY, JSON.stringify(keys));
  } catch {
    // ignore
  }
}

export function getSelectedVoiceProfile(): MaleVoiceProfileId {
  try {
    const saved = localStorage.getItem(VOICE_PROFILE_STORAGE_KEY) as MaleVoiceProfileId | null;
    if (saved && MALE_VOICE_PROFILES.some((p) => p.id === saved)) {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'hamed';
}

export function setSelectedVoiceProfile(profileId: MaleVoiceProfileId): void {
  try {
    localStorage.setItem(VOICE_PROFILE_STORAGE_KEY, profileId);
  } catch {
    // ignore
  }
}

export function getVoiceProfileConfig(profileId?: MaleVoiceProfileId): MaleVoiceProfile {
  const id = profileId || getSelectedVoiceProfile();
  return MALE_VOICE_PROFILES.find((p) => p.id === id) || MALE_VOICE_PROFILES[0];
}

// Comprehensive filter to reject any female voice across Windows, Android, iOS, Chrome, Edge, macOS
const FEMALE_VOICE_PATTERNS =
  /female|woman|girl|lady|hoda|houda|laila|layla|salma|zeina|hala|rana|amira|mariam|noura|nour|sara|fatima|zariyah|leila|imen|reem|sana|amina|asma|amal|khadija|latifa|maha|nadia|najla|rawan|samira|suha|yasmin|samantha|victoria|karen|moira|tessa|fiona|veena|zira|hazel|susan|aria|jenny|michelle|ana|claire|amelie|alice|anna|helena|katrin|monica|paulina|luciana|kyoko|yuna|mei|sin-ji|ting-ting|lekha|ioana|mariska|milena|laura|ellen|alva|klara|nora|zosia|yelda|carmit|damayanti|nicole|kathy|princess|vicki|allison|ava|serena|kate|hedda|katja|elsa|hortense|julie|celine|lea|denise|charlotte|sonia|libby|maisie|natasha|clara|emma|ashley|amber|cora|elizabeth|jennifer|jessa|joanna|kendra|kimberly|salli|ivy|ruth|danielle|stephanie|huihui|yaoyao|tracy|linlin|haruka|ayumi|kalpana|heera|swara|neerja|daria|irina|sylwia|zuzana|viktoria|sabina|lucia|maria|-sfb-|-arc-|-ena-|-tpf-/i;

const EXPLICIT_MALE_VOICE_PATTERNS =
  /\bmale\b|naayf|hamed|hamdan|shakir|maged|majed|tariq|tarek|zayd|zaid|hamza|bassel|bassam|omar|faisal|khaled|khalid|fahed|abdullah|ahmed|mohammed|jamal|laith|taim|ayman|mouath|mazen|moaz|taha|rami|adam|alex|daniel|fred|tom|oliver|arthur|david|mark|george|ryan|guy|christopher|eric|andrew|brian|steffan|roger|liam|connor|william|thomas|james|richard|rishi|aaron|gordon|lee|jorge|diego|carlos|juan|pablo|paolo|luca|henrik|mads|magnus|oskar|reed|rocko|eddy|grandpa|jacques|martin|antoine|nicolas|claude|yuri|ivan|dmitri|pavel|stefan|hans|jan|tomasz|konrad|filip|sergey|maxim|conrad|killian|henri|cosimo|ichiro|kangkang|inyoung|hemant|ravi|prabhat|madhur|lukas|matej|vitaly/i;

export interface SpeechSynthesisOptions {
  lang?: string;
  rate?: number;
  pitch?: number;
  voiceProfileId?: MaleVoiceProfileId;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err: unknown) => void;
}

let currentUtterance: SpeechSynthesisUtterance | null = null;
let currentAudioElement: HTMLAudioElement | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesLoaded = false;

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve([]);
      return;
    }

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      cachedVoices = voices;
      voicesLoaded = true;
      resolve(voices);
      return;
    }

    const handleVoicesChanged = () => {
      const updated = window.speechSynthesis.getVoices();
      if (updated.length > 0) {
        cachedVoices = updated;
        voicesLoaded = true;
        window.speechSynthesis.removeEventListener('voiceschanged', handleVoicesChanged);
        resolve(updated);
      }
    };

    window.speechSynthesis.addEventListener('voiceschanged', handleVoicesChanged);
    setTimeout(() => {
      const fallback = window.speechSynthesis.getVoices();
      cachedVoices = fallback;
      voicesLoaded = true;
      window.speechSynthesis.removeEventListener('voiceschanged', handleVoicesChanged);
      resolve(fallback);
    }, 600);
  });
}

export function cleanTextForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/#{1,6}\s*/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[\u{1F600}-\u{1F64F}]/gu, '')
    .replace(/[\u{1F300}-\u{1F5FF}]/gu, '')
    .replace(/[\u{1F680}-\u{1F6FF}]/gu, '')
    .replace(/[\u{1F900}-\u{1F9FF}]/gu, '')
    .replace(/[\u{2600}-\u{26FF}]/gu, '')
    .replace(/[\u{2700}-\u{27BF}]/gu, '')
    .replace(/[•▪►▸]/g, '، ')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findBestVoice(
  lang: string = 'ar-SA',
  voices: SpeechSynthesisVoice[],
  profileId?: MaleVoiceProfileId
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  const nonFemaleVoices = voices.filter(
    (v) => !FEMALE_VOICE_PATTERNS.test(`${v.name} ${v.voiceURI}`)
  );
  if (nonFemaleVoices.length === 0) return null;

  const profile = getVoiceProfileConfig(profileId);
  const langPrefix = lang.split('-')[0].toLowerCase();
  const langMatches = nonFemaleVoices.filter((v) =>
    v.lang.toLowerCase().startsWith(langPrefix)
  );

  const pickBestFromPool = (pool: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null => {
    if (pool.length === 0) return null;

    // 1. Prioritize Online Natural / Neural Male Voices (human-like quality!)
    const naturalProfileMale = pool.find(
      (v) =>
        /natural|online|neural/i.test(v.name) &&
        profile.preferredKeywords.test(v.name) &&
        EXPLICIT_MALE_VOICE_PATTERNS.test(v.name)
    );
    if (naturalProfileMale) return naturalProfileMale;

    const anyNaturalMale = pool.find(
      (v) => /natural|online|neural/i.test(v.name) && EXPLICIT_MALE_VOICE_PATTERNS.test(v.name)
    );
    if (anyNaturalMale) return anyNaturalMale;

    // 2. Explicit male voice matching profile preference
    const profileMale = pool.find(
      (v) => profile.preferredKeywords.test(v.name) && EXPLICIT_MALE_VOICE_PATTERNS.test(v.name)
    );
    if (profileMale) return profileMale;

    // 3. Any explicit male voice in language pool
    const anyExplicitMale = pool.find((v) =>
      EXPLICIT_MALE_VOICE_PATTERNS.test(`${v.name} ${v.voiceURI}`)
    );
    if (anyExplicitMale) return anyExplicitMale;

    return pool.find((v) => !/google/i.test(v.name)) || null;
  };

  const matched = pickBestFromPool(langMatches);
  if (matched) return matched;

  const fallbackExplicitMale = nonFemaleVoices.find((v) =>
    EXPLICIT_MALE_VOICE_PATTERNS.test(`${v.name} ${v.voiceURI}`)
  );
  return fallbackExplicitMale || null;
}

async function trySpeakWithCloudNeural(
  cleanedText: string,
  profile: MaleVoiceProfile,
  onStart?: () => void,
  onEnd?: () => void
): Promise<boolean> {
  const keys = getNeuralTtsKeys();

  // 1. OpenAI Neural TTS (tts-1 / male voices: onyx, echo, ash, ballad, verse, fable)
  if (keys.openaiApiKey) {
    try {
      const res = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${keys.openaiApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'tts-1',
          voice: profile.openaiVoice,
          input: cleanedText.slice(0, 1500),
          speed: profile.rate,
        }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        currentAudioElement = audio;
        audio.onplay = () => onStart?.();
        audio.onended = () => {
          URL.revokeObjectURL(url);
          currentAudioElement = null;
          onEnd?.();
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          currentAudioElement = null;
          onEnd?.();
        };
        await audio.play();
        return true;
      }
    } catch {
      // fall through
    }
  }

  // 2. ElevenLabs Multilingual v2 Neural Male TTS
  if (keys.elevenlabsApiKey) {
    try {
      const res = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${profile.elevenLabsVoiceId}`,
        {
          method: 'POST',
          headers: {
            'xi-api-key': keys.elevenlabsApiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text: cleanedText.slice(0, 1500),
            model_id: 'eleven_multilingual_v2',
          }),
        }
      );
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        currentAudioElement = audio;
        audio.onplay = () => onStart?.();
        audio.onended = () => {
          URL.revokeObjectURL(url);
          currentAudioElement = null;
          onEnd?.();
        };
        await audio.play();
        return true;
      }
    } catch {
      // fall through
    }
  }

  return false;
}

// Plays the pre-generated studio Neural Arabic Male sample for the selected voice profile
export async function playVoicePreview(
  profileId: MaleVoiceProfileId,
  onStart?: () => void,
  onEnd?: () => void
): Promise<void> {
  stopSpeaking();
  try {
    const audio = new Audio(`./audio/preview-${profileId}.mp3`);
    currentAudioElement = audio;
    audio.onplay = () => onStart?.();
    audio.onended = () => {
      currentAudioElement = null;
      onEnd?.();
    };
    audio.onerror = () => {
      currentAudioElement = null;
      onEnd?.();
    };
    await audio.play();
  } catch {
    const profile = getVoiceProfileConfig(profileId);
    await speakText(`أهلاً بك، معك ${profile.nameAr.split('—')[0].trim()}، جاهز لخدمتك.`, {
      voiceProfileId: profileId,
      onStart,
      onEnd,
    });
  }
}

export async function speakText(text: string, options: SpeechSynthesisOptions = {}): Promise<void> {
  const {
    lang = 'ar-SA',
    rate,
    pitch,
    voiceProfileId,
    onStart,
    onEnd,
    onError,
  } = options;

  stopSpeaking();

  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) {
    onEnd?.();
    return;
  }

  const profile = getVoiceProfileConfig(voiceProfileId);

  // Try Studio Cloud Neural TTS first if API keys configured
  const playedCloud = await trySpeakWithCloudNeural(cleaned, profile, onStart, onEnd);
  if (playedCloud) return;

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }

  const voices = voicesLoaded && cachedVoices.length > 0 ? cachedVoices : await loadVoices();
  const bestVoice = findBestVoice(lang, voices, profile.id);

  // Strict guarantee: if no safe non-female voice exists, never emit a female voice
  if (!bestVoice || FEMALE_VOICE_PATTERNS.test(`${bestVoice.name} ${bestVoice.voiceURI}`)) {
    onStart?.();
    setTimeout(() => onEnd?.(), 300);
    return;
  }

  const utterance = new SpeechSynthesisUtterance(cleaned);
  utterance.voice = bestVoice;
  utterance.lang = bestVoice.lang || lang;
  utterance.rate = rate ?? profile.rate;
  // Keep natural pitch (~1.0) so Neural/Natural OS voices never distort robotically
  utterance.pitch = Math.min(1.04, Math.max(0.95, pitch ?? profile.pitch));
  utterance.volume = 1.0;

  let finished = false;
  const finishOnce = () => {
    if (!finished) {
      finished = true;
      currentUtterance = null;
      onEnd?.();
    }
  };

  utterance.onstart = () => onStart?.();
  utterance.onend = finishOnce;
  utterance.onerror = (event) => {
    if (!finished) {
      finished = true;
      currentUtterance = null;
      if (event.error !== 'interrupted' && event.error !== 'canceled') {
        onError?.(event);
      } else {
        onEnd?.();
      }
    }
  };

  currentUtterance = utterance;
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (currentAudioElement) {
    try {
      currentAudioElement.pause();
      currentAudioElement.currentTime = 0;
    } catch {
      // ignore
    }
    currentAudioElement = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    currentUtterance = null;
    window.speechSynthesis.cancel();
  }
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}
